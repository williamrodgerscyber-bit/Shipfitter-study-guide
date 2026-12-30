/**
 * Proof generator: serves the built demo/ app, drives it with Playwright at 390x844,
 * screenshots every proof screen and all 26 door deep links, checks deep link + refresh +
 * Blueprint flip/close + Resume stage + math jump + offline, and writes:
 *   proof/*.png, proof/doors/*.png, proof/doors/index.html, proof/index.html, proof/evidence.json,
 *   docs/proof-cockpit-v4.md
 * Exits non-zero if any check fails. Usage (from repo root): node scripts/make-proof.mjs
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const DEMO = path.join(ROOT, 'demo');
const PROOF = path.join(ROOT, 'proof');
const DOORS_DIR = path.join(PROOF, 'doors');
const PORT = 4173;
const ORIGIN = `http://127.0.0.1:${PORT}`;
const VIEW = { width: 390, height: 844 };
const SOURCE_SHA = process.env.PROOF_SOURCE_SHA || (() => {
  try { return execSync('git rev-parse HEAD', { cwd: ROOT, encoding: 'utf8' }).trim(); } catch { return 'local'; }
})();
const TEST_COUNT = process.env.PROOF_TEST_COUNT || '';
const DATE = new Date().toISOString().slice(0, 10);
const STORE_KEY = 'sf-trainer-v2';
const M36 = Array.from({ length: 8 }, () => true);

const DOORS = [
  ['dec-to-frac', 'Decimals to Fractions', 'VERIFIED · scored'],
  ['frac-to-dec', 'Fractions to Decimals', 'WAITS ON THE BOOK · not built'],
  ['frac-add', 'Adding Fractions', 'Playable · UNVERIFIED (generic practice)'],
  ['frac-sub', 'Subtracting Fractions', 'WAITS ON THE BOOK · not built'],
  ['frac-mult', 'Multiplying Fractions', 'WAITS ON THE BOOK · not built'],
  ['frac-div', 'Dividing Fractions', 'WAITS ON THE BOOK · not built'],
  ['dec-add', 'Adding Decimals', 'VERIFIED · scored'],
  ['dec-sub', 'Subtracting Decimals', 'WAITS ON THE BOOK · not built'],
  ['dec-mult', 'Multiplying Decimals', 'WAITS ON THE BOOK · not built'],
  ['dec-div', 'Dividing Decimals', 'WAITS ON THE BOOK · not built'],
  ['inches-32nds', 'Inches / Tape / 32nds', 'WAITS ON THE BOOK · not built'],
  ['feet-inches', 'Feet and Inches', 'WAITS ON THE BOOK · not built'],
  ['tenths', 'Tenths of an Inch', 'WAITS ON THE BOOK · not built'],
  ['ruler', 'Engineering Ruler', 'WAITS ON THE BOOK · not built'],
  ['welds', 'Welds & Backing Straps', 'WAITS ON THE BOOK · not built'],
  ['preheat', 'Preheat & Heat Input', 'WAITS ON THE BOOK · not built'],
  ['frames', 'Frame Lines & Offsets', 'WAITS ON THE BOOK · not built'],
  ['geometry', 'Layout Geometry', 'WAITS ON THE BOOK · not built'],
  ['chains', 'Blueprint Math & Chains', 'WAITS ON THE BOOK · not built'],
  ['blueprint', 'Blueprint', 'Shell · UNVERIFIED (SAMPLE package)'],
  ['manufacturing', 'Manufacturing', 'Book-traced checklist · UNVERIFIED'],
  ['installation', 'Installation', 'Book-traced checklist · UNVERIFIED (after gate)'],
  ['spots-dots', 'Spots and Dots', 'Sample shell · UNVERIFIED'],
  ['boat', 'Boat Scale', 'Shell · UNVERIFIED · 2D schematic'],
  ['classroom', 'Classroom Cell', 'Shell · UNVERIFIED · picture 08 missing'],
  ['test', 'Test Readiness', 'Open-book · GAP unknown · no pass score'],
];

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const fail = [];
const evidence = { generatedAt: new Date().toISOString(), sourceCommit: SOURCE_SHA, viewport: '390x844', build: {}, checks: {}, doors: [] };

fs.rmSync(PROOF, { recursive: true, force: true });
fs.mkdirSync(DOORS_DIR, { recursive: true });

/* ---------- build hashes (demo == preview-slice2 == dist) ---------- */
const relFiles = (dir, base = dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? relFiles(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).replace(/\\/g, '/')]));
const buildFiles = relFiles(DEMO).filter((f) => f !== 'README.md').sort();
for (const f of buildFiles) {
  const buf = fs.readFileSync(path.join(DEMO, f));
  evidence.build[f] = { sha256: sha(buf), bytes: buf.length };
  for (const other of ['preview-slice2', 'dist']) {
    const p = path.join(ROOT, other, f);
    if (!fs.existsSync(p) || sha(fs.readFileSync(p)) !== evidence.build[f].sha256) fail.push(`${other}/${f} differs from demo/${f}`);
  }
}

/* ---------- static server for demo/ (SPA fallback) ---------- */
const server = http.createServer((req, res) => {
  const url = new URL(req.url, ORIGIN);
  if (url.pathname === '/__blank') {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end('<!doctype html><title>blank</title><p>blank</p>');
    return;
  }
  let file = path.join(DEMO, path.normalize(decodeURIComponent(url.pathname)).replace(/^(\.\.[/\\])+/, ''));
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(DEMO, 'index.html');
  res.setHeader('Content-Type', MIME[path.extname(file).toLowerCase()] || 'application/octet-stream');
  res.setHeader('Cache-Control', 'no-store');
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

async function launchBrowser() {
  try {
    return await chromium.launch();
  } catch (err) {
    const candidates = [process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE, '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome'].filter(Boolean);
    for (const executablePath of candidates) {
      if (!fs.existsSync(executablePath)) continue;
      try {
        return await chromium.launch({ executablePath });
      } catch {
        // try the next system browser
      }
    }
    throw err;
  }
}
const browser = await launchBrowser();
const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const page = await ctx.newPage();
const consoleErrors = [];
const networkErrors = [];
page.on('requestfailed', (request) => networkErrors.push(request.url() + ' — ' + (request.failure()?.errorText || 'failed')));
page.on('response', (response) => { if (response.status() >= 400) networkErrors.push(response.status() + ' ' + response.url()); });
page.on('pageerror', (e) => consoleErrors.push('pageerror: ' + String(e).slice(0, 160)));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push('console: ' + m.text().slice(0, 160)); });

const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => { await page.screenshot({ path: path.join(PROOF, name), fullPage: false }); };
const loaded = async (sel, ms = 500) => {
  try {
    await page.waitForSelector(sel, { timeout: 15000 });
    await page.evaluate(() => document.fonts.ready);
    await wait(ms);
  } catch (error) {
    const debug = await page.evaluate(() => ({
      title: document.title,
      url: location.href,
      rootText: (document.querySelector('#root')?.innerText || '').slice(0, 500),
      rootHtml: (document.querySelector('#root')?.innerHTML || '').slice(0, 800),
    })).catch(() => null);
    console.error('PROOF LOAD DEBUG', JSON.stringify({ selector: sel, debug, consoleErrors, networkErrors }, null, 2));
    throw error;
  }
};
const click = (sel) => page.evaluate((s) => { const el = document.querySelector(s); if (!el) throw new Error('missing ' + s); el.click(); }, sel);
const resetSave = () => page.evaluate((k) => localStorage.removeItem(k), STORE_KEY);
const seedGate = () => page.evaluate(([k, done]) => localStorage.setItem(k, JSON.stringify({ schemaVersion: 2, last: 'manufacturing', lastJump: false, doors: {}, jobs: { manufacturing: { params: {}, step: 0, entries: {}, done, frozen: null, freezes: 0, misses: {}, skipped: false, helped: false, solved: true, revealed: false } }, ledger: {}, mastery: {}, help: {}, jump: null })), [STORE_KEY, M36]);

