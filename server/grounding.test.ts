import test from 'node:test';
import assert from 'node:assert/strict';
import { groundingSources, isGroundedOn } from './grounding';

const answer = (...web: object[]) => ({ candidates: [{ groundingMetadata: { groundingChunks: web.map((item) => ({ web: item })) } }] });

test('the sources are read from the grounding metadata; an answer without it has none', () => {
  assert.deepEqual(groundingSources(answer({ title: 'lavoz.com.ar', uri: 'https://vertexaisearch.cloud.google.com/a' })), [
    'lavoz.com.ar',
    'https://vertexaisearch.cloud.google.com/a',
  ]);
  for (const value of [undefined, {}, { candidates: [] }, { candidates: [{}] }, answer({})]) assert.deepEqual(groundingSources(value), []);
});

test('the answer is accepted only when the outlet itself is among the sources', () => {
  assert.equal(isGroundedOn(['lavoz.com.ar'], 'lavoz.com.ar'), true);
  assert.equal(isGroundedOn(['https://www.lavoz.com.ar/politica/nota/'], 'lavoz.com.ar'), true);
  assert.equal(isGroundedOn(['deportes.lavoz.com.ar'], 'lavoz.com.ar'), true);
  assert.equal(isGroundedOn(['otrolavoz.com.ar', 'infobae.com', 'lavoz.com.ar.falso.com'], 'lavoz.com.ar'), false);
  assert.equal(isGroundedOn([], 'lavoz.com.ar'), false);
  assert.equal(isGroundedOn(['lavoz.com.ar'], ''), false);
});
