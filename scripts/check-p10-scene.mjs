#!/usr/bin/env node
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const root = process.cwd();
const base = 'http://127.0.0.1:4173';
const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url), 'utf8'));
const sceneSource = readFileSync(new URL('../src/components/Scenes.tsx', import.meta.url), 'utf8');
const thirdPartyNotice = readFileSync(new URL('../public/THIRD-PARTY-NOTICES.txt', import.meta.url), 'utf8');

assert.equal(packageJson.dependencies.three, '0.180.0', 'Three.js must be an exact direct dependency');
assert.equal(lock.packages['node_modules/three']?.version, '0.180.0', 'lockfile must pin Three.js');
assert.equal(lock.packages['node_modules/three']?.integrity, 'sha512-o+qycAMZrh+TsE01GqWUxUIKR1AL0S8pq7zDkYOQw8GqfX8b8VoCKYUoHbhiX5j+7hr8XsuHDVU6+gkQJQKg9w==');
assert.ok(sceneSource.includes("import('three')"), 'Three.js must be lazy-loaded from the local npm dependency');
assert.ok(sceneSource.includes("webglcontextlost"), 'WebGL context loss listener must exist');
assert.ok(sceneSource.includes("onFallback('webgl-context-lost')"), 'context loss must switch to SVG fallback');
assert.ok(!/https?:\/\/(?:cdn\.|unpkg\.|cdnjs\.)/i.test(sceneSource), 'scene must not use a remote CDN');
assert.ok(thirdPartyNotice.includes('Three.js v0.180.0') && thirdPartyNotice.includes('MIT License'), 'built app must include the Three.js license notice');

const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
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
  throw new Error('Vite preview did not become ready on port 4173. ' + serverOutput);
}

async function axeClean(page, label) {
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  assert.deepEqual(result.violations, [], 'axe violations on ' + label);
}

async function checkWebGLWhenAvailable() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'],
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await page.goto(base + '/?door=boat', { waitUntil: 'networkidle' });
    const viewer = page.getByTestId('scene-viewer');
    await viewer.waitFor({ state: 'visible' });
    await page.waitForFunction(() => {
      const root = document.querySelector('[data-testid="scene-viewer"]');
      return root?.getAttribute('data-renderer') === 'three' || !document.querySelector('[data-testid="boat-3d-canvas"]');
    }, null, { timeout: 12000 });

    if (await viewer.getAttribute('data-renderer') === 'three') {
      const canvas = page.locator('[data-testid="boat-3d-canvas"] canvas');
      await canvas.waitFor({ state: 'visible' });
      const threeResources = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name).filter((url) => /three[^/]*\.js(?:$|\?)/i.test(url)));
      assert.ok(threeResources.length > 0, 'WebGL path loads the bundled Three.js chunk');
      assert.ok(threeResources.every((url) => new URL(url, base).origin === new URL(base).origin), 'Three.js chunk is served locally');
      await canvas.evaluate((element) => element.dispatchEvent(new Event('webglcontextlost', { cancelable: true })));
      await page.waitForFunction(() => document.querySelector('[data-testid="scene-viewer"]')?.getAttribute('data-renderer') === 'svg');
      assert.equal(await viewer.getAttribute('data-step-id'), 'find-bulkhead', 'context-loss fallback preserves the same step');
      await page.getByTestId('scene-svg-fallback').waitFor({ state: 'visible' });
      await axeClean(page, 'context-loss SVG fallback');
      process.stdout.write('P10 optional WebGL runtime: Three chunk loaded locally; context-loss returned to same-step SVG.\n');
    } else {
      assert.equal(await viewer.getAttribute('data-step-id'), 'find-bulkhead');
      await page.getByTestId('scene-svg-fallback').waitFor({ state: 'visible' });
      process.stdout.write('P10 optional WebGL runtime: browser has no usable WebGL; same-step SVG fallback remains active.\n');
    }
  } finally {
    await browser.close();
  }
}

async function checkViewport(viewport) {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.addInitScript(() => {
      window.__SF_DISABLE_WEBGL__ = true;
    });
    await page.goto(base + '/?door=boat', { waitUntil: 'networkidle' });
    const viewer = page.getByTestId('scene-viewer');
    await viewer.waitFor({ state: 'visible' });
    assert.equal(await viewer.getAttribute('data-renderer'), 'svg', 'WebGL-disabled browser must use SVG fallback');
    assert.equal(await viewer.getAttribute('data-step-id'), 'find-bulkhead', 'fallback must preserve the current step id');
    await page.getByTestId('scene-svg-fallback').waitFor({ state: 'visible' });
    assert.ok((await page.getByTestId('scene-svg-fallback').innerText()).includes('NOT TO SCALE'));
    assert.ok((await page.getByTestId('scene-svg-fallback').innerText()).includes('no real dimensions'));

    const partList = page.getByTestId('scene-part-list');
    const parts = partList.locator('button');
    assert.equal(await parts.count(), 4, 'all schematic parts must be keyboard reachable');
    await page.getByTestId('scene-part-find-bulkhead').focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'scene-part-forward', 'arrow keys move through the part list');
    await page.getByTestId('scene-part-forward').click();
    assert.equal(await viewer.getAttribute('data-selected-part'), 'forward', 'part selection highlights the requested part');
    assert.equal(await viewer.getAttribute('data-step-id'), 'find-bulkhead', 'part selection does not replace the current lesson step');

    const rotationBefore = await viewer.getAttribute('data-rotation');
    const zoomBefore = await viewer.getAttribute('data-zoom');
    await page.getByTestId('scene-rotate-left').click();
    await page.getByTestId('scene-zoom-in').click();
    assert.notEqual(await viewer.getAttribute('data-rotation'), rotationBefore, 'rotate control updates the view');
    assert.notEqual(await viewer.getAttribute('data-zoom'), zoomBefore, 'zoom control updates the view');
    await page.getByTestId('scene-reset-view').click();
    assert.equal(await viewer.getAttribute('data-rotation'), '0');
    assert.equal(await viewer.getAttribute('data-zoom'), '1');

    const resources = await page.evaluate(() => performance.getEntriesByType('resource').map((entry) => entry.name));
    assert.ok(!resources.some((url) => /three[^/]*\.js(?:$|\?)/i.test(url)), 'Three chunk is not requested when WebGL is disabled');
    await axeClean(page, 'boat SVG fallback ' + viewport.width + 'x' + viewport.height);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, 'no horizontal overflow at ' + viewport.width + 'px');
    await context.close();
  } finally {
    await browser.close();
  }
}

try {
  await waitForServer();
  await checkViewport({ width: 1280, height: 800 });
  await checkViewport({ width: 390, height: 844 });
  await checkWebGLWhenAvailable();
  process.stdout.write('OK P10: exact local Three.js pin and integrity, lazy import, WebGL-disabled same-step SVG fallback, keyboard part list, rotate/zoom/reset, context-loss fallback hook, axe WCAG 2.2 AA, desktop and phone viewports.\n');
} finally {
  server.kill('SIGTERM');
}
