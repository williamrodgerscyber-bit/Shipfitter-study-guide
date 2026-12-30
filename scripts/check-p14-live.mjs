import { chromium } from 'playwright';

const pageRoot = process.argv[2];
if (!pageRoot) throw new Error('Usage: node scripts/check-p14-live.mjs <github-pages-base-url>');
if (!pageRoot.startsWith('https://')) throw new Error('The published Pages URL must use HTTPS.');

const demoUrl = new URL('demo/', pageRoot.endsWith('/') ? pageRoot : pageRoot + '/').href;
const expectedVersion = 'app-shell-p14-2026-12-30-1';
const failures = [];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function waitForServiceWorker(page) {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    try {
      await page.waitForLoadState('load', { timeout: 30000 });
      await page.evaluate(() => Promise.race([
        navigator.serviceWorker.ready.then(() => true),
        new Promise((_, reject) => setTimeout(() => reject(new Error('service worker ready timeout')), 20000)),
      ]));
      await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), { timeout: 30000 });
      return;
    } catch (error) {
      if (/Execution context was destroyed|navigation|context.*destroyed/i.test(String(error))) {
        await page.waitForLoadState('load', { timeout: 30000 }).catch(() => {});
        continue;
      }
      throw error;
    }
  }
  throw new Error('Live service worker did not settle after update reloads.');
}

async function getOk(url, label) {
  let last;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    try {
      const response = await fetch(url, { redirect: 'follow', cache: 'no-store' });
      if (response.ok) return response;
      last = new Error(`${label}: HTTP ${response.status}`);
    } catch (error) {
      last = error;
    }
    await sleep(5000);
  }
  throw new Error(`${label} did not become available: ${last}`);
}

const htmlResponse = await getOk(demoUrl, 'Demo HTML');
const html = await htmlResponse.text();
if (!html.includes('Shipfitter Trainer')) failures.push('Demo HTML is missing the app title.');
if (!html.includes(expectedVersion)) failures.push('Demo HTML build marker does not match the P14 release version.');

const swUrl = new URL('sw.js', demoUrl).href;
const manifestUrl = new URL('manifest.webmanifest', demoUrl).href;
const swResponse = await getOk(swUrl, 'Service worker');
const swText = await swResponse.text();
if (!swText.includes(`const VERSION = '${expectedVersion}'`)) failures.push('Published service worker version does not match the P14 build.');

const manifestResponse = await getOk(manifestUrl, 'Web app manifest');
const manifest = await manifestResponse.json();
if (manifest.scope !== './' || manifest.start_url !== './') failures.push('Manifest scope/start_url are not relative to the demo folder.');

for (const icon of ['icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png']) {
  await getOk(new URL(icon, demoUrl).href, icon);
}

const browser = await chromium.launch();
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 1,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const pageErrors = [];
  const externalRequests = [];
  const failedRequests = [];
  page.on('pageerror', (error) => pageErrors.push(String(error)));
  page.on('console', (message) => { if (message.type() === 'error') pageErrors.push(message.text()); });
  page.on('request', (request) => {
    if (new URL(request.url()).origin !== new URL(demoUrl).origin) externalRequests.push(request.url());
  });
  page.on('requestfailed', (request) => failedRequests.push(`${request.url()} — ${request.failure()?.errorText || 'failed'}`));

  await page.goto(demoUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('[data-testid="p05-home"]', { timeout: 45000 });
  await waitForServiceWorker(page);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), { timeout: 30000 }).catch(async () => {
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), { timeout: 30000 });
  });

  const pwa = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const cacheKeys = await caches.keys();
    const root = document.documentElement;
    return {
      controller: navigator.serviceWorker.controller?.scriptURL || null,
      scope: registration.scope,
      cacheKeys,
      horizontalOverflow: root.scrollWidth - window.innerWidth,
      homeVisible: Boolean(document.querySelector('[data-testid="p05-home"]')),
      appBuild: document.querySelector('.sf-shell')?.getAttribute('data-build') || '',
    };
  });
  if (!pwa.controller || !pwa.controller.endsWith('/demo/sw.js')) failures.push('The page is not controlled by the demo service worker.');
  if (!pwa.scope.endsWith('/demo/')) failures.push('The service-worker scope is not limited to /demo/.');
  const expectedCache = `sf-trainer:${new URL(pwa.scope).pathname}:${expectedVersion}`;
  if (!pwa.cacheKeys.includes(expectedCache)) failures.push(`Expected offline cache missing: ${expectedCache}`);
  if (pwa.horizontalOverflow > 0) failures.push(`Mobile page has ${pwa.horizontalOverflow}px horizontal overflow.`);
  if (!pwa.homeVisible) failures.push('P05 home screen did not render.');
  if (pwa.appBuild !== expectedVersion) failures.push('Rendered app build marker does not match the P14 release version.');

  const assets = await page.evaluate(() => [...document.querySelectorAll('script[src], link[rel="stylesheet"][href]')]
    .map((element) => element.src || element.href)
    .filter((url) => url.includes('/assets/')));
  for (const asset of assets) await getOk(asset, 'Built asset');

  if (externalRequests.length) failures.push('External requests were made: ' + externalRequests.join(', '));
  if (failedRequests.length) failures.push('Requests failed before offline test: ' + failedRequests.join('; '));
  if (pageErrors.length) failures.push('Browser errors: ' + pageErrors.join('; '));

  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('[data-testid="p05-home"]', { timeout: 30000 });
  const offline = await page.evaluate(() => ({
    online: navigator.onLine,
    homeVisible: Boolean(document.querySelector('[data-testid="p05-home"]')),
    horizontalOverflow: document.documentElement.scrollWidth - window.innerWidth,
  }));
  if (offline.online) failures.push('Browser did not enter offline mode.');
  if (!offline.homeVisible) failures.push('The app did not render from cache while offline.');
  if (offline.horizontalOverflow > 0) failures.push('Offline mobile view has horizontal overflow.');
  await context.setOffline(false);
  await context.close();
} finally {
  await browser.close();
}

if (failures.length) {
  console.error('P14 live HTTPS/offline verification failed:', failures);
  process.exitCode = 1;
} else {
  console.log('PASS P14 live verification:', { demoUrl, expectedVersion, offline: true, mobileViewport: '390x844', externalRequests: 0 });
}
