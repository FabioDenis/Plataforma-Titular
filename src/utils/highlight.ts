/**
 * Highlighted words of the headline and the subtitle.
 *
 * Storage: the text itself carries the marker `[[palabras]]`. The card renders the words between the
 * markers with the highlight style and never shows the brackets; every other use of the text (alt text,
 * captions, history, file names) must go through `stripHighlightMarkers`.
 *
 * Grammar (pure, never throws):
 * - `[[` opens a highlight that ends at the next `]]`; extra `]` right before that `]]` stay inside the
 *   highlight (so a highlighted "x]" round-trips as `[[x]]]`).
 * - An opening `[[` followed by another `[[` before its `]]` (nesting), an `[[` without a closing `]]`
 *   and a `]]` without an opening are plain text, rendered literally.
 * - An empty marker `[[]]` shows nothing. Adjacent highlights render as one.
 * - Text without markers is a single plain segment, so AI headlines render exactly as before.
 *
 * Style fields (optional, in the customization): `highlightStyle` ('color' by default) and
 * `highlightColor` (hex; the primary color by default). Not set in the official templates.
 */

export interface HighlightSegment {
  text: string;
  highlighted: boolean;
}

export type HighlightStyle = 'color' | 'marker' | 'underline';

export interface HighlightFields {
  /** Unset = 'color' (the highlighted words take the highlight color). */
  highlightStyle?: HighlightStyle;
  /** Hex color; unset = the primary color. */
  highlightColor?: string;
}

export interface HighlightSource extends HighlightFields {
  primaryColor?: string;
}

export const HIGHLIGHT_STYLES: readonly HighlightStyle[] = ['color', 'marker', 'underline'];
export const HIGHLIGHT_FIELDS = ['highlightStyle', 'highlightColor'] as const satisfies readonly (keyof HighlightFields)[];
/** `color` is the fallback when the primary color is missing (same as the canvas divider line). */
export const HIGHLIGHT_DEFAULTS = { style: 'color' as HighlightStyle, color: '#2563eb' };

const OPEN = '[[';
const CLOSE = ']]';
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
const WORD_CHAR = /[\p{L}\p{M}\p{N}_'’-]/u;
const SPACE = /\s/;

/** One visible character of the text, with its position in the raw (marked) text. */
interface PlainChar {
  ch: string;
  highlighted: boolean;
  raw: number;
}

function readChars(raw: string): PlainChar[] {
  const chars: PlainChar[] = [];
  let i = 0;
  while (i < raw.length) {
    if (raw.startsWith(OPEN, i)) {
      const contentStart = i + OPEN.length;
      let close = raw.indexOf(CLOSE, contentStart);
      const nextOpen = raw.indexOf(OPEN, contentStart);
      if (close !== -1 && (nextOpen === -1 || nextOpen > close)) {
        while (raw[close + CLOSE.length] === ']') close++;
        for (let k = contentStart; k < close; k++) chars.push({ ch: raw[k], highlighted: true, raw: k });
        i = close + CLOSE.length;
        continue;
      }
    }
    chars.push({ ch: raw[i], highlighted: false, raw: i });
    i++;
  }
  return chars;
}

/** Segments of the text: plain and highlighted runs, markers removed. Empty text = no segments. */
export function parseHighlights(raw: string): HighlightSegment[] {
  const segments: HighlightSegment[] = [];
  for (const c of readChars(typeof raw === 'string' ? raw : '')) {
    const last = segments[segments.length - 1];
    if (last && last.highlighted === c.highlighted) last.text += c.ch;
    else segments.push({ text: c.ch, highlighted: c.highlighted });
  }
  return segments;
}

/** The text without markers: what the card shows, for alt text, captions, history and file names. */
export function stripHighlightMarkers(raw: string): string {
  return parseHighlights(raw)
    .map((segment) => segment.text)
    .join('');
}

export function hasHighlights(raw: string): boolean {
  return parseHighlights(raw).some((segment) => segment.highlighted);
}

/** True when the card must render segments (some highlight or a marker to hide); false = render as is. */
export function needsHighlightRender(raw: string): boolean {
  return hasHighlights(raw) || stripHighlightMarkers(raw) !== raw;
}

function serialize(chars: readonly { ch: string; highlighted: boolean }[]): string {
  let out = '';
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if (c.highlighted && !chars[i - 1]?.highlighted) out += OPEN;
    out += c.ch;
    if (c.highlighted && !chars[i + 1]?.highlighted) out += CLOSE;
  }
  return out;
}

