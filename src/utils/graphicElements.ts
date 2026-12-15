/**
 * Optional graphic elements of the card: line style/length/position, a vertical accent bar beside the
 * text block, a frame around the card and a highlighted tag (badge). Every field is optional and off by
 * default: with none set the divider renders exactly as before (same class and inline style) and no
 * accent bar, frame or tag element is rendered. Invalid stored values are ignored (defaults).
 *
 * Everything is plain CSS on real elements (no pseudo-elements), so the PNG export, which renders the
 * cloned DOM with its computed styles, draws the same as the preview.
 */

export type DividerLineStyle = 'solid' | 'double' | 'dotted';
export type DividerLineLength = 'short' | 'medium' | 'full';
export type DividerLinePosition = 'above-title' | 'below-title' | 'above-footer';
export type TextAlign = 'left' | 'center' | 'right';

export interface GraphicElementFields {
  dividerLineStyle?: DividerLineStyle;
  dividerLineLength?: DividerLineLength;
  dividerLinePosition?: DividerLinePosition;
  showAccentBar?: boolean;
  accentBarWidth?: number;
  accentBarColor?: string;
  showFrame?: boolean;
  frameWidth?: number;
  frameColor?: string;
  showTag?: boolean;
  tagText?: string;
  tagColor?: string;
}

export interface GraphicElementSource extends GraphicElementFields {
  primaryColor?: string;
  lineColor?: string;
  showDividerLine?: boolean;
  dividerLineThickness?: number;
}

export const GRAPHIC_ELEMENT_FIELDS = [
  'dividerLineStyle',
  'dividerLineLength',
  'dividerLinePosition',
  'showAccentBar',
  'accentBarWidth',
  'accentBarColor',
  'showFrame',
  'frameWidth',
  'frameColor',
  'showTag',
  'tagText',
  'tagColor',
] as const satisfies readonly (keyof GraphicElementFields)[];

export type GraphicElementField = (typeof GRAPHIC_ELEMENT_FIELDS)[number];

export const LINE_STYLES: readonly DividerLineStyle[] = ['solid', 'double', 'dotted'];
export const LINE_LENGTHS: readonly DividerLineLength[] = ['short', 'medium', 'full'];
export const LINE_POSITIONS: readonly DividerLinePosition[] = ['above-title', 'below-title', 'above-footer'];

/** Width of the divider for each length; 'short' is the 48px it always had. */
export const LINE_LENGTH_WIDTHS: Record<DividerLineLength, string> = { short: '48px', medium: '40%', full: '100%' };

export const ACCENT_BAR_RANGE = { min: 2, max: 12, step: 1 };
export const FRAME_RANGE = { min: 2, max: 24, step: 1 };
export const TAG_MAX_LENGTH = 24;
export const TAG_PRESETS: readonly string[] = ['ÚLTIMO MOMENTO', 'EXCLUSIVO', 'EN VIVO'];

export const GRAPHIC_DEFAULTS = {
  lineStyle: 'solid' as DividerLineStyle,
  lineLength: 'short' as DividerLineLength,
  linePosition: 'above-title' as DividerLinePosition,
  lineThickness: 3,
  accentBarWidth: 4,
  frameWidth: 6,
  tagText: TAG_PRESETS[0],
  color: '#2563eb',
};

const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

function oneOf<T extends string>(options: readonly T[], value: unknown): T | undefined {
  return typeof value === 'string' && (options as readonly string[]).includes(value) ? (value as T) : undefined;
}

function inRange(range: { min: number; max: number }, value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= range.min && value <= range.max ? value : undefined;
}

export const validLineStyle = (value: unknown) => oneOf(LINE_STYLES, value);
export const validLineLength = (value: unknown) => oneOf(LINE_LENGTHS, value);
export const validLinePosition = (value: unknown) => oneOf(LINE_POSITIONS, value);
export const validAccentBarWidth = (value: unknown) => inRange(ACCENT_BAR_RANGE, value);
export const validFrameWidth = (value: unknown) => inRange(FRAME_RANGE, value);

