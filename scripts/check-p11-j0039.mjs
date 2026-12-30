#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const base = 'http://127.0.0.1:4174';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4174', '--strictPort', '--bypass-lock'], {
  stdio: ['ignore', 'pipe', 'pipe'],
  env: process.env,
});
let serverOutput = '';
server.stdout.on('data', (chunk) => { serverOutput += chunk.toString(); });
server.stderr.on('data', (chunk) => { serverOutput += chunk.toString(); });

async function waitForServer() {
  for (let i = 0; i < 60; i += 1) {
    if (server.exitCode !== null) throw new Error('Vite preview exited before ready: ' + serverOutput);
    try {
      const response = await fetch(base);
      if (response.ok) return;
    } catch {}
    await delay(500);
  }
  throw new Error('Vite preview did not become ready on port 4174. ' + serverOutput);
}

async function axeClean(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  assert.deepEqual(result.violations, [], 'axe violations on ' + label);
}

async function checkViewport(viewport) {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    for (const stage of ['guided', 'twin']) {
      for (let step = 1; step <= 4; step += 1) {
      await page.goto(base + '/?door=j0039-test&stage=' + stage + '&step=' + step, { waitUntil: 'networkidle' });
      const cockpit = page.getByTestId('j0039-test-cockpit');
      await cockpit.waitFor({ state: 'visible' });
      assert.equal(await cockpit.getAttribute('data-stage'), stage, 'requested cockpit stage is selected');
      const stepIds = ['j0039-run-1', 'j0039-run-2', 'j0039-run-3', 'j0039-flat-edge'];
      const stepPanel = page.getByTestId(stage);
      await stepPanel.waitFor({ state: 'visible' });
      assert.equal(await stepPanel.getAttribute('data-step-id'), stepIds[step - 1], 'requested lesson step is selected');

      const svg = page.locator('.sc-wrap[data-scene="blueprint"] svg');
      await svg.waitFor({ state: 'visible' });
      assert.match(await svg.getAttribute('aria-label'), /three highlighted runs/i);
      assert.match(await svg.getAttribute('aria-label'), /fourth bottom edge stays dark and unwelded/i);
      for (let run = 1; run <= 3; run += 1) {
        const line = page.getByTestId('j0039-run-' + run);
        assert.equal(await line.getAttribute('data-highlighted'), 'true', 'run ' + run + ' stays highlighted');
        assert.equal(await line.getAttribute('data-current'), String(step === run), 'only the active run receives the current-step emphasis');
        assert.equal(await line.getAttribute('stroke'), '#005ea8');
      }
      const flat = page.getByTestId('j0039-flat-edge');
      assert.equal(await flat.getAttribute('data-welded'), 'false', 'fourth edge must remain unwelded');
      assert.equal(await flat.getAttribute('stroke'), '#102a43', 'fourth edge remains dark');
      assert.match(await page.locator('body').innerText(), /J0039 J\/E vs K\/F — UNVERIFIED/);
      assert.doesNotMatch(await page.locator('body').innerText(), /J\/E is correct|K\/F is correct/i);

      if (step === 1) {
        await page.locator('[data-ad-tab="blueprint"]').click();
        const flags = page.getByTestId('bp-flags');
        await flags.waitFor({ state: 'visible' });
        const flagText = await flags.innerText();
        assert.match(flagText, /J0039 J\/E \(Sheet 19\) vs K\/F \(JSI\)/);
        assert.match(flagText, /stop and ask/i);
      }
      await axeClean(page, 'J0039 step ' + step + ' at ' + viewport.width + 'x' + viewport.height);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(overflow, false, 'no horizontal overflow at ' + viewport.width + 'px');
      }
    }
    await context.close();
  } finally {
    await browser.close();
  }
}

try {
  await waitForServer();
  await checkViewport({ width: 1280, height: 800 });
  await checkViewport({ width: 390, height: 844 });
  process.stdout.write('OK P11: guided and twin four-step lesson; three highlighted weld runs; flat fourth edge remains dark/unwelded; J0039 J/E vs K/F conflict visible and unresolved; axe WCAG 2.2 AA; desktop and phone-sized viewports.\\n');
} finally {
  server.kill('SIGTERM');
}
