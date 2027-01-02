#!/usr/bin/env node
/**
 * Learner play-check (automated approval evidence, F-AUTO-01, 2027-01-02).
 *
 * Serves a built app folder (default dist/) and plays it as Android Chrome
 * (Pixel 7 UA, isMobile, touch, DPR 2.625) at 412x915 and 360x800. On every
 * screen it measures:
 *   - text size: instructions >=16px, labels >=14px, badges >=12px
 *   - tap targets >=44x44 CSS px (inline links inside running text exempt)
 *   - no horizontal scroll
 *   - no page errors (pageerror, console.error, same-origin 4xx/5xx)
 * and taps the first enabled button on each door screen to catch errors
 * that only appear after an interaction.
 *
 * Usage:
 *   npm run build && node scripts/play-check.mjs --out docs/agent/evidence/<TASK>/play-check.json
 * Options:
 *   --dir <folder>      app folder to serve (default dist)
 *   --out <file>        write the JSON evidence record (required for approvals)
 *   --task <ID>         task id recorded in the evidence
 *   --report-only       always exit 0 (for audits of known-failing builds)
 *   --shots <folder>    write a screenshot per screen and viewport
 *   --only <id,id>      only these screen ids, e.g. home,dec-add-guided (partial runs never count as evidence)
 * Exit code 1 when any viewport fails (unless --report-only).
 *
 * This is the automated part of a learner play-check. It does not replace
 * looking at the screenshots (docs/AI-HANDOFF.md 3.5); record what you looked
 * at in the evidence file's "reviewed" field via the approval record.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (name, dflt = null) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : dflt;
};
const flag = (name) => args.includes(name);
const DIR = path.resolve(ROOT, opt('--dir', 'dist'));
const OUT = opt('--out');
const TASK = opt('--task');
const SHOTS = opt('--shots');
const REPORT_ONLY = flag('--report-only');
const ONLY = opt('--only') ? opt('--only').split(',').map((x) => x.trim()).filter(Boolean) : null; // exact screen ids
const PORT = Number(process.env.PLAY_PORT || 4191);
const ORIGIN = `http://127.0.0.1:${PORT}`;

export const THRESHOLDS = { instruction_px: 16, label_px: 14, badge_px: 12, tap_px: 44 };
export const VIEWPORTS = [
  { id: '412x915', width: 412, height: 915 },
  { id: '360x800', width: 360, height: 800 },
];
const UA =
  'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';

const DOORS = ['dec-to-frac', 'frac-to-dec', 'frac-add', 'dec-add', 'add-ft-in', 'sub-ft-in'];
const SCREENS = [
  { id: 'home', url: '/' },
  { id: 'teacher-add', url: '/', teacher: 0 },
  { id: 'teacher-subtract', url: '/', teacher: 1 },
  { id: 'today', url: '/?view=today' },
  { id: 'tracks', url: '/?view=tracks' },
  { id: 'track-ch1-math', url: '/?view=track&track=ch1-math' },
  { id: 'lessons', url: '/?view=lessons' },
  { id: 'topics', url: '/?view=topics' },
  { id: 'search', url: '/?view=search' },
  { id: 'mistakes', url: '/?view=mistakes' },
  { id: 'progress', url: '/?view=progress' },
  { id: 'settings', url: '/?view=settings' },
  ...DOORS.flatMap((d) => [
    { id: `${d}`, url: `/?door=${d}`, tap: true },
    { id: `${d}-twin`, url: `/?door=${d}&stage=twin`, tap: true },
    { id: `${d}-guided`, url: `/?door=${d}&stage=guided`, tap: true },
    { id: `${d}-solo`, url: `/?door=${d}&stage=solo`, tap: true },
  ]),
];

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
};

function serve() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const p = decodeURIComponent((req.url || '/').split('?')[0]);
      const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '');
      const file = path.join(DIR, rel);
      if (!file.startsWith(DIR) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404); res.end('not found'); return;
      }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.on('error', reject);
    server.listen(PORT, '127.0.0.1', () => resolve(server));
  });
}

// Runs in the page. Returns measured violations.
function measure(T) {
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    const s = getComputedStyle(el);
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
    if (el.closest('[aria-hidden="true"],[hidden]')) return false;
    return true;
  };
  const cls = (el, depth) => {
    let s = '';
    for (let e = el, i = 0; e && i <= depth; e = e.parentElement, i++) s += ' ' + (e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className || '');
    return s;
  };
  const LABEL_TAGS = new Set(['LABEL', 'BUTTON', 'A', 'TH', 'DT', 'LEGEND', 'SUMMARY', 'OPTION', 'SELECT', 'INPUT', 'TEXTAREA', 'CAPTION', 'FIGCAPTION', 'KBD']);
  const text = [];
  const seen = new Set();
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const t = n.nodeValue.replace(/\s+/g, ' ').trim();
    if (!t || t.length < 2 || !/[A-Za-z0-9]/.test(t)) continue;
    const el = n.parentElement;
    if (!el || seen.has(el) || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName)) continue;
    if (el.closest('svg')) continue; // diagram labels are drawings, checked by eye
    seen.add(el);
    if (!vis(el)) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    const c = cls(el, 2);
    const role = el.closest('[role]')?.getAttribute('role') || '';
    let kind = 'instruction';
    if (/badge|chip|pill|\btag\b|status-/i.test(c) || /^[\d.,/%+-]{1,4}$/.test(t)) kind = 'badge'; // counts/stat numbers are badges
    else if (t.length <= 40 && t === t.toUpperCase() && /[A-Z]/.test(t)) kind = 'label'; // eyebrow / kicker caps
    else if (el.closest('label,button,a,th,dt,legend,summary,option,select,caption,figcaption,kbd,nav') || LABEL_TAGS.has(el.tagName) || /tab|button|link|menuitem/.test(role) || /label|caption|\bmeta\b|eyebrow|kicker/i.test(c)) kind = 'label';
    const min = kind === 'badge' ? T.badge_px : kind === 'label' ? T.label_px : T.instruction_px;
    if (px + 0.05 < min) text.push({ kind, px: Math.round(px * 10) / 10, min, text: t.slice(0, 60) });
  }
  const taps = [];
  const sel = 'button,a[href],input:not([type=hidden]),select,textarea,[role=button],[role=tab],[role=link],[role=checkbox],[role=radio],[role=switch],summary';
  for (const el of document.querySelectorAll(sel)) {
    if (!vis(el)) continue;
    if (el.tagName === 'A') {
      const p = el.parentElement;
      if (p && ['P', 'LI', 'SPAN', 'TD'].includes(p.tagName) && p.textContent.trim().length > el.textContent.trim().length + 8) continue; // inline link
    }
    const r = el.getBoundingClientRect();
    if (r.width + 0.5 < T.tap_px || r.height + 0.5 < T.tap_px) {
      taps.push({ w: Math.round(r.width), h: Math.round(r.height), what: (el.getAttribute('aria-label') || el.textContent || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 50) });
    }
  }
  const sw = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth);
  return { text, taps, hscroll: sw > window.innerWidth + 1 ? { scrollWidth: sw, innerWidth: window.innerWidth } : null };
}

async function main() {
  if (!fs.existsSync(path.join(DIR, 'index.html'))) {
    console.error(`play-check: ${path.relative(ROOT, DIR)}/index.html missing — run npm run build first`);
    process.exit(2);
  }
  const server = await serve();
  const browser = await chromium.launch();
  const record = {
    schema: 'play-check/v1',
    task: TASK,
    tool: 'scripts/play-check.mjs',
    commit: (() => { try { return execSync('git rev-parse HEAD', { cwd: ROOT }).toString().trim(); } catch { return null; } })(),
    served: path.relative(ROOT, DIR) || '.',
    version: null,
    generated_at: new Date().toISOString(),
    thresholds: THRESHOLDS,
    device: { ua: 'Pixel 7 Chrome', isMobile: true, hasTouch: true, deviceScaleFactor: 2.625 },
    viewports: [],
    pass: false,
  };
  try {
    await Promise.all(VIEWPORTS.map(async (vp) => {
      const ctx = await browser.newContext({
        viewport: { width: vp.width, height: vp.height }, userAgent: UA,
        isMobile: true, hasTouch: true, deviceScaleFactor: 2.625, serviceWorkers: 'block',
      });
      const page = await ctx.newPage();
      let errors = [];
      page.on('pageerror', (e) => errors.push('pageerror: ' + String(e.message || e).slice(0, 200)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
      page.on('response', (r) => { if (r.url().startsWith(ORIGIN) && r.status() >= 400) errors.push(`http ${r.status()} ${r.url().slice(ORIGIN.length)}`); });
      const screens = [];
      for (const s of SCREENS.filter((x) => !ONLY || ONLY.includes(x.id))) {
        errors = [];
        if (process.env.PLAY_VERBOSE) console.error(`[play-check] ${vp.id} ${s.id}`);
        await page.goto(ORIGIN + s.url, { waitUntil: 'load' });
        await page.waitForLoadState('networkidle', { timeout: 1500 }).catch(() => {});
        await page.waitForTimeout(100);
        if (!record.version) record.version = await page.evaluate(() => document.querySelector('meta[name="shipfitter-build"]')?.content || null);
        if (s.teacher !== undefined) {
          await page.locator('.math-doors > button').nth(s.teacher).tap();
          const teacher = page.locator('dialog.paper-teacher[open]');
          await teacher.getByRole('button', { name: 'Next', exact: true }).tap();
          await teacher.locator('.teach-stack section.lit').filter({ hasText: 'Procedure' }).waitFor();
        }
        const m = await page.evaluate(measure, THRESHOLDS);
        let tapped = null;
        if (s.tap) {
          const b = page.locator('main button:enabled, button:enabled').first();
          if (await b.count()) {
            tapped = ((await b.textContent()) || '').trim().slice(0, 40);
            try { await b.tap({ timeout: 2000 }); await page.waitForTimeout(150); } catch { tapped += ' (tap blocked)'; }
          }
        }
        if (SHOTS) {
          fs.mkdirSync(SHOTS, { recursive: true });
          await page.screenshot({ path: path.join(SHOTS, `${vp.id}-${s.id}.png`) });
        }
        const pass = !m.text.length && !m.taps.length && !m.hscroll && !errors.length;
        screens.push({
          id: s.id, url: s.url, tapped, pass,
          counts: { text: m.text.length, taps: m.taps.length, hscroll: m.hscroll ? 1 : 0, errors: errors.length },
          samples: { text: m.text.slice(0, 8), taps: m.taps.slice(0, 8), hscroll: m.hscroll, errors: errors.slice(0, 5) },
        });
      }
      await ctx.close();
      const totals = screens.reduce((a, s) => { for (const k of Object.keys(a)) a[k] += s.counts[k]; return a; }, { text: 0, taps: 0, hscroll: 0, errors: 0 });
      record.viewports.push({ id: vp.id, width: vp.width, height: vp.height, screens: screens.length, totals, pass: screens.every((s) => s.pass), results: screens });
    }));
    record.viewports.sort((a, b) => b.width - a.width);
  } finally {
    await browser.close();
    server.close();
  }
  record.partial = !!ONLY;
  record.pass = !ONLY && record.viewports.length === VIEWPORTS.length && record.viewports.every((v) => v.pass);
  if (OUT) {
    fs.mkdirSync(path.dirname(path.resolve(ROOT, OUT)), { recursive: true });
    fs.writeFileSync(path.resolve(ROOT, OUT), JSON.stringify(record, null, 2) + '\n');
  }
  for (const v of record.viewports) {
    console.log(`${v.pass ? 'PASS' : 'FAIL'} ${v.id}: ${v.screens} screens; small text ${v.totals.text}, small taps ${v.totals.taps}, h-scroll ${v.totals.hscroll}, errors ${v.totals.errors}`);
    for (const s of v.results.filter((r) => !r.pass).slice(0, 40)) console.log(`  - ${s.id}: text ${s.counts.text}, taps ${s.counts.taps}, hscroll ${s.counts.hscroll}, errors ${s.counts.errors}`);
  }
  console.log(`play-check ${record.pass ? 'PASS' : 'FAIL'} (version ${record.version}, commit ${record.commit?.slice(0, 7)})${OUT ? ' -> ' + OUT : ''}`);
  process.exit(record.pass || REPORT_ONLY ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(2); });
