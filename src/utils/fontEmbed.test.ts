import test from 'node:test';
import assert from 'node:assert/strict';
import { primaryFontFamily, selectFontFaces, extractFontUrls } from './fontEmbed';
import { AVAILABLE_FONTS } from '../data/hermesOfficialTemplates';
import { websiteLinkStyle } from './websiteLinkStyle';
import { categoryTextStyle } from './textAdjustments';

const GOOGLE_CSS = `
/* cyrillic */
@font-face {
  font-family: 'Montserrat';
  font-style: normal;
  font-weight: 400 900;
  src: url(https://fonts.gstatic.com/s/montserrat/cyr.woff2) format('woff2');
  unicode-range: U+0301, U+0400-045F;
}
/* latin-ext */
@font-face {
  font-family: 'Montserrat';
  font-style: normal;
  font-weight: 400 900;
  src: url(https://fonts.gstatic.com/s/montserrat/latin-ext.woff2) format('woff2');
  unicode-range: U+0100-02BA, U+1E00-1E9F;
}
/* latin */
@font-face {
  font-family: 'Montserrat';
  font-style: normal;
  font-weight: 400 900;
  src: url(https://fonts.gstatic.com/s/montserrat/latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+2000-206F;
}
/* latin */
@font-face {
  font-family: 'Inter';
  font-style: normal;
  font-weight: 700;
  src: url(https://fonts.gstatic.com/s/inter/latin.woff2) format('woff2');
  unicode-range: U+0000-00FF;
}
`;

test('reads the first family of a font-family list without quotes', () => {
  assert.equal(primaryFontFamily("'Montserrat', sans-serif"), 'montserrat');
  assert.equal(primaryFontFamily('"Playfair Display", serif'), 'playfair display');
  assert.equal(primaryFontFamily(''), '');
});

test('keeps only the latin faces of the families used by the card', () => {
  const faces = selectFontFaces(GOOGLE_CSS, new Set(['montserrat']));
  assert.equal(faces.length, 2);
  assert.ok(faces[0].includes('latin-ext.woff2'));
  assert.ok(faces[1].includes('montserrat/latin.woff2'));
  assert.ok(faces.every((face) => !face.includes('cyr.woff2') && !face.includes('inter')));
});

test('returns no faces when the card uses no web font', () => {
  assert.deepEqual(selectFontFaces(GOOGLE_CSS, new Set(['arial'])), []);
});

/** A latin face per family, in the shape Google Fonts serves for the index.html link. */
function latinFace(family: string): string {
  const slug = family.toLowerCase().replace(/\s+/g, '');
  return `/* latin */
@font-face {
  font-family: '${family}';
  font-style: normal;
  font-weight: 400 900;
  font-display: swap;
  src: url(https://fonts.gstatic.com/s/${slug}/latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153;
}`;
}

const OFFERED_FAMILIES = AVAILABLE_FONTS.map((font) => primaryFontFamily(font.id));

test('embeds the face of every font offered in the selector when the card uses it', () => {
  const css = OFFERED_FAMILIES.map(latinFace).join('\n');
  for (const font of AVAILABLE_FONTS) {
    const family = primaryFontFamily(font.id);
    const faces = selectFontFaces(css, new Set([family]));
    assert.equal(faces.length, 1, font.id);
    const slug = family.replace(/\s+/g, '');
    assert.deepEqual(extractFontUrls(faces[0]), [`https://fonts.gstatic.com/s/${slug}/latin.woff2`], font.id);
  }
});

test('embeds new families with spaces and digits in the name', () => {
  const css = ['Roboto Slab', 'Source Serif 4', 'Libre Baskerville', 'Bebas Neue', 'Lora'].map(latinFace).join('\n');
  const faces = selectFontFaces(css, new Set(['roboto slab', 'source serif 4', 'bebas neue']));
  assert.deepEqual(
    faces.map((face) => extractFontUrls(face)[0]),
    [
      'https://fonts.gstatic.com/s/robotoslab/latin.woff2',
      'https://fonts.gstatic.com/s/sourceserif4/latin.woff2',
      'https://fonts.gstatic.com/s/bebasneue/latin.woff2',
    ]
  );
});

test('extracts every font file url of a face', () => {
  const [face] = selectFontFaces(GOOGLE_CSS, new Set(['inter']));
  assert.deepEqual(extractFontUrls(face), ['https://fonts.gstatic.com/s/inter/latin.woff2']);
});

test('embeds the link font: the footer link renders its font inline, which the export reads from computed styles', () => {
  const css = OFFERED_FAMILIES.map(latinFace).join('\n');
  for (const font of AVAILABLE_FONTS) {
    const { fontFamily } = websiteLinkStyle({ websiteFontFamily: font.id }).style;
    assert.equal(fontFamily, font.id);
    // Headline in another family: the link family must still be embedded next to it.
    const headline = primaryFontFamily(font.id === AVAILABLE_FONTS[0].id ? AVAILABLE_FONTS[1].id : AVAILABLE_FONTS[0].id);
    const faces = selectFontFaces(css, new Set([headline, primaryFontFamily(fontFamily!)]));
    assert.equal(faces.length, 2, font.id);
    assert.ok(faces.some((face) => face.includes(`font-family: '${primaryFontFamily(font.id)}'`)), font.id);
  }
});

test('embeds the category font: the category renders its own font inline, which the export reads from computed styles', () => {
  const css = OFFERED_FAMILIES.map(latinFace).join('\n');
  const headlineFont = AVAILABLE_FONTS[0].id;
  for (const font of AVAILABLE_FONTS) {
    const { fontFamily } = categoryTextStyle({ fontFamily: headlineFont, categoryWeight: 'bold', categoryFontFamily: font.id });
    assert.equal(fontFamily, font.id);
    const families = new Set([primaryFontFamily(headlineFont), primaryFontFamily(fontFamily!)]);
    const faces = selectFontFaces(css, families);
    assert.equal(faces.length, families.size, font.id);
    assert.ok(faces.some((face) => face.includes(`font-family: '${primaryFontFamily(font.id)}'`)), font.id);
  }
});
