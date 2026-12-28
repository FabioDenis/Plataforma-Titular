/** Zoom in percent (100 to 300) and pan in -100..100, as the editor uses them. */
export interface PhotoFraming {
  zoom: number;
  offsetX: number;
  offsetY: number;
}

export interface StoredPhoto extends PhotoFraming {
  /** JPEG data URL. */
  image: string;
}

export const DEFAULT_FRAMING: PhotoFraming = { zoom: 100, offsetX: 0, offsetY: 0 };
/** The photo is one Firestore document, limited to 1 MiB. */
export const MAX_STORED_LENGTH = 900_000;
/** The card is exported 1080px wide; the rest is margin for the zoom. */
const MAX_SIDE = 1600;
const QUALITIES = [0.85, 0.7, 0.55, 0.4];

export function fitPhotoSize(width: number, height: number): { width: number; height: number } {
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

const within = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && value >= min && value <= max ? value : fallback;

export function readStoredPhoto(data: Record<string, unknown> | undefined): StoredPhoto | null {
  if (typeof data?.image !== 'string' || !data.image.startsWith('data:image/')) return null;
  return {
    image: data.image,
    zoom: within(data.zoom, 100, 300, DEFAULT_FRAMING.zoom),
    offsetX: within(data.offsetX, -100, 100, DEFAULT_FRAMING.offsetX),
    offsetY: within(data.offsetY, -100, 100, DEFAULT_FRAMING.offsetY),
  };
}

export async function compressPhoto(source: string): Promise<string> {
  const image = new Image();
  image.src = source;
  await image.decode();
  const { width, height } = fitPhotoSize(image.naturalWidth, image.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(image, 0, 0, width, height);
  for (const quality of QUALITIES) {
    const jpeg = canvas.toDataURL('image/jpeg', quality);
    if (jpeg.length <= MAX_STORED_LENGTH) return jpeg;
  }
  throw new Error('The photo is too large to be stored');
}
