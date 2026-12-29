import test from 'node:test';
import assert from 'node:assert/strict';
import {
  baseCaptionText,
  buildCopyText,
  buildLongCaptionsUpdate,
  captionEditKey,
  chosenLength,
  createRequestSequence,
  currentCaptionText,
  effectiveLength,
  longCaptionNetworks,
  longTextFor,
  mergeLongCaptions,
  readCaptionEdits,
  shouldRequestLong,
  visibleLengthOptions,
} from './captionLengths';

const LONGS = { instagram: { long: 'IG largo' }, facebook: { long: 'FB largo' } };

function posts(captionLengths?: any) {
  return {
    instagram: { caption: 'IG medio' },
    facebook: { caption: 'FB medio' },
    ...(captionLengths === undefined ? {} : { captionLengths }),
  };
}

const BOTH = posts({ instagram: { short: 'IG corto', medium: 'IG medio' }, facebook: { short: 'FB corto', medium: 'FB medio' } });
const ONLY_IG = posts({ instagram: { short: 'IG corto', medium: 'IG medio' } });

// --- Selector visibility and fallback ---

test('an old generation without captionLengths hides the selector and shows the medium caption', () => {
  const old = posts();
  for (const platform of ['instagram', 'facebook'] as const) {
    assert.deepEqual(visibleLengthOptions(old, platform, true), []);
    assert.equal(effectiveLength(old, platform, 'short'), 'medium');
    assert.equal(effectiveLength(old, platform, 'long'), 'medium');
    assert.equal(baseCaptionText(old, platform, effectiveLength(old, platform, 'short'), {}), platform === 'instagram' ? 'IG medio' : 'FB medio');
  }
});

test('a network without lengths falls back to medium while the other keeps its selector', () => {
  assert.deepEqual(visibleLengthOptions(ONLY_IG, 'instagram', true), ['short', 'medium', 'long']);
  assert.deepEqual(visibleLengthOptions(ONLY_IG, 'facebook', true), []);
  assert.equal(effectiveLength(ONLY_IG, 'instagram', 'short'), 'short');
  assert.equal(effectiveLength(ONLY_IG, 'facebook', 'short'), 'medium');
  assert.equal(baseCaptionText(ONLY_IG, 'facebook', effectiveLength(ONLY_IG, 'facebook', 'short'), {}), 'FB medio');
});

test('Largo is offered only when it can be requested or is already stored', () => {
  assert.deepEqual(visibleLengthOptions(BOTH, 'instagram', false), ['short', 'medium']);
  const stored = posts({ instagram: { short: 'c', medium: 'm', long: 'IG largo guardado' } });
  assert.deepEqual(visibleLengthOptions(stored, 'instagram', false), ['short', 'medium', 'long']);
});

test('base text follows the selected length', () => {
  assert.equal(baseCaptionText(BOTH, 'instagram', 'short', {}), 'IG corto');
  assert.equal(baseCaptionText(BOTH, 'instagram', 'medium', {}), 'IG medio');
  assert.equal(baseCaptionText(BOTH, 'facebook', 'long', {}), '');
  assert.equal(baseCaptionText(BOTH, 'facebook', 'long', { facebook: 'FB largo' }), 'FB largo');
});

// --- On-demand long caption ---

test('selecting Largo without a loaded long requests it once, never while loading', () => {
  assert.equal(longTextFor(BOTH, 'instagram', {}), undefined);
  assert.equal(shouldRequestLong('long', longTextFor(BOTH, 'instagram', {}), 'idle'), true);
  assert.equal(shouldRequestLong('long', undefined, 'loading'), false);
  assert.equal(shouldRequestLong('long', undefined, 'error'), true);
  assert.equal(shouldRequestLong('short', undefined, 'idle'), false);
  assert.equal(shouldRequestLong('medium', undefined, 'idle'), false);
  assert.equal(shouldRequestLong('long', 'IG largo', 'idle'), false);
});

test('a loaded long is reused when switching network, without a new request', () => {
  const loaded = { instagram: 'IG largo', facebook: 'FB largo' };
  assert.equal(longTextFor(BOTH, 'facebook', loaded), 'FB largo');
  assert.equal(shouldRequestLong('long', longTextFor(BOTH, 'facebook', loaded), 'idle'), false);
  assert.equal(baseCaptionText(BOTH, 'facebook', 'long', loaded), 'FB largo');
  assert.equal(baseCaptionText(BOTH, 'instagram', 'long', loaded), 'IG largo');
});

