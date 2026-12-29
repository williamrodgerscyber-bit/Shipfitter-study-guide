/* Shipfitter Trainer Slice 1 - offline app shell. Same-origin requests only. */
// Cache ownership is scoped to this exact app folder. Never delete another folder's caches
// (including /demo/, /preview-slice2/ or any shared legacy cache).
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const PREFIX = `sf-trainer:${SCOPE_PATH}:`;
const CACHE = `${PREFIX}v4-slice1`;
const isOwnedOld = (key) => key !== CACHE && key.startsWith(PREFIX);
// Paths resolve against the service worker's own folder, so the app works at / or in a subfolder.
const BASE = new URL('./', self.location.href).href;
const at = (p) => new URL(p, BASE).href;
const HTML_HEADERS = { 'Content-Type': 'text/html; charset=utf-8' };
// Local install files. Same origin only, so the app still makes zero external requests.
const SHELL_FILES = [
  at('manifest.webmanifest'),
  at('icons/icon-192.png'),
  at('icons/icon-512.png'),
  at('icons/icon-maskable-512.png'),
  at('icons/apple-touch-icon.png'),
];

async function fetchShell() {
  const response = await fetch(at('index.html'), { cache: 'reload' });
  if (!response.ok) throw new Error('Cannot fetch the app shell.');
  return response.text();
}

async function cacheHtml(cache, html) {
  await cache.put(at('index.html'), new Response(html, { headers: HTML_HEADERS }));
  await cache.put(BASE, new Response(html, { headers: HTML_HEADERS }));
}

async function precache() {
  const cache = await caches.open(CACHE);
  const html = await fetchShell();
  await cacheHtml(cache, html);
  const assetUrls = Array.from(html.matchAll(/(?:src|href)="((?:\.\/|\/)?[^"]*assets\/[^"]+)"/g)).map((match) => at(match[1].replace(/^\//, '')));
  for (const url of [...assetUrls, ...SHELL_FILES]) {
    try {
      const response = await fetch(url, { cache: 'reload' });
      if (response.ok) await cache.put(url, response.clone());
    } catch {
      // One missing file does not stop the service worker from installing.
    }
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter(isOwnedOld).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  // Never touch another origin. The app makes no external requests.
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            const html = await fresh.clone().text();
            await cacheHtml(cache, html);
          }
          return fresh;
        } catch {
          const cached = (await cache.match(at('index.html'))) || (await cache.match(BASE));
          if (cached) return cached;
          throw new Error('Offline and no cached app shell.');
        }
      })(),
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const fresh = await fetch(request);
      if (fresh && fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    })(),
  );
});
