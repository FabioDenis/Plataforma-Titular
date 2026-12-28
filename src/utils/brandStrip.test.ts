import test from 'node:test';
import assert from 'node:assert/strict';
import {
  brandStripFor,
  readableTextColor,
  resolveBrandStrip,
  sameStrip,
  STRIP_HEIGHT_RANGE,
  STRIP_STYLES,
  STRIP_TEXT_MAX_LENGTH,
  stripHeightForImage,
  stripReplacesFooter,
  stripTextSizes,
} from './brandStrip';

const outlet = {
  name: 'El Diario',
  websiteUrl: 'https://www.ElDiario.com/',
  visual: { primaryColor: '#f97316', secondaryColor: '#111827' },
};
const image = 'data:image/jpeg;base64,AAAA';

test('without a strip in the identity, no card shows one, not even with the switch on', () => {
  assert.equal(brandStripFor(outlet), null);
  assert.equal(brandStripFor(outlet, true), null);
  assert.equal(brandStripFor(undefined, true), null);
});

test('the identity sets whether new cards show it, and the switch of the card wins', () => {
  assert.equal(brandStripFor({ ...outlet, brandStrip: { enabled: false, style: 'wave' } }), null);
  assert.equal(brandStripFor({ ...outlet, brandStrip: { enabled: false, style: 'wave' } }, true)?.style, 'wave');
  assert.equal(brandStripFor({ ...outlet, brandStrip: { enabled: true } })?.style, 'solid');
  assert.equal(brandStripFor({ ...outlet, brandStrip: { enabled: true } }, false), null);
  // Saving a strip is enough for new cards to show it.
  assert.equal(brandStripFor({ ...outlet, brandStrip: {} })?.style, 'solid');
  assert.equal(brandStripFor({ ...outlet, brandStrip: { enabled: false } }), null);
});

test('an unedited strip is built from the name, link and colors of the outlet', () => {
  assert.deepEqual(resolveBrandStrip({}, outlet), {
    style: 'solid', height: 42, background: '#f97316', accent: '#111827', textColor: '#0f172a', accentTextColor: '#ffffff',
    showLogo: true, logoTile: true, name: 'El Diario', echoName: 'El Diario', link: 'eldiario.com',
    align: 'spread', uppercase: false, image: null,
  });
});

test('the styles are the agreed ones, without the ornaments of the first version', () => {
  assert.deepEqual([...STRIP_STYLES], ['solid', 'split', 'cut', 'echo', 'minimal', 'wave', 'capsule']);
  assert.equal(resolveBrandStrip({ style: 'diagonals' as any }, outlet).style, 'solid');
});

test('minimal is a light band with the primary line; wave uses two tones of the primary', () => {
  const minimal = resolveBrandStrip({ style: 'minimal' }, outlet);
  assert.deepEqual([minimal.background, minimal.accent, minimal.textColor], ['#ffffff', '#f97316', '#0f172a']);
  const wave = resolveBrandStrip({ style: 'wave' }, outlet);
  assert.deepEqual([wave.background, wave.accent], ['#f97316', '#fcb27f']);
});

test('what the outlet edits is respected', () => {
  const strip = resolveBrandStrip(
    { background: '#000', accent: '#22c55e', textColor: '#ffff00', showLogo: false, logoTile: false, name: ' La Radio ', link: ' @LaRadio ', align: 'center', uppercase: true, height: 60 },
    outlet
  );
  assert.deepEqual(
    [strip.background, strip.accent, strip.textColor, strip.showLogo, strip.logoTile, strip.name, strip.link, strip.align, strip.uppercase, strip.height],
    ['#000000', '#22c55e', '#ffff00', false, false, 'La Radio', '@LaRadio', 'center', true, 60]
  );
});

test('hidden texts are empty, but the echo keeps repeating the name', () => {
  const strip = resolveBrandStrip({ style: 'echo', showName: false, showLink: false }, outlet);
  assert.deepEqual([strip.name, strip.link, strip.echoName], ['', '', 'El Diario']);
});

test('an outlet without a website gets no invented link', () => {
  assert.equal(resolveBrandStrip({}, { ...outlet, websiteUrl: '' }).link, '');
});

test('invalid stored values fall back to the defaults', () => {
  const invalid: any = {
    style: 7, height: 900, background: 'red', accent: null, textColor: '#12', align: 'right', image: 'https://x.com/a.png', name: 5, link: {}, showLogo: 'no', uppercase: 'yes',
  };
  assert.deepEqual(resolveBrandStrip(invalid, outlet), resolveBrandStrip({}, outlet));
  assert.equal(brandStripFor({ ...outlet, brandStrip: 'x' as any }, true), null);
  const noColors = resolveBrandStrip({}, { name: 'A', visual: { primaryColor: 'orange', secondaryColor: '' } });
  assert.deepEqual([noColors.background, noColors.accent], ['#2563eb', '#0f172a']);
  assert.equal(resolveBrandStrip({ name: 'x'.repeat(90) }, outlet).name.length, STRIP_TEXT_MAX_LENGTH);
});

test('the automatic text color is the one that contrasts more', () => {
  assert.equal(readableTextColor('#2563eb'), '#ffffff');
  assert.equal(readableTextColor('#f97316'), '#0f172a');
  assert.equal(readableTextColor('#ffffff'), '#0f172a');
  assert.equal(readableTextColor('#111827'), '#ffffff');
});

test('the plain footer is replaced only when the strip carries the link or is an own design', () => {
  assert.equal(stripReplacesFooter(null), false);
  assert.equal(stripReplacesFooter(resolveBrandStrip({}, outlet)), true);
  assert.equal(stripReplacesFooter(resolveBrandStrip({ showLink: false }, outlet)), false);
  assert.equal(stripReplacesFooter(resolveBrandStrip({ showLink: false, image }, outlet)), true);
});

test('long texts shrink to fit the strip and short ones keep the size of the height', () => {
  const short = stripTextSizes(resolveBrandStrip({}, outlet), true);
  assert.deepEqual(short, { name: 17, link: 12 });
  const long = stripTextSizes(resolveBrandStrip({ name: 'Radio Nacional de San Martín', link: 'radionacionalsanmartin.com.ar' }, outlet), true);
  assert.ok(long.name < short.name && long.link < short.link && long.link >= 8);
});

test('the height follows the proportion of the uploaded image, within the limits', () => {
  assert.equal(stripHeightForImage(1080, 120), 46);
  assert.equal(stripHeightForImage(1080, 20), STRIP_HEIGHT_RANGE.min);
  assert.equal(stripHeightForImage(1080, 1080), STRIP_HEIGHT_RANGE.max);
});

test('unsaved changes are detected whatever the key order or the unset fields', () => {
  assert.equal(sameStrip({ style: 'cut', height: 50 }, { height: 50, style: 'cut', name: undefined }), true);
  assert.equal(sameStrip({ style: 'cut' }, { style: 'split' }), false);
  assert.equal(sameStrip({}, { enabled: true }), false);
});
