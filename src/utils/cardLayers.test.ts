import test from 'node:test';
import assert from 'node:assert/strict';
import { blankImages, placeImage } from './cardLayers';

const box = { x: 10, y: 20, width: 100, height: 50 };

test('contain shows the whole image centered in its box', () => {
  assert.deepEqual(placeImage('contain', box, { width: 100, height: 100 }), { x: 35, y: 20, width: 50, height: 50 });
  assert.deepEqual(placeImage('contain', box, { width: 400, height: 100 }), { x: 10, y: 32.5, width: 100, height: 25 });
});

test('cover fills the box and overflows evenly', () => {
  assert.deepEqual(placeImage('cover', box, { width: 100, height: 100 }), { x: 10, y: -5, width: 100, height: 100 });
});

test('any other fit stretches the image to its box, as the browser does', () => {
  assert.deepEqual(placeImage('fill', box, { width: 7, height: 3 }), box);
});

test('only the images are blanked: text, inline icons and fonts stay in the drawing', () => {
  const svg =
    '<svg><style>@font-face{src:url(data:font/woff2;base64,AAA)}</style><img alt="a &gt; b" src="data:image/png;base64,LOGO" style="width:9px"/><img src="https://x.com/a.jpg"/><p>Texto</p><path d="M0"/></svg>';
  const result = decodeURIComponent(blankImages(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`).split(',').slice(1).join(','));
  assert.doesNotMatch(result, /LOGO|x\.com/);
  assert.equal(result.match(/<img /g)?.length, 2);
  assert.match(result, /style="width:9px"/);
  assert.match(result, /font\/woff2;base64,AAA/);
  assert.match(result, /<p>Texto<\/p><path d="M0"\/>/);
});
