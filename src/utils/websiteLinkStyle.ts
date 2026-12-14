/**
 * Typography of the outlet link (websiteText) in the card footer. Every field is optional: with none
 * set the link renders exactly as before (the classes below, inheriting `text-white/90 font-medium`
 * from the footer row), so only valid fields add an inline override on top of those classes.
 */
import { AVAILABLE_FONTS } from '../data/hermesOfficialTemplates';
import { effectiveFontWeight, type FontOption } from './fonts';

export interface WebsiteLinkFields {
  /** An AVAILABLE_FONTS id; unset = the monospace stack of Tailwind's `font-mono`. */
  websiteFontFamily?: string;
  /** Font size in px at the card's layout size (the export scales it like the rest of the card). */
  websiteSize?: number;
  /** One of WEBSITE_LINK_WEIGHTS; rendered at a weight the font has a real face for. */
  websiteWeight?: number;
  /** Unset = true (uppercase, as before). */
  websiteUppercase?: boolean;
  /** Hex color; unset = white at 90% opacity, inherited from the footer row. */
  websiteColor?: string;
}

export const WEBSITE_LINK_FIELDS = [
  'websiteFontFamily',
  'websiteSize',
  'websiteWeight',
  'websiteUppercase',
  'websiteColor',
] as const satisfies readonly (keyof WebsiteLinkFields)[];

/** Classes the link always had; inline styles override them only for the fields that are set. */
export const WEBSITE_LINK_CLASS = 'font-mono text-[9.5px] tracking-wide uppercase';

/** Today's look as editor values: 9.5px, medium (500, from `font-medium`), uppercase, white (shown at 90%). */
export const WEBSITE_LINK_DEFAULTS = { sizePx: 9.5, weight: 500, uppercase: true, color: '#ffffff' };

export const WEBSITE_SIZE_RANGE = { min: 7, max: 16, step: 0.5 };

export const WEBSITE_LINK_WEIGHTS: readonly number[] = [300, 400, 500, 600, 700, 800, 900];

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export interface WebsiteLinkInlineStyle {
  fontFamily?: string;
  fontSize?: string;
  fontWeight?: number;
  textTransform?: 'none';
  color?: string;
}

export function validWebsiteFont(fonts: readonly FontOption[], fontFamily: unknown): string | undefined {
  return typeof fontFamily === 'string' && fonts.some((font) => font.id === fontFamily) ? fontFamily : undefined;
}

export function validWebsiteSize(size: unknown): number | undefined {
  return typeof size === 'number' && Number.isFinite(size) && size >= WEBSITE_SIZE_RANGE.min && size <= WEBSITE_SIZE_RANGE.max
    ? size
    : undefined;
}

export function validWebsiteWeight(weight: unknown): number | undefined {
  return typeof weight === 'number' && WEBSITE_LINK_WEIGHTS.includes(weight) ? weight : undefined;
}

export function validWebsiteColor(color: unknown): string | undefined {
  return typeof color === 'string' && HEX_COLOR.test(color) ? color : undefined;
}

/** Class and inline overrides of the footer link; invalid values are ignored (today's look). */
export function websiteLinkStyle(
  customization: WebsiteLinkFields,
  fonts: readonly FontOption[] = AVAILABLE_FONTS
): { className: string; style: WebsiteLinkInlineStyle } {
  const style: WebsiteLinkInlineStyle = {};
  const fontFamily = validWebsiteFont(fonts, customization.websiteFontFamily);
  const size = validWebsiteSize(customization.websiteSize);
  const weight = validWebsiteWeight(customization.websiteWeight);
  const color = validWebsiteColor(customization.websiteColor);
  if (fontFamily) style.fontFamily = fontFamily;
  if (size !== undefined) style.fontSize = `${size}px`;
  if (weight !== undefined) style.fontWeight = effectiveFontWeight(fonts, fontFamily, weight);
  if (customization.websiteUppercase === false) style.textTransform = 'none';
  if (color) style.color = color;
  return { className: WEBSITE_LINK_CLASS, style };
}

/**
 * Copy with one link field set; `undefined` removes the key instead of storing it, so a cleared field
 * leaves the saved customization exactly as it was before (Firestore also rejects undefined values).
 */
export function withWebsiteLinkField<T extends WebsiteLinkFields, K extends keyof WebsiteLinkFields>(
  customization: T,
  key: K,
  value: WebsiteLinkFields[K]
): T {
  const next = { ...customization };
  if (value === undefined) delete next[key];
  else next[key] = value as T[K];
  return next;
}

/** Copy without any link field: the link goes back to today's look. */
export function withoutWebsiteLinkFields<T extends WebsiteLinkFields>(customization: T): T {
  const next = { ...customization };
  for (const key of WEBSITE_LINK_FIELDS) delete next[key];
  return next;
}
