import test from 'node:test';
import assert from 'node:assert/strict';
import {
  titleTextStyle,
  subtitleTextStyle,
  categoryTextStyle,
  textStyleKey,
  italicAvailable,
  titleItalicAvailable,
  subtitleItalicAvailable,
  shownSubtitleItalic,
  requestedTitleWeight,
  requestedSubtitleWeight,
  requestedCategoryWeight,
  withTextAdjustmentField,
  withoutTextAdjustmentFields,
  TITLE_TEXT_CLASS,
  SUBTITLE_TEXT_CLASS,
  TITLE_TEXT_FIELDS,
  SUBTITLE_TEXT_FIELDS,
  CATEGORY_TEXT_FIELDS,
  TEXT_ADJUSTMENT_FIELDS,
  TITLE_TEXT_DEFAULTS,
  SUBTITLE_TEXT_DEFAULTS,
  LINE_HEIGHT_RANGE,
  LETTER_SPACING_RANGE,
} from './textAdjustments';
import { AVAILABLE_FONTS, FONT_WEIGHT_OPTIONS, HERMES_OFFICIAL_TEMPLATES } from '../data/hermesOfficialTemplates';
import { effectiveFontWeight } from './fonts';

const MONTSERRAT = "'Montserrat', sans-serif"; // italic 400..900
const ROBOTO_SLAB = "'Roboto Slab', serif"; // no italic face loaded
const LATO = "'Lato', sans-serif"; // italic only 400

test('today\'s classes and values are kept as the defaults', () => {
  // Headline: <h2 className="leading-[1.18] tracking-tight ..."> (tracking-tight = -0.025em), no transform, upright.
  assert.equal(TITLE_TEXT_CLASS, 'leading-[1.18] tracking-tight');
  assert.deepEqual(TITLE_TEXT_DEFAULTS, { lineHeight: 1.18, letterSpacingEm: -0.025, uppercase: false, italic: false });
  // Subtitle: <p className="leading-snug ..."> (1.375), no tracking, no transform; italic only via subtitleStyle 'italic'.
  assert.equal(SUBTITLE_TEXT_CLASS, 'leading-snug');
  assert.deepEqual(SUBTITLE_TEXT_DEFAULTS, { lineHeight: 1.375, letterSpacingEm: 0, uppercase: false });
  assert.deepEqual(LINE_HEIGHT_RANGE, { min: 0.8, max: 2, step: 0.05 });
  assert.deepEqual(LETTER_SPACING_RANGE, { min: -0.05, max: 0.3, step: 0.01 });
});

test('unset fields add no inline style (the 4 official templates render as today)', () => {
  assert.deepEqual(titleTextStyle({ fontFamily: MONTSERRAT }), {});
  assert.deepEqual(subtitleTextStyle({ fontFamily: MONTSERRAT }), {});
  for (const template of HERMES_OFFICIAL_TEMPLATES) {
    const c = template.defaultCustomization;
    for (const field of TEXT_ADJUSTMENT_FIELDS) assert.equal(field in c, false, `${template.id} ${field}`);
    assert.deepEqual(titleTextStyle(c), {}, template.id);
    assert.deepEqual(subtitleTextStyle(c), {}, template.id);
    // Category: no font override and today's weight (effective weight of the headline font).
    const cat = categoryTextStyle(c);
    assert.equal('fontFamily' in cat, false, template.id);
    assert.equal(cat.fontWeight, effectiveFontWeight(AVAILABLE_FONTS, c.fontFamily, requestedCategoryWeight(c)), template.id);
  }
});

