/**
 * Brand strip ("zócalo") at the foot of the card. It belongs to the identity of the outlet and is drawn from its
 * name, logo and colors, or is an image the outlet uploads. Every field is optional: unset or invalid stored values
 * use the defaults.
 */
export type StripStyle = 'solid' | 'split' | 'cut' | 'echo' | 'minimal' | 'wave' | 'capsule';
export type StripAlign = 'left' | 'center' | 'spread';

export interface BrandStripFields {
  /** Whether new cards show it, unless set to false; each card can change it in the editor. */
  enabled?: boolean;
  style?: StripStyle;
  background?: string;
  accent?: string;
  /** Unset = automatic, the most readable on the background. */
  textColor?: string;
  showLogo?: boolean;
  logoTile?: boolean;
  showName?: boolean;
  name?: string;
  showLink?: boolean;
  link?: string;
  align?: StripAlign;
  uppercase?: boolean;
  height?: number;
  /** Data URL of the outlet's own design; it replaces everything else in the strip. */
  image?: string;
}

/** What the strip takes from the identity. */
export interface StripOutlet {
  name: string;
  websiteUrl?: string;
  visual?: { primaryColor?: string; secondaryColor?: string };
}

export interface BrandStripView {
  style: StripStyle;
  height: number;
  background: string;
  accent: string;
  textColor: string;
  /** Text over the accent block of `split` and `cut`. */
  accentTextColor: string;
  showLogo: boolean;
  logoTile: boolean;
  /** Empty when hidden. */
  name: string;
  echoName: string;
  /** Empty when hidden or when the outlet has no website. */
  link: string;
  align: StripAlign;
  uppercase: boolean;
  image: string | null;
}

export const STRIP_STYLES: readonly StripStyle[] = ['solid', 'split', 'cut', 'echo', 'minimal', 'wave', 'capsule'];
export const STRIP_ALIGNS: readonly StripAlign[] = ['left', 'center', 'spread'];
export const STRIP_HEIGHT_RANGE = { min: 28, max: 80 };
export const STRIP_TEXT_MAX_LENGTH = 40;
/** Inner width of the card; the strip height is measured in the same pixels. */
export const CARD_WIDTH = 418;

const DEFAULT_HEIGHT = 42;
const DARK_TEXT = '#0f172a';
const HEX_COLOR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Always six digits: color inputs do not accept the short form. */
function color(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || !HEX_COLOR.test(value)) return fallback;
  return value.length === 4 ? `#${value.slice(1).replace(/./g, (ch) => ch + ch)}` : value;
}

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function luminance(hex: string): number {
  const [r, g, b] = channels(hex).map((value) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** White or dark, whichever contrasts more with a six-digit background. */
export function readableTextColor(background: string): string {
  const base = luminance(background) + 0.05;
  return 1.05 / base >= base / (luminance(DARK_TEXT) + 0.05) ? '#ffffff' : DARK_TEXT;
}

const lighten = (hex: string, amount: number) =>
  `#${channels(hex).map((c) => Math.round(c + (255 - c) * amount).toString(16).padStart(2, '0')).join('')}`;

const oneOf = <T extends string>(options: readonly T[], value: unknown, fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

const text = (value: unknown) => (typeof value === 'string' ? value.trim().slice(0, STRIP_TEXT_MAX_LENGTH).trim() : '');

const linkOf = (websiteUrl: string | undefined) =>
  text((websiteUrl ?? '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, ''));

export function resolveBrandStrip(fields: BrandStripFields, outlet: StripOutlet): BrandStripView {
  const { min, max } = STRIP_HEIGHT_RANGE;
  const style = oneOf(STRIP_STYLES, fields.style, 'solid');
  const primary = color(outlet.visual?.primaryColor, '#2563eb');
  const secondary = color(outlet.visual?.secondaryColor, DARK_TEXT);
  // The panel over the strip usually has the secondary color, which would hide the back wave.
  const defaultAccent = style === 'minimal' ? primary : style === 'wave' ? lighten(primary, 0.45) : secondary;
  const background = color(fields.background, style === 'minimal' ? '#ffffff' : primary);
  const accent = color(fields.accent, defaultAccent);
  const name = text(fields.name) || text(outlet.name);
  return {
    style,
    height: typeof fields.height === 'number' && fields.height >= min && fields.height <= max ? fields.height : DEFAULT_HEIGHT,
    background,
    accent,
    textColor: color(fields.textColor, readableTextColor(background)),
    accentTextColor: readableTextColor(accent),
    showLogo: fields.showLogo !== false,
    logoTile: fields.logoTile !== false,
    name: fields.showName === false ? '' : name,
    echoName: name,
    link: fields.showLink === false ? '' : text(fields.link) || linkOf(outlet.websiteUrl),
    align: oneOf(STRIP_ALIGNS, fields.align, 'spread'),
    uppercase: fields.uppercase === true,
    image: typeof fields.image === 'string' && fields.image.startsWith('data:image/') ? fields.image : null,
  };
}

/** The strip of a card, or null when it shows none. `show` is the switch of the card; unset, the identity decides. */
export function brandStripFor(identity: (StripOutlet & { brandStrip?: BrandStripFields }) | undefined, show?: boolean): BrandStripView | null {
  const fields = identity?.brandStrip;
  if (!identity || !fields || typeof fields !== 'object') return null;
  return (show ?? fields.enabled !== false) ? resolveBrandStrip(fields, identity) : null;
}

/** The plain footer only has the link, so it goes away when the strip already carries it. */
export const stripReplacesFooter = (strip: BrandStripView | null): boolean => strip !== null && Boolean(strip.image || strip.link);

/** Font sizes in px: they follow the height and shrink, by an estimate of the text width, when the texts are long. */
export function stripTextSizes(strip: BrandStripView, hasLogo: boolean): { name: number; link: number } {
  const name = Math.min(24, Math.max(12, strip.height * 0.4));
  const link = Math.min(15, Math.max(10, strip.height * 0.28));
  const wide = strip.uppercase ? 1.2 : 1;
  const needed = (strip.name.length * name * 0.62 + strip.link.length * link * 0.58) * wide;
  const available = CARD_WIDTH - 70 - (hasLogo ? 110 : 0) - (strip.style === 'cut' || strip.style === 'capsule' ? 24 : 0);
  const scale = Math.min(1, available / Math.max(1, needed));
  return { name: Math.max(9, Math.round(name * scale)), link: Math.max(8, Math.round(link * scale)) };
}

export function stripHeightForImage(width: number, height: number): number {
  const { min, max } = STRIP_HEIGHT_RANGE;
  return Math.min(max, Math.max(min, Math.round((CARD_WIDTH * height) / width)));
}

/** Compares what is stored: Firestore changes the key order and drops the undefined fields. */
export function sameStrip(a: BrandStripFields, b: BrandStripFields): boolean {
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(
    (key) => a[key as keyof BrandStripFields] === b[key as keyof BrandStripFields]
  );
}

/** The strip is saved inside the identity, so the image is reduced to the exported width and compressed. */
export async function readStripImage(file: File): Promise<{ image: string; height: number }> {
  const url = URL.createObjectURL(file);
  try {
    const source = new Image();
    source.src = url;
    await source.decode();
    const drawnHeight = (1080 * source.naturalHeight) / source.naturalWidth;
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = Math.min(400, Math.max(1, Math.round(drawnHeight)));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, (canvas.height - drawnHeight) / 2, 1080, drawnHeight);
    return {
      image: canvas.toDataURL('image/jpeg', 0.88),
      height: stripHeightForImage(source.naturalWidth, source.naturalHeight),
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
