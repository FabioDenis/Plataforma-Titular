/** Pure helpers for the headline font selector. */

export type FontCategory = 'sans' | 'serif' | 'display';

export interface FontOption {
  /** CSS font-family list stored in customizations. */
  id: string;
  label: string;
  category: FontCategory;
  /** Upright weights the Google Fonts link of index.html loads for this family, ascending. */
  weights: readonly number[];
  /** Italic weights the same link loads, ascending; omitted or empty = no italic face (italic is never synthesized). */
  italicWeights?: readonly number[];
}

export interface FontGroup<T extends FontOption = FontOption> {
  category: FontCategory;
  label: string;
  fonts: T[];
}

/** Selector order: Sans, Serif, Display. */
export const FONT_CATEGORIES: { id: FontCategory; label: string }[] = [
  { id: 'sans', label: 'Sans' },
  { id: 'serif', label: 'Serif' },
  { id: 'display', label: 'Display' },
];

/** Fonts grouped by category in selector order, keeping list order inside each group; empty groups are omitted. */
export function groupFontsByCategory<T extends FontOption>(fonts: readonly T[]): FontGroup<T>[] {
  return FONT_CATEGORIES.map(({ id, label }) => ({
    category: id,
    label,
    fonts: fonts.filter((font) => font.category === id),
  })).filter((group) => group.fonts.length > 0);
}

/**
 * The saved font id when it is not one of the offered options (for example an older customization),
 * so the selector can show it as selected instead of resetting it. Null when it is listed or empty.
 */
export function savedFontOutsideList(fonts: readonly FontOption[], fontFamily: string | undefined | null): string | null {
  if (!fontFamily) return null;
  return fonts.some((font) => font.id === fontFamily) ? null : fontFamily;
}

/**
 * Remembers the saved out-of-list font for the editor session: a new out-of-list font replaces it,
 * picking a listed font (or clearing it) keeps it so it can be selected again.
 */
export function rememberSavedFont(fonts: readonly FontOption[], previous: string | null, fontFamily: string | undefined | null): string | null {
  return savedFontOutsideList(fonts, fontFamily) ?? previous;
}

/**
 * The face weight the browser picks for `desired` among `available` (CSS Fonts font-matching):
 * 400-500 tries heavier up to 500, then lighter, then heavier; below 400 tries lighter first;
 * above 500 tries heavier first. Returns `desired` when nothing is available.
 */
export function matchFontWeight(available: readonly number[], desired: number): number {
  if (available.length === 0) return desired;
  if (available.includes(desired)) return desired;
  const asc = [...available].sort((a, b) => a - b);
  const lighter = asc.filter((w) => w < desired).reverse();
  const heavier = asc.filter((w) => w > desired);
  if (desired >= 400 && desired <= 500) {
    const upTo500 = heavier.filter((w) => w <= 500);
    return upTo500[0] ?? lighter[0] ?? heavier[0];
  }
  return desired < 400 ? lighter[0] ?? heavier[0] : heavier[0] ?? lighter[0];
}

/**
 * CSS weight to render `fontFamily` at, so the browser never synthesizes a faux bold that the PNG
 * export would not reproduce. When the matched face is lighter than `desired` the value is pinned to
 * that face; otherwise (exact or a heavier real face) `desired` is kept, so nothing renders differently.
 * Fonts outside the catalog (saved custom ids) keep `desired`.
 */
export function effectiveFontWeight(fonts: readonly FontOption[], fontFamily: string | undefined | null, desired: number): number {
  const font = fonts.find((f) => f.id === fontFamily);
  if (!font) return desired;
  const matched = matchFontWeight(font.weights, desired);
  return matched < desired ? matched : desired;
}

/**
 * Weight option to keep when the font changes: the current one if the font has it, else the option of
 * the face the browser would match among the options the font has. Unknown fonts keep the current option.
 */
export function pickAvailableWeight<T extends { id: string; cssWeight: string }>(
  options: readonly T[],
  available: readonly number[] | undefined,
  currentId: string
): string {
  if (!available) return currentId;
  const current = options.find((o) => o.id === currentId);
  if (!current) return currentId;
  const usable = options.filter((o) => available.includes(Number(o.cssWeight)));
  if (usable.length === 0 || usable.includes(current)) return currentId;
  const weight = matchFontWeight(
    usable.map((o) => Number(o.cssWeight)),
    Number(current.cssWeight)
  );
  return usable.find((o) => Number(o.cssWeight) === weight)?.id ?? currentId;
}

/** Google Fonts css2 link urls of `html`, with `&amp;` decoded. */
function googleFontsHrefs(html: string): string[] {
  return Array.from(html.matchAll(/href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"/g), (m) => m[1].replace(/&amp;/g, '&'));
}

/** Family names requested by the Google Fonts css2 links in `html`, in order. */
export function googleFontsFamilies(html: string): string[] {
  const hrefs = googleFontsHrefs(html);
  return hrefs.flatMap((href) =>
    Array.from(href.matchAll(/[?&]family=([^:&]+)/g), (m) => decodeURIComponent(m[1].replace(/\+/g, ' ')))
  );
}

/** Expands a css2 `wght` value (`700` or a `400..900` range) to its hundreds. */
function expandWeight(value: string): number[] {
  const [from, to] = value.split('..').map(Number);
  if (to === undefined) return [from];
  const weights: number[] = [];
  for (let w = Math.ceil(from / 100) * 100; w <= to; w += 100) weights.push(w);
  return weights;
}

/**
 * Weights each Google Fonts css2 family in `html` loads in one style (upright or italic), keyed by the
 * lower-cased family name. A family without axes loads only its upright 400 face; a family without an
 * `ital` axis loads no italic face.
 */
function googleFontsStyleWeights(html: string, italic: boolean): Map<string, number[]> {
  const result = new Map<string, number[]>();
  const hrefs = googleFontsHrefs(html);
  for (const href of hrefs) {
    for (const [, spec] of href.matchAll(/[?&]family=([^&]+)/g)) {
      const [rawName, axesSpec] = decodeURIComponent(spec.replace(/\+/g, ' ')).split(':');
      const name = rawName.toLowerCase();
      if (!axesSpec) {
        result.set(name, italic ? [] : [400]);
        continue;
      }
      const [axesList, tuples = ''] = axesSpec.split('@');
      const axes = axesList.split(',');
      const ital = axes.indexOf('ital');
      const wght = axes.indexOf('wght');
      const weights = new Set<number>();
      for (const tuple of tuples.split(';')) {
        const values = tuple.split(',');
        const isItalic = ital >= 0 && values[ital] !== '0';
        if (isItalic !== italic) continue;
        if (wght < 0) weights.add(400);
        else expandWeight(values[wght]).forEach((w) => weights.add(w));
      }
      result.set(name, [...weights].sort((a, b) => a - b));
    }
  }
  return result;
}

/** Upright (non-italic) weights each Google Fonts css2 family in `html` loads, keyed by the lower-cased family name. */
export function googleFontsWeights(html: string): Map<string, number[]> {
  return googleFontsStyleWeights(html, false);
}

/** Italic weights each Google Fonts css2 family in `html` loads (empty when it loads no italic face). */
export function googleFontsItalicWeights(html: string): Map<string, number[]> {
  return googleFontsStyleWeights(html, true);
}
