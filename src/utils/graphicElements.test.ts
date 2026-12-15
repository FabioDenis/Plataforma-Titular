import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCENT_BAR_RANGE,
  FRAME_RANGE,
  GRAPHIC_DEFAULTS,
  GRAPHIC_ELEMENT_FIELDS,
  TAG_MAX_LENGTH,
  TAG_PRESETS,
  accentBarProps,
  dividerLineProps,
  frameProps,
  graphicElementsKey,
  hasGraphicFields,
  normalizeTagText,
  resolvedGraphicElements,
  tagProps,
  tagTextColor,
  withGraphicField,
  withoutGraphicFields,
} from './graphicElements';
import { HERMES_OFFICIAL_TEMPLATES } from '../data/hermesOfficialTemplates';

const base = HERMES_OFFICIAL_TEMPLATES[0].defaultCustomization;

/** The divider exactly as HermesCardCanvas rendered it before the graphic elements existed. */
function todaysLine(c: typeof base, align: 'left' | 'center' | 'right') {
  if (!c.showDividerLine) return null;
  return {
    position: 'above-title',
    className: `transition-all rounded-none ${align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''}`,
    style: {
      height: `${c.dividerLineThickness ?? 3}px`,
      width: '48px',
      backgroundColor: c.lineColor || c.primaryColor || '#2563eb',
      borderRadius: 0,
    },
  };
}

// ---------------------------------------------------------------- defaults (S7)

test('official templates: unset fields give today\'s divider in every alignment and no extra elements', () => {
  for (const template of HERMES_OFFICIAL_TEMPLATES) {
    const c = template.defaultCustomization;
    for (const key of GRAPHIC_ELEMENT_FIELDS) assert.equal(key in c, false, `${template.id} must not set ${key}`);
    for (const align of ['left', 'center', 'right'] as const) {
      assert.deepEqual(dividerLineProps(c, align), todaysLine(c, align), template.id);
    }
    assert.equal(accentBarProps(c, 'left', 24), null);
    assert.equal(frameProps(c), null);
    assert.equal(tagProps(c), null);
    assert.equal(hasGraphicFields(c), false);
  }
});

test('the minimal template keeps its divider hidden and the others keep thickness and color', () => {
  const byId = Object.fromEntries(HERMES_OFFICIAL_TEMPLATES.map((t) => [t.id, t.defaultCustomization]));
  assert.equal(dividerLineProps(byId['hermes-minimal'], 'left'), null);
  assert.deepEqual(dividerLineProps(byId['hermes-editorial'], 'left')?.style, {
    height: '3px',
    width: '48px',
    backgroundColor: '#2563eb',
    borderRadius: 0,
  });
  assert.equal(dividerLineProps(byId['hermes-breaking'], 'left')?.style.height, '4px');
  assert.equal(dividerLineProps(byId['hermes-magazine'], 'left')?.style.backgroundColor, '#d97706');
});

test('the divider keeps today\'s fallbacks: thickness 3, line color, then primary color', () => {
  const c = { ...base, dividerLineThickness: undefined as unknown as number, lineColor: undefined };
  assert.deepEqual(dividerLineProps(c, 'left')?.style, {
    height: '3px',
    width: '48px',
    backgroundColor: base.primaryColor,
    borderRadius: 0,
  });
});

// ---------------------------------------------------------------- line (S2)

test('line style double draws two lines of the thickness with a gap of the same size', () => {
  const line = dividerLineProps({ ...base, dividerLineThickness: 2, dividerLineStyle: 'double' }, 'left');
  assert.deepEqual(line?.style, {
    height: '6px',
    width: '48px',
    borderTop: '2px solid #2563eb',
    borderBottom: '2px solid #2563eb',
    borderRadius: 0,
  });
  assert.equal(line?.position, 'above-title');
});

test('line style dotted uses a dotted border of the thickness', () => {
  assert.deepEqual(dividerLineProps({ ...base, dividerLineStyle: 'dotted' }, 'left')?.style, {
    height: '3px',
    width: '48px',
    borderTop: '3px dotted #2563eb',
    borderRadius: 0,
  });
});

test('line length and position override only themselves', () => {
  const medium = dividerLineProps({ ...base, dividerLineLength: 'medium' }, 'center');
  assert.deepEqual(medium, { ...todaysLine(base, 'center'), style: { ...todaysLine(base, 'center')!.style, width: '40%' } });
  const full = dividerLineProps({ ...base, dividerLineLength: 'full' }, 'right');
  assert.equal(full?.style.width, '100%');
  const below = dividerLineProps({ ...base, dividerLinePosition: 'below-title' }, 'left');
  assert.deepEqual(below, { ...todaysLine(base, 'left'), position: 'below-title' });
  assert.equal(dividerLineProps({ ...base, dividerLinePosition: 'above-footer' }, 'left')?.position, 'above-footer');
});

