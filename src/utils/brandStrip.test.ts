import test from 'node:test';
import assert from 'node:assert/strict';
import { brandStripProps, stripHeightForImage, STRIP_DEFAULTS, withoutStripFields } from './brandStrip';

const base = { primaryColor: '#f97316', secondaryColor: '#111827' };
const image = 'data:image/jpeg;base64,AAAA';

test('the strip is off by default, whatever other fields are stored', () => {
  assert.equal(brandStripProps(base, 'TUMEDIO.COM'), null);
  assert.equal(brandStripProps({ ...base, stripColor: '#000000', stripImage: image }, 'TUMEDIO.COM'), null);
});

test('once on it takes the outlet link and colors', () => {
  assert.deepEqual(brandStripProps({ ...base, showStrip: true }, 'TUMEDIO.COM'), {
    height: STRIP_DEFAULTS.height, color: '#ffffff', textColor: '#0f172a', decor: 'diagonals', decorColor: '#f97316', showLogo: true, text: 'www.tumedio.com', image: null,
  });
});

test('the text is readable on dark strips, and what the user writes is kept as typed', () => {
  const strip = brandStripProps({ ...base, showStrip: true, stripColor: '#111827', stripText: ' @MiMedio ', stripLogo: false, stripDecor: 'none' }, 'TUMEDIO.COM')!;
  assert.deepEqual([strip.textColor, strip.text, strip.showLogo, strip.decor], ['#ffffff', '@MiMedio', false, 'none']);
});

test('invalid stored values fall back to the defaults', () => {
  const strip = brandStripProps({ ...base, showStrip: true, stripHeight: 900, stripColor: 'red', stripDecor: 'x' as any, stripImage: 'https://x.com/a.png' }, 'www.a.com')!;
  assert.deepEqual([strip.height, strip.color, strip.decor, strip.image, strip.text], [STRIP_DEFAULTS.height, '#ffffff', 'diagonals', null, 'www.a.com']);
  assert.equal(brandStripProps({ ...base, showStrip: true, stripImage: image }, '')!.image, image);
});

test('the height follows the proportion of the uploaded image, within the limits', () => {
  assert.equal(stripHeightForImage(1080, 120), 46);
  assert.equal(stripHeightForImage(1080, 20), 28);
  assert.equal(stripHeightForImage(1080, 1080), 80);
});

test('reset removes only the strip fields', () => {
  assert.deepEqual(withoutStripFields({ ...base, showStrip: true, stripColor: '#000000', stripImage: image }), base);
});