test('each headline field overrides only its own property', () => {
  const base = { fontFamily: MONTSERRAT, titleWeight: 'extrabold' as const };
  assert.deepEqual(titleTextStyle({ ...base, titleLineHeight: 1.4 }), { lineHeight: 1.4 });
  assert.deepEqual(titleTextStyle({ ...base, titleLetterSpacing: 0.1 }), { letterSpacing: '0.1em' });
  assert.deepEqual(titleTextStyle({ ...base, titleLetterSpacing: -0.05 }), { letterSpacing: '-0.05em' });
  assert.deepEqual(titleTextStyle({ ...base, titleLetterSpacing: 0 }), { letterSpacing: '0em' });
  assert.deepEqual(titleTextStyle({ ...base, titleUppercase: true }), { textTransform: 'uppercase' });
  assert.deepEqual(titleTextStyle({ ...base, titleUppercase: false }), { textTransform: 'none' });
  assert.deepEqual(titleTextStyle({ ...base, titleItalic: true }), { fontStyle: 'italic' });
  assert.deepEqual(titleTextStyle({ ...base, titleItalic: false }), { fontStyle: 'normal' });
  assert.deepEqual(
    titleTextStyle({ ...base, titleLineHeight: 0.8, titleLetterSpacing: 0.3, titleUppercase: true, titleItalic: true }),
    { lineHeight: 0.8, letterSpacing: '0.3em', textTransform: 'uppercase', fontStyle: 'italic' }
  );
  // Subtitle fields never touch the headline and vice versa.
  assert.deepEqual(titleTextStyle({ ...base, subtitleLineHeight: 1.6, subtitleUppercase: true }), {});
  assert.deepEqual(subtitleTextStyle({ ...base, titleLineHeight: 1.6, titleUppercase: true }), {});
});

test('each subtitle field overrides only its own property', () => {
  const base = { fontFamily: ROBOTO_SLAB, secondaryFontFamily: MONTSERRAT, subtitleWeight: 'normal' as const };
  assert.deepEqual(subtitleTextStyle({ ...base, subtitleLineHeight: 2 }), { lineHeight: 2 });
  assert.deepEqual(subtitleTextStyle({ ...base, subtitleLetterSpacing: 0.05 }), { letterSpacing: '0.05em' });
  assert.deepEqual(subtitleTextStyle({ ...base, subtitleUppercase: true }), { textTransform: 'uppercase' });
  assert.deepEqual(subtitleTextStyle({ ...base, subtitleItalic: true }), { fontStyle: 'italic' });
  // "Cursiva Elegante" can be turned off explicitly.
  assert.deepEqual(subtitleTextStyle({ ...base, subtitleStyle: 'italic', subtitleItalic: false }), { fontStyle: 'normal' });
});

test('invalid values are ignored', () => {
  const invalid = [
    { titleLineHeight: 0.75 },
    { titleLineHeight: 2.05 },
    { titleLineHeight: Number.NaN },
    { titleLineHeight: '1.2' as unknown as number },
    { titleLetterSpacing: -0.06 },
    { titleLetterSpacing: 0.31 },
    { titleLetterSpacing: Number.POSITIVE_INFINITY },
    { titleUppercase: 'yes' as unknown as boolean },
    { titleItalic: 1 as unknown as boolean },
  ];
  for (const fields of invalid) {
    assert.deepEqual(titleTextStyle({ fontFamily: MONTSERRAT, ...fields }), {}, JSON.stringify(fields));
  }
  const invalidSubtitle = [
    { subtitleLineHeight: 0 },
    { subtitleLetterSpacing: 1 },
    { subtitleUppercase: null as unknown as boolean },
    { subtitleItalic: 'true' as unknown as boolean },
  ];
  for (const fields of invalidSubtitle) {
    assert.deepEqual(subtitleTextStyle({ fontFamily: MONTSERRAT, ...fields }), {}, JSON.stringify(fields));
  }
  for (const categoryFontFamily of ["'Comic Sans', cursive", '', 42 as unknown as string]) {
    const c = { fontFamily: MONTSERRAT, categoryWeight: 'extrabold' as const, categoryFontFamily };
    assert.deepEqual(categoryTextStyle(c), { fontWeight: 800 }, String(categoryFontFamily));
  }
});

test('italic is never applied to a font without a loaded italic face for the rendered weight', () => {
  // Roboto Slab loads no italic: ignored (no faux oblique).
  assert.deepEqual(titleTextStyle({ fontFamily: ROBOTO_SLAB, titleItalic: true }), {});
  assert.deepEqual(subtitleTextStyle({ fontFamily: MONTSERRAT, secondaryFontFamily: ROBOTO_SLAB, subtitleItalic: true }), {});
  // Lato loads italic only at 400: fine for a regular subtitle, not for a bold headline (faux bold italic).
  assert.deepEqual(subtitleTextStyle({ fontFamily: LATO, subtitleWeight: 'normal', subtitleItalic: true }), { fontStyle: 'italic' });
  assert.deepEqual(subtitleTextStyle({ fontFamily: LATO, subtitleWeight: 'bold', subtitleItalic: true }), {});
  assert.deepEqual(titleTextStyle({ fontFamily: LATO, titleWeight: 'black', titleItalic: true }), {});
  // Fonts outside the catalog: availability unknown, so no italic.
  assert.deepEqual(titleTextStyle({ fontFamily: "'Comic Neue', cursive", titleItalic: true }), {});
  // Turning italic off is always allowed.
  assert.deepEqual(titleTextStyle({ fontFamily: ROBOTO_SLAB, titleItalic: false }), { fontStyle: 'normal' });
});