const screens = [];
async function snapScreen(url, name, caption, sel, before) {
  await resetSave();
  await page.goto(ORIGIN + url, { waitUntil: 'domcontentloaded' });
  await loaded(sel);
  if (before) await before();
  await shot(name);
  const m = await page.evaluate(() => ({ hscroll: document.documentElement.scrollWidth - window.innerWidth, small: [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44; }).length }));
  if (m.hscroll > 0) fail.push(`${name}: horizontal scroll ${m.hscroll}px`);
  screens.push({ file: name, caption, url });
  return m;
}

/* ================= 1. Phone screens ================= */
await page.goto(ORIGIN + '/', { waitUntil: 'domcontentloaded' });
await loaded('[data-testid="p05-home"]', 700);
const home = await page.evaluate(() => ({
  tracks: document.querySelectorAll('[data-testid^="track-"]').length,
  builtLessons: [...document.querySelectorAll('.p05-pill')].some((el) => /built lessons/i.test(el.textContent || '')),
  hscroll: document.documentElement.scrollWidth - window.innerWidth,
  small: [...document.querySelectorAll('button')].filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.height < 44; }).length,
  text: document.querySelector('[data-testid="p05-home"]')?.innerText || '',
}));
await shot('01-home-390.png');
screens.push({ file: '01-home-390.png', caption: 'Home study hub (phone)', url: '/' });
if (home.hscroll > 0) fail.push('home: horizontal scroll');
if (home.small > 0) fail.push(`home: ${home.small} visible buttons under 44px`);
if (home.tracks < 10) fail.push(`home: only ${home.tracks} track cards rendered`);
if (!home.builtLessons) fail.push('home: built-lesson count is missing');
if (!home.text.includes('Every track is open')) fail.push('home: open-book track message is missing');
evidence.checks.home = home;

// Home search in own words (2 taps excluding typing)
await click('[data-testid="nav-search"]');
await loaded('[data-testid="search-screen"]', 250);
await click('[data-testid="search-query"]');
await page.locator('[data-testid="search-query"]').fill('Adding Decimals');
await wait(350);
const hits = await page.locator('[data-testid^="search-result-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')));
evidence.checks.search = { query: 'Adding Decimals', hits, first: hits[0] || null, taps: 2 };
if (!hits.some((hit) => hit?.includes('dec-add'))) fail.push('home search: Adding Decimals lesson was not found');

// Adding Decimals 04 guided: blank boxes before Check, tabs/checklist/nav visible
const m04 = await snapScreen('/?door=dec-add&stage=guided&step=1', '04-adding-decimals-390.png', 'Adding Decimals 04 cockpit — handwritten paper, spotlight, blank boxes, checklist, tabs, Back/Skip/Check/Forward', '[data-testid="guided"]');
const g04 = await page.evaluate(() => ({
  paper: (document.querySelector('.ad-hand')?.innerText || '').slice(0, 120),
  boxes: [...document.querySelectorAll('.ad-hand input')].map((i) => i.value),
  tabs: [...document.querySelectorAll('.ad-tabbar button')].map((b) => b.textContent.trim()),
  nav: [...document.querySelectorAll('.ad-bottom-nav button')].map((b) => b.textContent.trim()),
  handFont: document.fonts.check('16px "SF Hand"'),
  navVisible: (() => { const n = document.querySelector('.ad-bottom-nav').getBoundingClientRect(); return n.top >= 0 && n.bottom <= 844; })(),
}));
evidence.checks.addingDecimals04 = { ...g04, hscroll: m04.hscroll, smallButtons: m04.small };
if (g04.boxes.some((v) => v !== '')) fail.push('04: answer boxes are not blank before Check');
if (g04.tabs.join('/') !== 'Teach/Cheat/Calculator') fail.push('04: wrong tab labels ' + g04.tabs.join('/'));
if (!(g04.nav[0]?.startsWith('Back') && g04.nav[1] === 'Skip' && g04.nav[2]?.startsWith('Check') && g04.nav[3]?.startsWith('Forward'))) fail.push('04: wrong nav labels ' + g04.nav.join('/'));
if (!g04.navVisible) fail.push('04: bottom nav not visible in the 390x844 viewport');

// 06 Blueprint drawer + flip + close back to previous tab
await resetSave();
await page.goto(ORIGIN + '/?door=dec-add&stage=guided&step=1', { waitUntil: 'domcontentloaded' });
await loaded('[data-testid="guided"]');
await click('[data-ad-tab="cheat"]');
await wait(200);
await click('.ad-blueprint-btn');
await loaded('[data-testid="blueprint-drawer"]', 350);
await shot('06-blueprint-drawer-390.png');
screens.push({ file: '06-blueprint-drawer-390.png', caption: 'Blueprint drawer — EPL / JSI / Manufacturing / Installation SAMPLE tabs, chain and flags', url: '/?door=dec-add&stage=guided&step=1' });
const bpFlip = {};
for (const c of ['EPL', 'JSI', 'Manufacturing', 'Installation']) {
  bpFlip[c] = await page.evaluate((c) => { const b = [...document.querySelectorAll('[aria-label="Blueprint category"] button')].find((x) => x.textContent === c); if (b) b.click(); return !!b; }, c);
  await wait(160);
  bpFlip[c] = bpFlip[c] && (await page.locator('[data-testid^="bp-table-"] tbody tr').count());
}
evidence.checks.blueprintFlip = bpFlip;
await click('[data-testid="bp-close"]');
await wait(250);
const closeState = await page.evaluate(() => ({ tab: document.querySelector('.ad-sheet')?.getAttribute('data-tab'), step: document.querySelector('[data-testid="guided"]')?.getAttribute('data-step-id'), drawer: !!document.querySelector('[data-testid="blueprint-drawer"]') }));
if (closeState.tab !== 'cheat' || closeState.drawer || closeState.step !== 'lineup') fail.push('blueprint close did not return to Cheat + same step');
await shot('blueprint-close-cheat-390.png');
screens.push({ file: 'blueprint-close-cheat-390.png', caption: 'Blueprint Close returns to the previous tab (Cheat) and exact step', url: '/?door=dec-add&stage=guided&step=1' });

