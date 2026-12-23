import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test from 'node:test';
import {
  buildLongCaptionRequestConfig,
  CAPTION_LONG_COMMERCIAL,
  hasArticleText,
  JOURNALISTIC_RULES,
  LONG_CAPTION_ARTICLE_FIELDS,
  LONG_CAPTION_EDITORIAL_FIELDS,
  LONG_CAPTION_FIELD_MAX_CHARS,
  LONG_CAPTION_THINKING_LEVEL,
  longCaptionInputError,
  normalizeCaptionLengths,
  normalizeLongCaptions,
} from './caption-lengths';

const { createApp } = await import('../server');

function modelPosts(overrides: Record<string, unknown> = {}) {
  return {
    feed: { category: 'General', headline: 'Titular', subtitle: 'Bajada' },
    story: { headline: 'Historia', subtitle: 'Bajada historia' },
    instagram: { caption: 'Caption medio de Instagram.' },
    facebook: { caption: 'Caption medio de Facebook.' },
    linkedin: { caption: 'LinkedIn' },
    hashtags: ['#Noticias'],
    keywords: ['noticias'],
    priority: 'Media',
    confidence: 90,
    identityMatchScore: 88,
    appliedTemplateName: 'Default',
    suggested_template: 'Default',
    captionLengths: { instagram: { short: '  Corto IG.  ' }, facebook: { short: 'Corto FB.' } },
    ...overrides,
  };
}

function withoutCaptionLengths(posts: Record<string, unknown>) {
  const { captionLengths: _ignored, ...rest } = posts;
  return rest;
}

// --- normalizeCaptionLengths (generate-posts transform) ---

test('full response gets short and medium per network, medium equal to the existing caption', () => {
  const input = modelPosts();
  const result: any = normalizeCaptionLengths(input);
  assert.deepEqual(result.captionLengths, {
    instagram: { short: 'Corto IG.', medium: 'Caption medio de Instagram.' },
    facebook: { short: 'Corto FB.', medium: 'Caption medio de Facebook.' },
  });
  assert.equal(result.captionLengths.instagram.medium, result.instagram.caption);
  assert.equal(result.captionLengths.facebook.medium, result.facebook.caption);
});

test('every existing field stays deep-equal and the input is not mutated', () => {
  const input = modelPosts();
  const snapshot = structuredClone(input);
  const result: any = normalizeCaptionLengths(input);
  assert.deepEqual(withoutCaptionLengths(result), withoutCaptionLengths(snapshot));
  assert.deepEqual(input, snapshot);
});

test('medium is the trimmed caption', () => {
  const result: any = normalizeCaptionLengths(modelPosts({ instagram: { caption: '  Con espacios.\n' } }));
  assert.equal(result.captionLengths.instagram.medium, 'Con espacios.');
  assert.equal(result.instagram.caption, '  Con espacios.\n');
});

test('missing captionLengths leaves the response exactly as before', () => {
  const input = withoutCaptionLengths(modelPosts());
  const result: any = normalizeCaptionLengths(input);
  assert.equal('captionLengths' in result, false);
  assert.deepEqual(result, input);
});

test('a network with an empty, blank or non-string short is omitted', () => {
  for (const short of ['', '   ', 42, null, undefined, { text: 'x' }]) {
    const result: any = normalizeCaptionLengths(modelPosts({ captionLengths: { instagram: { short }, facebook: { short: 'Corto FB.' } } }));
    assert.deepEqual(result.captionLengths, { facebook: { short: 'Corto FB.', medium: 'Caption medio de Facebook.' } }, String(short));
  }
});

test('captionLengths is omitted entirely when no network has a valid short', () => {
  for (const captionLengths of [{}, null, 'texto', [], { instagram: { short: '' }, facebook: {} }, { instagram: null, facebook: 'x' }]) {
    const result: any = normalizeCaptionLengths(modelPosts({ captionLengths }));
    assert.equal('captionLengths' in result, false, JSON.stringify(captionLengths));
    assert.deepEqual(result, withoutCaptionLengths(modelPosts()));
  }
});

test('a network whose caption is missing is omitted because medium cannot be derived', () => {
  const result: any = normalizeCaptionLengths(modelPosts({ facebook: {} }));
  assert.deepEqual(result.captionLengths, { instagram: { short: 'Corto IG.', medium: 'Caption medio de Instagram.' } });
  assert.deepEqual(result.facebook, {});
});

test('values other than short sent by the model are dropped', () => {
  const result: any = normalizeCaptionLengths(modelPosts({
    captionLengths: { instagram: { short: 'Corto', medium: 'otro', long: 'largo' }, linkedin: { short: 'x' } },
  }));
  assert.deepEqual(result.captionLengths, { instagram: { short: 'Corto', medium: 'Caption medio de Instagram.' } });
});