test('italic availability follows the loaded italic faces', () => {
  assert.equal(italicAvailable(AVAILABLE_FONTS, MONTSERRAT, 900), true);
  assert.equal(italicAvailable(AVAILABLE_FONTS, ROBOTO_SLAB, 400), false);
  assert.equal(italicAvailable(AVAILABLE_FONTS, LATO, 400), true);
  assert.equal(italicAvailable(AVAILABLE_FONTS, LATO, 300), true); // real heavier face (400 italic)
  assert.equal(italicAvailable(AVAILABLE_FONTS, LATO, 700), false);
  assert.equal(italicAvailable(AVAILABLE_FONTS, "'Merriweather', serif", 800), false);
  assert.equal(italicAvailable(AVAILABLE_FONTS, undefined, 400), false);
  assert.equal(titleItalicAvailable({ fontFamily: MONTSERRAT, titleWeight: 'black' }), true);
  assert.equal(titleItalicAvailable({ fontFamily: LATO, titleWeight: 'normal' }), true);
  assert.equal(titleItalicAvailable({ fontFamily: LATO, titleWeight: 'bold' }), false);
  assert.equal(subtitleItalicAvailable({ fontFamily: ROBOTO_SLAB, secondaryFontFamily: LATO, subtitleWeight: 'normal' }), true);
  assert.equal(subtitleItalicAvailable({ fontFamily: LATO, secondaryFontFamily: ROBOTO_SLAB, subtitleWeight: 'normal' }), false);
  // No secondary font: the subtitle uses the headline font.
  assert.equal(subtitleItalicAvailable({ fontFamily: MONTSERRAT, secondaryFontFamily: '', subtitleWeight: 'bold' }), true);
});

test('the subtitle italic toggle shows what the card renders', () => {
  assert.equal(shownSubtitleItalic({ fontFamily: ROBOTO_SLAB, subtitleStyle: 'italic' }), true); // today's style, untouched
  assert.equal(shownSubtitleItalic({ fontFamily: MONTSERRAT, subtitleStyle: 'classic' }), false);
  assert.equal(shownSubtitleItalic({ fontFamily: MONTSERRAT, subtitleStyle: 'italic', subtitleItalic: false }), false);
  assert.equal(shownSubtitleItalic({ fontFamily: MONTSERRAT, subtitleStyle: 'classic', subtitleItalic: true }), true);
  assert.equal(shownSubtitleItalic({ fontFamily: ROBOTO_SLAB, subtitleStyle: 'classic', subtitleItalic: true }), false);
});

test('requested weights match the canvas and the weight selector', () => {
  for (const opt of FONT_WEIGHT_OPTIONS) {
    assert.equal(requestedTitleWeight({ titleWeight: opt.id as never }), Number(opt.cssWeight));
  }
  assert.equal(requestedTitleWeight({}), 800);
  assert.deepEqual(
    (['normal', 'semibold', 'bold'] as const).map((w) => requestedSubtitleWeight({ subtitleWeight: w })),
    [400, 600, 700]
  );
  assert.equal(requestedSubtitleWeight({}), 400);
  assert.deepEqual(
    (['normal', 'semibold', 'bold', 'extrabold'] as const).map((w) => requestedCategoryWeight({ categoryWeight: w })),
    [500, 600, 700, 800]
  );
  assert.equal(requestedCategoryWeight({}), 700);
});

