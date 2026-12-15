/**
 * Optional text adjustments of the headline and the subtitle (line height, letter spacing, uppercase,
 * italic) and an optional font for the category. Every field is optional: with none set the card keeps
 * today's classes and adds no inline style, so saved customizations and the 4 official templates render
 * exactly as before. A set field only overrides its own property; invalid values are ignored.
 *
 * Italic is applied only when the font loads a real italic face for the rendered weight (index.html link,
 * mirrored in AVAILABLE_FONTS[].italicWeights): a synthesized oblique may not be reproduced by the PNG export.
 */
import { AVAILABLE_FONTS } from '../data/hermesOfficialTemplates';
import { effectiveFontWeight, matchFontWeight, type FontOption } from './fonts';

export interface TextAdjustmentFields {
  /** Unitless line height in LINE_HEIGHT_RANGE; unset = 1.18 (`leading-[1.18]`). */
  titleLineHeight?: number;
  /** Letter spacing in em in LETTER_SPACING_RANGE; unset = -0.025em (`tracking-tight`). */
  titleLetterSpacing?: number;
  /** Unset = no transform (as typed). */
  titleUppercase?: boolean;
  /** Unset = upright. Ignored when the font has no italic face for the rendered weight. */
  titleItalic?: boolean;
  /** Unset = 1.375 (`leading-snug`). */
  subtitleLineHeight?: number;
  /** Unset = 0 (normal). */
  subtitleLetterSpacing?: number;
  subtitleUppercase?: boolean;
  /** Unset = italic only with subtitleStyle 'italic' (today); false removes it, true needs a real italic face. */
  subtitleItalic?: boolean;
  /** An AVAILABLE_FONTS id; unset = today's category font (headline font for the badge, monospace otherwise). */
  categoryFontFamily?: string;
}

/** The customization fields the helpers read (all optional so partial objects can be tested). */
export interface TextAdjustmentSource extends TextAdjustmentFields {
  fontFamily?: string;
  secondaryFontFamily?: string;
  titleWeight?: 'normal' | 'semibold' | 'bold' | 'extrabold' | 'black';
  subtitleWeight?: 'normal' | 'semibold' | 'bold';
  subtitleStyle?: 'classic' | 'italic' | 'border-accent' | 'highlight';
  categoryWeight?: 'normal' | 'semibold' | 'bold' | 'extrabold';
}

export const TITLE_TEXT_FIELDS = [
  'titleLineHeight',
  'titleLetterSpacing',
  'titleUppercase',
  'titleItalic',
] as const satisfies readonly (keyof TextAdjustmentFields)[];

export const SUBTITLE_TEXT_FIELDS = [
  'subtitleLineHeight',
  'subtitleLetterSpacing',
  'subtitleUppercase',
  'subtitleItalic',
] as const satisfies readonly (keyof TextAdjustmentFields)[];

export const CATEGORY_TEXT_FIELDS = ['categoryFontFamily'] as const satisfies readonly (keyof TextAdjustmentFields)[];

export const TEXT_ADJUSTMENT_FIELDS = [...TITLE_TEXT_FIELDS, ...SUBTITLE_TEXT_FIELDS, ...CATEGORY_TEXT_FIELDS] as const;

export type TextAdjustmentSection = 'title' | 'subtitle' | 'category';

const SECTION_FIELDS: Record<TextAdjustmentSection, readonly (keyof TextAdjustmentFields)[]> = {
  title: TITLE_TEXT_FIELDS,
  subtitle: SUBTITLE_TEXT_FIELDS,
  category: CATEGORY_TEXT_FIELDS,
};

/** Classes the headline and the subtitle always had; inline styles override them only for set fields. */
export const TITLE_TEXT_CLASS = 'leading-[1.18] tracking-tight';
export const SUBTITLE_TEXT_CLASS = 'leading-snug';

