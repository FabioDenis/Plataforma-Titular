import * as cheerio from 'cheerio';

/**
 * Shortest body accepted as an article. With less than this the page did not give us the note (paywall, content
 * rendered by JavaScript), and generating from it makes the model fill the gaps with invented information.
 */
export const MIN_BODY_LENGTH = 150;
/** From this length a text is surely the whole note, not a summary or a loose paragraph. */
const FULL_TEXT_LENGTH = 600;
const MIN_PARAGRAPH_LENGTH = 35;

export interface ParsedArticle {
  title: string;
  subtitle: string;
  /** Text of the note itself; empty when the page does not include it. Never the summary. */
  body: string;
  category: string;
  publishedAt: string;
  author: string;
  publisher: string;
  /** False for home pages and sections, which list notes instead of being one. */
  isArticle: boolean;
}

type JsonObject = Record<string, any>;

const collapse = (text: unknown): string => (typeof text === 'string' ? text.replace(/\s+/g, ' ').trim() : '');

/** Text of an HTML fragment, one paragraph per block. */
function htmlToText(html: string): string {
  const $ = cheerio.load(html.replace(/<\/(p|h[1-6]|li|blockquote|div)>|<br\s*\/?>/gi, '$&\n\n'));
  const text = $.root().text();
  // Some sites encode the accents twice (&amp;eacute;), which leaves a visible entity after one decoding.
  return (/&(#\d+|[a-z]+);/i.test(text) ? cheerio.load(text.replace(/</g, '&lt;')).root().text() : text)
    .split(/\n\s*\n/)
    .map(collapse)
    .filter(Boolean)
    .join('\n\n');
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** Every object found in the JSON-LD blocks, with arrays and @graph flattened. */
function jsonLdObjects($: cheerio.CheerioAPI): JsonObject[] {
  const found: JsonObject[] = [];
  const visit = (value: unknown) => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') {
      found.push(value as JsonObject);
      visit((value as JsonObject)['@graph']);
    }
  };
  $('script[type="application/ld+json"]').each((_, el) => visit(parseJson($(el).text())));
  return found;
}

const isArticleType = (data: JsonObject) => [data['@type']].flat().some((type) => /Article|LiveBlogPosting|BlogPosting/.test(String(type)));

/** Reads the object assigned to `marker` in a script, up to its matching closing brace. */
function readAssignedObject(script: string, marker: string): JsonObject | null {
  const at = script.indexOf(marker);
  if (at < 0) return null;
  const start = script.indexOf('{', at + marker.length);
  if (start < 0) return null;
  let depth = 0;
  let inString = false;
  for (let i = start; i < script.length; i += 1) {
    const char = script[i];
    if (inString) {
      if (char === '\\') i += 1;
      else if (char === '"') inString = false;
    } else if (char === '"') inString = true;
    else if (char === '{') depth += 1;
    else if (char === '}' && --depth === 0) return parseJson(script.slice(start, i + 1)) as JsonObject | null;
  }
  return null;
}

/** Body of Arc Publishing sites (Página|12, Infobae, La Nación, TN), present even when the page is drawn by JavaScript. */
function arcBody($: cheerio.CheerioAPI): string {
  let body = '';
  $('script:not([src])').each((_, el) => {
    const script = $(el).text();
    if (!script.includes('Fusion.globalContent')) return;
    const elements = readAssignedObject(script, 'Fusion.globalContent=')?.content_elements;
    if (!Array.isArray(elements)) return;
    body = elements
      .filter((element) => element?.type === 'text' && typeof element.content === 'string')
      .map((element) => htmlToText(element.content))
      .filter(Boolean)
      .join('\n\n');
    return false;
  });
  return body;
}

const NOISE = [
  /copyright|todos los derechos reservados|registro de (la )?propiedad intelectual/i,
  /\[email\s*protected\]/i,
  /^\W*(leé|lee|mirá|mira|te puede interesar|seguí leyendo|ver) (también|además|más)?\s*:/i,
  /^\W*te puede interesar/i,
  /^\W*(recibí|suscribite|suscríbete|registrate|sumate).{0,60}(mail|newsletter|canal|whatsapp|noticias)/i,
  /(suscribirte|registrarte).{0,40}aceptás|darte de baja cuando quieras/i,
];

function cleanBody(text: string): string {
  const seen = new Set<string>();
  return text
    .split('\n\n')
    .map(collapse)
    .filter((paragraph) => {
      if (!paragraph || seen.has(paragraph) || NOISE.some((pattern) => pattern.test(paragraph))) return false;
      seen.add(paragraph);
      return true;
    })
    .join('\n\n');
}

const ARTICLE_CONTAINERS = [
  '[itemprop="articleBody"]',
  '.entry-content',
  '.post-content',
  '.story-body',
  '.cuerpo-nota',
  '#cuerpo-nota',
  '.nota-body',
  'article',
  'main',
  'body',
];

/** Paragraphs of the most specific container that holds the note, so lists of other notes stay out. */
function visibleBody($: cheerio.CheerioAPI): string {
  let best = '';
  for (const selector of ARTICLE_CONTAINERS) {
    const paragraphs: string[] = [];
    $(selector)
      .find('p')
      .each((_, el) => {
        const text = collapse($(el).text());
        if (text.length > MIN_PARAGRAPH_LENGTH) paragraphs.push(text);
      });
    const body = cleanBody(paragraphs.join('\n\n'));
    if (body.length >= FULL_TEXT_LENGTH) return body;
    if (body.length > best.length) best = body;
  }
  return best;
}

const comparable = (text: string) => text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');

/** Removes the outlet name some sites append to the title. Other separators belong to the title. */
function withoutOutletName(title: string, publisher: string, hostname: string): string {
  const outletNames = [publisher, hostname, hostname.split('.')[0]].map(comparable).filter(Boolean);
  // The outlet name may contain the separator itself (Página|12), so every separator is tried.
  for (const match of title.matchAll(/\s+[-–—|]\s+|\s*\|\s*/g)) {
    if (match.index && outletNames.includes(comparable(title.slice(match.index + match[0].length)))) {
      return title.slice(0, match.index).trim();
    }
  }
  return title;
}

const GENERIC_SECTIONS = new Set(['noticias', 'noticia', 'nota', 'notas', 'home', 'inicio', 'portada', 'articulo', 'news']);

function pickCategory(candidates: unknown[]): string {
  for (const candidate of candidates) {
    const name = collapse(candidate);
    if (!name || name.length > 25 || GENERIC_SECTIONS.has(comparable(name))) continue;
    return name.charAt(0).toUpperCase() + name.slice(1);
  }
  return 'General';
}

export function parseArticle(html: string, url: string): ParsedArticle {
  const $ = cheerio.load(html);
  const { hostname: fullHostname, pathname } = new URL(url);
  const hostname = fullHostname.replace(/^www\./, '');
  const meta = (name: string) => collapse($(`meta[property="${name}"], meta[name="${name}"]`).first().attr('content'));

  // Structured data lives in scripts, so it is read before removing them.
  const jsonLd = jsonLdObjects($);
  const articleData = jsonLd.find((data) => isArticleType(data) && data.articleBody) ?? jsonLd.find(isArticleType);
  const structuredBody = [
    cleanBody(typeof articleData?.articleBody === 'string' ? htmlToText(articleData.articleBody) : ''),
    cleanBody(arcBody($)),
  ].reduce((longest, body) => (body.length > longest.length ? body : longest), '');

  $(
    'script, style, iframe, nav, footer, noscript, svg, .ads, .advertisement, #comments, .banner, .related, .social-share, aside, .widget, .pop-up, .sidebar, .comments, .footer, .menu, .nav, .ad, .share-buttons'
  ).remove();

  const fallbackName = hostname.split('.')[0];
  const publisher =
    meta('og:site_name') || meta('twitter:site').replace(/^@/, '') || fallbackName.charAt(0).toUpperCase() + fallbackName.slice(1);

  const rawTitle =
    meta('og:title') ||
    meta('twitter:title') ||
    collapse($('h1.entry-title, h1.post-title, h1.story-title, h1.title, h1').first().text()) ||
    collapse($('title').text());

  const subtitle =
    meta('og:description') ||
    meta('description') ||
    meta('twitter:description') ||
    collapse($('.bajada, .excerpt, .lead, h2').first().text());

  const body =
    structuredBody.length >= FULL_TEXT_LENGTH
      ? structuredBody
      : [structuredBody, visibleBody($)].reduce((longest, text) => (text.length > longest.length ? text : longest));

  const breadcrumb = $('.breadcrumb, .breadcrumbs').first().find('a').toArray().reverse().map((el) => $(el).text());
  const category = pickCategory([
    meta('article:section'),
    ...[articleData?.articleSection].flat(),
    ...breadcrumb,
    $('.category, .section-name, a[rel~="category"]').first().text(),
  ]);

  const structuredAuthor = [articleData?.author].flat()[0];
  const author =
    meta('author') ||
    collapse(typeof structuredAuthor === 'string' ? structuredAuthor : structuredAuthor?.name) ||
    meta('article:author').replace(/^https?:.*/, '') ||
    collapse($('.author, .byline, .autor').first().text()) ||
    `Redacción ${publisher}`;

  const publishedAt =
    meta('article:published_time') ||
    collapse(articleData?.datePublished) ||
    collapse($('time').first().attr('datetime')) ||
    collapse($('time').first().text());

  const declaresArticle = Boolean(articleData) || meta('og:type') === 'article' || Boolean(meta('article:published_time'));
  // Some small outlets declare their notes as a plain website; a long text tells them apart from a section.
  const lengthToBeArticle = meta('og:type') ? FULL_TEXT_LENGTH : MIN_BODY_LENGTH;
  const isHomePage = pathname === '/' || pathname === '';

  return {
    title: withoutOutletName(rawTitle, publisher, hostname),
    subtitle,
    body,
    category,
    publishedAt,
    author,
    publisher,
    isArticle: !isHomePage && (declaresArticle || body.length >= lengthToBeArticle),
  };
}
