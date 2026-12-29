#!/usr/bin/env node
/**
 * P05 rendered check: serves the built dist/ app and drives the app shell at
 * 1280x800 (desktop) and 390x844 (phone). Runs axe WCAG 2.2 A/AA on every
 * shell screen, checks all tracks are open from a fresh start, checks the
 * fresh and seeded mistakes/progress states, checks 44px controls and checks
 * no XP/level/lock/score/streak/pass/fail wording in the shell.
 *
 * Usage: npm run build && node scripts/check-p05-shell.mjs
 * Optional: P05_SHOTS=/path writes screenshots of each screen there.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.P05_PORT || 4178);
const ORIGIN = `http://127.0.0.1:${PORT}`;
const SHOTS = process.env.P05_SHOTS || '';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

const FORBIDDEN = /\b(xp|level|levels|locked|lock|locks|unlock|score|scores|scored|streak|streaks|pass|passes|passed|fail|fails|failed|grade|grades)\b/gi;

const SCREENS = [
  { id: 'home', url: '/' },
  { id: 'today', url: '/?view=today' },
  { id: 'tracks', url: '/?view=tracks' },
  { id: 'track', url: '/?view=track&track=ch1-math' },
  { id: 'mistakes', url: '/?view=mistakes' },
  { id: 'progress', url: '/?view=progress' },
  { id: 'settings', url: '/?view=settings' },
];

const VIEWPORTS = [
  { id: 'desktop', width: 1280, height: 800 },
  { id: 'phone', width: 390, height: 844 },
];

const SEED = {
  schemaVersion: 2,
  last: 'dec-add',
  lastJump: false,
  doors: {},
  jobs: {},
  ledger: { 'dec-add.lineup': 2 },
  mastery: { 'dec-add': { reps: 3, cleanReps: 2, streak: 1 } },
  help: {},
  jump: null,
};

const failures = [];
let checks = 0;
function check(ok, label, detail = '') {
  checks++;
  if (!ok) {
    failures.push(`${label}${detail ? `: ${detail}` : ''}`);
    console.log(`  FAIL ${label}${detail ? `: ${detail}` : ''}`);
  }
}

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      const file = path.resolve(DIST, rel);
      if (!file.startsWith(DIST)) {
        res.writeHead(403);
        res.end('forbidden');
        return;
      }
      fs.readFile(file, (err, data) => {
        if (err) {
          fs.readFile(path.join(DIST, 'index.html'), (err2, html) => {
            if (err2) {
              res.writeHead(404);
              res.end('not found');
              return;
            }
            res.writeHead(200, { 'Content-Type': MIME['.html'] });
            res.end(html);
          });
          return;
        }
        res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
        res.end(data);
      });
    });
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

function axeViolationsText(violations) {
  return violations
    .map((v) => `${v.id} (${v.nodes.length}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`)
    .join('; ');
}

async function main() {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error('FAIL dist/index.html missing; run npm run build first');
    process.exit(1);
  }
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = await startServer();
  const browser = await chromium.launch();
  try {
    for (const vp of VIEWPORTS) {
      console.log(`Viewport ${vp.id} ${vp.width}x${vp.height}`);
      const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      const page = await context.newPage();
      const pageErrors = [];
      page.on('pageerror', (e) => pageErrors.push(e.message));

      for (const screen of SCREENS) {
        await page.goto(`${ORIGIN}${screen.url}`, { waitUntil: 'networkidle' });
        await page.waitForSelector(`[data-testid="p05-${screen.id}"]`, { timeout: 10000 });
        check((await page.locator('main h1').count()) === 1 || (await page.locator('main h1').count()) >= 1, `${vp.id}/${screen.id} has an h1`);
        check((await page.locator('.sf-nav-btn').count()) === 6, `${vp.id}/${screen.id} has 6 nav buttons`);

        const text = await page.locator('body').innerText();
        const bad = [...new Set((text.match(FORBIDDEN) || []).map((w) => w.toLowerCase()))];
        check(bad.length === 0, `${vp.id}/${screen.id} has no XP/level/lock/score/streak/pass/fail words`, bad.join(', '));

        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check(overflow <= 1, `${vp.id}/${screen.id} has no horizontal overflow`, `${overflow}px`);

        const small = await page.evaluate(() => {
          const out = [];
          for (const el of document.querySelectorAll('.p05-screen button')) {
            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0) continue;
            if (r.height < 43.5 || r.width < 43.5) out.push(`${(el.textContent || '').trim().slice(0, 30)}:${Math.round(r.width)}x${Math.round(r.height)}`);
          }
          return out;
        });
        check(small.length === 0, `${vp.id}/${screen.id} buttons are at least 44px`, small.join(', '));

        const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        check(results.violations.length === 0, `${vp.id}/${screen.id} axe WCAG 2.2 AA`, axeViolationsText(results.violations));

        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vp.id}-${screen.id}.png`), fullPage: false });
      }

      // Fresh state: all 17 tracks open on Home and Tracks, and each opens its track page.
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      const homeText = await page.locator('[data-testid="p05-home"]').innerText();
      check(homeText.includes('Fresh start'), `${vp.id} home shows fresh start`);
      check(homeText.includes('17 tracks open'), `${vp.id} home shows 17 tracks open`);
      check((await page.locator('[data-testid^="track-"]').count()) === 17, `${vp.id} home lists 17 open tracks`);
      await page.goto(`${ORIGIN}/?view=tracks`, { waitUntil: 'networkidle' });
      check((await page.locator('[data-testid^="track-"]').count()) === 17, `${vp.id} tracks screen lists 17 open tracks`);
      const trackIds = await page.locator('[data-testid^="track-"]').evaluateAll((els) => els.map((el) => el.getAttribute('data-testid')));
      let opened = 0;
      for (const id of trackIds) {
        await page.goto(`${ORIGIN}/?view=tracks`, { waitUntil: 'networkidle' });
        await page.locator(`[data-testid="${id}"]`).click();
        await page.waitForSelector('[data-testid="p05-track"]');
        const url = page.url();
        if (url.includes('view=track&track=')) opened++;
      }
      check(opened === 17, `${vp.id} every track button opens a track page`, `${opened}/17`);

      // Track page source trace and linked built lessons.
      await page.goto(`${ORIGIN}/?view=track&track=ch1-math`, { waitUntil: 'networkidle' });
      const trackText = await page.locator('[data-testid="p05-track"]').innerText();
      check(trackText.includes('UNVERIFIED'), `${vp.id} track page shows UNVERIFIED source`);
      check(trackText.includes('Open · title only'), `${vp.id} track page shows title-only status`);
      check((await page.locator('[data-testid="open-door-dec-add"]').count()) === 1, `${vp.id} ch1 track links the built Adding Decimals lesson`);
      await page.locator('[data-testid="open-door-dec-add"]').click();
      await page.waitForSelector('[data-testid="home-console"], .ad-problem-strip, [data-testid^="p05"], main');
      check(page.url().includes('door=dec-add'), `${vp.id} linked lesson opens its door`, page.url());

      // Nav works from each tab.
      await page.goto(`${ORIGIN}/`, { waitUntil: 'networkidle' });
      for (const tab of ['today', 'tracks', 'mistakes', 'progress', 'settings', 'home']) {
        await page.locator(`[data-testid="nav-${tab}"]`).click();
        await page.waitForSelector(`[data-testid="p05-${tab}"]`, { timeout: 5000 });
        const current = await page.locator(`[data-testid="nav-${tab}"]`).getAttribute('aria-current');
        check(current === 'page', `${vp.id} nav ${tab} marks aria-current`);
      }

      // Seeded state: mistakes and progress show the practice record.
      const seeded = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      await seeded.addInitScript((data) => {
        window.localStorage.setItem('sf-trainer-v2', JSON.stringify(data));
      }, SEED);
      const sp = await seeded.newPage();
      await sp.goto(`${ORIGIN}/?view=mistakes`, { waitUntil: 'networkidle' });
      const mistakeText = await sp.locator('[data-testid="p05-mistakes"]').innerText();
      check(mistakeText.includes('2 misses on record'), `${vp.id} seeded mistakes shows 2 misses on record`);
      check(mistakeText.includes('Adding Decimals'), `${vp.id} seeded mistakes names Adding Decimals`);
      const mAx = await new AxeBuilder({ page: sp }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      check(mAx.violations.length === 0, `${vp.id} seeded mistakes axe`, axeViolationsText(mAx.violations));

      await sp.goto(`${ORIGIN}/?view=progress`, { waitUntil: 'networkidle' });
      const progressText = await sp.locator('[data-testid="p05-progress"]').innerText();
      check(progressText.includes('Tries: 3') && progressText.includes('Clean tries: 2'), `${vp.id} seeded progress shows tries`);
      check(progressText.includes('447 source rows are still placeholders'), `${vp.id} progress states the 447 placeholder rows`);
      check(progressText.includes('17 of 17'), `${vp.id} progress shows 17 of 17 tracks open`);
      if (SHOTS) await sp.screenshot({ path: path.join(SHOTS, `${vp.id}-progress-seeded.png`) });
      const pAx = await new AxeBuilder({ page: sp }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      check(pAx.violations.length === 0, `${vp.id} seeded progress axe`, axeViolationsText(pAx.violations));

      // Settings version matches the build source version.
      await sp.goto(`${ORIGIN}/?view=settings`, { waitUntil: 'networkidle' });
      const settingsText = await sp.locator('[data-testid="app-version"]').innerText();
      check(/Version app-shell-p05-\d{4}-\d{2}-\d{2}-\d+/.test(settingsText), `${vp.id} settings shows the P05 version`, settingsText);

      check(pageErrors.length === 0, `${vp.id} no page errors`, pageErrors.join('; '));
      await context.close();
      await seeded.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  if (failures.length) {
    console.error(`FAIL P05 shell check: ${failures.length} failure(s) out of ${checks} checks`);
    process.exit(1);
  }
  console.log(`OK P05 shell check: ${checks} checks passed at 1280x800 and 390x844`);
}

main().catch((error) => {
  console.error(`FAIL P05 shell check: ${error.message}`);
  process.exit(1);
});
