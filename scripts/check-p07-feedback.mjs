#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const base = 'http://127.0.0.1:4173';
const STORE_KEY = 'sf-trainer-v2';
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
  await page.evaluate(({ key, value }) => {
    const current = JSON.parse(localStorage.getItem(key) || 'null') || {
      schemaVersion: 2, last: 'dec-to-frac', lastJump: false,
      doors: {}, jobs: {}, ledger: {}, mastery: {}, help: {}, jump: null,
    };
    current.help = { ...(current.help || {}), 'dec-to-frac': value };
    localStorage.setItem(key, JSON.stringify(current));
  }, { key: STORE_KEY, value: amount });
  await page.reload({ waitUntil: 'networkidle' });
}

async function seedErrorPage(page, doorId) {
  await page.addInitScript(({ key, id }) => {
    const save = {
      schemaVersion: 2, last: id, lastJump: false,
      doors: {}, jobs: {}, ledger: {}, mastery: {}, help: {}, jump: null,
    };
    if (id === 'dec-to-frac') {
      const draft = {
        params: { decimal: '0.375' }, step: 0, entries: {},
        done: Array(7).fill(false), frozen: null, freezes: 0,
        misses: {}, skipped: false, helped: false, solved: false, revealed: false,
      };
      save.doors[id] = {
        stage: 'guided', twinStep: 0, guided: { ...draft }, solo: { ...draft }, recent: [], seed: 1,
      };
      save.help[id] = 0;
    }
    localStorage.setItem(key, JSON.stringify(save));
  }, { key: STORE_KEY, id: doorId });
}

async function checkKind(browser, viewport, url, doorId, inputSelector, wrongValue, expected, kind) {
  const context = await browser.newContext({ viewport });
  try {
    const page = await context.newPage();
    await seedErrorPage(page, doorId);
    await page.goto(`${base}${url}`, { waitUntil: 'networkidle' });

    if (inputSelector === 'choice') await page.locator('.ad-opt').nth(1).click();
    else if (inputSelector) await page.locator(inputSelector).first().fill(wrongValue);

    if (expected === 'Calculator') {
      assert.equal(await page.getByTestId('guided').getAttribute('data-step-id'), 'calc', 'calculator test is on the calculator step');
    }

    await page.locator('.ad-check').click();
    const diagnostic = page.getByTestId('error-kind');
    await diagnostic.waitFor({ state: 'visible' });
    assert.ok((await diagnostic.innerText()).includes(expected), `expected ${expected} error kind`);

    if (expected === 'Arithmetic') {
      const geometry = await page.evaluate(() => {
        const rect = (selector) => {
          const node = document.querySelector(selector);
          if (!node) return null;
          const r = node.getBoundingClientRect();
          return { top: r.top, bottom: r.bottom, height: r.height, position: getComputedStyle(node).position, zIndex: getComputedStyle(node).zIndex };
        };
        return { viewport: { height: innerHeight, scrollHeight: document.documentElement.scrollHeight }, cockpit: rect('.ad-cockpit'), sheet: rect('.ad-sheet'), tabs: rect('.ad-tabbar'), body: rect('.ad-sheet-body'), nav: rect('.ad-bottom-nav') };
      });
      process.stdout.write('P07 geometry ' + viewport.width + ' ' + JSON.stringify(geometry) + '\\n');
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      assert.deepEqual(axe.violations, [], `axe violations on arithmetic feedback at ${viewport.width}px`);
    }

    await page.waitForFunction(({ key, kindName }) => {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      return (saved?.ledger?.[`error-kind.${kindName}`] ?? 0) > 0;
    }, { key: STORE_KEY, kindName: kind });

    await page.evaluate(() => {
      history.pushState({}, '', '?view=mistakes');
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
    await page.getByTestId('p05-mistakes').waitFor({ state: 'visible' });
    await page.getByTestId('error-patterns').waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId(`error-pattern-${kind}`).count(), 1, `Mistakes records ${kind}`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `no horizontal overflow for ${kind} at ${viewport.width}px`);
  } finally {
    await context.close();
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
    assert.deepEqual(await hint.locator('.ck-hint-list strong').allInnerTexts(), ['Clue', 'First step', 'Parallel example']);

    const geometry = await page.evaluate(() => {
      const rect = (selector) => {
        const node = document.querySelector(selector);
        if (!node) return null;
        const r = node.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, height: r.height, position: getComputedStyle(node).position, zIndex: getComputedStyle(node).zIndex };
      };
      return { viewport: { height: innerHeight, scrollHeight: document.documentElement.scrollHeight }, cockpit: rect('.ad-cockpit'), sheet: rect('.ad-sheet'), tabs: rect('.ad-tabbar'), body: rect('.ad-sheet-body'), nav: rect('.ad-bottom-nav') };
    });
    process.stdout.write('P07 geometry ' + viewport.width + ' ' + JSON.stringify(geometry) + '\\n');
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
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `no horizontal overflow at ${viewport.width}px`);

    await context.close();

    await checkKind(browser, viewport, '/?door=dec-to-frac&stage=guided&step=1', 'dec-to-frac', '[data-blank="num"]', '999', 'Arithmetic', 'arithmetic');
    await checkKind(browser, viewport, '/?door=dec-to-frac&stage=guided&step=7', 'dec-to-frac', null, '', 'Calculator', 'calculator');
    await checkKind(browser, viewport, '/?door=dec-to-frac&stage=solo', 'dec-to-frac', '[data-blank="rt"]', '3', 'Order', 'order');
    await checkKind(browser, viewport, '/?door=manufacturing&stage=guided&step=2', 'manufacturing', '.ad-num-in', '99', 'Unit', 'unit');
    await checkKind(browser, viewport, '/?door=blueprint&stage=guided', 'blueprint', 'choice', '', 'Blueprint', 'blueprint');
    await checkKind(browser, viewport, '/?door=manufacturing&stage=guided', 'manufacturing', 'choice', '', 'Recognition', 'recognition');
  } finally {
    await browser.close();
  }
}

try {
  await waitForServer();
  await checkViewport({ width: 1280, height: 800 });
  await checkViewport({ width: 390, height: 844 });
  process.stdout.write('OK P07: six distinct error kinds, persistent error patterns, progressive hint fade, axe WCAG 2.2 AA, desktop and phone viewports.\\n');
} finally {
  server.kill('SIGTERM');
}