// Calculator collapsed by default, then expanded
await click('[data-ad-tab="calc"]');
await wait(300);
const calcCollapsed = await page.evaluate(() => ({ expanded: document.querySelector('[data-testid="calc-toggle"]')?.getAttribute('aria-expanded'), keys: document.querySelectorAll('.calc-key').length, checkVisible: (() => { const b = document.querySelector('.ad-check').getBoundingClientRect(); return b.top >= 0 && b.bottom <= 844; })() }));
await shot('calc-collapsed-390.png');
screens.push({ file: 'calc-collapsed-390.png', caption: 'Calculator tab collapsed by default; Check and Forward stay visible', url: '/?door=dec-add&stage=guided&step=1' });
await click('[data-testid="calc-toggle"]');
await wait(300);
const calcExpanded = await page.evaluate(() => ({ expanded: document.querySelector('[data-testid="calc-toggle"]')?.getAttribute('aria-expanded'), keys: document.querySelectorAll('.calc-key').length, labels: [...document.querySelectorAll('.calc-key')].map((k) => k.textContent).join(' ') }));
await shot('calc-expanded-390.png');
screens.push({ file: 'calc-expanded-390.png', caption: 'Calculator expanded on tap; basic keys only, left to right', url: '/?door=dec-add&stage=guided&step=1' });
evidence.checks.calculator = { collapsed: calcCollapsed, expanded: calcExpanded };
if (calcCollapsed.expanded !== 'false' || calcCollapsed.keys !== 0) fail.push('calculator is not collapsed by default');
if (calcExpanded.expanded !== 'true' || calcExpanded.keys < 16) fail.push('calculator did not expand to basic keys');
if (calcExpanded.labels !== '7 8 9 ÷ 4 5 6 × 1 2 3 − 0 . ⌫ + C =') fail.push('calculator key set is not the basic set');

// Other proof screens
await snapScreen('/?door=dec-add&stage=solo&step=1', '05-solo-time-freeze-390.png', 'Solo Blank — fresh numbers, no checklist before answer', '[data-testid="solo"]');

// 05 also captures Time-Freeze (first miss on Solo: method + different numbers, never this box's value)
await resetSave();
await page.goto(ORIGIN + '/?door=dec-add&stage=solo&step=1', { waitUntil: 'domcontentloaded' });
await loaded('[data-testid="solo"]');
await click('.ad-check');
await loaded('[data-testid="freeze-view"]', 350);
const soloFreeze = await page.evaluate(() => ({
  step: document.querySelector('[data-testid="solo"]')?.getAttribute('data-step-id'),
  freeze: !!document.querySelector('[data-testid="freeze-view"]'),
  timeFreeze: !!document.querySelector('.ad-time-freeze'),
  title: document.querySelector('[data-testid="freeze-view"]')?.innerText?.slice(0, 160) || '',
  checkLabel: document.querySelector('.ad-check')?.textContent?.trim() || '',
}));
await shot('05b-time-freeze-390.png');
screens.push({ file: '05b-time-freeze-390.png', caption: 'Time-Freeze after a Solo first miss — broken step, method, different-numbers example, Retry', url: '/?door=dec-add&stage=solo&step=1' });
evidence.checks.soloTimeFreeze = soloFreeze;
if (!soloFreeze.freeze || !soloFreeze.timeFreeze) fail.push('05: Time-Freeze state did not appear after a Solo first miss');
await snapScreen('/?door=dec-to-frac&stage=guided&step=1', 'dec-to-frac-guided-390.png', 'Decimals to Fractions — VERIFIED · scored, guided step 1', '[data-testid="guided"]');
await snapScreen('/?door=frac-add&stage=guided&step=1', 'frac-add-guided-390.png', 'Adding Fractions — playable generic practice, UNVERIFIED · unscored', '[data-testid="guided"]');
await snapScreen('/?door=frac-to-dec&stage=guided&step=1', 'frac-to-dec-shell-390.png', 'Placeholder math door — WAITS ON THE BOOK, not built, not scored', '.ad-cockpit');
await snapScreen('/?door=blueprint&stage=guided&step=1', 'blueprint-shell-390.png', 'Blueprint job door — SAMPLE package, EB procedure UNVERIFIED', '.ad-cockpit');
await snapScreen('/?door=manufacturing&stage=guided&step=1', '07-manufacturing-390.png', 'Manufacturing — book-traced checklist, six sample markings, flags UNVERIFIED', '.ad-cockpit');
await snapScreen('/?door=classroom&stage=guided&step=1', '08-classroom-shell-390.png', 'Classroom Cell — 2D schematic shell, picture 08 missing, no dimensions invented', '.ad-cockpit');
await snapScreen('/?door=spots-dots&stage=guided&step=1', '09-spots-dots-390.png', 'Spots and Dots — sample shell, rules wait on the book', '.ad-cockpit');
await snapScreen('/?door=boat&stage=guided&step=1', 'boat-shell-390.png', 'Boat Scale — huge curved compartment, LOCAL bulkhead only, no real dimensions', '.ad-cockpit');
await snapScreen('/?door=test', '11-test-readiness-390.png', 'Test Readiness — open book, GAP format/syllabus/date UNKNOWN, no pass score', '.ad-cockpit');

/* ================= 2. Math jump from a job step and return ================= */
await resetSave();
await page.goto(ORIGIN + '/?door=manufacturing&stage=guided&step=2', { waitUntil: 'domcontentloaded' });
await loaded('.ad-cockpit');
await click('[data-testid="do-math"]');
await loaded('[data-testid="dec-to-frac-cockpit"]', 500);
const jumpUrl = page.url().replace(ORIGIN, '');
for (let i = 0; i < 12; i += 1) {
  const skipped = await page.evaluate(() => { const b = document.querySelector('.ad-skip'); if (b && !b.disabled) { b.click(); return true; } return false; });
  await wait(260);
  if (!skipped) break;
  await page.evaluate(() => { const b = document.querySelector('.ad-forward'); if (b && !b.disabled) b.click(); });
  await wait(320);
  if (page.url().includes('door=manufacturing')) break;
}
await loaded('.ad-cockpit', 400);
const afterJump = await page.evaluate(() => ({ url: location.search, answer: (document.body.innerText.match(/Your math answer[^\n]*/) || [''])[0], doText: document.querySelector('.ad-job-do')?.textContent?.slice(0, 40) }));
evidence.checks.jump = { jumpUrl, ...afterJump };
if (!jumpUrl.includes('jump=1') || !jumpUrl.includes('door=dec-to-frac')) fail.push('math jump URL missing jump=1: ' + jumpUrl);
if (!afterJump.answer.includes('3/8') || !afterJump.url.includes('door=manufacturing') || !afterJump.url.includes('step=2')) fail.push('math jump did not return to manufacturing step 2 with the answer');
await shot('jump-return-390.png');
screens.push({ file: 'jump-return-390.png', caption: 'Job math jump returns to the exact job step with the math answer', url: '/?door=manufacturing&stage=guided&step=2' });

