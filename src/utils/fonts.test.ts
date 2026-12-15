import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AVAILABLE_FONTS, FONT_WEIGHT_OPTIONS, HERMES_OFFICIAL_TEMPLATES } from '../data/hermesOfficialTemplates';
import {
  FONT_CATEGORIES,
  groupFontsByCategory,
  savedFontOutsideList,
  googleFontsFamilies,
  googleFontsWeights,
  googleFontsItalicWeights,
  matchFontWeight,
  effectiveFontWeight,
  pickAvailableWeight,
  rememberSavedFont,
} from './fonts';
import { primaryFontFamily } from './fontEmbed';

const indexHtml = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('index.html requests every offered font family from Google Fonts', () => {
  const loaded = new Set(googleFontsFamilies(indexHtml).map((family) => family.toLowerCase()));
  const missing = AVAILABLE_FONTS.map((font) => primaryFontFamily(font.id)).filter((family) => !loaded.has(family));
  assert.deepEqual(missing, []);
});

test('reads the family names of a Google Fonts css2 link', () => {
  const html =
    '<link href="https://fonts.googleapis.com/css2?family=Roboto+Slab:wght@400..900&amp;family=Anton&family=Source+Serif+4:wght@400..900&display=swap" rel="stylesheet">';
  assert.deepEqual(googleFontsFamilies(html), ['Roboto Slab', 'Anton', 'Source Serif 4']);
});

test('keeps the six original font ids and categories unchanged', () => {
  const original = [
    ["'Montserrat', sans-serif", 'sans'],
    ["'Inter', sans-serif", 'sans'],
    ["'Poppins', sans-serif", 'sans'],
    ["'Merriweather', serif", 'serif'],
    ["'Playfair Display', serif", 'serif'],
    ["'Roboto Slab', serif", 'serif'],
  ];
  for (const [id, category] of original) {
    const font = AVAILABLE_FONTS.find((f) => f.id === id);
    assert.ok(font, `missing ${id}`);
    assert.equal(font.category, category);
  }
});

test('offers the already-loaded families and the new editorial serifs with valid categories', () => {
  const expected: Record<string, string> = {
    anton: 'display',
    'bebas neue': 'display',
    oswald: 'display',
    archivo: 'sans',
    raleway: 'sans',
    lato: 'sans',
    roboto: 'sans',
    'dm sans': 'sans',
    manrope: 'sans',
    'instrument sans': 'sans',
    lora: 'serif',
    'libre baskerville': 'serif',
    'source serif 4': 'serif',
  };
  const byFamily = new Map(AVAILABLE_FONTS.map((f) => [primaryFontFamily(f.id), f]));
  for (const [family, category] of Object.entries(expected)) {
    assert.equal(byFamily.get(family)?.category, category, family);
  }
  const valid = new Set(FONT_CATEGORIES.map((c) => c.id));
  assert.ok(AVAILABLE_FONTS.every((f) => valid.has(f.category)));
  assert.equal(new Set(AVAILABLE_FONTS.map((f) => f.id)).size, AVAILABLE_FONTS.length);
  assert.equal(byFamily.size, AVAILABLE_FONTS.length);
});

test('font ids keep the quoted family plus generic fallback format', () => {
  for (const font of AVAILABLE_FONTS) {
    const fallback = font.category === 'serif' ? 'serif' : 'sans-serif';
    assert.match(font.id, new RegExp(`^'[^']+', ${fallback}$`), font.id);
  }
});

test('groups fonts in Sans / Serif / Display order, keeping list order inside each group', () => {
  const groups = groupFontsByCategory(AVAILABLE_FONTS);
  assert.deepEqual(
    groups.map((g) => g.label),
    ['Sans', 'Serif', 'Display']
  );
  assert.deepEqual(
    groups.flatMap((g) => g.fonts.map((f) => f.id)).sort(),
    AVAILABLE_FONTS.map((f) => f.id).sort()
  );
  const sans = groups[0].fonts.map((f) => f.id);
  assert.deepEqual(sans.slice(0, 3), ["'Montserrat', sans-serif", "'Inter', sans-serif", "'Poppins', sans-serif"]);
});

test('omits empty groups', () => {
  const groups = groupFontsByCategory([{ id: "'Lora', serif", label: 'Lora', category: 'serif', weights: [400] }]);
  assert.deepEqual(
    groups.map((g) => g.category),
    ['serif']
  );
});

