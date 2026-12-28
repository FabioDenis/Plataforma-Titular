import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { exportedStyleProperties } from './exportStyles';

test('every property is copied and only font-size changes its spelling', () => {
  assert.deepEqual(exportedStyleProperties(['color', 'font-size', 'font-weight']), ['color', 'FONT-SIZE', 'font-weight']);
});

test('html-to-image still alters font-size by its exact name; if this fails, review the workaround', () => {
  const source = readFileSync('node_modules/html-to-image/es/clone-node.js', 'utf8');
  assert.match(source, /name === 'font-size'/);
  assert.match(readFileSync('node_modules/html-to-image/es/util.js', 'utf8'), /includeStyleProperties/);
});

test('corner shapes are left out, so Safari keeps the rounded corners in the exported image', () => {
  assert.deepEqual(exportedStyleProperties(['border-top-left-radius', 'corner-top-left-shape', 'corner-end-end-shape']), ['border-top-left-radius']);
});
