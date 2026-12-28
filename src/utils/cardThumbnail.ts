/** Three times the size it is shown at on a phone (64px), for sharp screens; about 10 KB. */
const THUMBNAIL_WIDTH = 192;

/** A small copy of the exported card. It is stored in the history entry, so it must stay light. */
export async function createCardThumbnail(cardPng: string): Promise<string> {
  const image = new Image();
  image.src = cardPng;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = THUMBNAIL_WIDTH;
  canvas.height = Math.round((THUMBNAIL_WIDTH * image.naturalHeight) / image.naturalWidth);
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.75);
}