test('invalid input is returned untouched', () => {
  assert.equal(normalizeCaptionLengths(null as any), null);
  assert.equal(normalizeCaptionLengths(undefined as any), undefined);
});

// --- normalizeLongCaptions (generate-caption-long transform) ---

test('long response keeps both trimmed long captions', () => {
  assert.deepEqual(
    normalizeLongCaptions({ instagram: { long: '  Largo IG.\n\nSegundo párrafo. ' }, facebook: { long: 'Largo FB.' }, extra: true }),
    { instagram: { long: 'Largo IG.\n\nSegundo párrafo.' }, facebook: { long: 'Largo FB.' } }
  );
});

test('long response without both long captions is rejected', () => {
  for (const raw of [
    null,
    'texto',
    {},
    { instagram: { long: 'Largo IG.' } },
    { instagram: { long: 'Largo IG.' }, facebook: { long: '   ' } },
    { instagram: { long: 3 }, facebook: { long: 'Largo FB.' } },
  ]) {
    assert.throws(() => normalizeLongCaptions(raw), /long caption/i, JSON.stringify(raw));
  }
});

// --- Long caption request ---

test('article validation requires a non-empty title and content', () => {
  assert.equal(hasArticleText({ title: 'Título', content: 'Contenido' }), true);
  for (const article of [undefined, null, {}, { title: 'Título' }, { content: 'Contenido' }, { title: ' ', content: 'x' }, { title: 'x', content: 5 }]) {
    assert.equal(hasArticleText(article), false, JSON.stringify(article));
  }
});

test('long request keeps the journalistic rules, the identity tone and the mandatory CTA, at low thinking', () => {
  const config = buildLongCaptionRequestConfig(
    { title: 'Título', subtitle: 'Bajada', content: 'Contenido fuente.', publisher: 'Medio' },
    { name: 'Diario', visual: {}, editorial: { tone: 'Cercano', emojiUsage: 'Alto', callToAction: 'Leé más en el link de la bio' } }
  );
  assert.equal(CAPTION_LONG_COMMERCIAL, false);
  assert.equal(config.config.thinkingConfig.thinkingLevel, LONG_CAPTION_THINKING_LEVEL);
  assert.equal(LONG_CAPTION_THINKING_LEVEL, 'LOW');
  assert.equal(config.config.responseMimeType, 'application/json');
  const system = config.config.systemInstruction;
  assert.ok(system.includes(JOURNALISTIC_RULES));
  assert.match(system, /4 a 6 párrafos/);
  assert.match(system, /1000/);
  assert.match(system, /SOLO del texto fuente/);
  assert.match(system, /Cercano/);
  assert.match(system, /Alto/);
  assert.match(system, /"Leé más en el link de la bio"/);
  assert.match(config.contents, /Contenido fuente\./);
  assert.match(config.contents, /Título/);
  assert.deepEqual(config.config.responseSchema.required, ['instagram', 'facebook']);
});

test('long request without identity omits the CTA rule', () => {
  const config = buildLongCaptionRequestConfig({ title: 'Título', content: 'Contenido.' }, undefined);
  assert.ok(config.config.systemInstruction.includes(JOURNALISTIC_RULES));
  assert.doesNotMatch(config.config.systemInstruction, /CIERRE OBLIGATORIO/);
});

// --- longCaptionInputError (whole prompt input bound) ---

const FULL_ARTICLE = { title: 'T', subtitle: 'S', publisher: 'P', category: 'C', publishedAt: '2026-01-01', content: 'Contenido' };
const FULL_IDENTITY = { name: 'Diario', visual: {}, editorial: { tone: 'Cercano', formalityLevel: 'Alta', emojiUsage: 'Alto', callToAction: 'Leé más' } };

test('the prompt input caps cover the interpolated article and editorial fields', () => {
  assert.equal(LONG_CAPTION_FIELD_MAX_CHARS, 500);
  assert.deepEqual([...LONG_CAPTION_ARTICLE_FIELDS].sort(), ['category', 'publishedAt', 'publisher', 'subtitle', 'title']);
  assert.deepEqual([...LONG_CAPTION_EDITORIAL_FIELDS].sort(), ['callToAction', 'emojiUsage', 'formalityLevel', 'tone']);
});