test('a long stored in the history item is used when nothing was loaded', () => {
  const stored = posts({ instagram: { short: 'c', medium: 'm', long: 'IG guardado' } });
  assert.equal(longTextFor(stored, 'instagram', {}), 'IG guardado');
  assert.equal(longTextFor(stored, 'instagram', { instagram: 'IG nuevo' }), 'IG nuevo');
});

test('a response that arrives after the posts changed is discarded', () => {
  const sequence = createRequestSequence();
  const token = sequence.token();
  assert.equal(sequence.isCurrent(token), true);
  sequence.invalidate();
  assert.equal(sequence.isCurrent(token), false);
  const next = sequence.token();
  assert.equal(sequence.isCurrent(next), true);
});

// --- Edits and Copiar ---

test('the copied text starts from the selected caption, including its inline edit', () => {
  const key = captionEditKey('instagram', 'short');
  assert.equal(key, 'instagram:short');
  const selected = currentCaptionText(BOTH, 'instagram', 'short', {}, {});
  assert.equal(selected, 'IG corto');
  assert.equal(buildCopyText(selected, undefined, []), 'IG corto');
  const edited = currentCaptionText(BOTH, 'instagram', 'short', {}, { [key]: 'IG corto editado', 'instagram:medium': 'otro' });
  assert.equal(edited, 'IG corto editado');
  assert.equal(buildCopyText(edited, 'Leé más', ['#a', 'b']), 'IG corto editado\n\nLeé más\n\n#a #b');
  const long = currentCaptionText(BOTH, 'facebook', 'long', { facebook: 'FB largo' }, {});
  assert.equal(buildCopyText(long, ' Leé más ', []), 'FB largo\n\nLeé más');
});

test('Copiar does not repeat a CTA or hashtags already in the text', () => {
  assert.equal(buildCopyText('Texto\n\nLeé más', 'Leé más', ['#a']), 'Texto\n\nLeé más\n\n#a');
  assert.equal(buildCopyText('Texto\n\n#a #b', '', ['a', '#b']), 'Texto\n\n#a #b');
});

// --- Saving the long captions into the history entry ---

test('only networks with lengths get their long saved', () => {
  assert.deepEqual(longCaptionNetworks(BOTH), ['instagram', 'facebook']);
  assert.deepEqual(longCaptionNetworks(ONLY_IG), ['instagram']);
  assert.deepEqual(longCaptionNetworks(posts()), []);
});

test('the history update writes only the dotted long field paths', () => {
  assert.deepEqual(buildLongCaptionsUpdate(BOTH, LONGS), {
    'posts.captionLengths.instagram.long': 'IG largo',
    'posts.captionLengths.facebook.long': 'FB largo',
  });
  assert.deepEqual(buildLongCaptionsUpdate(ONLY_IG, LONGS), { 'posts.captionLengths.instagram.long': 'IG largo' });
  assert.deepEqual(buildLongCaptionsUpdate(posts(), LONGS), {});
});

test('the local history item gains the long texts without losing other fields', () => {
  const merged: any = mergeLongCaptions(ONLY_IG, LONGS);
  assert.deepEqual(merged, {
    instagram: { caption: 'IG medio' },
    facebook: { caption: 'FB medio' },
    captionLengths: { instagram: { short: 'IG corto', medium: 'IG medio', long: 'IG largo' } },
  });
  assert.equal('long' in (ONLY_IG.captionLengths as any).instagram, false, 'input is not mutated');
  const old = posts();
  assert.equal(mergeLongCaptions(old, LONGS), old);
});

test('stored caption edits come back per network and length; anything else is ignored', () => {
  const edits = { 'instagram:medium': 'Corregido', 'facebook:short': '', length: 'short' };
  assert.deepEqual(readCaptionEdits(edits), edits);
  assert.deepEqual(readCaptionEdits({ 'instagram:medium': 3, 'linkedin:medium': 'x', length: 'huge' }), {});
  assert.deepEqual(readCaptionEdits(undefined), {});
});

test('a stored long length without its text shows the medium one instead of waiting forever', () => {
  assert.equal(chosenLength({}, undefined, 'idle'), 'medium');
  assert.equal(chosenLength({ length: 'short' }, undefined, 'idle'), 'short');
  assert.equal(chosenLength({ length: 'long' }, undefined, 'idle'), 'medium');
  assert.equal(chosenLength({ length: 'long' }, undefined, 'loading'), 'long');
  assert.equal(chosenLength({ length: 'long' }, undefined, 'error'), 'long');
  assert.equal(chosenLength({ length: 'long' }, 'Texto', 'idle'), 'long');
});

test('an edit taken back shows the generated text again', () => {
  assert.equal(currentCaptionText(posts(), 'instagram', 'medium', {}, { 'instagram:medium': undefined }), 'IG medio');
});
