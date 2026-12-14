import test from 'node:test';
import assert from 'node:assert/strict';
import {
  websiteLinkStyle,
  withWebsiteLinkField,
  withoutWebsiteLinkFields,
  WEBSITE_LINK_CLASS,
  WEBSITE_LINK_DEFAULTS,
  WEBSITE_LINK_FIELDS,
  WEBSITE_SIZE_RANGE,
} from './websiteLinkStyle';
import { AVAILABLE_FONTS, HERMES_OFFICIAL_TEMPLATES } from '../data/hermesOfficialTemplates';

test('with no link field set the link keeps today\'s classes and adds no inline override', () => {
  // Today: <span className="font-mono text-[9.5px] tracking-wide uppercase"> inside a "text-white/90 font-medium" row.
  assert.equal(WEBSITE_LINK_CLASS, 'font-mono text-[9.5px] tracking-wide uppercase');
  assert.deepEqual(websiteLinkStyle({}), { className: WEBSITE_LINK_CLASS, style: {} });
  assert.deepEqual(WEBSITE_LINK_DEFAULTS, { sizePx: 9.5, weight: 500, uppercase: true, color: '#ffffff' });
});

test('the 4 official templates render the link exactly as today', () => {
  for (const template of HERMES_OFFICIAL_TEMPLATES) {
    for (const field of WEBSITE_LINK_FIELDS) assert.equal(field in template.defaultCustomization, false);
    assert.deepEqual(websiteLinkStyle(template.defaultCustomization), { className: WEBSITE_LINK_CLASS, style: {} });
  }
});

test('each field overrides only its own property', () => {
  assert.deepEqual(websiteLinkStyle({ websiteFontFamily: "'Lora', serif" }).style, { fontFamily: "'Lora', serif" });
  assert.deepEqual(websiteLinkStyle({ websiteSize: 12 }).style, { fontSize: '12px' });
  assert.deepEqual(websiteLinkStyle({ websiteSize: 7.5 }).style, { fontSize: '7.5px' });
  assert.deepEqual(websiteLinkStyle({ websiteWeight: 700 }).style, { fontWeight: 700 });
  assert.deepEqual(websiteLinkStyle({ websiteUppercase: false }).style, { textTransform: 'none' });
  assert.deepEqual(websiteLinkStyle({ websiteUppercase: true }).style, {});
  assert.deepEqual(websiteLinkStyle({ websiteColor: '#ff0000' }).style, { color: '#ff0000' });
  assert.deepEqual(websiteLinkStyle({ websiteColor: '#abc' }).style, { color: '#abc' });
  for (const style of [websiteLinkStyle({ websiteSize: 12 }), websiteLinkStyle({ websiteColor: '#ff0000' })]) {
    assert.equal(style.className, WEBSITE_LINK_CLASS);
  }
});

test('all fields together', () => {
  assert.deepEqual(
    websiteLinkStyle({
      websiteFontFamily: "'Inter', sans-serif",
      websiteSize: 11,
      websiteWeight: 600,
      websiteUppercase: false,
      websiteColor: '#123456',
    }).style,
    { fontFamily: "'Inter', sans-serif", fontSize: '11px', fontWeight: 600, textTransform: 'none', color: '#123456' }
  );
});

test('invalid values fall back to today\'s look', () => {
  const invalid = [
    { websiteFontFamily: "'Comic Sans', cursive" },
    { websiteFontFamily: '' },
    { websiteSize: 6.5 },
    { websiteSize: 16.5 },
    { websiteSize: Number.NaN },
    { websiteSize: '12' as unknown as number },
    { websiteWeight: 450 },
    { websiteWeight: 1000 },
    { websiteWeight: '700' as unknown as number },
    { websiteUppercase: 'no' as unknown as boolean },
    { websiteColor: 'red' },
    { websiteColor: '#12345' },
    { websiteColor: '' },
  ];
  for (const fields of invalid) {
    assert.deepEqual(websiteLinkStyle(fields), { className: WEBSITE_LINK_CLASS, style: {} }, JSON.stringify(fields));
  }
  assert.deepEqual(WEBSITE_SIZE_RANGE, { min: 7, max: 16, step: 0.5 });
  assert.deepEqual(websiteLinkStyle({ websiteSize: 7 }).style, { fontSize: '7px' });
  assert.deepEqual(websiteLinkStyle({ websiteSize: 16 }).style, { fontSize: '16px' });
});

test('the weight is pinned to a real face so single-weight fonts are never faux bold', () => {
  assert.deepEqual(websiteLinkStyle({ websiteFontFamily: "'Anton', sans-serif", websiteWeight: 700 }).style, {
    fontFamily: "'Anton', sans-serif",
    fontWeight: 400,
  });
  assert.deepEqual(websiteLinkStyle({ websiteFontFamily: "'Bebas Neue', sans-serif", websiteWeight: 900 }).style, {
    fontFamily: "'Bebas Neue', sans-serif",
    fontWeight: 400,
  });
  assert.equal(websiteLinkStyle({ websiteFontFamily: "'Libre Baskerville', serif", websiteWeight: 800 }).style.fontWeight, 700);
  assert.equal(websiteLinkStyle({ websiteFontFamily: "'Merriweather', serif", websiteWeight: 500 }).style.fontWeight, 400);
  // The default monospace stack (system fonts, no catalog entry) keeps the chosen weight.
  assert.equal(websiteLinkStyle({ websiteWeight: 300 }).style.fontWeight, 300);
  // An invalid font falls back to the monospace stack, so the weight is kept as chosen.
  assert.equal(websiteLinkStyle({ websiteFontFamily: 'nope', websiteWeight: 800 }).style.fontWeight, 800);
});

test('every catalog font is accepted as link font', () => {
  for (const font of AVAILABLE_FONTS) {
    assert.equal(websiteLinkStyle({ websiteFontFamily: font.id }).style.fontFamily, font.id);
  }
});

test('setting a field to undefined removes the key so the saved customization stays as before', () => {
  const base = { primaryColor: '#000000', websiteSize: 12, websiteColor: '#ff0000' };
  const cleared = withWebsiteLinkField(base, 'websiteSize', undefined);
  assert.deepEqual(cleared, { primaryColor: '#000000', websiteColor: '#ff0000' });
  assert.equal('websiteSize' in cleared, false);
  assert.deepEqual(withWebsiteLinkField(base, 'websiteWeight', 700), { ...base, websiteWeight: 700 });
  assert.deepEqual(base, { primaryColor: '#000000', websiteSize: 12, websiteColor: '#ff0000' });
});

test('reset removes the five link fields and keeps everything else', () => {
  const custom = {
    primaryColor: '#000000',
    websiteFontFamily: "'Lora', serif",
    websiteSize: 12,
    websiteWeight: 700,
    websiteUppercase: false,
    websiteColor: '#ff0000',
  };
  const reset = withoutWebsiteLinkFields(custom);
  assert.deepEqual(reset, { primaryColor: '#000000' });
  assert.deepEqual(websiteLinkStyle(reset), { className: WEBSITE_LINK_CLASS, style: {} });
  assert.deepEqual([...WEBSITE_LINK_FIELDS], [
    'websiteFontFamily',
    'websiteSize',
    'websiteWeight',
    'websiteUppercase',
    'websiteColor',
  ]);
});
