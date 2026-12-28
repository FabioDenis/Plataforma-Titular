import { toSvg } from 'html-to-image';
import { blankImages, Box, placeImage } from './cardLayers';
import { buildFontEmbedCss } from './fontEmbed';
import { exportedStyleProperties } from './exportStyles';
import { getClientAuth } from '../lib/firebase';

/**
 * Converts any image URL (remote, CORS-blocked, or local) into a base64 Data URL.
 * Attempts direct CORS fetch first; falls back to the server-side proxy (/api/proxy-image)
 * to guarantee CORS compatibility without modifying or removing the image.
 */
export async function toSafeDataUrl(imageUrl: string): Promise<string> {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('data:') || imageUrl.startsWith('blob:')) {
    return imageUrl;
  }

  // 1. Try direct fetch in browser
  try {
    const directRes = await fetch(imageUrl, { mode: 'cors' });
    if (directRes.ok) {
      const blob = await directRes.blob();
      return await blobToDataUrl(blob);
    }
  } catch {
    // Direct fetch failed (e.g. CORS restrictions on third-party news domain)
  }

  // 2. Fallback to server-side proxy
  const proxied = await fetchImageViaProxy(imageUrl);

  // If all fails, return the original URL so the pipeline can still proceed
  return proxied || imageUrl;
}

/**
 * Loads a remote image through the authenticated server proxy and returns it as a Data URL,
 * or null when there is no session or the proxy cannot serve it. The proxy requires the
 * session token, so it cannot be used directly as an <img> src.
 */
export async function fetchImageViaProxy(imageUrl: string): Promise<string | null> {
  try {
    const currentUser = getClientAuth().currentUser;
    if (!currentUser) return null;
    const token = await currentUser.getIdToken();
    const proxyRes = await fetch(`/api/proxy-image?url=${encodeURIComponent(imageUrl)}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!proxyRes.ok) return null;
    return await blobToDataUrl(await proxyRes.blob());
  } catch (proxyErr) {
    console.warn('[imageExportHelper] Proxy fetch failed for image:', imageUrl, proxyErr);
    return null;
  }
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to convert blob to data URL'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export interface ExportCardOptions {
  cardElement: HTMLDivElement;
  targetWidth: number;
  targetHeight: number;
}

async function loadImage(src: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
}

/** On phones the card may have just been brought back from another tab, still without size for a frame or two. */
async function untilVisible(card: HTMLElement): Promise<void> {
  for (let frame = 0; frame < 60; frame += 1) {
    if (card.getBoundingClientRect().width > 0) return;
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  throw new Error('La placa no está visible.');
}

interface CardImage {
  image: HTMLImageElement;
  /** Position in the card's own pixels, before the scale it is shown with. */
  place: Box;
  /** The image box: with object-fit cover the image is larger and the browser crops it here. */
  box: Box;
  opacity: number;
  isPhoto: boolean;
}

/** The photo and the logos of the card, loaded and with the exact place where the browser paints them. */
async function readCardImages(card: HTMLElement): Promise<CardImage[]> {
  const cardRect = card.getBoundingClientRect();
  const shownScale = cardRect.width / card.offsetWidth;

  const images = Array.from(card.querySelectorAll('img')).filter((img) => img.naturalWidth > 0);
  return Promise.all(
    images.map(async (img) => {
      const rect = img.getBoundingClientRect();
      const box: Box = {
        x: (rect.left - cardRect.left) / shownScale,
        y: (rect.top - cardRect.top) / shownScale,
        width: rect.width / shownScale,
        height: rect.height / shownScale,
      };
      let opacity = 1;
      for (let el: HTMLElement | null = img; el && el !== card; el = el.parentElement) {
        opacity *= Number(getComputedStyle(el).opacity);
      }
      const image = await loadImage(await toSafeDataUrl(img.currentSrc || img.src));
      return {
        image,
        box,
        place: placeImage(getComputedStyle(img).objectFit, box, { width: image.naturalWidth, height: image.naturalHeight }),
        opacity,
        isPhoto: img.hasAttribute('data-card-photo'),
      };
    })
  );
}

/**
 * Exports the card as a PNG with the exact target size.
 *
 * Texts, panels and lines are drawn from an SVG snapshot of the card. The photo and the logos are drawn separately,
 * under and over it: Safari paints such a snapshot before decoding the images inside, so on iPhone they were missing.
 * An image that cannot be loaded makes the export fail instead of producing a card without it.
 */
export async function exportCardToExactPng({ cardElement, targetWidth, targetHeight }: ExportCardOptions): Promise<string> {
  if (!cardElement) {
    throw new Error('Elemento de tarjeta no encontrado para exportar.');
  }

  // The SVG snapshot cannot use the page fonts: they are embedded, once they are ready.
  await Promise.all([document.fonts?.ready, untilVisible(cardElement)]);
  const [images, fontEmbedCSS] = await Promise.all([readCardImages(cardElement), buildFontEmbedCss(cardElement)]);
  const snapshot = await loadImage(
    blankImages(
      await toSvg(cardElement, {
        fontEmbedCSS,
        includeStyleProperties: exportedStyleProperties(Array.from(getComputedStyle(cardElement))),
        // The photo goes under the snapshot, so the card background is painted on the canvas instead.
        style: { backgroundColor: 'transparent' },
        filter: (node) => !(node instanceof Element && node.hasAttribute('data-card-photo')),
        onImageErrorHandler: () => undefined,
      })
    )
  );

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el contexto del lienzo de exportación.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const scaleX = targetWidth / cardElement.offsetWidth;
  const scaleY = targetHeight / cardElement.offsetHeight;
  const drawImages = (layer: CardImage[]) =>
    layer.forEach(({ image, place, box, opacity, isPhoto }) => {
      ctx.save();
      if (!isPhoto) {
        ctx.beginPath();
        ctx.rect(box.x * scaleX, box.y * scaleY, box.width * scaleX, box.height * scaleY);
        ctx.clip();
      }
      ctx.globalAlpha = opacity;
      ctx.drawImage(image, place.x * scaleX, place.y * scaleY, place.width * scaleX, place.height * scaleY);
      ctx.restore();
    });

  // The first drawing makes Safari load the embedded fonts; the second one is the good one.
  ctx.drawImage(snapshot, 0, 0, targetWidth, targetHeight);
  await new Promise((resolve) => setTimeout(resolve, 100));

  ctx.fillStyle = getComputedStyle(cardElement).backgroundColor;
  ctx.clearRect(0, 0, targetWidth, targetHeight);
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  drawImages(images.filter(({ isPhoto }) => isPhoto));
  ctx.drawImage(snapshot, 0, 0, targetWidth, targetHeight);
  drawImages(images.filter(({ isPhoto }) => !isPhoto));

  return canvas.toDataURL('image/png');
}
