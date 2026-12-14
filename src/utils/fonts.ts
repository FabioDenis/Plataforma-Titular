/** Pure helpers for the headline font selector. */

export type FontCategory = 'sans' | 'serif' | 'display';

export interface FontOption {
  id: string;
  label: string;
  category: FontCategory | string;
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

/** Family names requested by the Google Fonts css2 links in `html`, in order. */
export function googleFontsFamilies(html: string): string[] {
  const hrefs = Array.from(html.matchAll(/href="(https:\/\/fonts\.googleapis\.com\/css2\?[^"]+)"/g), (m) => m[1]);
  return hrefs.flatMap((href) =>
    Array.from(href.replace(/&amp;/g, '&').matchAll(/[?&]family=([^:&]+)/g), (m) => decodeURIComponent(m[1].replace(/\+/g, ' ')))
  );
}
