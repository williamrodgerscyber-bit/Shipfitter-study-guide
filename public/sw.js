/* Shipfitter Trainer - offline app shell. Same-origin requests only. */
const CACHE = 'sf-paper-shell-v3';
const HTML_HEADERS = { 'Content-Type': 'text/html; charset=utf-8' };
// Local install files. Same origin only, so the app still makes zero external requests.
const SHELL_FILES = [
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
];

async function fetchShell() {
  const response = await fetch('/index.html', { cache: 'reload' });
  if (!response.ok) throw new Error('Cannot fetch the app shell.');
  return response.text();
}

async function cacheHtml(cache, html) {
  await cache.put('/index.html', new Response(html, { headers: HTML_HEADERS }));
  await cache.put('/', new Response(html, { headers: HTML_HEADERS }));
}

async function precache() {
  const cache = await caches.open(CACHE);
  const html = await fetchShell();
  await cacheHtml(cache, html);
  const assetUrls = Array.from(html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)).map((match) => match[1]);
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
      await Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)));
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
          const cached = (await cache.match('/index.html')) || (await cache.match('/'));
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