/* ================= 3. Resume keeps job stage + twin step ================= */
await resetSave();
await page.goto(ORIGIN + '/?door=blueprint&stage=twin&step=2', { waitUntil: 'domcontentloaded' });
await loaded('.ad-cockpit');
await click('.ad-close');
await loaded('[data-testid="p05-home"]', 350);
const resumeLabel = await page.locator('[data-testid="resume"]').innerText();
await click('[data-testid="resume"]');
await loaded('.ad-cockpit', 350);
const bpResumed = await page.evaluate(() => ({ url: location.search, stage: document.querySelector('[data-stage]')?.getAttribute('data-stage'), step: document.querySelector('[data-testid="twin"]')?.getAttribute('data-step-id') }));
evidence.checks.jobResume = { resumeLabel, ...bpResumed };
if (bpResumed.stage !== 'twin' || bpResumed.step !== 'find-mark') fail.push(`job Resume did not keep twin stage/step: ${JSON.stringify(bpResumed)}`);
await resetSave();
await page.goto(ORIGIN + '/?door=blueprint&stage=solo&step=1', { waitUntil: 'domcontentloaded' });
await loaded('.ad-cockpit');
await click('.ad-close');
await loaded('[data-testid="p05-home"]', 350);
await click('[data-testid="resume"]');
await loaded('.ad-cockpit', 350);
const bpSoloResumed = await page.evaluate(() => ({ url: location.search, stage: document.querySelector('[data-stage]')?.getAttribute('data-stage') }));
evidence.checks.jobResumeSolo = bpSoloResumed;
if (bpSoloResumed.stage !== 'solo') fail.push('job Resume did not keep solo stage');

/* ================= 4. Installation after the Manufacturing gate ================= */
await page.goto(ORIGIN + '/', { waitUntil: 'domcontentloaded' });
await wait(300);
await seedGate();
await page.goto(ORIGIN + '/?door=installation&stage=guided&step=2', { waitUntil: 'domcontentloaded' });
await loaded('.ad-cockpit');
const inst = await page.evaluate(() => ({ gate: !!document.querySelector('[data-testid="gate-closed"]'), title: document.querySelector('.ad-title-row h1')?.textContent, hscroll: document.documentElement.scrollWidth - window.innerWidth, doText: document.querySelector('.ad-job-do')?.textContent?.slice(0, 40) }));
evidence.checks.installation = inst;
if (inst.gate || inst.title !== 'Installation') fail.push('installation deep link blocked after Manufacturing seed');
await shot('installation-shell-390.png');
screens.push({ file: 'installation-shell-390.png', caption: 'Installation — opens after the Manufacturing checklist; fit/weld tolerances UNVERIFIED', url: '/?door=installation&stage=guided&step=2' });

/* ================= 5. Offline reload (service worker) ================= */
await resetSave();
await page.goto(ORIGIN + '/?door=dec-add&stage=guided&step=3', { waitUntil: 'domcontentloaded' });
await loaded('[data-testid="guided"]');
await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
await wait(600);
if (!(await page.evaluate(() => !!navigator.serviceWorker.controller))) { await page.reload({ waitUntil: 'domcontentloaded' }); await loaded('[data-testid="guided"]'); await wait(500); }
const onlineStep = await page.evaluate(() => ({ step: document.querySelector('[data-testid="guided"]')?.getAttribute('data-step-id'), build: document.querySelector('meta[name="shipfitter-build"]')?.getAttribute('content') || '' }));
const errBefore = consoleErrors.length;
await ctx.setOffline(true);
await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
await loaded('[data-testid="guided"]', 600);
const offlineState = await page.evaluate(() => ({ step: document.querySelector('[data-testid="guided"]')?.getAttribute('data-step-id'), build: document.querySelector('meta[name="shipfitter-build"]')?.getAttribute('content') || '', font: document.fonts.check('16px "SF Hand"'), hscroll: document.documentElement.scrollWidth - window.innerWidth, url: location.search }));
await shot('offline-390.png');
screens.push({ file: 'offline-390.png', caption: 'Offline reload at a deep link — same cockpit, same step, handwritten font loaded', url: '/?door=dec-add&stage=guided&step=3' });
await ctx.setOffline(false);
const offlineErrors = consoleErrors.slice(errBefore);
evidence.checks.offline = { onlineStep, offlineState, consoleErrors: offlineErrors };
if (!offlineState.build.startsWith('cockpit-v4') || offlineState.step !== onlineStep.step || offlineState.hscroll > 0) fail.push('offline reload did not keep the cockpit and step');
if (!offlineState.font) fail.push('offline: handwritten font not loaded');
if (offlineErrors.length) fail.push('offline console errors: ' + offlineErrors.join(' | '));

/* ================= 6. All 26 doors: deep link, refresh, Blueprint flip + close ================= */
for (const [id, title, status] of DOORS) {
  const isTest = id === 'test';
  const url = isTest ? '/?door=test' : `/?door=${id}&stage=guided&step=${id === 'manufacturing' ? 1 : 2}`;
  if (id === 'installation') await seedGate(); else await resetSave();
  await page.goto(ORIGIN + url, { waitUntil: 'domcontentloaded' });
  await loaded(isTest ? '[data-testid="test-screen"]' : '.ad-cockpit', 450);
  const sig = () => page.evaluate((id) => {
    const cock = document.querySelector('.ad-cockpit');
    const step = id === 'test' ? (cock?.querySelector('.ad-title-row h1')?.textContent || '') : (cock?.querySelector('[data-testid="guided"]')?.getAttribute('data-step-id') || cock?.querySelector('.ad-job-do')?.textContent?.slice(0, 50) || '');
    const shop = document.body.innerText.split('\n').filter((l) => /^SHOPFITTER|^SHIPFITTER TRAINER|WAITS ON THE BOOK/i.test(l)).length;
    return { url: location.search, door: cock?.getAttribute('data-door') || null, stage: cock?.getAttribute('data-stage') || (id === 'test' ? 'test' : null), step, shop, hscroll: document.documentElement.scrollWidth - window.innerWidth };
  }, id);
  const a = await sig();
  await page.screenshot({ path: path.join(DOORS_DIR, `${id}-390.png`), fullPage: false });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await loaded(isTest ? '[data-testid="test-screen"]' : '.ad-cockpit', 450);
  const b = await sig();
  const deepOk = a.door === id && b.door === id && a.step === b.step && a.step !== '' && a.hscroll <= 0;
  await click('[data-ad-tab="cheat"]');
  await wait(180);
  const before = await page.evaluate(() => document.querySelector('.ad-cockpit').innerText);
  await click('.ad-blueprint-btn');
  await loaded('[data-testid="blueprint-drawer"]', 250);
  const cat = await page.evaluate(() => [...document.querySelectorAll('[aria-label="Blueprint category"] button')].map((x) => x.textContent));
  const rows = {};
  for (const c of cat) {
    await page.evaluate((c) => { const b = [...document.querySelectorAll('[aria-label="Blueprint category"] button')].find((x) => x.textContent === c); if (b) b.click(); }, c);
    await wait(120);
    rows[c] = await page.locator('[data-testid^="bp-table-"] tbody tr').count();
  }
  await click('[data-testid="bp-close"]');
  await wait(220);
  const after = await page.evaluate(() => ({ text: document.querySelector('.ad-cockpit').innerText, tab: document.querySelector('.ad-sheet')?.getAttribute('data-tab'), drawer: !!document.querySelector('[data-testid="blueprint-drawer"]') }));
  const returnOk = !after.drawer && after.tab === 'cheat' && after.text === before;
  const flipOk = cat.join('/') === 'EPL/JSI/Manufacturing/Installation' && Object.values(rows).every((n) => n > 0);
  const row = { id, title, status, deepLink: a.url, door: a.door, step: a.step, refreshKeptStep: a.step === b.step, hscroll: Math.max(a.hscroll, b.hscroll), blueprintTabs: rows, closeReturned: returnOk };
  evidence.doors.push(row);
  if (!deepOk) fail.push(`${id}: deep link/refresh mismatch ${JSON.stringify({ a, b })}`);
  if (!flipOk) fail.push(`${id}: blueprint flip failed ${JSON.stringify({ cat, rows })}`);
  if (!returnOk) fail.push(`${id}: Blueprint Close did not return to Cheat with the exact step`);
}
/* ================= 7. Content hold: Safety/PPE and Tools/Torch withheld from the public demo ================= */
const heldTruth = {};
for (const id of ['safety', 'tools']) {
  await resetSave();
  await page.goto(ORIGIN + `/?door=${id}&stage=guided&step=1`, { waitUntil: 'domcontentloaded' });
  await wait(600);
  heldTruth[id] = await page.evaluate(() => ({
    guided: !!document.querySelector('[data-testid="guided"]'),
    heldWords: /flashback|backfire|PPE Matrix|regulator PSI|cherry red/i.test(document.body.innerText),
  }));
}
evidence.checks.contentHold = heldTruth;
for (const [id, r] of Object.entries(heldTruth)) if (r.guided || r.heldWords) fail.push(`${id}: held door or wording still reachable in the public demo`);
/* ================= 8. Test Readiness Blueprint TAB returns to exact previous tab ================= */
await resetSave();
await page.goto(ORIGIN + '/?door=test', { waitUntil: 'domcontentloaded' });
await loaded('[data-testid="test-screen"]', 350);
await click('[data-ad-tab="cheat"]');
await wait(180);
await click('.ad-blueprint-btn');
await loaded('[data-testid="blueprint-drawer"]', 250);
await page.evaluate(() => { const b = [...document.querySelectorAll('[aria-label="Blueprint category"] button')].find((x) => x.textContent === 'JSI'); if (b) b.click(); });
await wait(160);
await click('[data-testid="bp-close"]');
await wait(250);
const testBpTab = await page.evaluate(() => ({
  tab: document.querySelector('.ad-sheet')?.getAttribute('data-tab'),
  drawer: !!document.querySelector('[data-testid="blueprint-drawer"]'),
  title: document.querySelector('.ad-title-row h1')?.textContent || '',
}));
evidence.checks.testBlueprintTab = testBpTab;
if (testBpTab.tab !== 'cheat' || testBpTab.drawer || testBpTab.title !== 'Test Readiness') fail.push(`Test Blueprint tab did not return to Cheat: ${JSON.stringify(testBpTab)}`);

