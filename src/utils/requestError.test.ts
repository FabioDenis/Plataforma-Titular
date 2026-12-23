import test from 'node:test';
import assert from 'node:assert/strict';
import { OFFLINE_MESSAGE, requestErrorMessage } from './requestError';

test('a lost connection is explained in plain words, whatever the browser calls it', () => {
  for (const text of ['Failed to fetch', 'Load failed', 'NetworkError when attempting to fetch resource.']) {
    assert.equal(requestErrorMessage(new TypeError(text), 'otro', true), OFFLINE_MESSAGE);
  }
  assert.equal(requestErrorMessage(new Error('cualquiera'), 'otro', false), OFFLINE_MESSAGE);
});

test('the message of the server is kept and an empty error uses the fallback', () => {
  assert.equal(requestErrorMessage(new Error('Esa nota no existe.'), 'otro', true), 'Esa nota no existe.');
  assert.equal(requestErrorMessage(undefined, 'otro', true), 'otro');
  assert.equal(requestErrorMessage(new Error(''), 'otro', true), 'otro');
});