test('a saved font id outside the list is kept as its own option; listed or empty ids are not', () => {
  assert.equal(savedFontOutsideList(AVAILABLE_FONTS, 'Montserrat, sans-serif'), 'Montserrat, sans-serif');
  assert.equal(savedFontOutsideList(AVAILABLE_FONTS, "'Comic Neue', cursive"), "'Comic Neue', cursive");
  assert.equal(savedFontOutsideList(AVAILABLE_FONTS, "'Roboto Slab', serif"), null);
  assert.equal(savedFontOutsideList(AVAILABLE_FONTS, ''), null);
  assert.equal(savedFontOutsideList(AVAILABLE_FONTS, undefined), null);
});

test('official templates keep their default fonts, all offered in the selector', () => {
  assert.deepEqual(
    HERMES_OFFICIAL_TEMPLATES.map((t) => t.defaultCustomization.fontFamily),
    ["'Montserrat', sans-serif", "'Montserrat', sans-serif", "'Inter', sans-serif", "'Merriweather', serif"]
  );
  for (const t of HERMES_OFFICIAL_TEMPLATES) {
    assert.equal(savedFontOutsideList(AVAILABLE_FONTS, t.defaultCustomization.fontFamily), null);
  }
});

test('reads the upright weights each Google Fonts family loads', () => {
  const html =
    '<link href="https://fonts.googleapis.com/css2?family=Anton&amp;family=Lato:ital,wght@0,300;0,700;1,400&family=Oswald:wght@400..700&family=DM+Sans:ital,opsz,wght@0,9..40,100..300;1,9..40,100..1000&display=swap" rel="stylesheet">';
  assert.deepEqual(
    Object.fromEntries(googleFontsWeights(html)),
    { anton: [400], lato: [300, 700], oswald: [400, 500, 600, 700], 'dm sans': [100, 200, 300] }
  );
});

test('every offered font declares exactly the weights index.html loads for its family', () => {
  const loaded = googleFontsWeights(indexHtml);
  for (const font of AVAILABLE_FONTS) {
    assert.deepEqual([...font.weights], loaded.get(primaryFontFamily(font.id)), font.id);
  }
});

test('reads the italic weights each Google Fonts family loads', () => {
  const html =
    '<link href="https://fonts.googleapis.com/css2?family=Anton&amp;family=Lato:ital,wght@0,300;0,700;1,400&family=Oswald:wght@400..700&family=DM+Sans:ital,opsz,wght@0,9..40,100..300;1,9..40,100..1000&family=Archivo:ital,wght@0,400..900;1,400..600&family=Foo:ital@0;1&display=swap" rel="stylesheet">';
  assert.deepEqual(Object.fromEntries(googleFontsItalicWeights(html)), {
    anton: [],
    lato: [400],
    oswald: [],
    'dm sans': [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000],
    archivo: [400, 500, 600],
    foo: [400],
  });
});

test('every offered font declares exactly the italic weights index.html loads for its family', () => {
  const loaded = googleFontsItalicWeights(indexHtml);
  for (const font of AVAILABLE_FONTS) {
    assert.deepEqual([...(font.italicWeights ?? [])], loaded.get(primaryFontFamily(font.id)), font.id);
  }
  // Today's link: italic faces only for these families.
  const withItalic = AVAILABLE_FONTS.filter((f) => (f.italicWeights ?? []).length > 0).map((f) => primaryFontFamily(f.id));
  assert.deepEqual(withItalic.sort(), [
    'archivo',
    'dm sans',
    'instrument sans',
    'inter',
    'lato',
    'merriweather',
    'montserrat',
    'playfair display',
    'poppins',
    'roboto',
  ]);
});

test('display fonts with a single face only offer 400', () => {
  const weightsOf = (family: string) => AVAILABLE_FONTS.find((f) => primaryFontFamily(f.id) === family)?.weights;
  assert.deepEqual(weightsOf('anton'), [400]);
  assert.deepEqual(weightsOf('bebas neue'), [400]);
  assert.deepEqual(weightsOf('libre baskerville'), [400, 700]);
});

test('matches a weight to an available face like the browser does', () => {
  assert.equal(matchFontWeight([400, 700], 700), 700); // exact
  assert.equal(matchFontWeight([300, 400, 700, 900], 800), 900); // between, above 500: heavier first
  assert.equal(matchFontWeight([400, 700], 600), 700);
  assert.equal(matchFontWeight([300, 400, 700, 900], 500), 400); // between, 400-500: lighter after 500
  assert.equal(matchFontWeight([400, 500, 600, 700], 900), 700); // above max
  assert.equal(matchFontWeight([400], 800), 400);
  assert.equal(matchFontWeight([400, 700], 300), 400); // below min
  assert.equal(matchFontWeight([], 800), 800);
});

