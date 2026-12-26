import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import type { GeminiAttempt, GeminiResult } from './gemini';

// These values are intentionally set before any Firebase Admin/server import.
process.env.NODE_ENV = 'test';
process.env.FIREBASE_PROJECT_ID = 'demo-titular';
process.env.GCLOUD_PROJECT = 'demo-titular';
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8085';
process.env.GEMINI_FALLBACK_MODELS = '';

const { getAdminDb } = await import('./firebase-admin');
const { createApp } = await import('../server');
const { JOURNALISTIC_RULES, LONG_CAPTION_FIELD_MAX_CHARS } = await import('./caption-lengths');
const { buildLongCaptionsUpdate } = await import('../src/utils/captionLengths');

let sequence = 0;

function nextIdentity() {
  sequence += 1;
  return { uid: `caption-user-${sequence}-${Date.now()}`, orgId: `caption-org-${sequence}-${Date.now()}` };
}

async function seed(identity: ReturnType<typeof nextIdentity>) {
  const db = getAdminDb();
  await Promise.all([
    db.doc(`users/${identity.uid}`).set({ organizationId: identity.orgId }),
    db.doc(`organizations/${identity.orgId}`).set({ ownerUid: identity.uid, publicationLimit: 10, publicationUsed: 0, activeGenerationReservations: 0 }),
  ]);
}

function attempt(): GeminiAttempt {
  return {
    model: 'fake-gemini', modelVersion: 'fake-v1', status: 'succeeded', providerHttpStatus: null, reason: null,
    retryCount: 0, latencyMs: 1, usage: { inputTokens: 10, outputTokens: 5, thinkingTokens: 0, totalTokens: 15 },
    pricingVersion: null, estimatedCostUsd: null,
  };
}

function result(payload: unknown): GeminiResult {
  const text = JSON.stringify(payload);
  return {
    response: { text }, text, attempts: [], usage: { inputTokens: 10, outputTokens: 5, thinkingTokens: 0, totalTokens: 15 },
    model: 'fake-gemini', modelVersion: 'fake-v1', latencyMs: 1, pricingVersion: null, estimatedCostUsd: null,
  };
}

const POSTS = {
  feed: { category: 'General', headline: 'Headline', subtitle: 'Subtitle' }, story: { headline: 'Story', subtitle: 'Story subtitle' },
  instagram: { caption: 'Instagram medio' }, facebook: { caption: 'Facebook medio' }, linkedin: { caption: 'LinkedIn' },
  hashtags: ['#news', '#city', '#transport'], keywords: ['news'], priority: 'Media', confidence: 90, identityMatchScore: 90,
  appliedTemplateName: 'Default', suggested_template: 'Default',
};

function fakeAuth(req: any, res: any, next: any) {
  if (req.headers.authorization !== 'Bearer test-token') return res.status(401).json({ code: 'INVALID_TOKEN' });
  req.user = { uid: req.headers['x-test-user'], email: 'test@example.invalid' };
  return next();
}

async function withApp(generateGeminiContent: any, run: (baseUrl: string) => Promise<void>) {
  const app = await createApp({ generateGeminiContent, verifyAuth: fakeAuth as any, skipStatic: true });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

const IDENTITY = { name: 'Diario', visual: { primaryColor: '#000' }, editorial: { tone: 'Cercano', emojiUsage: 'Alto', callToAction: 'Leé más en la bio' } };
const ARTICLE = { title: 'Test article', content: 'Test content' };

function post(baseUrl: string, path: string, uid: string, key: string, body: unknown = { article: ARTICLE, identity: IDENTITY }) {
  return fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: 'Bearer test-token', 'x-test-user': uid, 'idempotency-key': key },
    body: JSON.stringify(body),
  });
}

