import test from 'node:test';
import assert from 'node:assert/strict';
import { MIN_BODY_LENGTH, parseArticle } from './article-parser';

const URL_NOTE = 'https://www.diario.com.ar/politica/2026/12/22/una-nota/';
const paragraph = (n: number) => `Párrafo ${n} de la nota con información verificada sobre el hecho principal del día en la provincia.`;
const BODY = [1, 2, 3, 4].map(paragraph);

const page = (head: string, body = '') => `<html><head>${head}</head><body>${body}</body></html>`;
const og = (title: string, extra = '') =>
  `<meta property="og:type" content="article"><meta property="og:site_name" content="Diario Uno">
   <meta property="og:title" content="${title}"><meta property="og:description" content="La bajada de la nota.">${extra}`;
const ld = (data: unknown) => `<script type="application/ld+json">${JSON.stringify(data)}</script>`;

test('the body is read from the visible paragraphs of the article', () => {
  const article = parseArticle(page(og('Una nota'), `<article>${BODY.map((p) => `<p>${p}</p>`).join('')}</article>`), URL_NOTE);
  assert.equal(article.body, BODY.join('\n\n'));
  assert.equal(article.title, 'Una nota');
  assert.equal(article.subtitle, 'La bajada de la nota.');
  assert.equal(article.isArticle, true);
});

test('the body is read from JSON-LD, also inside @graph, without its HTML', () => {
  const data = { '@graph': [{ '@type': 'WebPage' }, { '@type': ['NewsArticle'], articleBody: `<p>${BODY.join('</p><p>')}</p> &quot;cita&quot;`, author: [{ name: 'Ana Pérez' }] }] };
  const article = parseArticle(page(og('Una nota') + ld(data)), URL_NOTE);
  assert.match(article.body, /^Párrafo 1 /);
  assert.match(article.body, /"cita"$/);
  assert.doesNotMatch(article.body, /[<>]/);
  assert.equal(article.author, 'Ana Pérez');
});

test('accents encoded twice by the site are decoded', () => {
  const data = { '@type': 'NewsArticle', articleBody: `Mois&amp;eacute;s Bertoni. ${BODY.join(' ')}` };
  assert.match(parseArticle(page(og('Una nota') + ld(data)), URL_NOTE).body, /^Moisés Bertoni/);
});

test('the body is read from the page data of Arc sites that render it with JavaScript', () => {
  const content = { type: 'story', content_elements: [...BODY.map((p) => ({ type: 'text', content: `<b>${p}</b>` })), { type: 'image', caption: 'no va }; Fusion.x' }] };
  const article = parseArticle(page(og('Una nota'), `<script>Fusion.contextPath="/pf";Fusion.globalContent=${JSON.stringify(content)};Fusion.arcSite="x";</script>`), URL_NOTE);
  assert.equal(article.body, BODY.join('\n\n'));
});

test('a page without body reports it empty instead of passing the summary off as the article', () => {
  const article = parseArticle(page(og('Una nota')), URL_NOTE);
  assert.equal(article.body, '');
  assert.ok(article.body.length < MIN_BODY_LENGTH);
  assert.equal(article.isArticle, true);
});

test('broken page data is ignored', () => {
  const html = page(og('Una nota') + '<script type="application/ld+json">{ roto </script>', `<script>Fusion.globalContent={"a":;</script><article>${BODY.map((p) => `<p>${p}</p>`).join('')}</article>`);
  assert.equal(parseArticle(html, URL_NOTE).body, BODY.join('\n\n'));
});

test('contact data, legal notices, promos and repeated paragraphs are left out of the body', () => {
  const noise = [
    '| Dirección Postal | Coronel López 2138 - 6° piso - Posadas - Registro de Propiedad Intelectual N° 5.197.226',
    '[email protected][email protected]Teléfono: +54(0376)4420407WhatsApp: +54(0376)4698426',
    'Recibí en tu mail todas las noticias, historias y análisis de los periodistas de Clarín',
    'Leé también: todas las cotizaciones del dólar del lunes 21 de diciembre de 2026.',
    'Copyright 2026 Diario Uno, todos los derechos reservados para todo el territorio.',
    'Al suscribirte aceptás recibir el newsletter de Misiones Online. Podés darte de baja cuando quieras.',
    BODY[0],
  ];
  const html = page(og('Una nota'), `<article>${[...BODY, ...noise].map((p) => `<p>${p}</p>`).join('')}</article>`);
  assert.equal(parseArticle(html, URL_NOTE).body, BODY.join('\n\n'));
});

test('quotes that mention a phone or the postal service stay in the body', () => {
  const quote = '“Me escribieron por WhatsApp y dejé mi teléfono en la dirección postal del organismo”, contó la vecina.';
  const html = page(og('Una nota'), `<article>${[...BODY, quote].map((p) => `<p>${p}</p>`).join('')}</article>`);
  assert.ok(parseArticle(html, URL_NOTE).body.endsWith(quote));
});

test('only the outlet name is removed from the end of the title', () => {
  const title = (value: string, site = 'Diario Uno') =>
    parseArticle(page(`<meta property="og:site_name" content="${site}"><meta property="og:title" content="${value}">`), URL_NOTE).title;
  assert.equal(title('Boca - River: a qué hora juegan'), 'Boca - River: a qué hora juegan');
  assert.equal(title('Boca - River: a qué hora juegan - Diario Uno'), 'Boca - River: a qué hora juegan');
  assert.equal(title('Una nota | Diario Uno'), 'Una nota');
  assert.equal(title('Una nota – Página|12', 'Página|12'), 'Una nota');
  assert.equal(title('Una nota | diario.com.ar'), 'Una nota');
  assert.equal(title('Dólar hoy | Minuto a minuto'), 'Dólar hoy | Minuto a minuto');
});

test('the category comes from clean data; generic sections fall back to General', () => {
  const category = (head: string, body = '') => parseArticle(page(og('Una nota', head), body), URL_NOTE).category;
  assert.equal(category('<meta property="article:section" content="politica">'), 'Politica');
  assert.equal(category('<meta property="article:section" content="noticias">'), 'General');
  assert.equal(category(ld({ '@type': 'NewsArticle', articleSection: ['Economía', 'Dólar'] })), 'Economía');
  assert.equal(category('', '<div class="breadcrumb"><a>tn</a><a>Economía</a></div>'), 'Economía');
  assert.equal(category(''), 'General');
});

test('home pages and sections are not articles; a note without metadata still is', () => {
  const list = `<main>${BODY.map((p) => `<p>${p}</p>`).join('')}</main>`;
  const website = '<meta property="og:type" content="website"><meta property="og:title" content="Noticias de hoy">';
  assert.equal(parseArticle(page(website, list), 'https://www.diario.com.ar/').isArticle, false);
  assert.equal(parseArticle(page(website), 'https://www.diario.com.ar/negocios/').isArticle, false);
  assert.equal(parseArticle(page(website, `<main><p>${BODY[0]}</p><p>${BODY[1]}</p></main>`), 'https://www.diario.com.ar/negocios/').isArticle, false);
  const longNote = Array.from({ length: 8 }, (_, i) => `<p>${paragraph(i)}</p>`).join('');
  assert.equal(parseArticle(page(website, `<article>${longNote}</article>`), 'https://www.diario.com.ar/una-nota/').isArticle, true);
  assert.equal(parseArticle(page('<title>Una nota de blog</title>', list), 'https://blog.ar/una-nota').isArticle, true);
});
