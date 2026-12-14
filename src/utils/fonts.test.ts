import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AVAILABLE_FONTS, HERMES_OFFICIAL_TEMPLATES } from '../data/hermesOfficialTemplates';
import { FONT_CATEGORIES, groupFontsByCategory, savedFontOutsideList, googleFontsFamilies } from './fonts';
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
  const groups = groupFontsByCategory([{ id: "'Lora', serif", label: 'Lora', category: 'serif' }]);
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
