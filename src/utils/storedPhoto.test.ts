import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_FRAMING, fitPhotoSize, MAX_STORED_LENGTH, readStoredPhoto } from './storedPhoto';

const image = 'data:image/jpeg;base64,AAAA';

test('large photos are reduced to 1600px on the long side; small ones are kept', () => {
  assert.deepEqual(fitPhotoSize(4032, 3024), { width: 1600, height: 1200 });
  assert.deepEqual(fitPhotoSize(3024, 4032), { width: 1200, height: 1600 });
  assert.deepEqual(fitPhotoSize(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fitPhotoSize(5000, 1), { width: 1600, height: 1 });
});

test('the stored photo leaves room under the 1 MiB limit of a Firestore document', () => {
  assert.ok(MAX_STORED_LENGTH < 1_048_576 - 10_000);
});

test('a stored photo comes back with its framing, and invalid values fall back', () => {
  assert.deepEqual(readStoredPhoto({ image, zoom: 150, offsetX: -20, offsetY: 40 }), { image, zoom: 150, offsetX: -20, offsetY: 40 });
  assert.deepEqual(readStoredPhoto({ image, zoom: 9000, offsetX: 'x' }), { image, ...DEFAULT_FRAMING });
  assert.equal(readStoredPhoto({ image: 'https://example.com/a.jpg' }), null);
  assert.equal(readStoredPhoto(undefined), null);
});
