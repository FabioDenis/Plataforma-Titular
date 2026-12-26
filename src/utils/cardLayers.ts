export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Where the browser paints an image inside its box, for the `object-fit` values the card uses (centered). */
export function placeImage(objectFit: string, box: Box, natural: { width: number; height: number }): Box {
  if (objectFit !== 'contain' && objectFit !== 'cover') return box;
  const ratios = [box.width / natural.width, box.height / natural.height];
  const scale = objectFit === 'contain' ? Math.min(...ratios) : Math.max(...ratios);
  const width = natural.width * scale;
  const height = natural.height * scale;
  return { x: box.x + (box.width - width) / 2, y: box.y + (box.height - height) / 2, width, height };
}

const EMPTY_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

/** Empties the images of an SVG snapshot but keeps their place, so the layout around them does not move. */
export function blankImages(svgDataUrl: string): string {
  const comma = svgDataUrl.indexOf(',');
  const svg = decodeURIComponent(svgDataUrl.slice(comma + 1));
  const blanked = svg.replace(/(<img\b(?:[^>"]|"[^"]*")*?\ssrc=)"[^"]*"/g, `$1"${EMPTY_IMAGE}"`);
  return `${svgDataUrl.slice(0, comma + 1)}${encodeURIComponent(blanked)}`;
}