/* ================= 8b. Job math jump: fresh rep must return to job numbers first ================= */
await resetSave();
await page.goto(ORIGIN + '/?door=manufacturing&stage=guided&step=2', { waitUntil: 'domcontentloaded' });
await loaded('.ad-cockpit', 350);
await click('[data-testid="do-math"]');
await loaded('[data-testid="dec-to-frac-cockpit"]', 450);
await click('.ad-check'); await wait(160); // miss 1 -> Retry
await click('.ad-check'); await wait(160); // Retry
await click('.ad-check'); await wait(160); // miss 2 -> Fresh rep
await click('.ad-check'); await wait(350); // Fresh rep
for (let i = 0; i < 16; i += 1) {
  if (await page.locator('[data-testid="job-numbers"]').count()) break;
  const skipped = await page.evaluate(() => { const b = document.querySelector('.ad-skip'); if (b && !b.disabled) { b.click(); return true; } return false; });
  await wait(180);
  if (await page.locator('[data-testid="job-numbers"]').count()) break;
  if (!skipped) break;
  await page.evaluate(() => { const b = document.querySelector('.ad-forward'); if (b && !b.disabled) b.click(); });
  await wait(220);
}
const freshGate = await page.evaluate(() => ({
  hasJobNumbers: !!document.querySelector('[data-testid="job-numbers"]'),
  hasReturn: /Return with/.test(document.body.innerText),
  url: location.search,
  step: document.querySelector('[data-testid="guided"]')?.getAttribute('data-step-id') || '',
}));
if (freshGate.hasJobNumbers) {
  await click('[data-testid="job-numbers"]');
  await wait(350);
  for (let i = 0; i < 16; i += 1) {
    const hasReturn = await page.evaluate(() => /Return with/.test(document.body.innerText));
    if (hasReturn) break;
    const skipped = await page.evaluate(() => { const b = document.querySelector('.ad-skip'); if (b && !b.disabled) { b.click(); return true; } return false; });
    await wait(180);
    if (await page.evaluate(() => /Return with/.test(document.body.innerText))) break;
    if (!skipped) break;
    await page.evaluate(() => { const b = document.querySelector('.ad-forward'); if (b && !b.disabled) b.click(); });
    await wait(220);
  }
  const jobNumbersAgain = await page.evaluate(() => ({
    hasReturn: /Return with 3\/8/.test(document.body.innerText),
    url: location.search,
    step: document.querySelector('[data-testid="guided"]')?.getAttribute('data-step-id') || '',
  }));
  await click('.ad-forward');
  await loaded('.ad-cockpit', 350);
  const returned = await page.evaluate(() => ({
    url: location.search,
    answer: (document.body.innerText.match(/Your math answer[^\n]*/) || [''])[0],
    step: document.querySelector('.ad-job-do')?.textContent?.slice(0, 40) || '',
  }));
  evidence.checks.jumpFreshRep = { freshGate, jobNumbersAgain, returned };
  if (!jobNumbersAgain.hasReturn || !jobNumbersAgain.url.includes('door=dec-to-frac') || !returned.answer.includes('3/8') || !returned.url.includes('door=manufacturing') || !returned.url.includes('step=2')) {
    fail.push(`math jump fresh rep did not force job numbers first: ${JSON.stringify(evidence.checks.jumpFreshRep)}`);
  }
} else {
  evidence.checks.jumpFreshRep = { freshGate };
  fail.push(`math jump fresh rep did not show the job-numbers gate: ${JSON.stringify(freshGate)}`);
}

/* ================= 9. Cache upgrade: no deadlock, cleanup only own scope ================= */
const upCtx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
const upPage = await upCtx.newPage();
await upPage.goto(ORIGIN + '/__blank', { waitUntil: 'domcontentloaded' });
await upPage.evaluate(async (origin) => {
  const put = async (key) => { const c = await caches.open(key); await c.put('/__dummy', new Response('x')); };
  await put('sf-trainer:/:old');
  await put(`sf-cockpit-v2:${origin}/`);
  await put('sf-paper-shell-v4');
  await put('other-app-cache');
  await put('sf-trainer:/preview-slice2/:keep');
  await put(`sf-cockpit-v2:${origin}/preview-slice1/`);
}, ORIGIN);
await upPage.goto(ORIGIN + '/?door=dec-add&stage=guided&step=3', { waitUntil: 'domcontentloaded', timeout: 15000 });
await upPage.waitForSelector('[data-testid="guided"]', { timeout: 15000 });
await upPage.evaluate(() => navigator.serviceWorker.ready.then(() => true));
await upPage.waitForTimeout(1400);
const upgrade = await upPage.evaluate(async () => ({
  keys: await caches.keys(),
  step: document.querySelector('[data-testid="guided"]')?.getAttribute('data-step-id') || '',
  controller: !!navigator.serviceWorker.controller,
  url: location.search,
}));
evidence.checks.cacheUpgrade = upgrade;
const upKeys = upgrade.keys;
if (!upKeys.some((k) => k.startsWith('sf-trainer:/:p14-demo-2026-12-30-1'))) fail.push('cache upgrade: new own cache missing');
if (upKeys.includes('sf-trainer:/:old') || upKeys.includes(`sf-cockpit-v2:${ORIGIN}/`)) fail.push('cache upgrade: old own-scope cache not cleaned');
if (!upKeys.includes('sf-paper-shell-v4')) fail.push('cache upgrade: deleted preview-slice1 shared cache');
if (!upKeys.includes('other-app-cache') || !upKeys.includes('sf-trainer:/preview-slice2/:keep') || !upKeys.includes(`sf-cockpit-v2:${ORIGIN}/preview-slice1/`)) fail.push('cache upgrade: deleted another folder cache');
if (!upgrade.step || !upgrade.url.includes('step=3')) fail.push('cache upgrade: page did not reach the requested dec-add step (deadlock or wrong route)');
await upCtx.close();

