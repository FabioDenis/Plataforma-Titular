import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { renderServiceWorker } from './vitePlugin';

const ORIGIN = 'https://titular.test';
const FILES = ['/assets/app-1.js', '/icons/icon-192.png'];

type Handler = (event: any) => void;

/** Runs the real service worker against an in-memory cache and a scripted network. */
function startWorker(options: { build?: string; caches?: Map<string, Map<string, Response>> } = {}) {
  const store = options.caches ?? new Map<string, Map<string, Response>>();
  const handlers: Record<string, Handler> = {};
  const messages: unknown[] = [];
  const requested: string[] = [];
  let network: (path: string) => Response | Promise<Response> = (path) =>
    new Response(`network ${path}`, { headers: { 'content-type': path.endsWith('.js') ? 'text/javascript' : path.endsWith('.png') ? 'image/png' : 'text/html' } });

  const toPath = (input: any) => new URL(typeof input === 'string' ? input : input.url, ORIGIN).pathname;
  const openCache = (name: string) => {
    if (!store.has(name)) store.set(name, new Map());
    const entries = store.get(name)!;
    return {
      put: async (key: any, response: Response) => void entries.set(toPath(key), response),
      match: async (key: any) => entries.get(toPath(key))?.clone(),
    };
  };
  const self: any = {
    location: { origin: ORIGIN },
    addEventListener: (type: string, handler: Handler) => (handlers[type] = handler),
    skipWaiting: async () => undefined,
    clients: { claim: async () => undefined, matchAll: async () => [{ postMessage: (message: unknown) => messages.push(message) }] },
  };
  vm.runInNewContext(renderServiceWorker(readFileSync('pwa/sw.js', 'utf8'), options.build ?? 'b2', FILES), {
    self,
    URL,
    Response,
    Promise,
    setTimeout,
    clearTimeout,
    caches: { open: async (name: string) => openCache(name), keys: async () => [...store.keys()], delete: async (name: string) => store.delete(name) },
    fetch: async (input: any) => {
      const path = toPath(input);
      requested.push(path);
      return network(path);
    },
  });

  const lifecycle = async (type: string) => {
    let done: Promise<unknown> = Promise.resolve();
    handlers[type]({ waitUntil: (promise: Promise<unknown>) => (done = promise) });
    await done;
  };
  /** Undefined means the worker left the request to the browser. */
  const request = async (url: string, init: { method?: string; mode?: string } = {}): Promise<Response | undefined> => {
    let answer: Promise<Response> | undefined;
    handlers.fetch({
      request: { url: new URL(url, ORIGIN).href, method: init.method ?? 'GET', mode: init.mode ?? 'cors' },
      respondWith: (promise: Promise<Response>) => (answer = promise),
    });
    return answer;
  };
  return { store, messages, requested, lifecycle, request, setNetwork: (next: typeof network) => (network = next) };
}

const offline = () => {
  throw new TypeError('Failed to fetch');
};

test('without connection the installed app opens from the cache, on any address', async () => {
  const worker = startWorker();
  await worker.lifecycle('install');
  worker.setNetwork(offline);
  assert.equal(await (await worker.request('/', { mode: 'navigate' }))!.text(), 'network /index.html');
  assert.equal(await (await worker.request('/cualquier-cosa', { mode: 'navigate' }))!.text(), 'network /index.html');
  assert.equal(await (await worker.request('/assets/app-1.js'))!.text(), 'network /assets/app-1.js');
});

test('with connection a page always comes from the network, so a deploy is seen at once', async () => {
  const worker = startWorker();
  await worker.lifecycle('install');
  worker.setNetwork(() => new Response('new deploy'));
  assert.equal(await (await worker.request('/', { mode: 'navigate' }))!.text(), 'new deploy');
});

test('a server failure on a page falls back to the cached app', async () => {
  const worker = startWorker();
  await worker.lifecycle('install');
  worker.setNetwork(() => new Response('down', { status: 503 }));
  assert.equal(await (await worker.request('/', { mode: 'navigate' }))!.text(), 'network /index.html');
});

test('data never goes through the worker: API, sign-in, other origins, writes and unknown files', async () => {
  const worker = startWorker();
  await worker.lifecycle('install');
  assert.equal(await worker.request('/api/extract'), undefined);
  assert.equal(await worker.request('/api/meta/oauth/callback', { mode: 'navigate' }), undefined);
  assert.equal(await worker.request('/__/auth/handler', { mode: 'navigate' }), undefined);
  assert.equal(await worker.request('https://firestore.googleapis.com/x'), undefined);
  assert.equal(await worker.request('/', { method: 'POST', mode: 'navigate' }), undefined);
  assert.equal(await worker.request('/assets/of-another-build.js'), undefined);
  assert.deepEqual([...worker.store.keys()], ['titular-b2']);
  assert.deepEqual([...worker.store.get('titular-b2')!.keys()].sort(), ['/assets/app-1.js', '/icons/icon-192.png', '/index.html']);
});

test('the build files are served from the cache without asking the network again', async () => {
  const worker = startWorker();
  await worker.lifecycle('install');
  const before = worker.requested.length;
  await worker.request('/assets/app-1.js');
  assert.equal(worker.requested.length, before);
});

test('a new build removes the previous cache, leaves the ones of others and announces itself', async () => {
  const caches = new Map([['titular-b1', new Map<string, Response>()], ['otra-app', new Map<string, Response>()]]);
  const worker = startWorker({ build: 'b2', caches });
  await worker.lifecycle('install');
  await worker.lifecycle('activate');
  assert.deepEqual([...caches.keys()].sort(), ['otra-app', 'titular-b2']);
  assert.deepEqual(JSON.parse(JSON.stringify(worker.messages)), [{ type: 'titular-build', build: 'b2' }]);
});

test('the installation fails when hosting answers the page instead of a file, so a broken cache is never used', async () => {
  const worker = startWorker();
  worker.setNetwork(() => new Response('<html>', { headers: { 'content-type': 'text/html' } }));
  await assert.rejects(worker.lifecycle('install'), /app-1\.js/);
  const missing = startWorker();
  missing.setNetwork(() => new Response('', { status: 404 }));
  await assert.rejects(missing.lifecycle('install'));
});
