import { tagTextColor } from './graphicElements';

/** Brand strip at the foot of the card: built with the outlet colors, or an image the outlet uploads. Off by default. */
export type StripDecor = 'diagonals' | 'dots' | 'line' | 'none';

export interface BrandStripFields {
  showStrip?: boolean;
  stripHeight?: number;
  stripColor?: string;
  stripDecor?: StripDecor;
  stripDecorColor?: string;
  stripLogo?: boolean;
  stripText?: string;
  /** Data URL of the outlet's own design; it replaces everything else in the strip. */
  stripImage?: string;
}

export const STRIP_DECORS: readonly StripDecor[] = ['diagonals', 'dots', 'line', 'none'];
export const STRIP_HEIGHT_RANGE = { min: 28, max: 80 };
export const STRIP_TEXT_MAX_LENGTH = 40;
export const STRIP_DEFAULTS = { height: 42, color: '#ffffff', decor: 'diagonals' as StripDecor };

const FIELDS: readonly (keyof BrandStripFields)[] = [
  'showStrip',
  'stripHeight',
  'stripColor',
  'stripDecor',
  'stripDecorColor',
  'stripLogo',
  'stripText',
  'stripImage',
];
const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
/** Inner width of the card; the strip height is measured in the same pixels. */
const CARD_WIDTH = 418;

const color = (value: string | undefined, fallback: string) => (value && HEX_COLOR.test(value) ? value : fallback);

export interface BrandStripView {
  height: number;
  color: string;
  textColor: string;
  decor: StripDecor;
  decorColor: string;
  showLogo: boolean;
  text: string;
  image: string | null;
}

export function brandStripProps(c: BrandStripFields & { primaryColor?: string }, website: string): BrandStripView | null {
  if (c.showStrip !== true) return null;
  const { min, max } = STRIP_HEIGHT_RANGE;
  const background = color(c.stripColor, STRIP_DEFAULTS.color);
  const link = website.toLowerCase();
  return {
    height: typeof c.stripHeight === 'number' && c.stripHeight >= min && c.stripHeight <= max ? c.stripHeight : STRIP_DEFAULTS.height,
    color: background,
    textColor: tagTextColor(background),
    decor: STRIP_DECORS.includes(c.stripDecor as StripDecor) ? (c.stripDecor as StripDecor) : STRIP_DEFAULTS.decor,
    decorColor: color(c.stripDecorColor, color(c.primaryColor, '#2563eb')),
    showLogo: c.stripLogo !== false,
    text: c.stripText?.trim().slice(0, STRIP_TEXT_MAX_LENGTH) || (link && !link.startsWith('www.') ? `www.${link}` : link),
    image: c.stripImage?.startsWith('data:image/') ? c.stripImage : null,
  };
}

export function stripHeightForImage(width: number, height: number): number {
  const { min, max } = STRIP_HEIGHT_RANGE;
  return Math.min(max, Math.max(min, Math.round((CARD_WIDTH * height) / width)));
}

export function withoutStripFields<T extends BrandStripFields>(c: T): T {
  const next = { ...c };
  FIELDS.forEach((field) => delete next[field]);
  return next;
}

/** The strip is saved inside the template, so the image is reduced to the exported width and compressed. */
export async function readStripImage(file: File): Promise<{ stripImage: string; stripHeight: number }> {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = Math.min(400, Math.max(1, Math.round((1080 * image.naturalHeight) / image.naturalWidth)));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const drawnHeight = (1080 * image.naturalHeight) / image.naturalWidth;
    ctx.drawImage(image, 0, (canvas.height - drawnHeight) / 2, 1080, drawnHeight);
    return {
      stripImage: canvas.toDataURL('image/jpeg', 0.88),
      stripHeight: stripHeightForImage(image.naturalWidth, image.naturalHeight),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