export function validGraphicColor(value: unknown): string | undefined {
  return typeof value === 'string' && HEX_COLOR.test(value) ? value : undefined;
}

/** Trimmed tag text, at most TAG_MAX_LENGTH characters (an accented letter counts as one). */
export function normalizeTagText(raw: string): string {
  return Array.from(raw.trim()).slice(0, TAG_MAX_LENGTH).join('').trim();
}

function primaryOf(c: GraphicElementSource): string {
  return typeof c.primaryColor === 'string' && c.primaryColor.trim() ? c.primaryColor : GRAPHIC_DEFAULTS.color;
}

/** Effective values for the editor; unset or invalid fields show their default. */
export function resolvedGraphicElements(c: GraphicElementSource) {
  const primary = primaryOf(c);
  return {
    lineStyle: validLineStyle(c.dividerLineStyle) ?? GRAPHIC_DEFAULTS.lineStyle,
    lineLength: validLineLength(c.dividerLineLength) ?? GRAPHIC_DEFAULTS.lineLength,
    linePosition: validLinePosition(c.dividerLinePosition) ?? GRAPHIC_DEFAULTS.linePosition,
    accentBarWidth: validAccentBarWidth(c.accentBarWidth) ?? GRAPHIC_DEFAULTS.accentBarWidth,
    accentBarColor: validGraphicColor(c.accentBarColor) ?? primary,
    frameWidth: validFrameWidth(c.frameWidth) ?? GRAPHIC_DEFAULTS.frameWidth,
    frameColor: validGraphicColor(c.frameColor) ?? primary,
    tagText: typeof c.tagText === 'string' ? normalizeTagText(c.tagText) : GRAPHIC_DEFAULTS.tagText,
    tagColor: validGraphicColor(c.tagColor) ?? primary,
  };
}

export interface DividerLineInlineStyle {
  height: string;
  width: string;
  backgroundColor?: string;
  borderTop?: string;
  borderBottom?: string;
  borderRadius: 0;
}

/**
 * Class, inline style and place of the divider, or null when it is hidden. Unset style/length/position
 * give exactly the element it always was: a 48px solid bar above the headline.
 */
export function dividerLineProps(
  c: GraphicElementSource,
  align: TextAlign
): { position: DividerLinePosition; className: string; style: DividerLineInlineStyle } | null {
  if (!c.showDividerLine) return null;
  const { lineStyle, lineLength, linePosition } = resolvedGraphicElements(c);
  const thickness = c.dividerLineThickness ?? GRAPHIC_DEFAULTS.lineThickness;
  const color = c.lineColor || c.primaryColor || GRAPHIC_DEFAULTS.color;
  const width = LINE_LENGTH_WIDTHS[lineLength];
  let style: DividerLineInlineStyle;
  if (lineStyle === 'double') {
    // Two lines of the chosen thickness with a gap of the same size (a CSS `double` border would
    // collapse into one line below 3px).
    style = {
      height: `${thickness * 3}px`,
      width,
      borderTop: `${thickness}px solid ${color}`,
      borderBottom: `${thickness}px solid ${color}`,
      borderRadius: 0,
    };
  } else if (lineStyle === 'dotted') {
    style = { height: `${thickness}px`, width, borderTop: `${thickness}px dotted ${color}`, borderRadius: 0 };
  } else {
    style = { height: `${thickness}px`, width, backgroundColor: color, borderRadius: 0 };
  }
  return {
    position: linePosition,
    className: `transition-all rounded-none ${align === 'center' ? 'mx-auto' : align === 'right' ? 'ml-auto' : ''}`,
    style,
  };
}

export interface AccentBarInlineStyle {
  position: 'absolute';
  top: 0;
  bottom: 0;
  width: string;
  left?: string;
  right?: string;
  backgroundColor: string;
}