/** Today's values as editor values (Tailwind v4: tracking-tight = -0.025em, leading-snug = 1.375). */
export const TITLE_TEXT_DEFAULTS = { lineHeight: 1.18, letterSpacingEm: -0.025, uppercase: false, italic: false };
export const SUBTITLE_TEXT_DEFAULTS = { lineHeight: 1.375, letterSpacingEm: 0, uppercase: false };

export const LINE_HEIGHT_RANGE = { min: 0.8, max: 2, step: 0.05 };
export const LETTER_SPACING_RANGE = { min: -0.05, max: 0.3, step: 0.01 };

export interface TextAdjustmentInlineStyle {
  lineHeight?: number;
  letterSpacing?: string;
  textTransform?: 'uppercase' | 'none';
  fontStyle?: 'italic' | 'normal';
}

export function validLineHeight(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= LINE_HEIGHT_RANGE.min && value <= LINE_HEIGHT_RANGE.max
    ? value
    : undefined;
}

export function validLetterSpacing(value: unknown): number | undefined {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= LETTER_SPACING_RANGE.min &&
    value <= LETTER_SPACING_RANGE.max
    ? value
    : undefined;
}

function validBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

export function validCategoryFont(fonts: readonly FontOption[], fontFamily: unknown): string | undefined {
  return typeof fontFamily === 'string' && fonts.some((font) => font.id === fontFamily) ? fontFamily : undefined;
}

/** CSS weights the canvas requests for each option (same mapping as HermesCardCanvas). */
export function requestedTitleWeight(c: Pick<TextAdjustmentSource, 'titleWeight'>): number {
  const map = { normal: 400, semibold: 600, bold: 700, extrabold: 800, black: 900 } as const;
  return (c.titleWeight && map[c.titleWeight]) || 800;
}

export function requestedSubtitleWeight(c: Pick<TextAdjustmentSource, 'subtitleWeight'>): number {
  const map = { normal: 400, semibold: 600, bold: 700 } as const;
  return (c.subtitleWeight && map[c.subtitleWeight]) || 400;
}

export function requestedCategoryWeight(c: Pick<TextAdjustmentSource, 'categoryWeight'>): number {
  const map = { normal: 500, semibold: 600, bold: 700, extrabold: 800 } as const;
  return (c.categoryWeight && map[c.categoryWeight]) || 700;
}

/**
 * True when `fontFamily` loads a real italic face for `weight`: the browser matches the italic faces
 * first, and a lighter match would be a faux bold italic. Fonts outside the catalog are unknown: false.
 */
export function italicAvailable(fonts: readonly FontOption[], fontFamily: string | undefined | null, weight: number): boolean {
  const italic = fonts.find((font) => font.id === fontFamily)?.italicWeights ?? [];
  return italic.length > 0 && matchFontWeight(italic, weight) >= weight;
}

function subtitleFont(c: TextAdjustmentSource): string | undefined {
  return c.secondaryFontFamily || c.fontFamily;
}

export function titleItalicAvailable(c: TextAdjustmentSource, fonts: readonly FontOption[] = AVAILABLE_FONTS): boolean {
  return italicAvailable(fonts, c.fontFamily, effectiveFontWeight(fonts, c.fontFamily, requestedTitleWeight(c)));
}

export function subtitleItalicAvailable(c: TextAdjustmentSource, fonts: readonly FontOption[] = AVAILABLE_FONTS): boolean {
  const font = subtitleFont(c);
  return italicAvailable(fonts, font, effectiveFontWeight(fonts, font, requestedSubtitleWeight(c)));
}

