/* Shipfitter Trainer - offline app shell. Same-origin requests only. */
// Every cache this worker owns is named for its own app folder, e.g.
//   "sf-trainer:/Shipfitter-study-guide/demo/:v3"
//   "sf-trainer:/Shipfitter-study-guide/preview-slice2/:v3"
// Cleanup deletes ONLY older caches with this same folder prefix (plus this folder's own legacy names),
// so updating /demo/ never deletes /preview-slice2/ offline files, and the other way round.
const VERSION = 'v3';
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const PREFIX = `sf-trainer:${SCOPE_PATH}:`;
const CACHE = `${PREFIX}${VERSION}`;
// Legacy names this same folder used before (never another folder's cache).
const LEGACY = [
  `sf-cockpit-v2:${self.registration.scope}`, // Slice 2 preview before v3
  ...(SCOPE_PATH.endsWith('/demo/') ? ['sft-v7-atomic-workbench'] : []), // the old /demo/ game
];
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

function assetUrlsOf(html) {
  return Array.from(html.matchAll(/(?:src|href)="((?:\.\/|\/)?[^"]*assets\/[^"]+)"/g)).map((match) => at(match[1].replace(/^\//, '')));
}

async function precache() {
  const cache = await caches.open(CACHE);
  const html = await fetchShell();
  await cacheHtml(cache, html);
  for (const url of [...assetUrlsOf(html), ...SHELL_FILES]) {
    try {
      const response = await fetch(url, { cache: 'reload' });
      if (response.ok) await cache.put(url, response.clone());
    } catch {
      // One missing file does not stop the service worker from installing.
    }
  }
}

/** Another app's worker may have cleared Cache Storage. When online, quietly put our shell back. */
async function healIfEmptied() {
  try {
    const cache = await caches.open(CACHE);
    const html = await cache.match(at('index.html'));
    if (!html) return precache();
    const missing = [];
    for (const url of assetUrlsOf(await html.clone().text())) if (!(await cache.match(url))) missing.push(url);
    if (missing.length) await precache();
  } catch {
    // Offline or blocked: try again on the next visit.
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      // Only this folder's own older caches. Never another folder's.
      await Promise.all(
        keys.filter((key) => key !== CACHE && (key.startsWith(PREFIX) || LEGACY.includes(key))).map((key) => caches.delete(key)),
      );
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
        // Known offline: answer from the cache without trying the network.
        if (self.navigator && self.navigator.onLine === false) {
          const cachedFirst = (await cache.match(at('index.html'))) || (await cache.match(BASE));
          if (cachedFirst) return cachedFirst;
        }
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            const html = await fresh.clone().text();
            await cacheHtml(cache, html);
            event.waitUntil(healIfEmptied());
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