test('generate-posts keeps every existing field and adds captionLengths with medium equal to the caption', async () => {
  const identity = nextIdentity();
  await seed(identity);
  const requests: any[] = [];
  const generateGeminiContent: any = async (request: any, dependencies: any) => {
    requests.push(request);
    await dependencies.onAttempt(attempt());
    return result({ ...POSTS, captionLengths: { instagram: { short: 'IG corto' }, facebook: { short: 'FB corto' } } });
  };
  await withApp(generateGeminiContent, async (baseUrl) => {
    const response = await post(baseUrl, '/api/generate-posts', identity.uid, 'caption-posts-0001');
    assert.equal(response.status, 200);
    const body: any = await response.json();
    const { captionLengths, generationId, idempotencyKeyGenerated, ...rest } = body;
    assert.deepEqual(rest, POSTS);
    assert.deepEqual(captionLengths, {
      instagram: { short: 'IG corto', medium: 'Instagram medio' },
      facebook: { short: 'FB corto', medium: 'Facebook medio' },
    });
    assert.equal(captionLengths.instagram.medium, body.instagram.caption);
    assert.equal(captionLengths.facebook.medium, body.facebook.caption);
    assert.equal(generationId, 'caption-posts-0001');
    assert.equal(idempotencyKeyGenerated, false);
  });
  const config = requests[0].config;
  assert.equal(config.temperature, 0.2);
  assert.equal('thinkingConfig' in config, false);
  assert.ok(config.systemInstruction.includes(JOURNALISTIC_RULES));
  assert.match(config.systemInstruction, /captionLengths\.instagram\.short/);
  assert.ok(config.responseSchema.required.includes('captionLengths'));
  assert.deepEqual(Object.keys(config.responseSchema.properties.captionLengths.properties.instagram.properties), ['short']);
  const org = (await getAdminDb().doc(`organizations/${identity.orgId}`).get()).data()!;
  assert.equal(org.publicationUsed, 1);
});

test('generate-posts without captionLengths in the model output answers exactly as before', async () => {
  const identity = nextIdentity();
  await seed(identity);
  const generateGeminiContent: any = async (_request: any, dependencies: any) => {
    await dependencies.onAttempt(attempt());
    return result(POSTS);
  };
  await withApp(generateGeminiContent, async (baseUrl) => {
    const response = await post(baseUrl, '/api/generate-posts', identity.uid, 'caption-posts-0002');
    const { generationId: _g, idempotencyKeyGenerated: _i, ...rest }: any = await response.json();
    assert.deepEqual(rest, POSTS);
  });
});

test('generate-caption-long is tracked as generate-caption-long without consuming a publication', async () => {
  const identity = nextIdentity();
  await seed(identity);
  const requests: any[] = [];
  const generateGeminiContent: any = async (request: any, dependencies: any) => {
    requests.push(request);
    await dependencies.onAttempt(attempt());
    return result({ instagram: { long: ' IG largo ' }, facebook: { long: 'FB largo' } });
  };
  await withApp(generateGeminiContent, async (baseUrl) => {
    const response = await post(baseUrl, '/api/generate-caption-long', identity.uid, 'caption-long-00001');
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { instagram: { long: 'IG largo' }, facebook: { long: 'FB largo' }, generationId: 'caption-long-00001' });
  });
  assert.equal(requests.length, 1);
  assert.equal(requests[0].config.thinkingConfig.thinkingLevel, 'LOW');
  assert.ok(requests[0].config.systemInstruction.includes(JOURNALISTIC_RULES));
  assert.match(requests[0].config.systemInstruction, /"Leé más en la bio"/);
  const db = getAdminDb();
  const generation = (await db.doc(`organizations/${identity.orgId}/aiGenerations/caption-long-00001`).get()).data()!;
  assert.equal(generation.operation, 'generate-caption-long');
  assert.equal(generation.commercial, false);
  assert.equal(generation.state, 'completed');
  const org = (await db.doc(`organizations/${identity.orgId}`).get()).data()!;
  assert.equal(org.publicationUsed, 0);
  const aggregate = (await db.collection(`organizations/${identity.orgId}/aiUsageMonthly`).get()).docs[0].data();
  assert.equal(aggregate.totalTokens, 15);
});