test('normal input and fields exactly at the cap are accepted', () => {
  assert.equal(longCaptionInputError(FULL_ARTICLE, FULL_IDENTITY, 100), null);
  assert.equal(longCaptionInputError({ title: 'T', content: 'C' }, undefined, 100), null);
  const atCap = 'x'.repeat(LONG_CAPTION_FIELD_MAX_CHARS);
  const article: any = { ...FULL_ARTICLE, content: 'y'.repeat(100) };
  for (const field of LONG_CAPTION_ARTICLE_FIELDS) article[field] = atCap;
  const editorial: any = {};
  for (const field of LONG_CAPTION_EDITORIAL_FIELDS) editorial[field] = atCap;
  assert.equal(longCaptionInputError(article, { name: atCap, visual: {}, editorial }, 100), null);
});

test('content over the maximum keeps the ARTICLE_TOO_LONG code', () => {
  assert.equal(longCaptionInputError({ ...FULL_ARTICLE, content: 'x'.repeat(101) }, FULL_IDENTITY, 100), 'ARTICLE_TOO_LONG');
});

test('every interpolated article field over the cap is rejected', () => {
  for (const field of LONG_CAPTION_ARTICLE_FIELDS) {
    const article = { ...FULL_ARTICLE, [field]: 'x'.repeat(LONG_CAPTION_FIELD_MAX_CHARS + 1) };
    assert.equal(longCaptionInputError(article, FULL_IDENTITY, 100), 'INPUT_TOO_LONG', field);
  }
});

test('the identity name and every editorial field over the cap are rejected', () => {
  const long = 'x'.repeat(LONG_CAPTION_FIELD_MAX_CHARS + 1);
  assert.equal(longCaptionInputError(FULL_ARTICLE, { ...FULL_IDENTITY, name: long }, 100), 'INPUT_TOO_LONG');
  for (const field of LONG_CAPTION_EDITORIAL_FIELDS) {
    const identity = { ...FULL_IDENTITY, editorial: { ...FULL_IDENTITY.editorial, [field]: long } };
    assert.equal(longCaptionInputError(FULL_ARTICLE, identity, 100), 'INPUT_TOO_LONG', field);
  }
});

test('non-string values are measured as they would be interpolated and never throw', () => {
  const long = 'x'.repeat(LONG_CAPTION_FIELD_MAX_CHARS + 1);
  assert.equal(longCaptionInputError({ ...FULL_ARTICLE, subtitle: [long] }, FULL_IDENTITY, 100), 'INPUT_TOO_LONG');
  assert.equal(longCaptionInputError(FULL_ARTICLE, { ...FULL_IDENTITY, editorial: { callToAction: [long] } }, 100), 'INPUT_TOO_LONG');
  assert.equal(longCaptionInputError({ ...FULL_ARTICLE, subtitle: Object.create(null) }, FULL_IDENTITY, 100), 'INPUT_TOO_LONG');
  for (const value of [42, null, undefined, true, { a: 1 }, []]) {
    assert.equal(longCaptionInputError({ ...FULL_ARTICLE, category: value }, FULL_IDENTITY, 100), null, String(value));
  }
  for (const identity of [null, 'texto', 42, [], { name: 7, editorial: 'x' }, { visual: {}, editorial: null }]) {
    assert.equal(longCaptionInputError(FULL_ARTICLE, identity, 100), null, JSON.stringify(identity));
  }
});

test('accepted input bounds the whole prompt: fields outside the caps are never interpolated', () => {
  const atCap = 'x'.repeat(LONG_CAPTION_FIELD_MAX_CHARS);
  const huge = 'z'.repeat(100_000);
  const article: any = { content: 'y'.repeat(1000), author: huge, url: huge, extra: huge };
  for (const field of LONG_CAPTION_ARTICLE_FIELDS) article[field] = atCap;
  const editorial: any = { extra: huge, examples: huge };
  for (const field of LONG_CAPTION_EDITORIAL_FIELDS) editorial[field] = atCap;
  const identity = { name: atCap, visual: { huge }, editorial, extra: huge };
  assert.equal(longCaptionInputError(article, identity, 1000), null);
  const config = buildLongCaptionRequestConfig(article, identity);
  const promptChars = config.contents.length + config.config.systemInstruction.length;
  assert.doesNotMatch(config.contents + config.config.systemInstruction, /z{100}/);
  // content + every capped field (tone and CTA appear twice, name/publisher twice) + the fixed template.
  assert.ok(promptChars < 1000 + 15 * LONG_CAPTION_FIELD_MAX_CHARS + 4000, String(promptChars));
});

test('the shared rules block keeps the generate-posts wording', () => {
  assert.ok(JOURNALISTIC_RULES.startsWith('REGLAS STRICTAS DE PERIODISMO Y EDICIÓN:\n1. NUNCA inventes información'));
  assert.ok(JOURNALISTIC_RULES.includes('8. Prioriza siempre el dato o acontecimiento principal (la "pirámide invertida").\n9. NUNCA completes con detalles'));
  assert.equal(JOURNALISTIC_RULES.split('\n').length, 10);
});

