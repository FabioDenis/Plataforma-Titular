import type { GeneratedNewsResult } from '../types';

export type PublicationStatus = 'ready' | 'published';
export type PublicationFilter = 'all' | PublicationStatus;

/** Publishing is manual, so "published" is a mark set by the user; entries without it are ready to publish. */
export function publicationStatus(item: Pick<GeneratedNewsResult, 'publishedAt'>): PublicationStatus {
  return item.publishedAt ? 'published' : 'ready';
}

const searchable = (text: unknown): string =>
  (typeof text === 'string' ? text : '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

/** The headline of its card: as corrected by hand or, if nobody did, as generated. */
export function publicationTitle({ cardEdits, posts, article }: Pick<GeneratedNewsResult, 'cardEdits' | 'posts' | 'article'>): string {
  const corrected = typeof cardEdits?.headline === 'string' ? cardEdits.headline.replace(/\[\[|\]\]/g, '').trim() : '';
  return corrected || posts?.feed?.headline || article?.title || 'Sin título';
}

export function filterPublications(
  items: GeneratedNewsResult[],
  filter: PublicationFilter,
  search: string
): GeneratedNewsResult[] {
  const needle = searchable(search).trim();
  return items.filter((item) => {
    if (filter !== 'all' && publicationStatus(item) !== filter) return false;
    if (!needle) return true;
    return [publicationTitle(item), item.posts?.feed?.headline, item.article?.title, item.article?.publisher].some((text) =>
      searchable(text).includes(needle)
    );
  });
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function relativeTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  const elapsed = now.getTime() - date.getTime();
  if (Number.isNaN(elapsed)) return '';
  if (elapsed < MINUTE) return 'recién';
  if (elapsed < HOUR) return `hace ${Math.floor(elapsed / MINUTE)} min`;
  if (elapsed < DAY) return `hace ${Math.floor(elapsed / HOUR)} h`;
  const days = Math.floor(elapsed / DAY);
  if (days < 7) return days === 1 ? 'hace 1 día' : `hace ${days} días`;
  const shortDate = date.toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
  return shortDate.replace(/ de /g, ' ').replace('.', '');
}

/** Turns a machine date (ISO) into a readable one; dates already written by the outlet are kept as they are. */
export function formatArticleDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})(T.*)?$/.exec(value?.trim() ?? '');
  if (!match) return value ?? '';
  // A date without time is a calendar day: parsing it as UTC would show the previous day in Argentina.
  const date = match[4]
    ? new Date(value)
    : new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const isCalendarDay = match[4] || date.getMonth() === Number(match[2]) - 1;
  if (Number.isNaN(date.getTime()) || !isCalendarDay) return value;
  return date.toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
}

interface Size {
  width: number;
  height: number;
}

/** Scale that fits the whole card in the box; by default the card is never enlarged past its layout size. */
export function fitCardScale(box: Size, card: Size, maxScale = 1): number {
  return Math.max(0, Math.min(maxScale, box.width / card.width, box.height / card.height));
}

/**
 * The uploaded photo is not stored, so a card opened again has the sample one: exporting it must not replace the
 * thumbnail with the real photo.
 */
export const shouldStoreThumbnail = ({ hasOwnPhoto, current }: { hasOwnPhoto: boolean; current?: string }): boolean =>
  hasOwnPhoto || !current;