/**
 * Vertical bar beside the text block, or null when off. It is absolutely positioned and centered in
 * the panel's side padding (`gutterPx`), so it takes no layout space and the text keeps its width.
 * Right-aligned text gets the bar on the right; left and centered text on the left.
 */
export function accentBarProps(
  c: GraphicElementSource,
  align: TextAlign,
  gutterPx: number
): { side: 'left' | 'right'; style: AccentBarInlineStyle } | null {
  if (c.showAccentBar !== true) return null;
  const { accentBarWidth, accentBarColor } = resolvedGraphicElements(c);
  const side = align === 'right' ? 'right' : 'left';
  const offset = `-${Math.round((gutterPx + accentBarWidth) / 2)}px`;
  return {
    side,
    style: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      width: `${accentBarWidth}px`,
      ...(side === 'right' ? { right: offset } : { left: offset }),
      backgroundColor: accentBarColor,
    },
  };
}

/**
 * Frame around the whole card, or null when off. The card gets an inner padding of the frame width
 * (its outer size, and so the export size, never changes) and an overlay draws the border on top,
 * so the frame never covers or clips the text.
 */
export function frameProps(
  c: GraphicElementSource
): { width: number; rootStyle: { padding: string }; overlayStyle: { border: string } } | null {
  if (c.showFrame !== true) return null;
  const { frameWidth, frameColor } = resolvedGraphicElements(c);
  return {
    width: frameWidth,
    rootStyle: { padding: `${frameWidth}px` },
    overlayStyle: { border: `${frameWidth}px solid ${frameColor}` },
  };
}

/** Readable text color on the tag: dark on light colors, white otherwise. */
export function tagTextColor(background: string): string {
  if (!HEX_COLOR.test(background)) return '#ffffff';
  let hex = background.slice(1);
  if (hex.length === 3) hex = hex.replace(/./g, (ch) => ch + ch);
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.substring(i, i + 2), 16) / 255);
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return luminance > 0.6 ? '#0f172a' : '#ffffff';
}

/** Text and colors of the tag, or null when off or when its text is empty. */
export function tagProps(
  c: GraphicElementSource
): { text: string; style: { backgroundColor: string; color: string } } | null {
  if (c.showTag !== true) return null;
  const { tagText, tagColor } = resolvedGraphicElements(c);
  if (!tagText) return null;
  return { text: tagText, style: { backgroundColor: tagColor, color: tagTextColor(tagColor) } };
}

/** Stable key of the elements that move or resize the text, for the auto-fit dependencies. */
export function graphicElementsKey(c: GraphicElementSource): string {
  const frame = frameProps(c);
  const tag = tagProps(c);
  const r = resolvedGraphicElements(c);
  return [
    frame ? frame.width : 0,
    tag ? tag.text : '',
    c.showDividerLine ? `${r.linePosition}|${r.lineStyle}` : '',
    c.showAccentBar === true ? 'bar' : '',
  ].join('|');
}

/** Copy with one field set; `undefined` removes the key (never stored as undefined). */
export function withGraphicField<T extends GraphicElementFields, K extends keyof GraphicElementFields>(
  customization: T,
  key: K,
  value: GraphicElementFields[K]
): T {
  const next = { ...customization };
  if (value === undefined) delete next[key];
  else next[key] = value as T[K];
  return next;
}

/** Copy without the given graphic fields (all of them by default): "Restablecer". */
export function withoutGraphicFields<T extends GraphicElementFields>(
  customization: T,
  keys: readonly GraphicElementField[] = GRAPHIC_ELEMENT_FIELDS
): T {
  const next = { ...customization };
  for (const key of keys) delete next[key];
  return next;
}

export function hasGraphicFields(
  customization: GraphicElementFields,
  keys: readonly GraphicElementField[] = GRAPHIC_ELEMENT_FIELDS
): boolean {
  return keys.some((key) => customization[key] !== undefined);
}
