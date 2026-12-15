import test from 'node:test';
import assert from 'node:assert/strict';
import {
  HIGHLIGHT_DEFAULTS,
  HIGHLIGHT_FIELDS,
  HIGHLIGHT_STYLES,
  hasHighlightFields,
  hasHighlights,
  highlightKey,
  highlightRange,
  highlightSpanStyle,
  parseHighlights,
  resolvedHighlight,
  selectionHighlightState,
  stripHighlightMarkers,
  toggleHighlight,
  unhighlightRange,
  withHighlightField,
  withoutHighlightFields,
} from './highlight';
import { HERMES_OFFICIAL_TEMPLATES } from '../data/hermesOfficialTemplates';

const plain = (text: string) => ({ text, highlighted: false });
const marked = (text: string) => ({ text, highlighted: true });

// ---------------------------------------------------------------- parser

test('text without markers is one plain segment (AI headlines render as today)', () => {
  assert.deepEqual(parseHighlights('El presidente habló hoy'), [plain('El presidente habló hoy')]);
  assert.deepEqual(parseHighlights(''), []);
  assert.equal(hasHighlights('El presidente habló hoy'), false);
  assert.equal(stripHighlightMarkers('El presidente habló hoy'), 'El presidente habló hoy');
});

test('[[...]] marks highlighted words and the markers are never part of the text', () => {
  assert.deepEqual(parseHighlights('El [[presidente habló]] hoy'), [
    plain('El '),
    marked('presidente habló'),
    plain(' hoy'),
  ]);
  assert.deepEqual(parseHighlights('[[Urgente]]: corte de luz'), [marked('Urgente'), plain(': corte de luz')]);
  assert.equal(stripHighlightMarkers('El [[presidente habló]] hoy [[ya]]'), 'El presidente habló hoy ya');
  assert.equal(hasHighlights('El [[presidente]] habló'), true);
});

test('adjacent highlights merge into one segment', () => {
  assert.deepEqual(parseHighlights('[[a]][[b]] c'), [marked('ab'), plain(' c')]);
});

test('unbalanced or nested brackets render literally and never crash', () => {
  assert.deepEqual(parseHighlights('a [[b'), [plain('a [[b')]);
  assert.deepEqual(parseHighlights('a ]] b'), [plain('a ]] b')]);
  assert.deepEqual(parseHighlights('a [b] c'), [plain('a [b] c')]);
  assert.deepEqual(parseHighlights('[[a [[b]] c]]'), [plain('[[a '), marked('b'), plain(' c]]')]);
  assert.equal(stripHighlightMarkers('a [[b'), 'a [[b');
  assert.equal(hasHighlights('a [[b'), false);
  // Extra closing brackets stay inside the highlight (round-trips a highlighted "]").
  assert.deepEqual(parseHighlights('[[x]]]'), [marked('x]')]);
  // An empty marker shows nothing.
  assert.deepEqual(parseHighlights('a[[]]b'), [plain('ab')]);
  assert.equal(stripHighlightMarkers('[[]]'), '');
});

// ---------------------------------------------------------------- highlight / remove

test('Resaltar wraps the selection expanded to whole words and selects the highlighted words', () => {
  const raw = 'El presidente habló hoy';
  // "esid" inside "presidente"
  const r = highlightRange(raw, 5, 9);
  assert.equal(r.text, 'El [[presidente]] habló hoy');
  assert.equal(r.changed, true);
  assert.equal(r.text.slice(r.selectionStart, r.selectionEnd), 'presidente');

  // Spaces around the selection are not highlighted; several words become one marker.
  const multi = highlightRange(raw, 2, 16); // " presidente ha"
  assert.equal(multi.text, 'El [[presidente habló]] hoy');
  assert.equal(multi.text.slice(multi.selectionStart, multi.selectionEnd), 'presidente habló');
});

test('word boundaries understand accents and inner apostrophes/hyphens', () => {
  assert.equal(highlightRange('Llueve en Córdoba hoy', 12, 13).text, 'Llueve en [[Córdoba]] hoy');
  assert.equal(highlightRange('El ex-presidente', 7, 9).text, 'El [[ex-presidente]]');
});

test('selection positions are mapped through the markers already in the text', () => {
  const raw = 'El [[presidente]] habló hoy';
  const start = raw.indexOf('habló');
  const r = highlightRange(raw, start, start + 'habló'.length);
  assert.equal(r.text, 'El [[presidente]] [[habló]] hoy');
  assert.equal(r.text.slice(r.selectionStart, r.selectionEnd), 'habló');
});

test('overlapping or touching highlights merge', () => {
  const raw = 'El [[presidente]] habló hoy';
  // "dente]] hab" — overlaps the existing highlight
  const start = raw.indexOf('dente');
  const r = highlightRange(raw, start, raw.indexOf('habló') + 3);
  assert.equal(r.text, 'El [[presidente habló]] hoy');
  assert.equal(stripHighlightMarkers(r.text), 'El presidente habló hoy');
});

test('empty, whitespace-only or out-of-range selections change nothing', () => {
  const raw = 'El presidente habló';
  for (const [s, e] of [
    [3, 3],
    [2, 3],
    [-5, -1],
  ]) {
    const r = highlightRange(raw, s, e);
    assert.equal(r.text, raw);
    assert.equal(r.changed, false);
  }
  // Reversed and overflowing ranges are clamped instead of crashing.
  assert.equal(highlightRange(raw, 99, 14).text, 'El presidente [[habló]]');
  // Already fully highlighted: no change.
  assert.equal(highlightRange('El [[presidente]]', 6, 10).changed, false);
});

