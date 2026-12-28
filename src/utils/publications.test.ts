import test from 'node:test';
import assert from 'node:assert/strict';
import { filterPublications, fitCardScale, formatArticleDate, publicationStatus, relativeTime, publicationTitle, shouldStoreThumbnail } from './publications';
import type { GeneratedNewsResult } from '../types';

const item = (id: string, headline: string, publisher: string, publishedAt?: string): GeneratedNewsResult =>
  ({
    id,
    createdAt: '2026-12-20T12:00:00.000Z',
    ...(publishedAt === undefined ? {} : { publishedAt }),
    article: { title: `Nota ${id}`, publisher },
    posts: { feed: { headline, subtitle: '', category: '' } },
  }) as unknown as GeneratedNewsResult;

const items = [
  item('a', 'Milei llegó a Miami', 'La Nación'),
  item('b', 'Cambios en ARCA', 'Página|12', '2026-12-20T13:00:00.000Z'),
];

test('a publication is ready until it carries a published mark; older entries have none', () => {
  assert.equal(publicationStatus(items[0]), 'ready');
  assert.equal(publicationStatus(items[1]), 'published');
  assert.equal(publicationStatus(item('c', 'x', 'y', '')), 'ready');
});

test('the filter keeps the order and selects by status', () => {
  assert.deepEqual(filterPublications(items, 'all', '').map((i) => i.id), ['a', 'b']);
  assert.deepEqual(filterPublications(items, 'ready', '').map((i) => i.id), ['a']);
  assert.deepEqual(filterPublications(items, 'published', '').map((i) => i.id), ['b']);
});

test('the search ignores case and accents, looks at headline, title and publisher, and combines with the status', () => {
  assert.deepEqual(filterPublications(items, 'all', ' LLEGO ').map((i) => i.id), ['a']);
  assert.deepEqual(filterPublications(items, 'all', 'nota b').map((i) => i.id), ['b']);
  assert.deepEqual(filterPublications(items, 'all', 'nacion').map((i) => i.id), ['a']);
  assert.deepEqual(filterPublications(items, 'published', 'nacion'), []);
});

test('the search tolerates entries with missing texts', () => {
  const broken = { id: 'z', createdAt: '', article: {}, posts: {} } as unknown as GeneratedNewsResult;
  assert.deepEqual(filterPublications([broken], 'all', '').map((i) => i.id), ['z']);
  assert.deepEqual(filterPublications([broken], 'all', 'algo'), []);
});

test('relative time reads naturally and falls back to a date after a week', () => {
  const now = new Date('2026-12-20T12:00:00.000Z');
  const ago = (ms: number) => relativeTime(new Date(now.getTime() - ms).toISOString(), now);
  const minute = 60_000;
  assert.equal(ago(0), 'recién');
  assert.equal(ago(59_000), 'recién');
  assert.equal(ago(-5 * minute), 'recién');
  assert.equal(ago(minute), 'hace 1 min');
  assert.equal(ago(59 * minute), 'hace 59 min');
  assert.equal(ago(60 * minute), 'hace 1 h');
  assert.equal(ago(23 * 60 * minute), 'hace 23 h');
  assert.equal(ago(24 * 60 * minute), 'hace 1 día');
  assert.equal(ago(6 * 24 * 60 * minute), 'hace 6 días');
  assert.equal(ago(8 * 24 * 60 * minute), '12 dic 2026');
  assert.equal(relativeTime('no es fecha', now), '');
});

test('ISO article dates become readable; any other text stays as the outlet wrote it', () => {
  assert.equal(formatArticleDate('2026-12-14T15:08:04.215Z'), '14 de diciembre de 2026');
  assert.equal(formatArticleDate('2026-12-14'), '14 de diciembre de 2026');
  assert.equal(formatArticleDate('14 de diciembre de 2026'), '14 de diciembre de 2026');
  assert.equal(formatArticleDate('Hace 2 horas'), 'Hace 2 horas');
  assert.equal(formatArticleDate('2026-99-99'), '2026-99-99');
  assert.equal(formatArticleDate(''), '');
});

test('the card scale fits both sides of the box and never enlarges the card', () => {
  const card = { width: 420, height: 525 };
  assert.equal(fitCardScale({ width: 210, height: 2000 }, card), 0.5);
  assert.equal(fitCardScale({ width: 2000, height: 262.5 }, card), 0.5);
  assert.equal(fitCardScale({ width: 2000, height: 2000 }, card), 1);
  assert.equal(fitCardScale({ width: 0, height: 100 }, card), 0);
  assert.equal(fitCardScale({ width: 840, height: 2000 }, card, Infinity), 2);
});

test('the thumbnail is the last card with its own photo; the sample photo never replaces it', () => {
  assert.equal(shouldStoreThumbnail({ hasOwnPhoto: true, current: undefined }), true);
  assert.equal(shouldStoreThumbnail({ hasOwnPhoto: true, current: 'data:image/jpeg;base64,A' }), true);
  assert.equal(shouldStoreThumbnail({ hasOwnPhoto: false, current: undefined }), true);
  assert.equal(shouldStoreThumbnail({ hasOwnPhoto: false, current: 'data:image/jpeg;base64,A' }), false);
});

test('the title is the one corrected on the card, without highlight marks, and the search finds it', () => {
  const generated = item('a', 'Despiste en la ruta', 'El Diario');
  const corrected = { ...generated, cardEdits: { headline: 'Choque en la [[ruta 14]]' } };
  assert.equal(publicationTitle(generated), 'Despiste en la ruta');
  assert.equal(publicationTitle(corrected), 'Choque en la ruta 14');
  assert.equal(publicationTitle({ ...generated, cardEdits: { headline: ' ' } }), 'Despiste en la ruta');
  assert.deepEqual(filterPublications([corrected], 'all', 'ruta 14'), [corrected]);
});