/** Plain position of a raw position (a position inside a marker maps to the marker's side). */
function rawToPlain(chars: readonly PlainChar[], rawPos: number): number {
  let p = 0;
  while (p < chars.length && chars[p].raw < rawPos) p++;
  return p;
}

function plainRange(raw: string, start: number, end: number, chars: readonly PlainChar[]): [number, number] {
  const clamp = (n: number) => (Number.isFinite(n) ? Math.min(Math.max(Math.trunc(n), 0), raw.length) : 0);
  let s = clamp(start);
  let e = clamp(end);
  if (s > e) [s, e] = [e, s];
  return [rawToPlain(chars, s), rawToPlain(chars, e)];
}

/** Raw selection that covers the plain range [s, e) of the given text. */
function rawSelection(chars: readonly PlainChar[], rawLength: number, s: number, e: number): [number, number] {
  const startRaw = s < chars.length ? chars[s].raw : rawLength;
  const endRaw = e <= 0 ? (chars.length > 0 ? chars[0].raw : 0) : chars[Math.min(e, chars.length) - 1].raw + 1;
  return [startRaw, Math.max(startRaw, endRaw)];
}

/** Trims spaces and expands to whole words; null when nothing but spaces is selected. */
function wordRange(chars: readonly PlainChar[], s: number, e: number): [number, number] | null {
  while (s < e && SPACE.test(chars[s].ch)) s++;
  while (e > s && SPACE.test(chars[e - 1].ch)) e--;
  if (s >= e) return null;
  while (s > 0 && WORD_CHAR.test(chars[s - 1].ch)) s--;
  while (e < chars.length && WORD_CHAR.test(chars[e].ch)) e++;
  return [s, e];
}

/** Indexes [a, b) of the highlighted runs that overlap the plain range [s, e). */
function touchedRuns(chars: readonly PlainChar[], s: number, e: number): [number, number][] {
  const runs: [number, number][] = [];
  let i = 0;
  while (i < chars.length) {
    if (!chars[i].highlighted) {
      i++;
      continue;
    }
    let j = i;
    while (j < chars.length && chars[j].highlighted) j++;
    if (i < e && s < j) runs.push([i, j]);
    i = j;
  }
  return runs;
}

export interface HighlightEdit {
  /** The new raw text (unchanged when nothing applies). */
  text: string;
  /** Raw selection to restore in the textarea. */
  selectionStart: number;
  selectionEnd: number;
  changed: boolean;
}

function unchanged(raw: string, start: number, end: number): HighlightEdit {
  const len = raw.length;
  const clamp = (n: number) => (Number.isFinite(n) ? Math.min(Math.max(Math.trunc(n), 0), len) : 0);
  const s = clamp(start);
  const e = clamp(end);
  return { text: raw, selectionStart: Math.min(s, e), selectionEnd: Math.max(s, e), changed: false };
}

/**
 * Applies a new highlight mask; returns null when the result would not read back as intended
 * (literal brackets next to a marker), so the text is never corrupted.
 */
function applyMask(
  chars: readonly PlainChar[],
  mask: readonly boolean[],
  selection: [number, number]
): HighlightEdit | null {
  const next = chars.map((c, i) => ({ ch: c.ch, highlighted: mask[i] }));
  const text = serialize(next);
  const readBack = readChars(text);
  if (readBack.length !== next.length || readBack.some((c, i) => c.ch !== next[i].ch || c.highlighted !== next[i].highlighted)) {
    return null;
  }
  const [selectionStart, selectionEnd] = rawSelection(readBack, text.length, selection[0], selection[1]);
  return { text, selectionStart, selectionEnd, changed: true };
}

/** "Resaltar": highlights the selected words (raw textarea positions [start, end)), merging with neighbors. */
export function highlightRange(raw: string, start: number, end: number): HighlightEdit {
  const chars = readChars(raw);
  const [ps, pe] = plainRange(raw, start, end, chars);
  const range = wordRange(chars, ps, pe);
  if (!range) return unchanged(raw, start, end);
  const [s, e] = range;
  if (chars.slice(s, e).every((c) => c.highlighted)) return unchanged(raw, start, end);
  const mask = chars.map((c, i) => c.highlighted || (i >= s && i < e));
  return applyMask(chars, mask, [s, e]) ?? unchanged(raw, start, end);
}

/** "Quitar resaltado": removes, whole, every highlight the selection [start, end) touches. */
export function unhighlightRange(raw: string, start: number, end: number): HighlightEdit {
  const chars = readChars(raw);
  const [s, e] = plainRange(raw, start, end, chars);
  if (s >= e) return unchanged(raw, start, end);
  const runs = touchedRuns(chars, s, e);
  if (runs.length === 0) return unchanged(raw, start, end);
  const mask = chars.map((c, i) => c.highlighted && !runs.some(([a, b]) => i >= a && i < b));
  return applyMask(chars, mask, [s, e]) ?? unchanged(raw, start, end);
}