test('the line fields never show a hidden divider', () => {
  const c = { ...base, showDividerLine: false, dividerLineStyle: 'double' as const, dividerLineLength: 'full' as const };
  assert.equal(dividerLineProps(c, 'left'), null);
});

test('invalid line values are ignored (today\'s line)', () => {
  const c = {
    ...base,
    dividerLineStyle: 'wavy',
    dividerLineLength: 42,
    dividerLinePosition: 'top',
  } as unknown as typeof base;
  assert.deepEqual(dividerLineProps(c, 'left'), todaysLine(base, 'left'));
});

// ---------------------------------------------------------------- accent bar (S3)

test('accent bar: off by default, on with the default width and the primary color, centered in the panel gutter', () => {
  assert.equal(accentBarProps({ ...base, showAccentBar: false }, 'left', 24), null);
  assert.deepEqual(accentBarProps({ ...base, showAccentBar: true }, 'left', 24), {
    side: 'left',
    style: { position: 'absolute', top: 0, bottom: 0, width: '4px', left: '-14px', backgroundColor: '#2563eb' },
  });
});

test('accent bar goes to the right of right-aligned text and to the left otherwise', () => {
  const c = { ...base, showAccentBar: true, accentBarWidth: 6, accentBarColor: '#ff0000' };
  assert.deepEqual(accentBarProps(c, 'right', 20), {
    side: 'right',
    style: { position: 'absolute', top: 0, bottom: 0, width: '6px', right: '-13px', backgroundColor: '#ff0000' },
  });
  assert.equal(accentBarProps(c, 'center', 20)?.side, 'left');
});

test('accent bar ignores invalid width and color', () => {
  for (const accentBarWidth of [0, 1, 13, Number.NaN, '6']) {
    const bar = accentBarProps({ ...base, showAccentBar: true, accentBarWidth, accentBarColor: 'red' } as never, 'left', 24);
    assert.equal(bar?.style.width, `${GRAPHIC_DEFAULTS.accentBarWidth}px`);
    assert.equal(bar?.style.backgroundColor, base.primaryColor);
  }
  assert.equal(accentBarProps({ ...base, showAccentBar: 'yes' } as never, 'left', 24), null);
  assert.equal(ACCENT_BAR_RANGE.min, 2);
  assert.equal(ACCENT_BAR_RANGE.max, 12);
});

// ---------------------------------------------------------------- frame (S4)

test('frame: off by default; on it insets the card content by its width and draws a border overlay', () => {
  assert.equal(frameProps({ ...base, showFrame: false, frameWidth: 10 }), null);
  assert.deepEqual(frameProps({ ...base, showFrame: true }), {
    width: GRAPHIC_DEFAULTS.frameWidth,
    rootStyle: { padding: `${GRAPHIC_DEFAULTS.frameWidth}px` },
    overlayStyle: { border: `${GRAPHIC_DEFAULTS.frameWidth}px solid #2563eb` },
  });
  assert.deepEqual(frameProps({ ...base, showFrame: true, frameWidth: 12, frameColor: '#fff' }), {
    width: 12,
    rootStyle: { padding: '12px' },
    overlayStyle: { border: '12px solid #fff' },
  });
});

test('frame ignores invalid width and color', () => {
  const frame = frameProps({ ...base, showFrame: true, frameWidth: FRAME_RANGE.max + 1, frameColor: '#12' });
  assert.equal(frame?.width, GRAPHIC_DEFAULTS.frameWidth);
  assert.equal(frame?.overlayStyle.border, `${GRAPHIC_DEFAULTS.frameWidth}px solid ${base.primaryColor}`);
});

// ---------------------------------------------------------------- tag (S5)

test('tag: off by default; on it shows the suggested text in the primary color', () => {
  assert.equal(tagProps({ ...base, tagText: 'EXCLUSIVO' }), null);
  assert.deepEqual(tagProps({ ...base, showTag: true }), {
    text: 'ÚLTIMO MOMENTO',
    style: { backgroundColor: '#2563eb', color: '#ffffff' },
  });
  assert.deepEqual(TAG_PRESETS, ['ÚLTIMO MOMENTO', 'EXCLUSIVO', 'EN VIVO']);
});

