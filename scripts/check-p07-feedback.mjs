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

async function setHelp(page, amount) {
  await page.evaluate((value) => {
    const key = 'sf-trainer-v2';
    const baseSave = {
      schemaVersion: 2,
      last: 'dec-to-frac',
      lastJump: false,
      doors: {},
      jobs: {},
      ledger: {},
      mastery: {},
      help: {},
      jump: null,
    };
    const current = JSON.parse(localStorage.getItem(key) || 'null') || baseSave;
    current.help = { ...(current.help || {}), 'dec-to-frac': value };
    localStorage.setItem(key, JSON.stringify(current));
  }, amount);
  await page.reload({ waitUntil: 'networkidle' });
}

async function clearDoorDraft(page, doorId) {
  await page.evaluate((id) => {
    const key = 'sf-trainer-v2';
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    if (!saved) return;
    if (saved.doors) delete saved.doors[id];
    if (saved.jobs) delete saved.jobs[id];
    if (id === 'dec-to-frac') {
      const draft = { params: { decimal: '0.375' }, step: 0, entries: {}, done: Array(7).fill(false), frozen: null, freezes: 0, misses: {}, skipped: false, helped: false, solved: false, revealed: false };
      saved.doors = { ...(saved.doors || {}), [id]: { stage: 'guided', twinStep: 0, guided: { ...draft }, solo: { ...draft }, recent: [], seed: 1 } };
    }
    localStorage.setItem(key, JSON.stringify(saved));
  }, doorId);
}

async function checkKind(page, url, doorId, inputSelector, wrongValue, expected) {
  await clearDoorDraft(page, doorId);
  await page.goto(`${base}${url}`, { waitUntil: 'networkidle' });
  if (inputSelector === 'choice') await page.locator('.ad-opt').nth(1).click();
  else if (inputSelector) await page.locator(inputSelector).first().fill(wrongValue);
  if (expected === 'Calculator') {
    assert.equal(await page.getByTestId('guided').getAttribute('data-step-id'), 'calc', 'calculator test is on the calculator step');
  }
  await page.locator('.ad-check').click();
  await page.getByTestId('freeze-view').waitFor({ state: 'visible' });
  const kind = page.getByTestId('error-kind');
  await kind.waitFor({ state: 'visible' });
  assert.ok((await kind.innerText()).includes(expected), `expected ${expected} error kind`);
  if (expected === 'Arithmetic') {
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    assert.deepEqual(axe.violations, [], `axe violations on arithmetic feedback at ${page.viewportSize()?.width}px`);
  }
}

async function checkViewport(viewport) {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();

    await page.goto(`${base}/?door=dec-to-frac&stage=guided`, { waitUntil: 'networkidle' });
    assert.equal(await page.locator('[data-active-question="true"]').count(), 1);
    let hint = page.getByTestId('hint-ladder');
    assert.equal(await hint.getAttribute('data-help-amount'), '3');
    assert.equal(await hint.evaluate((node) => node.open), false);
    await hint.locator('summary').click();
    await hint.locator('.ck-hint-list').waitFor({ state: 'visible' });
    assert.deepEqual(
      await hint.locator('.ck-hint-list strong').allInnerTexts(),
      ['Clue', 'First step', 'Parallel example'],
    );

    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    assert.deepEqual(axe.violations, [], `axe violations at ${viewport.width}x${viewport.height}`);

    await setHelp(page, 1);
    hint = page.getByTestId('hint-ladder');
    assert.equal(await hint.getAttribute('data-help-amount'), '1');
    await hint.locator('summary').click();
    await hint.locator('.ck-hint-list').waitFor({ state: 'visible' });
    assert.deepEqual(await hint.locator('.ck-hint-list strong').allInnerTexts(), ['Clue']);

    await setHelp(page, 0);
    assert.equal(await page.getByTestId('hint-ladder').count(), 0, 'hints fade out after clean practice');

    await checkKind(page, '/?door=dec-to-frac&stage=guided&step=1', 'dec-to-frac', '[data-blank="num"]', '999', 'Arithmetic');
    await checkKind(page, '/?door=dec-to-frac&stage=guided&step=7', 'dec-to-frac', null, '', 'Calculator');
    await checkKind(page, '/?door=dec-to-frac&stage=solo', 'dec-to-frac', '[data-blank="rt"]', '3', 'Order');
    await checkKind(page, '/?door=manufacturing&stage=guided&step=2', 'manufacturing', '.ad-num-in', '99', 'Unit');
    await checkKind(page, '/?door=blueprint&stage=guided', 'blueprint', 'choice', '', 'Blueprint');
    await checkKind(page, '/?door=manufacturing&stage=guided', 'manufacturing', 'choice', '', 'Recognition');

    await page.waitForFunction(() => {
      const saved = JSON.parse(localStorage.getItem('sf-trainer-v2') || 'null');
      return ['arithmetic', 'calculator', 'order', 'unit', 'blueprint', 'recognition'].every((kind) => (saved?.ledger?.[`error-kind.${kind}`] ?? 0) > 0);
    });
    await page.goto(`${base}/?view=mistakes`, { waitUntil: 'networkidle' });
    const patterns = page.getByTestId('error-patterns');
    await patterns.waitFor({ state: 'visible' });
    for (const kind of ['arithmetic', 'calculator', 'order', 'unit', 'blueprint', 'recognition']) {
      assert.equal(await page.getByTestId(`error-pattern-${kind}`).count(), 1, `Mistakes records ${kind}`);
    }

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `no horizontal overflow at ${viewport.width}px`);
  } finally {
    await browser.close();
  }
}

try {
  await waitForServer();
  await checkViewport({ width: 1280, height: 800 });
  await checkViewport({ width: 390, height: 844 });
  process.stdout.write('OK P07: six distinct error kinds, saved error patterns, progressive hint fade, axe WCAG 2.2 AA, desktop and phone viewports.\\n');
} finally {
  server.kill('SIGTERM');
}
