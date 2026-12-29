/* Shipfitter Trainer - offline app shell. Same-origin requests only. */
// Cache names are owned per app folder, e.g. "sf-trainer:/demo/:v4-cockpit".
// Version bump + full same-folder wipe: a stale chalkboard shell can never survive an update.
const VERSION = 'v4-cockpit-2026-12-28-4';
const VERSION = 'v4-cockpit-2026-12-29-1';
const SCOPE_PATH = new URL(self.registration.scope).pathname;
const PREFIX = `sf-trainer:${SCOPE_PATH}:`;
const CACHE = `${PREFIX}${VERSION}`;
// Legacy names that belong to THIS exact app folder only. Never delete another folder's cache:
// /preview-slice1/ owns sf-paper-shell-v4, and other folders own their own sf-trainer/sf-cockpit caches.
const OWNED_LEGACY = [
  `sf-cockpit-v2:${self.registration.scope}`, // Slice 2 preview in this exact scope before v3
  ...(SCOPE_PATH.endsWith('/demo/') ? ['sft-v7-atomic-workbench'] : []), // old /demo/ game only
];
const isOwnedOld = (key) => key !== CACHE && (key.startsWith(PREFIX) || OWNED_LEGACY.includes(key));
// Paths resolve against the service worker's own folder, so the app works at / or in a subfolder.
const BASE = new URL('./', self.location.href).href;
const at = (p) => new URL(p, BASE).href;
const HTML_HEADERS = { 'Content-Type': 'text/html; charset=utf-8' };
// A deploy can briefly answer a new asset path with the SPA index.html (200, text/html).
// Never store HTML as CSS/JS: that leaves the page unstyled forever offline.
const looksHtml = (response) => (response.headers.get('content-type') || '').includes('text/html');
const isAssetUrl = (url) => url.includes('/assets/');
async function isValidCachedAsset(cache, url) {
  const hit = await cache.match(url);
  if (!hit) return false;
  if (isAssetUrl(url) && looksHtml(hit)) {
    await cache.delete(url);
    return false;
  }
  return true;
}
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

async function dropOldAssets(cache, html) {
  const keep = new Set([at('index.html'), BASE, ...assetUrlsOf(html), ...SHELL_FILES]);
  const keys = await cache.keys();
  await Promise.all(
    keys.filter((req) => req.url.includes('/assets/') && !keep.has(req.url)).map((req) => cache.delete(req)),
  );
}

async function precache() {
  const cache = await caches.open(CACHE);
  const html = await fetchShell();
  await cacheHtml(cache, html);
  await dropOldAssets(cache, html);
  for (const url of [...assetUrlsOf(html), ...SHELL_FILES]) {
    try {
      const response = await fetch(url, { cache: 'reload' });
      if (response.ok && !(isAssetUrl(url) && looksHtml(response))) await cache.put(url, response.clone());
    } catch {
      // One missing file does not stop the service worker from installing.
    }
  }
}

/** Another app's worker or a wipe may have cleared Cache Storage. When online, quietly put our shell back. */
async function healIfEmptied() {
  try {
    const cache = await caches.open(CACHE);
    const html = await cache.match(at('index.html'));
    if (!html) return precache();
    const missing = [];
    for (const url of assetUrlsOf(await html.clone().text())) if (!(await isValidCachedAsset(cache, url))) missing.push(url);
    if (missing.length) await precache();
  } catch {
    // Offline or blocked: try again on the next visit.
  }
}

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('install', (event) => {
  event.waitUntil(precache().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      const oldKeys = keys.filter(isOwnedOld);
      // Wipe only this app folder's older caches. Never another folder's trainer cache.
      await Promise.all(oldKeys.map((key) => caches.delete(key)));
      await self.clients.claim();
      // First load after a deploy: the old page was served by the old worker and has no new reload code.
      // Do NOT await client.navigate() inside activate: navigation waits for activation to finish and deadlocks.
      // Let activate resolve first, then reload controlled pages from a macrotask.
      if (oldKeys.length) {
        const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
        setTimeout(() => {
          clients.forEach((client) => {
            if (!client.url) return;
            try {
              client.postMessage({ type: 'SW_UPDATED' });
            } catch {
              // Old pages may not listen; navigation below still handles them.
            }
            if (typeof client.navigate === 'function') {
              client.navigate(client.url).catch(() => undefined);
            }
          });
        }, 0);
      }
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
          const fresh = await fetch(request, { cache: 'no-store' });
          if (fresh && fresh.ok) {
            const html = await fresh.clone().text();
            await cacheHtml(cache, html);
            await dropOldAssets(cache, html);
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
      if (cached) {
        if (!(isAssetUrl(url.href) && looksHtml(cached))) return cached;
        await cache.delete(request);
      }
      const fresh = await fetch(request);
      if (fresh && fresh.ok && !(isAssetUrl(url.href) && looksHtml(fresh))) await cache.put(request, fresh.clone());
      return fresh;
    })(),
  );
});