function buildStyle(
  lineHeight: unknown,
  letterSpacing: unknown,
  uppercase: unknown,
  italic: unknown,
  italicOk: () => boolean
): TextAdjustmentInlineStyle {
  const style: TextAdjustmentInlineStyle = {};
  const lh = validLineHeight(lineHeight);
  const ls = validLetterSpacing(letterSpacing);
  const upper = validBoolean(uppercase);
  const ital = validBoolean(italic);
  if (lh !== undefined) style.lineHeight = lh;
  if (ls !== undefined) style.letterSpacing = `${Math.round(ls * 1000) / 1000}em`;
  if (upper !== undefined) style.textTransform = upper ? 'uppercase' : 'none';
  if (ital === false) style.fontStyle = 'normal';
  else if (ital === true && italicOk()) style.fontStyle = 'italic';
  return style;
}

/** Inline overrides of the headline on top of TITLE_TEXT_CLASS; empty when no field is set. */
export function titleTextStyle(c: TextAdjustmentSource, fonts: readonly FontOption[] = AVAILABLE_FONTS): TextAdjustmentInlineStyle {
  return buildStyle(c.titleLineHeight, c.titleLetterSpacing, c.titleUppercase, c.titleItalic, () =>
    titleItalicAvailable(c, fonts)
  );
}

/** Inline overrides of the subtitle on top of SUBTITLE_TEXT_CLASS and its subtitleStyle classes. */
export function subtitleTextStyle(c: TextAdjustmentSource, fonts: readonly FontOption[] = AVAILABLE_FONTS): TextAdjustmentInlineStyle {
  return buildStyle(c.subtitleLineHeight, c.subtitleLetterSpacing, c.subtitleUppercase, c.subtitleItalic, () =>
    subtitleItalicAvailable(c, fonts)
  );
}

/** Whether the subtitle renders italic (for the editor toggle). */
export function shownSubtitleItalic(c: TextAdjustmentSource, fonts: readonly FontOption[] = AVAILABLE_FONTS): boolean {
  const fontStyle = subtitleTextStyle(c, fonts).fontStyle;
  return fontStyle ? fontStyle === 'italic' : c.subtitleStyle === 'italic';
}

/**
 * Category font: `fontFamily` only when a valid categoryFontFamily is set (overrides the badge's inherited
 * font and the `font-mono` class of the other styles); the weight is resolved against the font that
 * renders it, so it never asks for a missing face. Unset = today's weight (resolved on the headline font).
 */
export function categoryTextStyle(
  c: TextAdjustmentSource,
  fonts: readonly FontOption[] = AVAILABLE_FONTS
): { fontFamily?: string; fontWeight: number } {
  const fontFamily = validCategoryFont(fonts, c.categoryFontFamily);
  const fontWeight = effectiveFontWeight(fonts, fontFamily ?? c.fontFamily, requestedCategoryWeight(c));
  return fontFamily ? { fontFamily, fontWeight } : { fontWeight };
}

/** Stable key of a style, for the auto-fit dependencies (re-measure when the rendered text changes). */
export function textStyleKey(style: TextAdjustmentInlineStyle): string {
  return [style.lineHeight ?? '', style.letterSpacing ?? '', style.textTransform ?? '', style.fontStyle ?? ''].join('|');
}

/**
 * Copy with one field set; `undefined` removes the key instead of storing it (Firestore rejects
 * undefined values, and a cleared field leaves the customization as it was).
 */
export function withTextAdjustmentField<T extends TextAdjustmentFields, K extends keyof TextAdjustmentFields>(
  customization: T,
  key: K,
  value: TextAdjustmentFields[K]
): T {
  const next = { ...customization };
  if (value === undefined) delete next[key];
  else next[key] = value as T[K];
  return next;
}

/** Copy without the fields of one "Más opciones" section ("Restablecer"). */
export function withoutTextAdjustmentFields<T extends TextAdjustmentFields>(customization: T, section: TextAdjustmentSection): T {
  const next = { ...customization };
  for (const key of SECTION_FIELDS[section]) delete next[key];
  return next;
}

export function hasTextAdjustmentFields(customization: TextAdjustmentFields, section: TextAdjustmentSection): boolean {
  return SECTION_FIELDS[section].some((key) => customization[key] !== undefined);
}