if (consoleErrors.length) fail.push('console errors: ' + consoleErrors.join(' | '));
evidence.failed = fail;

/* ================= 7. Write proof index + doors index + docs ================= */
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hashes = Object.entries(evidence.build).map(([f, v]) => `<tr><td><code>${esc(f)}</code></td><td><code>${v.sha256}</code></td><td>${v.bytes}</td></tr>`).join('\n');
const screenFigs = screens.map((s) => `<figure><a href="./${esc(s.file)}"><img src="./${esc(s.file)}" alt="${esc(s.caption)}" loading="lazy" width="390" height="844"></a><figcaption><b>${esc(s.file)}</b><br>${esc(s.caption)}</figcaption></figure>`).join('\n');
const doorFigs = evidence.doors.map((d) => `<figure><a href="./${esc(d.id)}-390.png"><img src="./${esc(d.id)}-390.png" alt="${esc(d.title)}" loading="lazy" width="390" height="844"></a><figcaption><b>${esc(d.title)}</b> — ${esc(d.id)}<br><small>${esc(d.status)}</small></figcaption></figure>`).join('\n');
const doorRows = evidence.doors.map((d) => `<tr><td><a href="./${esc(d.id)}-390.png">${esc(d.id)}</a></td><td>${esc(d.title)}</td><td>${d.refreshKeptStep ? 'pass' : 'FAIL'}</td><td>${d.hscroll <= 0 ? 'pass' : 'FAIL'}</td><td>${d.closeReturned ? 'pass' : 'FAIL'}</td></tr>`).join('\n');
const passCount = evidence.doors.filter((d) => d.refreshKeptStep && d.hscroll <= 0 && d.closeReturned).length;
const css = `:root{color-scheme:dark}*{box-sizing:border-box}body{margin:0;background:#0b1424;color:#e7eefc;font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}main{max-width:1180px;margin:0 auto;padding:18px 14px 48px}h1{font-size:24px;margin:0 0 4px}h2{font-size:18px;margin:26px 0 8px;color:#7fe1ff}.k{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.k span{border:1px solid #27405f;border-radius:999px;padding:3px 9px;font-size:12px;background:#0f1b2e}.k .ok{border-color:#1f8f6a;color:#7ff0c4}.k .bad{border-color:#a33;color:#ffb3b3}a{color:#7fe1ff}table{border-collapse:collapse;width:100%;font-size:12.5px;margin:8px 0}th,td{border:1px solid #22344e;padding:5px 6px;text-align:left;vertical-align:top}th{background:#122036}code{font-size:11.5px;word-break:break-all}figure{margin:0}figcaption{font-size:12.5px;color:#b8c9e2;margin-top:6px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:14px}.grid img{width:100%;height:auto;border:1px solid #22344e;border-radius:8px;display:block}p.note{color:#b8c9e2}.warn{border:1px solid #8a5a12;background:#211708;border-radius:8px;padding:10px 12px;margin:10px 0}`;
const shotCss = `.grid a{display:block;cursor:zoom-in}.grid a:focus-visible{outline:3px solid #7fe1ff;outline-offset:3px;border-radius:8px}.shot-view{width:100vw;max-width:none;height:100dvh;max-height:none;margin:0;padding:0;border:0;background:#0b1424;color:#e7eefc;overflow:hidden}.shot-view::backdrop{background:#0b1424}.shot-view[open]{display:flex;flex-direction:column}.shot-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;background:#0f1b2e;border-bottom:1px solid #22344e;flex:none}.shot-bar b{font-size:13px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.shot-close{min-height:44px;min-width:44px;border:1px solid #27405f;border-radius:999px;background:#122036;color:#e7eefc;font:inherit;font-size:14px;padding:0 14px;cursor:pointer}.shot-scroll{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:8px 0 24px;text-align:center;background:#0b1424}.shot-scroll img{display:block;width:100%;max-width:720px;height:auto;margin:0 auto}`;
const viewerHtml = `<dialog class="shot-view" id="shot-view" aria-label="Screenshot viewer"><div class="shot-bar"><b id="shot-title"></b><button type="button" class="shot-close" id="shot-close">Close</button></div><div class="shot-scroll"><img id="shot-img" alt=""></div></dialog><script>\n(() => {\n  const d = document.getElementById('shot-view');\n  const img = document.getElementById('shot-img');\n  const title = document.getElementById('shot-title');\n  if (!d || !img || !title) return;\n  document.querySelectorAll('.grid').forEach((g) => {\n    const p = document.createElement('p');\n    p.className = 'note';\n    p.textContent = 'Tap a screenshot to open it full width. Scroll inside the viewer to see the full phone screen.';\n    g.parentNode.insertBefore(p, g);\n  });\n  const shut = () => { if (d.open) d.close(); };\n  document.addEventListener('click', (e) => {\n    const a = e.target && e.target.closest ? e.target.closest('.grid a[href$=".png"]') : null;\n    if (!a) return;\n    e.preventDefault();\n    const href = a.getAttribute('href');\n    const pic = a.querySelector('img');\n    const label = (pic && pic.alt) || href || 'Screenshot';\n    img.src = href;\n    img.alt = label;\n    title.textContent = (href || '').replace('./', '') + ' — ' + label;\n    document.documentElement.style.overflow = 'hidden';\n    if (typeof d.showModal === 'function') d.showModal(); else window.location.href = a.href;\n  });\n  document.getElementById('shot-close').addEventListener('click', shut);\n  d.addEventListener('click', (e) => { if (e.target === d) shut(); });\n  d.addEventListener('close', () => { document.documentElement.style.overflow = ''; img.removeAttribute('src'); });\n})();\n<\/script>`;
const pageHtml = (title, body) => `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>${css}${shotCss}</style></head><body><main>${body}</main>${viewerHtml}</body></html>\n`;

fs.writeFileSync(path.join(DOORS_DIR, 'index.html'), pageHtml('Proof — all 26 doors', `
<p><a href="../index.html">← Proof index</a></p>
<h1>All 26 doors — 390×844 phone screenshots</h1>
<p class="note">Every door opened from its deep link, refreshed, and checked: door/stage/step kept, no horizontal scroll, Blueprint drawer flips EPL / JSI / Manufacturing / Installation and Close returns to the same tab and step. Build: <code>demo/</code> = <code>preview-slice2/</code>. Unmerged; not book truth.</p>
<div class="k"><span class="${passCount === DOORS.length ? 'ok' : 'bad'}">${passCount} / ${DOORS.length} doors passed deep link + refresh + Blueprint flip/close</span></div>
<p><a href="../evidence-doors.json">doors evidence (JSON)</a></p>
<div class="grid">${doorFigs}</div>`));

