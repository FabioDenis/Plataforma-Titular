/*
 * Titular service worker. The build replaces __BUILD_ID__ and __PRECACHE__ (see vitePlugin.ts).
 *
 * It only stores the files of the build, so the app opens without connection. Newsroom data is never cached:
 * the API, Firebase and any other origin are left to the browser.
 */
const BUILD = '__BUILD_ID__';
const CACHE_PREFIX = 'titular-';
const CACHE = CACHE_PREFIX + BUILD;
const APP_PAGE = '/index.html';
const FILES = __PRECACHE__;
/** With a weak signal the cached app opens after this wait instead of leaving a blank screen. */
const PAGE_TIMEOUT_MS = 4000;

async function store(cache, path) {
  const response = await fetch(path, { cache: 'reload' });
  // Hosting answers unknown paths with the page itself: storing it as a script would break the app.
  const isPage = (response.headers.get('content-type') || '').includes('text/html');
  if (!response.ok || (isPage && path !== APP_PAGE)) throw new Error('Could not store ' + path);
  await cache.put(path, response);
}

async function precache() {
  const cache = await caches.open(CACHE);
  await Promise.all([APP_PAGE, ...FILES].map((path) => store(cache, path)));
}

async function activateBuild() {
  const names = await caches.keys();
  await Promise.all(names.filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE).map((name) => caches.delete(name)));
  await self.clients.claim();
  // Pages opened with a previous build use this to offer the update.
  const pages = await self.clients.matchAll({ type: 'window' });
  pages.forEach((page) => page.postMessage({ type: 'titular-build', build: BUILD }));
}

const fromCache = async (key) => (await caches.open(CACHE)).match(key);

async function openPage(request) {
  const cached = await fromCache(APP_PAGE);
  if (!cached) return fetch(request);
  let timer;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(cached), PAGE_TIMEOUT_MS);
  });
  const network = fetch(request).then(
    (response) => (response.status >= 500 ? cached : response),
    () => cached
  );
  const response = await Promise.race([network, timeout]);
  clearTimeout(timer);
  return response;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(activateBuild());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/__/')) return;

  if (request.mode === 'navigate') {
    event.respondWith(openPage(request));
  } else if (FILES.includes(url.pathname)) {
    event.respondWith(fromCache(url.pathname).then((cached) => cached || fetch(request)));
  }
});
