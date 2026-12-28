import test from 'node:test';
import assert from 'node:assert/strict';
import { restoreLineBreaks } from './lineBreaks';

test('line breaks the AI wrote as text become real, at any depth', () => {
  assert.deepEqual(
    restoreLineBreaks({ instagram: { caption: 'Uno.\\n\\nDos.\\r\\nTres.' }, hashtags: ['#A\\n'], confidence: 0.9, extra: null }),
    { instagram: { caption: 'Uno.\n\nDos.\nTres.' }, hashtags: ['#A\n'], confidence: 0.9, extra: null }
  );
});

test('texts that are already right stay the same', () => {
  const posts = { instagram: { caption: 'Uno.\n\nDos.' }, feed: { headline: 'Título [[n]] \\ barra' } };
  assert.deepEqual(restoreLineBreaks(posts), posts);
  assert.equal(restoreLineBreaks(undefined), undefined);
});