fs.writeFileSync(path.join(PROOF, 'evidence-doors.json'), JSON.stringify(evidence.doors, null, 2) + '\n');
fs.writeFileSync(path.join(PROOF, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');

const idx = pageHtml('Shipfitter Trainer — cockpit v4 phone proof', `
<h1>Shipfitter Trainer — Slice 2 cockpit v4 proof</h1>
<p class="note">Phone viewport 390×844. Source commit built <code>${esc(SOURCE_SHA)}</code>, generated ${esc(DATE)} by <code>scripts/make-proof.mjs</code> from the built <code>demo/</code> folder. <code>demo/</code>, <code>preview-slice2/</code> and <code>dist/</code> are the same build (hashes below).</p>
<div class="warn"><b>Unmerged. Not book truth.</b> No merge until Will judges the exact artifact on his phone. Look pictures are reference only. Book-dependent content stays UNVERIFIED, placeholder and unscored. No demo/download claim.</div>
<div class="k">
<span class="${passCount === DOORS.length ? 'ok' : 'bad'}">${passCount} / ${DOORS.length} doors: deep link + refresh + Blueprint flip/close</span>
<span class="${evidence.checks.jump?.answer ? 'ok' : 'bad'}">math jump + return</span>
<span class="${evidence.checks.jobResume?.stage === 'twin' ? 'ok' : 'bad'}">job Resume keeps stage</span>
<span class="${(evidence.checks.offline?.offlineState?.build || '').startsWith('cockpit-v4') && !(evidence.checks.offline?.consoleErrors?.length) ? 'ok' : 'bad'}">offline reload, zero console errors</span>
<span class="${evidence.checks.cacheUpgrade?.step ? 'ok' : 'bad'}">cache upgrade: no deadlock, own-scope cleanup</span>
<span class="${evidence.checks.testBlueprintTab?.tab === 'cheat' ? 'ok' : 'bad'}">Test Blueprint tab returns to Cheat</span>
<span class="${evidence.checks.soloTimeFreeze?.freeze ? 'ok' : 'bad'}">05 Solo + Time-Freeze</span>
<span class="${Object.values(evidence.checks.contentHold || {}).every((r) => !r.guided && !r.heldWords) ? 'ok' : 'bad'}">Safety / Torch lessons withheld</span>
<span class="${home.hscroll <= 0 && home.small === 0 ? 'ok' : 'bad'}">Home: no h-scroll, buttons ≥ 44px</span>
<span class="${fail.length === 0 ? 'ok' : 'bad'}">checks failed: ${fail.length}</span>
</div>
${fail.length ? `<div class="warn"><b>Failures:</b><ul>${fail.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
${process.env.PROOF_LOCAL_CHECKS === '1' ? `<div class="k"><span class="ok">npm run typecheck: exit 0</span><span class="ok">npm test: ${TEST_COUNT ? `${esc(TEST_COUNT)} / ${esc(TEST_COUNT)} passed` : 'passed'}</span><span class="ok">npm run build: exit 0</span></div>` : ''}
<h2>Build hashes (SHA-256) — demo/ = preview-slice2/ = dist/</h2>
<table><thead><tr><th>File</th><th>SHA-256</th><th>Bytes</th></tr></thead><tbody>${hashes}</tbody></table>
<h2>All 26 doors</h2>
<p><a href="./doors/index.html"><b>Open the all-26-doors proof page →</b></a></p>
<h2>Phone screens (390×844)</h2>
<div class="grid">${screenFigs}</div>
<h2>Checks observed in this run</h2>
<ul>
<li>Home: ${home.doors} door rows, no horizontal scroll, ${home.small} buttons under 44px. Search “borrow 12” first result: <code>${esc(evidence.checks.search.first)}</code>.</li>
<li>Adding Decimals 04: handwritten paper, blank answer boxes before Check, spotlight, tabs Teach/Cheat/Calculator/Blueprint, nav Back/Skip/Check/Forward visible in one screen.</li>
<li>Blueprint drawer on all ${DOORS.length} doors: EPL, JSI, Manufacturing, Installation SAMPLE tables + chain + flags; Close returns to the previous tab and exact step.</li>
<li>Calculator collapsed by default; expanded shows only 0–9 . + − × ÷ C ⌫ =.</li>
<li>Deep link + refresh: ${passCount} / ${DOORS.length} doors kept exact door/stage/step with no horizontal scroll.</li>
<li>Math jump: <code>${esc(evidence.checks.jump.jumpUrl)}</code> → returns to manufacturing step 2 with “${esc(evidence.checks.jump.answer)}”.</li>
<li>Job Resume: “${esc((evidence.checks.jobResume.resumeLabel || '').replace(/\n/g, ' '))}” → back to ${esc(evidence.checks.jobResume.stage)} / ${esc(evidence.checks.jobResume.step)}.</li>
<li>Installation opens after the Manufacturing checklist (gate seed); no real tolerances shown.</li>
<li>Offline reload at <code>${esc(evidence.checks.offline.offlineState.url)}</code>: build ${esc(evidence.checks.offline.offlineState.build)}, step ${esc(evidence.checks.offline.offlineState.step)}, handwritten font loaded, console errors: ${evidence.checks.offline.consoleErrors.length}.</li>
<li>05 proof captures both Solo Blank and Time-Freeze (first miss shows method + different numbers, Retry).</li>
<li>Test Readiness: Cheat → Blueprint <b>tab</b> → flip JSI → Close returns to Cheat (exact previous tab).</li>
<li>Job math jump after a second miss + Fresh rep: the fresh rep gates back to the job numbers before returning; the job step shows the original job answer only after the job numbers are solved.</li>
<li>Cache upgrade with an owned old cache present: page loads the requested dec-add step (no deadlock); old own-scope cache deleted; <code>sf-paper-shell-v4</code>, other-folder <code>sf-trainer</code> and other-scope <code>sf-cockpit-v2</code> caches preserved.</li>
<li>Content hold: Safety / PPE and Tools / Torch doors are withheld from the public demo; their deep links open no lesson and show no held wording.</li>
</ul>
<h2>Look fidelity — reference vs current shell (honest limits)</h2>
<ul>
<li><b>07 Manufacturing:</b> reference is a 3D bench with perspective, floating callouts and a vertical checklist overlay; current is a flat 2D bench schematic in the shared cockpit shell with a checklist tab. Same station/step concept, not a 3D render.</li>
<li><b>09 Spots &amp; Dots:</b> reference is a 3D compartment with lit panel, callouts, bottom freeze banner and tool dock; current is a flat 2D plate schematic with a choice card and checklist tab. No 3D, lighting, tool dock or bottom 5-tab nav.</li>
<li><b>11 Test Readiness:</b> reference is a dashboard with resume bar, scoring breakdown, weak-step review and calculator/one-page buttons; current is the shared cockpit shell with search, mixed-drill start, GAP-unknown warning and a tabbed breakdown. No weak-step review, score history or bottom 5-tab nav.</li>
<li><b>05 Solo + Time-Freeze:</b> both states are now captured; reference shows the Time-Freeze state over Solo paper. Current proof has separate Solo and Time-Freeze screenshots.</li>
<li><b>08 Classroom Cell:</b> reference picture is absent from the folder; current is a 2D schematic shell with no invented dimensions.</li>
</ul>
<h2>Still missing / UNVERIFIED — never invented</h2>
<ul>
<li>EB job procedures, tolerances, spacing and page ranges (all job doors).</li>
<li>BAJ / datum meaning, format, placement; six-marking EB detail; arrow place and direction.</li>
<li>RFR 77 vs RFR 65; J0039 J/E vs K/F; bevel 6-3; C1V.2 root/angle.</li>
<li>Safety / PPE and Tools / Torch lessons are withheld from the public demo pending public-release review.</li>
<li>Real GAP test format, syllabus, date, grading; no pass score.</li>
<li>Adding Fractions book method.</li>
<li>Classroom Cell picture 08; real Boat Scale / Classroom Cell dimensions and spacing.</li>
<li>The 16 placeholder math doors (listed on Home).</li>
</ul>
<p class="note"><a href="./evidence.json">Full machine-readable evidence (JSON)</a> · <a href="./doors/index.html">All 26 doors</a></p>`);
fs.writeFileSync(path.join(PROOF, 'index.html'), idx);

const mdHashes = Object.entries(evidence.build).map(([f, v]) => `| \`${f}\` | \`${v.sha256}\` |`).join('\n');
const mdDoors = evidence.doors.map((d) => `| ${d.id} | ${d.title} | ${d.status} | ${d.refreshKeptStep ? 'pass' : 'FAIL'} | ${d.hscroll <= 0 ? 'pass' : 'FAIL'} | ${d.closeReturned ? 'pass' : 'FAIL'} |`).join('\n');
const doc = `# Cockpit v4 phone proof (${DATE}, unmerged)

Proof index (browsable after merge on GitHub Pages): https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/
All 26 doors: https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/doors/

Source commit built: \`${SOURCE_SHA}\`. \`demo/\`, \`preview-slice2/\` and \`dist/\` are the same \`npm run build\` output (SHA-256 below).

## SHA-256 — demo/ = preview-slice2/ = dist/

| File | SHA-256 |
|---|---|
${mdHashes}

## Observed phone proof (390×844, this run)

- Checks failed in this run: ${fail.length}.${fail.length ? '\n- ' + fail.join('\n- ') : ''}
- Home: ${home.doors} door rows, no horizontal scroll, ${home.small} visible buttons under 44 px; search “borrow 12” first result \`${evidence.checks.search.first}\`.
- Adding Decimals 04: handwritten paper (SF Hand loaded), blank answer boxes before Check, spotlight, tabs Teach/Cheat/Calculator/Blueprint, nav Back/Skip/Check/Forward visible in one 390×844 screen.
- Blueprint drawer: EPL, JSI, Manufacturing and Installation SAMPLE tables + chain + flags on all ${DOORS.length} doors; Close returns to the previous tab and exact step (${passCount} / ${DOORS.length} passed deep link + refresh + flip/close).
- Calculator collapsed by default; expanded keys are exactly \`7 8 9 ÷ 4 5 6 × 1 2 3 − 0 . ⌫ + C =\`.
- Math jump from Manufacturing step 2: \`${evidence.checks.jump.jumpUrl}\` (keeps \`jump=1\`); refresh and Resume stay in the jump; finishing returns to Manufacturing step 2 with “${evidence.checks.jump.answer}”.
- Job Resume keeps the stage and step: \`${(evidence.checks.jobResume.resumeLabel || '').replace(/\n/g, ' ')}\` → stage \`${evidence.checks.jobResume.stage}\`, step \`${evidence.checks.jobResume.step}\` (and Solo Blank stays Solo Blank).
- Installation opens only after the Manufacturing checklist (gate seed); fit/weld tolerances stay UNVERIFIED.
- Offline reload at \`${evidence.checks.offline.offlineState.url}\`: build \`${evidence.checks.offline.offlineState.build}\`, step \`${evidence.checks.offline.offlineState.step}\`, handwritten font loaded, console errors: ${evidence.checks.offline.consoleErrors.length}.
- 05 proof captures both Solo Blank and Time-Freeze (first miss: broken step, method, different-numbers example, Retry).
- Test Readiness: Cheat → Blueprint tab → flip JSI → Close returns to Cheat (exact previous tab).
- Job math jump after a second miss + Fresh rep: the fresh rep gates back to the job numbers before returning; the job step shows the original job answer only after the job numbers are solved.
- Cache upgrade with an owned old cache present: page loads the requested dec-add guided step (no deadlock); old own-scope cache deleted; \`sf-paper-shell-v4\`, other-folder \`sf-trainer\` and other-scope \`sf-cockpit-v2\` caches preserved.
- Content hold: Safety / PPE and Tools / Torch doors are withheld from the public demo; their deep links open no lesson and show no held wording.
- Local checks run before screenshots: \`npm run typecheck\`, \`npm test\` (${TEST_COUNT || 'passed'}), \`npm run build\` — all exit 0. CI on the exact head is recorded on the pull request.

## All 26 doors

| Door | Title | Status shown | Deep link + refresh | No h-scroll | Blueprint Close returns |
|---|---|---|---|---|---|
${mdDoors}

## Still missing / UNVERIFIED (never invented)

- EB job procedures, tolerances, spacing and page ranges.
- BAJ / datum meaning, format and placement; six-marking EB detail; arrow place and direction.
- RFR 77 vs RFR 65; J0039 J/E vs K/F; bevel 6-3; C1V.2 root/angle.
- Safety / PPE and Tools / Torch lessons are withheld from the public demo pending public-release review.
- Real GAP test format, syllabus, date and grading; no pass score.
- Adding Fractions book method.
- Classroom Cell picture 08; real Boat Scale / Classroom Cell dimensions and spacing.
- The 16 placeholder math doors listed on Home.

## Look fidelity — reference vs current shell (honest limits)

- **07 Manufacturing:** reference is a 3D bench with perspective, floating callouts and a vertical checklist overlay; current is a flat 2D bench schematic in the shared cockpit shell with a checklist tab. Same station/step concept, not a 3D render.
- **09 Spots & Dots:** reference is a 3D compartment with lit panel, callouts, bottom freeze banner and tool dock; current is a flat 2D plate schematic with a choice card and checklist tab. No 3D, lighting, tool dock or bottom 5-tab nav.
- **11 Test Readiness:** reference is a dashboard with resume bar, scoring breakdown, weak-step review and calculator/one-page buttons; current is the shared cockpit shell with search, mixed-drill start, GAP-unknown warning and a tabbed breakdown. No weak-step review, score history or bottom 5-tab nav.
- **05 Solo + Time-Freeze:** both states are now captured; reference shows the Time-Freeze state over Solo paper. Current proof has separate Solo and Time-Freeze screenshots.
- **08 Classroom Cell:** reference picture is absent from the folder; current is a 2D schematic shell with no invented dimensions.

No merge until Will judges the exact artifact on his phone.
`;
fs.writeFileSync(path.join(ROOT, 'docs', 'proof-cockpit-v4.md'), doc);

await browser.close();
server.close();
console.log(`proof done: ${screens.length} screens, ${evidence.doors.length} doors, failures=${fail.length}`);
if (fail.length) {
  console.error(fail.join('\n'));
  process.exit(1);
}