test('Quitar resaltado removes every highlight the selection touches, whole', () => {
  const raw = 'El [[presidente habló]] hoy [[ya]]';
  const inside = raw.indexOf('habló');
  const r = unhighlightRange(raw, inside, inside + 2);
  assert.equal(r.text, 'El presidente habló hoy [[ya]]');
  assert.equal(r.changed, true);
  assert.equal(r.text.slice(r.selectionStart, r.selectionEnd), 'ha');

  const all = unhighlightRange(raw, 0, raw.length);
  assert.equal(all.text, 'El presidente habló hoy ya');

  const none = unhighlightRange(raw, 0, 2); // "El"
  assert.equal(none.text, raw);
  assert.equal(none.changed, false);
});

test('toggle adds when nothing is highlighted and removes when the selection touches a highlight', () => {
  const added = toggleHighlight('Hoy llueve', 4, 10);
  assert.equal(added.text, 'Hoy [[llueve]]');
  const removed = toggleHighlight(added.text, added.selectionStart, added.selectionEnd);
  assert.equal(removed.text, 'Hoy llueve');
});

test('selection state enables the editor buttons', () => {
  const raw = 'El [[presidente]] habló';
  assert.deepEqual(selectionHighlightState(raw, 3, 3), { canHighlight: false, canRemove: false });
  assert.deepEqual(selectionHighlightState(raw, 0, 2), { canHighlight: true, canRemove: false });
  const p = raw.indexOf('presi');
  assert.deepEqual(selectionHighlightState(raw, p, p + 5), { canHighlight: false, canRemove: true });
  assert.deepEqual(selectionHighlightState(raw, 0, raw.length), { canHighlight: true, canRemove: true });
  assert.deepEqual(selectionHighlightState(raw, 2, 3), { canHighlight: false, canRemove: false });
});

test('ambiguous literal brackets make highlighting a no-op instead of corrupting the text', () => {
  // Highlighting "b" right after a literal "[" would serialize to "a[[[b]]", read back as highlighted "[b".
  const r = highlightRange('a[ b', 3, 4);
  assert.equal(r.text, 'a[ [[b]]');
  const tricky = highlightRange('a[b', 2, 3);
  assert.equal(stripHighlightMarkers(tricky.text), 'a[b');
});

// ---------------------------------------------------------------- style fields

test('style defaults: color style with the primary color; official templates have no highlight fields', () => {
  assert.deepEqual(HIGHLIGHT_STYLES, ['color', 'marker', 'underline']);
  assert.deepEqual(HIGHLIGHT_FIELDS, ['highlightStyle', 'highlightColor']);
  assert.equal(HIGHLIGHT_DEFAULTS.style, 'color');
  assert.deepEqual(resolvedHighlight({ primaryColor: '#dc2626' }), { style: 'color', color: '#dc2626' });
  assert.deepEqual(resolvedHighlight({}), { style: 'color', color: HIGHLIGHT_DEFAULTS.color });
  assert.deepEqual(highlightSpanStyle({ primaryColor: '#dc2626' }), { color: '#dc2626' });
  for (const template of HERMES_OFFICIAL_TEMPLATES) {
    for (const field of HIGHLIGHT_FIELDS) assert.equal(field in template.defaultCustomization, false, template.id);
  }
});

test('invalid fields are ignored', () => {
  assert.deepEqual(
    resolvedHighlight({ primaryColor: '#dc2626', highlightStyle: 'neon' as never, highlightColor: 'red' }),
    { style: 'color', color: '#dc2626' }
  );
  assert.deepEqual(resolvedHighlight({ primaryColor: '#dc2626', highlightColor: '#0f0' }), { style: 'color', color: '#0f0' });
});

test('marker and underline styles wrap across lines (box-decoration-break: clone)', () => {
  const marker = highlightSpanStyle({ primaryColor: '#111111', highlightStyle: 'marker', highlightColor: '#facc15' });
  assert.equal(marker.backgroundColor, '#facc15');
  assert.equal(marker.boxDecorationBreak, 'clone');
  assert.equal(marker.WebkitBoxDecorationBreak, 'clone');
  assert.equal('color' in marker, false);

  const underline = highlightSpanStyle({ primaryColor: '#111111', highlightStyle: 'underline' });
  assert.equal(underline.backgroundImage, 'linear-gradient(#111111, #111111)');
  assert.equal(underline.backgroundRepeat, 'no-repeat');
  assert.equal(underline.boxDecorationBreak, 'clone');
  assert.equal('color' in underline, false);
});

test('highlightKey changes with the style fields (re-measure the fit)', () => {
  assert.equal(highlightKey({ primaryColor: '#111111' }), highlightKey({ primaryColor: '#111111' }));
  assert.notEqual(highlightKey({ primaryColor: '#111111' }), highlightKey({ primaryColor: '#111111', highlightStyle: 'marker' }));
});

test('editing the fields never stores undefined; Restablecer removes them', () => {
  const base = { primaryColor: '#111111', highlightStyle: 'marker' as const, highlightColor: '#facc15' };
  const cleared = withHighlightField(base, 'highlightColor', undefined);
  assert.equal('highlightColor' in cleared, false);
  assert.equal(base.highlightColor, '#facc15');
  assert.equal(withHighlightField(base, 'highlightStyle', 'underline').highlightStyle, 'underline');
  assert.equal(hasHighlightFields(base), true);
  const reset = withoutHighlightFields(base);
  assert.deepEqual(reset, { primaryColor: '#111111' });
  assert.equal(hasHighlightFields(reset), false);
});