test('effective weight never asks the browser for a heavier face than the font has', () => {
  const lora = "'Lora', serif";
  const anton = "'Anton', sans-serif";
  const merriweather = "'Merriweather', serif";
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, lora, 600), 600); // exact
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, lora, 900), 700); // above max
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, anton, 800), 400);
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, anton, 700), 400);
  // Between faces with a heavier match: the browser already renders the real heavier face, value kept.
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, merriweather, 800), 800);
  // Below min: the browser renders the lightest real face, value kept.
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, lora, 300), 300);
  // Unknown or saved custom ids keep the requested weight.
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, "'Comic Neue', cursive", 900), 900);
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, 'Montserrat, sans-serif', 900), 900);
  assert.equal(effectiveFontWeight(AVAILABLE_FONTS, undefined, 700), 700);
});

test('official templates render headline, subtitle and category with today\'s weights', () => {
  const css = (options: { id: string; cssWeight: string }[], id: string) => Number(options.find((o) => o.id === id)?.cssWeight);
  const subtitle: Record<string, number> = { normal: 400, semibold: 600, bold: 700 };
  const category: Record<string, number> = { normal: 500, semibold: 600, bold: 700, extrabold: 800 };
  for (const t of HERMES_OFFICIAL_TEMPLATES) {
    const c = t.defaultCustomization;
    const title = css(FONT_WEIGHT_OPTIONS, c.titleWeight);
    assert.equal(effectiveFontWeight(AVAILABLE_FONTS, c.fontFamily, title), title, `${t.id} title`);
    const sub = subtitle[c.subtitleWeight];
    assert.equal(effectiveFontWeight(AVAILABLE_FONTS, c.secondaryFontFamily || c.fontFamily, sub), sub, `${t.id} subtitle`);
    const cat = category[c.categoryWeight];
    assert.equal(effectiveFontWeight(AVAILABLE_FONTS, c.fontFamily, cat), cat, `${t.id} category`);
    const font = AVAILABLE_FONTS.find((f) => f.id === c.fontFamily);
    assert.ok(font?.weights.includes(title), `${t.id} title weight is a real face`);
    assert.equal(pickAvailableWeight(FONT_WEIGHT_OPTIONS, font.weights, c.titleWeight), c.titleWeight, `${t.id} selector`);
  }
});

test('picks the nearest weight option the font has when switching fonts', () => {
  const weightsOf = (id: string) => AVAILABLE_FONTS.find((f) => f.id === id)!.weights;
  assert.equal(pickAvailableWeight(FONT_WEIGHT_OPTIONS, weightsOf("'Anton', sans-serif"), 'extrabold'), 'normal');
  assert.equal(pickAvailableWeight(FONT_WEIGHT_OPTIONS, weightsOf("'Lora', serif"), 'black'), 'bold');
  assert.equal(pickAvailableWeight(FONT_WEIGHT_OPTIONS, weightsOf("'Libre Baskerville', serif"), 'semibold'), 'bold');
  assert.equal(pickAvailableWeight(FONT_WEIGHT_OPTIONS, weightsOf("'Merriweather', serif"), 'extrabold'), 'black');
  assert.equal(pickAvailableWeight(FONT_WEIGHT_OPTIONS, weightsOf("'Oswald', sans-serif"), 'black'), 'bold');
  assert.equal(pickAvailableWeight(FONT_WEIGHT_OPTIONS, weightsOf("'Montserrat', sans-serif"), 'extrabold'), 'extrabold');
  // Unknown font (no weight list): the current option is kept.
  assert.equal(pickAvailableWeight(FONT_WEIGHT_OPTIONS, undefined, 'black'), 'black');
});

test('remembers the saved out-of-list font for the session', () => {
  const saved = "'Comic Neue', cursive";
  assert.equal(rememberSavedFont(AVAILABLE_FONTS, null, saved), saved);
  // Picking a listed font keeps the remembered one.
  assert.equal(rememberSavedFont(AVAILABLE_FONTS, saved, "'Lora', serif"), saved);
  // Loading another out-of-list font replaces it.
  assert.equal(rememberSavedFont(AVAILABLE_FONTS, saved, 'Montserrat, sans-serif'), 'Montserrat, sans-serif');
  assert.equal(rememberSavedFont(AVAILABLE_FONTS, null, "'Lora', serif"), null);
  assert.equal(rememberSavedFont(AVAILABLE_FONTS, saved, ''), saved);
});
