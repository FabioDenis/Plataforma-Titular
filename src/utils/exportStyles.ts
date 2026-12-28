/**
 * html-to-image rounds every `font-size` down and takes 0.1px off (19.84px becomes 18.9px), so the exported text was
 * smaller than the preview and wrapped differently. It only does it for the exact name `font-size`; CSS property
 * names are case-insensitive, so asking for it in upper case copies the real size.
 *
 * Recent Safari merges `corner-*-shape` and the radius into a `corner` shorthand that it cannot read inside an SVG
 * image, so rounded corners came out square; without those names it writes a plain `border-radius`.
 */
export function exportedStyleProperties(properties: string[]): string[] {
  return properties.filter((name) => !name.startsWith('corner-')).map((name) => (name === 'font-size' ? 'FONT-SIZE' : name));
}