test('generate-caption-long accepts input with every capped field at its maximum and reaches Gemini', async () => {
  const identity = nextIdentity();
  await seed(identity);
  let calls = 0;
  const generateGeminiContent: any = async (_request: any, dependencies: any) => {
    calls += 1;
    await dependencies.onAttempt(attempt());
    return result({ instagram: { long: 'IG largo' }, facebook: { long: 'FB largo' } });
  };
  const atCap = 'x'.repeat(LONG_CAPTION_FIELD_MAX_CHARS);
  const article = { title: atCap, subtitle: atCap, publisher: atCap, category: atCap, publishedAt: atCap, content: 'Contenido' };
  const fullIdentity = { name: atCap, visual: {}, editorial: { tone: atCap, formalityLevel: atCap, emojiUsage: atCap, callToAction: atCap } };
  await withApp(generateGeminiContent, async (baseUrl) => {
    const response = await post(baseUrl, '/api/generate-caption-long', identity.uid, 'caption-long-00003', { article, identity: fullIdentity });
    assert.equal(response.status, 200);
  });
  assert.equal(calls, 1);
});

// --- Saving the long captions into a history entry (client SDK, real rules) ---

test('a member saves only the long fields with a dotted update, keeping concurrent changes to the entry', async () => {
  const [host, port] = (process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8085').split(':');
  const env = await initializeTestEnvironment({
    projectId: 'demo-titular-caption-rules',
    firestore: { rules: readFileSync('firestore.rules', 'utf8'), host, port: Number(port) },
  });
  try {
    await env.clearFirestore();
    const posts = { ...POSTS, captionLengths: { instagram: { short: 'IG corto', medium: 'Instagram medio' } } };
    await env.withSecurityRulesDisabled(async (ctx) => {
      const db = ctx.firestore();
      await setDoc(doc(db, 'organizations/org_a'), { ownerUid: 'alice', members: ['carol'] });
      await setDoc(doc(db, 'organizations/org_a/history/news-1'), { id: 'news-1', createdAt: 'now', article: ARTICLE, posts });
    });
    const carol = env.authenticatedContext('carol').firestore();
    // A concurrent change by another member after the long request started.
    await assertSucceeds(updateDoc(doc(carol, 'organizations/org_a/history/news-1'), { 'posts.hashtags': ['#editado'] }));
    const update = buildLongCaptionsUpdate(posts, { instagram: { long: 'IG largo' }, facebook: { long: 'FB largo' } });
    await assertSucceeds(updateDoc(doc(carol, 'organizations/org_a/history/news-1'), update));
    let stored: any;
    await env.withSecurityRulesDisabled(async (ctx) => {
      stored = (await getDoc(doc(ctx.firestore(), 'organizations/org_a/history/news-1'))).data();
    });
    assert.deepEqual(stored.posts.captionLengths, { instagram: { short: 'IG corto', medium: 'Instagram medio', long: 'IG largo' } });
    assert.deepEqual(stored.posts.hashtags, ['#editado']);
    assert.equal(stored.posts.instagram.caption, 'Instagram medio');
    assert.deepEqual(stored.article, ARTICLE);
    const mallory = env.authenticatedContext('mallory').firestore();
    await assertFails(updateDoc(doc(mallory, 'organizations/org_a/history/news-1'), update));
  } finally {
    await env.cleanup();
  }
});

test('generate-caption-long marks the generation failed when the model omits a long caption', async () => {
  const identity = nextIdentity();
  await seed(identity);
  const generateGeminiContent: any = async (_request: any, dependencies: any) => {
    await dependencies.onAttempt(attempt());
    return result({ instagram: { long: 'IG largo' } });
  };
  await withApp(generateGeminiContent, async (baseUrl) => {
    const response = await post(baseUrl, '/api/generate-caption-long', identity.uid, 'caption-long-00002');
    assert.equal(response.status, 500);
    assert.equal(((await response.json()) as any).code, 'AI_OPERATION_FAILED');
  });
  const generation = (await getAdminDb().doc(`organizations/${identity.orgId}/aiGenerations/caption-long-00002`).get()).data()!;
  assert.equal(generation.state, 'failed');
  assert.equal((await getAdminDb().doc(`organizations/${identity.orgId}`).get()).data()!.publicationUsed, 0);
});
