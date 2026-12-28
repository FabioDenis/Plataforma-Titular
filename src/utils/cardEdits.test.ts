import test from 'node:test';
import assert from 'node:assert/strict';
import { HERMES_OFFICIAL_TEMPLATES } from '../data/hermesOfficialTemplates';
import { cardEditsUpdate, readCardEdits } from './cardEdits';

const design = HERMES_OFFICIAL_TEMPLATES[1].defaultCustomization;

test('a publication nobody edited has no edits', () => {
  assert.deepEqual(readCardEdits(undefined), {});
  assert.deepEqual(readCardEdits('x'), {});
});

test('stored edits come back as they were, also an emptied text and a strip turned off', () => {
  const edits = {
    headline: 'Título [[corregido]]',
    subtitle: '',
    category: 'CIUDAD',
    format: 'instagram-story' as const,
    showStrip: false,
    templateId: HERMES_OFFICIAL_TEMPLATES[1].id,
    customization: { ...design, primaryColor: '#123456' },
  };
  assert.deepEqual(readCardEdits(edits), edits);
});

test('invalid values are ignored, and a design without an option does not get it back from the template', () => {
  assert.deepEqual(readCardEdits({ headline: 3, format: 'poster', showStrip: 'no', templateId: 'x', customization: design }), {});
  assert.deepEqual(readCardEdits({ templateId: HERMES_OFFICIAL_TEMPLATES[1].id, customization: [] }), {});
  const { showLogo, ...withoutLogoOption } = design;
  assert.deepEqual(readCardEdits({ templateId: HERMES_OFFICIAL_TEMPLATES[1].id, customization: withoutLogoOption }).customization, withoutLogoOption);
});

test('only the changed fields are written, without undefined values', () => {
  assert.deepEqual(cardEditsUpdate({ headline: 'A' }), { 'cardEdits.headline': 'A' });
  assert.deepEqual(cardEditsUpdate({ customization: { ...design, tagColor: undefined } }), { 'cardEdits.customization': { ...design } });
});
