/**
 * html-to-image rounds every `font-size` down and takes 0.1px off (19.84px becomes 18.9px), so the exported text was
 * smaller than the preview and wrapped differently. It only does it for the exact name `font-size`; CSS property
 * names are case-insensitive, so asking for it in upper case copies the real size.
 */
export function withExactFontSize(properties: string[]): string[] {
  return properties.map((name) => (name === 'font-size' ? 'FONT-SIZE' : name));
}