test('the category font overrides only the family and its weight never asks for a missing face', () => {
  const base = { fontFamily: MONTSERRAT, categoryWeight: 'extrabold' as const };
  assert.deepEqual(categoryTextStyle(base), { fontWeight: 800 });
  assert.deepEqual(categoryTextStyle({ ...base, categoryFontFamily: "'Lora', serif" }), { fontFamily: "'Lora', serif", fontWeight: 700 });
  assert.deepEqual(categoryTextStyle({ ...base, categoryFontFamily: "'Anton', sans-serif" }), {
    fontFamily: "'Anton', sans-serif",
    fontWeight: 400,
  });
  assert.deepEqual(categoryTextStyle({ ...base, categoryFontFamily: ROBOTO_SLAB }), { fontFamily: ROBOTO_SLAB, fontWeight: 800 });
  // Unset: today's weight, resolved against the headline font.
  assert.deepEqual(categoryTextStyle({ fontFamily: "'Anton', sans-serif", categoryWeight: 'bold' }), { fontWeight: 400 });
  for (const font of AVAILABLE_FONTS) {
    assert.equal(categoryTextStyle({ ...base, categoryFontFamily: font.id }).fontFamily, font.id);
  }
});

test('the fit key changes with every style that changes the text size, so the auto-fit re-measures', () => {
  const base = { fontFamily: MONTSERRAT };
  const keys = [
    textStyleKey(titleTextStyle(base)),
    textStyleKey(titleTextStyle({ ...base, titleLineHeight: 1.4 })),
    textStyleKey(titleTextStyle({ ...base, titleLetterSpacing: 0.1 })),
    textStyleKey(titleTextStyle({ ...base, titleUppercase: true })),
    textStyleKey(titleTextStyle({ ...base, titleItalic: true })),
  ];
  assert.equal(new Set(keys).size, keys.length);
  assert.equal(textStyleKey(titleTextStyle(base)), textStyleKey(titleTextStyle({ ...base })));
});

test('setting a field to undefined removes the key (Firestore rejects undefined)', () => {
  const base = { primaryColor: '#000000', titleLineHeight: 1.4, subtitleUppercase: true };
  const cleared = withTextAdjustmentField(base, 'titleLineHeight', undefined);
  assert.deepEqual(cleared, { primaryColor: '#000000', subtitleUppercase: true });
  assert.equal('titleLineHeight' in cleared, false);
  assert.deepEqual(withTextAdjustmentField(base, 'titleItalic', true), { ...base, titleItalic: true });
  assert.deepEqual(base, { primaryColor: '#000000', titleLineHeight: 1.4, subtitleUppercase: true });
});

test('reset removes only the fields of its section', () => {
  const custom = {
    primaryColor: '#000000',
    titleLineHeight: 1.4,
    titleLetterSpacing: 0.1,
    titleUppercase: true,
    titleItalic: true,
    subtitleLineHeight: 1.6,
    subtitleLetterSpacing: 0.02,
    subtitleUppercase: true,
    subtitleItalic: false,
    categoryFontFamily: "'Lora', serif",
  };
  const title = withoutTextAdjustmentFields(custom, 'title');
  assert.deepEqual(Object.keys(title).sort(), ['categoryFontFamily', 'primaryColor', ...SUBTITLE_TEXT_FIELDS].sort());
  const subtitle = withoutTextAdjustmentFields(custom, 'subtitle');
  assert.deepEqual(Object.keys(subtitle).sort(), ['categoryFontFamily', 'primaryColor', ...TITLE_TEXT_FIELDS].sort());
  const category = withoutTextAdjustmentFields(custom, 'category');
  assert.deepEqual(Object.keys(category).sort(), ['primaryColor', ...TITLE_TEXT_FIELDS, ...SUBTITLE_TEXT_FIELDS].sort());
  assert.deepEqual([...CATEGORY_TEXT_FIELDS], ['categoryFontFamily']);
  assert.deepEqual([...TEXT_ADJUSTMENT_FIELDS], [...TITLE_TEXT_FIELDS, ...SUBTITLE_TEXT_FIELDS, ...CATEGORY_TEXT_FIELDS]);
  assert.deepEqual([...TITLE_TEXT_FIELDS], ['titleLineHeight', 'titleLetterSpacing', 'titleUppercase', 'titleItalic']);
  assert.deepEqual([...SUBTITLE_TEXT_FIELDS], ['subtitleLineHeight', 'subtitleLetterSpacing', 'subtitleUppercase', 'subtitleItalic']);
});

test("Inter loads real italic faces, so 'Noticia breve' renders a real italic subtitle", () => {
  for (const weight of [300, 400, 500, 600, 700, 800, 900]) {
    assert.equal(italicAvailable(AVAILABLE_FONTS, "'Inter', sans-serif", weight), true, String(weight));
  }
});