// --- Route validation (no Firestore, no Gemini) ---

function fakeAuth(req: any, res: any, next: any) {
  if (req.headers.authorization !== 'Bearer test-token') return res.status(401).json({ code: 'INVALID_TOKEN' });
  req.user = { uid: req.headers['x-test-user'] || 'user-1', email: 'test@example.invalid' };
  return next();
}

async function withApp(run: (baseUrl: string, geminiCalls: () => number) => Promise<void>) {
  let calls = 0;
  const generateGeminiContent: any = async () => { calls += 1; throw new Error('Gemini must not be called in these tests.'); };
  const app = await createApp({ generateGeminiContent, verifyAuth: fakeAuth as any, skipStatic: true });
  const server = createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${typeof address === 'object' && address ? address.port : 0}`;
  try {
    await run(baseUrl, () => calls);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

function postLong(baseUrl: string, body: unknown, headers: Record<string, string> = { authorization: 'Bearer test-token' }) {
  return fetch(`${baseUrl}/api/generate-caption-long`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
}

test('generate-caption-long rejects requests without a session', async () => {
  await withApp(async (baseUrl, geminiCalls) => {
    const response = await postLong(baseUrl, { article: { title: 'T', content: 'C' } }, {});
    assert.equal(response.status, 401);
    assert.equal(geminiCalls(), 0);
  });
});

test('generate-caption-long rejects an incomplete article with 400', async () => {
  await withApp(async (baseUrl, geminiCalls) => {
    for (const body of [{}, { article: { title: 'Solo título' } }, { article: { content: 'Solo contenido' } }, { article: { title: '', content: 'x' } }]) {
      const response = await postLong(baseUrl, body);
      assert.equal(response.status, 400, JSON.stringify(body));
      assert.deepEqual(await response.json(), { code: 'INVALID_ARTICLE', error: 'Datos de la noticia incompletos.' });
    }
    assert.equal(geminiCalls(), 0);
  });
});

test('generate-caption-long rejects a source text over MAX_ARTICLE_INPUT_CHARS without calling Gemini', async () => {
  process.env.MAX_ARTICLE_INPUT_CHARS = '50';
  try {
    await withApp(async (baseUrl, geminiCalls) => {
      const response = await postLong(baseUrl, { article: { title: 'T', content: 'x'.repeat(51) } });
      assert.equal(response.status, 400);
      assert.deepEqual(await response.json(), { code: 'ARTICLE_TOO_LONG', error: 'El texto de la noticia supera el máximo permitido.' });
      assert.equal(geminiCalls(), 0);
    });
  } finally {
    delete process.env.MAX_ARTICLE_INPUT_CHARS;
  }
});

test('generate-caption-long rejects an oversized title with 400 without calling Gemini', async () => {
  await withApp(async (baseUrl, geminiCalls) => {
    const response = await postLong(baseUrl, { article: { title: 'x'.repeat(LONG_CAPTION_FIELD_MAX_CHARS + 1), content: 'C' } });
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { code: 'INPUT_TOO_LONG', error: 'Los datos de la noticia o de la identidad editorial superan el máximo permitido.' });
    assert.equal(geminiCalls(), 0);
  });
});

test('generate-caption-long rejects an oversized identity CTA with 400 without calling Gemini', async () => {
  await withApp(async (baseUrl, geminiCalls) => {
    const identity = { name: 'Diario', visual: {}, editorial: { callToAction: 'x'.repeat(LONG_CAPTION_FIELD_MAX_CHARS + 1) } };
    const response = await postLong(baseUrl, { article: { title: 'T', content: 'C' }, identity });
    assert.equal(response.status, 400);
    assert.equal((await response.json()).code, 'INPUT_TOO_LONG');
    assert.equal(geminiCalls(), 0);
  });
});

test('generate-caption-long is rate limited per user', async () => {
  process.env.CAPTION_LONG_RATE_LIMIT_PER_MINUTE = '2';
  try {
    await withApp(async (baseUrl) => {
      assert.equal((await postLong(baseUrl, {})).status, 400);
      assert.equal((await postLong(baseUrl, {})).status, 400);
      const limited = await postLong(baseUrl, {});
      assert.equal(limited.status, 429);
      assert.equal((await limited.json()).code, 'RATE_LIMITED');
      assert.equal((await postLong(baseUrl, {}, { authorization: 'Bearer test-token', 'x-test-user': 'user-2' })).status, 400);
    });
  } finally {
    delete process.env.CAPTION_LONG_RATE_LIMIT_PER_MINUTE;
  }
});