test('tag text is trimmed and limited; empty text shows no tag', () => {
  assert.equal(tagProps({ ...base, showTag: true, tagText: '  EN VIVO  ' })?.text, 'EN VIVO');
  const long = 'A'.repeat(TAG_MAX_LENGTH + 10);
  assert.equal(tagProps({ ...base, showTag: true, tagText: long })?.text.length, TAG_MAX_LENGTH);
  assert.equal(normalizeTagText('ÚLTIMO MOMENTO EXCLUSIVO HOY'), 'ÚLTIMO MOMENTO EXCLUSIVO');
  assert.equal(tagProps({ ...base, showTag: true, tagText: '' }), null);
  assert.equal(tagProps({ ...base, showTag: true, tagText: '   ' }), null);
  assert.equal(tagProps({ ...base, showTag: true, tagText: 7 } as never)?.text, 'ÚLTIMO MOMENTO');
});

test('tag color overrides only itself, invalid colors are ignored and light colors get dark text', () => {
  assert.deepEqual(tagProps({ ...base, showTag: true, tagColor: '#dc2626' })?.style, {
    backgroundColor: '#dc2626',
    color: '#ffffff',
  });
  assert.equal(tagProps({ ...base, showTag: true, tagColor: 'blue' })?.style.backgroundColor, base.primaryColor);
  assert.equal(tagTextColor('#facc15'), '#0f172a');
  assert.equal(tagTextColor('#ffffff'), '#0f172a');
  assert.equal(tagTextColor('#fff'), '#0f172a');
  assert.equal(tagTextColor('#0f172a'), '#ffffff');
  assert.equal(tagTextColor('not-a-color'), '#ffffff');
});

// ---------------------------------------------------------------- independence

test('each element field overrides only its own element', () => {
  const withBar = { ...base, showAccentBar: true };
  assert.deepEqual(dividerLineProps(withBar, 'left'), todaysLine(base, 'left'));
  assert.equal(frameProps(withBar), null);
  assert.equal(tagProps(withBar), null);
  const withTag = { ...base, showTag: true, tagColor: '#000000' };
  assert.deepEqual(dividerLineProps(withTag, 'left'), todaysLine(base, 'left'));
  assert.equal(accentBarProps(withTag, 'left', 24), null);
  assert.equal(frameProps(withTag), null);
});

test('resolved values feed the editor with the defaults for unset or invalid fields', () => {
  assert.deepEqual(resolvedGraphicElements(base), {
    lineStyle: 'solid',
    lineLength: 'short',
    linePosition: 'above-title',
    accentBarWidth: GRAPHIC_DEFAULTS.accentBarWidth,
    accentBarColor: '#2563eb',
    frameWidth: GRAPHIC_DEFAULTS.frameWidth,
    frameColor: '#2563eb',
    tagText: 'ÚLTIMO MOMENTO',
    tagColor: '#2563eb',
  });
  assert.equal(resolvedGraphicElements({ ...base, tagText: '' }).tagText, '');
});

test('the fit key changes with the elements that move or resize the text and is stable otherwise', () => {
  assert.equal(graphicElementsKey(base), graphicElementsKey({ ...base }));
  assert.notEqual(graphicElementsKey(base), graphicElementsKey({ ...base, showFrame: true }));
  assert.notEqual(
    graphicElementsKey({ ...base, showFrame: true, frameWidth: 4 }),
    graphicElementsKey({ ...base, showFrame: true, frameWidth: 8 })
  );
  assert.notEqual(graphicElementsKey(base), graphicElementsKey({ ...base, showTag: true }));
  assert.notEqual(graphicElementsKey(base), graphicElementsKey({ ...base, dividerLinePosition: 'below-title' }));
  assert.notEqual(graphicElementsKey(base), graphicElementsKey({ ...base, showAccentBar: true }));
});

// ---------------------------------------------------------------- editing helpers

test('setting a field to undefined removes the key; reset removes only the given keys', () => {
  const on = withGraphicField(base, 'showTag', true);
  assert.equal(on.showTag, true);
  const off = withGraphicField(on, 'showTag', undefined);
  assert.equal('showTag' in off, false);
  assert.deepEqual(off, base);

  const full = { ...base, showFrame: true, frameWidth: 10, frameColor: '#ffffff', showTag: true, tagText: 'X' };
  assert.equal(hasGraphicFields(full), true);
  assert.equal(hasGraphicFields(full, ['showAccentBar', 'accentBarWidth']), false);
  const noFrame = withoutGraphicFields(full, ['showFrame', 'frameWidth', 'frameColor']);
  assert.deepEqual(noFrame, { ...base, showTag: true, tagText: 'X' });
  assert.deepEqual(withoutGraphicFields(full), base);
  for (const value of Object.values(withoutGraphicFields(full))) assert.notEqual(value, undefined);
});
