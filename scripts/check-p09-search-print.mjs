#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const base = 'http://127.0.0.1:4173';
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'ignore',
  env: process.env,
});

async function waitForServer() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {}
    await delay(500);
  }
  throw new Error('Vite preview did not become ready on port 4173.');
}

async function axeClean(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  assert.deepEqual(result.violations, [], `axe violations on ${label}`);
}

async function checkViewport(viewport) {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__p09PrintCalls = [];
      window.print = () => {
        const active = document.querySelector('.p09-print-doc[data-active="true"]');
        window.__p09PrintCalls.push(active?.getAttribute('data-print-doc') ?? 'none');
      };
    });

    await page.goto(`${base}/?view=search`, { waitUntil: 'networkidle' });
    await page.getByTestId('search-screen').waitFor({ state: 'visible' });
    await axeClean(page, `Search ${viewport.width}x${viewport.height}`);

    await page.getByTestId('search-query').fill('deci');
    await page.getByTestId('search-result-door-dec-to-frac').waitFor({ state: 'visible' });
    const first = await page.locator('.p09-search-result').first().getAttribute('data-testid');
    assert.equal(first, 'search-result-door-dec-to-frac', 'title match ranks ahead of clue match');

    await page.getByTestId('search-track-filter').selectOption('ch1-math');
    await page.getByTestId('search-chapter-filter').selectOption('Ch1');
    await page.getByTestId('search-status-filter').selectOption('verified');
    const filtered = await page.locator('.p09-search-result').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-testid')));
    assert.ok(filtered.length > 0);
    assert.ok(filtered.every((id) => id?.startsWith('search-result-door-')), 'verified filter excludes unverified track placeholders');

    await page.getByTestId('search-track-filter').selectOption('');
    await page.getByTestId('search-chapter-filter').selectOption('');
    await page.getByTestId('search-status-filter').selectOption('unverified');
    await page.getByTestId('search-query').fill('blueprint');
    const unverified = page.locator('.p09-search-result');
    await unverified.first().waitFor({ state: 'visible' });
    assert.ok(await page.locator('.p09-search-warning').count() > 0, 'unverified results are explicitly marked as placeholders');

    await page.getByTestId('search-status-filter').selectOption('all');
    await page.getByTestId('search-query').fill('frame');
    await page.getByTestId('search-result-track-ch10-frame-lines').waitFor({ state: 'visible' });
    await page.getByTestId('search-result-track-ch10-frame-lines').getByRole('button', { name: 'Open track' }).click();
    await page.waitForURL(/view=track.*ch10-frame-lines|track=ch10-frame-lines.*view=track/);
    assert.ok(page.url().includes('ch10-frame-lines'), 'search result opens the selected track');

    await page.goto(`${base}/?view=search`, { waitUntil: 'networkidle' });
    await page.getByTestId('search-query').fill('deci');
    await page.getByTestId('search-result-door-dec-to-frac').waitFor({ state: 'visible' });
    await page.getByTestId('search-result-door-dec-to-frac').getByRole('button', { name: 'Open lesson' }).click();
    await page.waitForURL(/door=dec-to-frac/);
    assert.ok(page.url().includes('door=dec-to-frac'), 'search result opens the selected lesson');

    await page.goto(`${base}/?view=search`, { waitUntil: 'networkidle' });
    await page.getByTestId('search-query').fill('frame axis buttock');
    await page.getByTestId('search-result-door-fab-location').waitFor({ state: 'visible' });
    await page.getByTestId('search-result-door-fab-location').getByRole('button', { name: 'Open lesson' }).click();
    await page.waitForURL(/door=fab-location/);
    await page.getByTestId('fab-location-cockpit').waitFor({ state: 'visible' });
    const fabScene = page.getByTestId('scene-viewer');
    await fabScene.waitFor({ state: 'visible' });
    assert.equal(await fabScene.getAttribute('data-scene'), 'ship-reference');
    await page.getByTestId('scene-part-reference-frame').waitFor({ state: 'visible' });
    await page.getByTestId('scene-part-reference-axis').waitFor({ state: 'visible' });
    await page.getByTestId('scene-part-reference-buttock').waitFor({ state: 'visible' });
    await page.getByTestId('fab-classroom-sequence').waitFor({ state: 'visible' });
    await page.locator('[data-stage-tab="guided"]').click();
    await page.getByTestId('guided').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('guided').getAttribute('data-step-id'), 'view-direction');
    await axeClean(page, `FAB reference lesson ${viewport.width}x${viewport.height}`);

    await page.goto(`${base}/?view=print`, { waitUntil: 'networkidle' });
    await page.getByTestId('print').waitFor({ state: 'visible' });
    const seedBefore = await page.getByTestId('print-seed').innerText();
    const version = await page.getByTestId('print-version').innerText();
    assert.ok(seedBefore.length > 0);
    assert.match(version, /^app-shell-p\d+-/);
    assert.ok((await page.locator('[data-print-doc="worksheet"] .p09-print-question').count()) === 6);
    assert.ok((await page.locator('[data-print-doc="key"] .p09-print-key-answer').count()) === 6);
    const printableDoorIds = await page.locator('[data-print-doc="worksheet"] .p09-print-question').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-door-id')));
    const verifiedGeneratorIds = new Set(['dec-to-frac', 'frac-to-dec', 'dec-add', 'add-ft-in', 'sub-ft-in', 'fab-location']);
    assert.ok(printableDoorIds.every((id) => verifiedGeneratorIds.has(id)), 'worksheet uses verified generators only');
    assert.ok((await page.locator('.p09-print-controls').innerText()).includes('answer key is not secret'));
    await axeClean(page, `Print preview ${viewport.width}x${viewport.height}`);

    await page.getByTestId('print-worksheet').click();
    await page.waitForFunction(() => window.__p09PrintCalls?.length === 1);
    assert.equal(await page.evaluate(() => window.__p09PrintCalls[0]), 'worksheet', 'worksheet is its own print job');

    await page.getByTestId('print-answer-key').click();
    await page.waitForFunction(() => window.__p09PrintCalls?.length === 2);
    assert.equal(await page.evaluate(() => window.__p09PrintCalls[1]), 'key', 'answer key is a separate print job');

    await page.getByTestId('new-print-sheet').click();
    await page.waitForFunction((before) => document.querySelector('[data-testid="print-seed"]')?.textContent !== before, seedBefore);
    const seedAfter = await page.getByTestId('print-seed').innerText();
    assert.notEqual(seedAfter, seedBefore, 'new sheet receives a new reproducible seed');

    await page.locator('[data-print-doc="worksheet"]').evaluate((node) => node.setAttribute('data-active', 'true'));
    await page.locator('[data-print-doc="key"]').evaluate((node) => node.setAttribute('data-active', 'false'));
    await page.emulateMedia({ media: 'print' });
    const printDisplays = await page.evaluate(() => ({
      worksheet: getComputedStyle(document.querySelector('[data-print-doc="worksheet"]')).display,
      key: getComputedStyle(document.querySelector('[data-print-doc="key"]')).display,
      pageRuleCount: Array.from(document.styleSheets).flatMap((sheet) => {
        try { return Array.from(sheet.cssRules); } catch { return []; }
      }).filter((rule) => rule.cssText?.startsWith('@page')).length,
    }));
    assert.notEqual(printDisplays.worksheet, 'none');
    assert.equal(printDisplays.key, 'none', 'only selected document is printed');
    const stylesheetUrls = await page.locator('link[rel="stylesheet"]').evaluateAll((nodes) => nodes.map((node) => node.href));
    const cssText = (await Promise.all(stylesheetUrls.map((url) => page.evaluate(async (href) => fetch(href).then((response) => response.text()), url)))).join('\n');
    assert.match(cssText, /@page[^}]*size:\s*(?:letter portrait|8\.5in 11in)[^}]*margin:\s*(?:0?\.5in|36pt|48px)\s*;?\s*\}/i, 'print stylesheet specifies US Letter portrait and half-inch margins');
    await page.emulateMedia({ media: 'screen' });

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `no horizontal overflow at ${viewport.width}px`);
    await context.close();
  } finally {
    await browser.close();
  }
}

try {
  await waitForServer();
  await checkViewport({ width: 1280, height: 800 });
  await checkViewport({ width: 390, height: 844 });
  process.stdout.write('OK P09: ranked prefix search, track/chapter/status filters, verified seeded worksheet, separate answer-key print job, Letter portrait 0.5in, axe and desktop/phone viewports.\n');
} finally {
  server.kill('SIGTERM');
}