/** Removes the highlight when the selection touches one, otherwise highlights the selected words. */
export function toggleHighlight(raw: string, start: number, end: number): HighlightEdit {
  return selectionHighlightState(raw, start, end).canRemove ? unhighlightRange(raw, start, end) : highlightRange(raw, start, end);
}

/** Which editor buttons apply to the current selection (both disabled with nothing selected). */
export function selectionHighlightState(raw: string, start: number, end: number): { canHighlight: boolean; canRemove: boolean } {
  const chars = readChars(raw);
  const [s, e] = plainRange(raw, start, end, chars);
  if (s >= e) return { canHighlight: false, canRemove: false };
  const range = wordRange(chars, s, e);
  const canHighlight = range !== null && !chars.slice(range[0], range[1]).every((c) => c.highlighted);
  const canRemove = touchedRuns(chars, s, e).length > 0;
  return { canHighlight, canRemove };
}

// ---------------------------------------------------------------- style

export function validHighlightStyle(value: unknown): HighlightStyle | undefined {
  return typeof value === 'string' && (HIGHLIGHT_STYLES as readonly string[]).includes(value) ? (value as HighlightStyle) : undefined;
}

export function validHighlightColor(value: unknown): string | undefined {
  return typeof value === 'string' && HEX_COLOR.test(value) ? value : undefined;
}

/** Effective style and color; invalid fields fall back to the defaults. */
export function resolvedHighlight(c: HighlightSource): { style: HighlightStyle; color: string } {
  const primary = typeof c.primaryColor === 'string' && c.primaryColor.trim() ? c.primaryColor : HIGHLIGHT_DEFAULTS.color;
  return {
    style: validHighlightStyle(c.highlightStyle) ?? HIGHLIGHT_DEFAULTS.style,
    color: validHighlightColor(c.highlightColor) ?? primary,
  };
}

export interface HighlightInlineStyle {
  color?: string;
  backgroundColor?: string;
  backgroundImage?: string;
  backgroundRepeat?: 'no-repeat';
  backgroundSize?: string;
  backgroundPosition?: string;
  boxDecorationBreak?: 'clone';
  WebkitBoxDecorationBreak?: 'clone';
  padding?: string;
}

/**
 * Inline style of a highlighted span. Plain CSS on an inline element, so the browser wraps it across
 * lines (box-decoration-break: clone repeats the marker/underline on every line) and the PNG export,
 * which renders the cloned DOM with its computed styles, draws it the same way.
 * - color: the words take the highlight color.
 * - marker: a background behind the words with a small horizontal padding.
 * - underline: a thick bar drawn with a background gradient at the bottom of the line box (not
 *   text-decoration, so it stays inside the element and survives the line clamp and the export).
 */
export function highlightSpanStyle(c: HighlightSource): HighlightInlineStyle {
  const { style, color } = resolvedHighlight(c);
  if (style === 'marker') {
    return {
      backgroundColor: color,
      boxDecorationBreak: 'clone',
      WebkitBoxDecorationBreak: 'clone',
      padding: '0 0.12em',
    };
  }
  if (style === 'underline') {
    return {
      backgroundImage: `linear-gradient(${color}, ${color})`,
      backgroundRepeat: 'no-repeat',
      backgroundSize: '100% 0.14em',
      backgroundPosition: '0 100%',
      boxDecorationBreak: 'clone',
      WebkitBoxDecorationBreak: 'clone',
    };
  }
  return { color };
}

/** Stable key of the highlight look, for the auto-fit dependencies. */
export function highlightKey(c: HighlightSource): string {
  const { style, color } = resolvedHighlight(c);
  return `${style}|${color}`;
}

/** Copy with one field set; `undefined` removes the key (never stored as undefined). */
export function withHighlightField<T extends HighlightFields, K extends keyof HighlightFields>(
  customization: T,
  key: K,
  value: HighlightFields[K]
): T {
  const next = { ...customization };
  if (value === undefined) delete next[key];
  else next[key] = value as T[K];
  return next;
}

/** Copy without any highlight field ("Restablecer"). */
export function withoutHighlightFields<T extends HighlightFields>(customization: T): T {
  const next = { ...customization };
  for (const key of HIGHLIGHT_FIELDS) delete next[key];
  return next;
}

export function hasHighlightFields(customization: HighlightFields): boolean {
  return HIGHLIGHT_FIELDS.some((key) => customization[key] !== undefined);
}
