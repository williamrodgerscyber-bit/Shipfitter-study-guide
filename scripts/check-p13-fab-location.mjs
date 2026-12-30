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

async function fillNumber(page, id, value) {
  const field = page.getByTestId('paper-live').locator(`input[data-blank="${id}"]`);
  await field.fill(String(value));
  await page.waitForFunction(({ selector, expected }) => {
    const el = document.querySelector(selector);
    return el instanceof HTMLInputElement && el.value === expected;
  }, { selector: `[data-testid="paper-live"] input[data-blank="${id}"]`, expected: String(value) }, { timeout: 3000 });
}

async function selectMark(page, id) {
  const mark = page.getByTestId('paper-live').locator(`[data-blank="${id}"]`);
  assert.equal(await mark.getAttribute('data-blank-view'), 'active', `mark ${id} is the active step blank`);
  assert.equal(await mark.isEnabled(), true, `mark ${id} is enabled before entry`);
  if (await mark.getAttribute('aria-pressed') !== 'true') await mark.click();
  const deadline = Date.now() + 3000;
  let pressed = await mark.getAttribute('aria-pressed');
  while (pressed !== 'true' && Date.now() < deadline) {
    await delay(50);
    pressed = await mark.getAttribute('aria-pressed');
  }
  assert.equal(pressed, 'true', `mark ${id} records the selection; state=${JSON.stringify(await mark.evaluate((el) => ({ pressed: el.getAttribute('aria-pressed'), disabled: el.disabled, view: el.getAttribute('data-blank-view'), label: el.textContent })))}, guided=${await page.getByTestId('guided').getAttribute('data-step-id')}`);
}

async function clearMark(page, id) {
  const mark = page.getByTestId('paper-live').locator(`[data-blank="${id}"]`);
  if (await mark.getAttribute('aria-pressed') === 'true') await mark.click();
  const pressed = await mark.getAttribute('aria-pressed');
  assert.ok(pressed === 'false' || pressed === null, `mark ${id} is cleared or not rendered in this step`);
}

async function checkStep(page, expectedId, fill) {
  const guided = page.getByTestId('guided');
  await guided.waitFor({ state: 'visible' });
  assert.equal(await guided.getAttribute('data-step-id'), expectedId, `expected guided step ${expectedId}`);
  await fill();
  await page.locator('.ad-check').click();
  try {
    await page.waitForFunction(() => {
      const button = document.querySelector('.ad-forward');
      return !!button && !button.disabled;
    }, null, { timeout: 5000 });
  } catch {
    const blanks = await page.getByTestId('paper-live').locator('[data-blank]').evaluateAll((els) =>
      els.map((el) => ({
        id: el.getAttribute('data-blank'),
        value: el instanceof HTMLInputElement || el instanceof HTMLSelectElement ? el.value : null,
        pressed: el.getAttribute('aria-pressed'),
        disabled: el instanceof HTMLButtonElement ? el.disabled : null,
        text: el.textContent?.trim() ?? '',
        view: el.getAttribute('data-blank-view'),
      })),
    );
    const error = page.getByTestId('error-kind');
    const kind = await error.count() ? await error.getAttribute('data-error-kind') : null;
    throw new Error(`FAB ${expectedId} did not pass: blanks=${JSON.stringify(blanks)} errorKind=${kind}`);
  }
  await page.locator('.ad-forward').click();
}

async function skipStep(page, expectedId) {
  const guided = page.getByTestId('guided');
  await guided.waitFor({ state: 'visible' });
  assert.equal(await guided.getAttribute('data-step-id'), expectedId, `expected guided step ${expectedId}`);
  await page.locator('.ad-skip').click();
  await page.locator('.ad-forward').click();
}

async function checkViewport(viewport) {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();
    await page.addInitScript(() => { window.__SF_DISABLE_WEBGL__ = true; });
    await page.goto(`${base}/?view=search`, { waitUntil: 'networkidle' });
    await page.getByTestId('search-query').waitFor({ state: 'visible' });
    await page.getByTestId('search-query').fill('frame axis buttock');
    await page.getByTestId('search-result-door-fab-location').waitFor({ state: 'visible' });
    await page.getByTestId('search-result-door-fab-location').getByRole('button', { name: 'Open lesson' }).click();
    await page.waitForURL(/door=fab-location/);
    await page.getByTestId('fab-location-cockpit').waitFor({ state: 'visible' });

    const scene = page.getByTestId('scene-viewer');
    await scene.waitFor({ state: 'visible' });
    assert.equal(await scene.getAttribute('data-scene'), 'ship-reference');
    assert.equal(await scene.getAttribute('data-renderer'), 'svg', 'the local SVG fallback remains available');
    await page.getByTestId('scene-svg-fallback').waitFor({ state: 'visible' });
    await page.getByTestId('scene-part-reference-frame').waitFor({ state: 'visible' });
    await page.getByTestId('scene-part-reference-axis').waitFor({ state: 'visible' });
    await page.getByTestId('scene-part-reference-buttock').waitFor({ state: 'visible' });
    const viewButton = page.getByTestId('scene-part-reference-view');
    await viewButton.focus();
    await viewButton.press('ArrowDown');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('data-testid')), 'scene-part-reference-frame', 'reference list supports keyboard navigation');
    await page.getByTestId('scene-part-reference-axis').click();
    assert.equal(await scene.getAttribute('data-selected-part'), 'reference-axis');
    const classroom = page.getByTestId('fab-classroom-sequence');
    await classroom.waitFor({ state: 'visible' });
    const classroomText = await classroom.innerText();
    assert.match(classroomText, /packet, EPL, and blueprint agree/i);
    assert.match(classroomText, /Reusable wood: masking tape/i);
    assert.match(classroomText, /Metal: use paint pen/i);
    assert.match(classroomText, /Never use tape or chalk on metal/i);
    assert.match(classroomText, /teacher check/i);
    assert.match(classroomText, /Break down the cell/i);
    assert.match(classroomText, /exact Chapter 12 §12a spot\/dot definitions remain title-only/i);
    await axeClean(page, `FAB twin and classroom workflow ${viewport.width}x${viewport.height}`);

    await page.locator('[data-stage-tab="guided"]').click();
    let guided = page.getByTestId('guided');
    await guided.waitFor({ state: 'visible' });
    assert.equal(await guided.getAttribute('data-step-id'), 'view-direction');
    const hints = page.getByTestId('hint-ladder');
    await hints.waitFor({ state: 'visible' });
    assert.equal(await hints.getAttribute('open'), null, 'hint ladder is closed until requested');
    assert.equal(await hints.locator('.ck-hint-list').count(), 0, 'hint text is not rendered before opening');
    const prompt = await guided.getByTestId('prompt').innerText();
    assert.match(prompt, /SAMPLE ONLY/);
    const view = prompt.match(/LOOKING (FORWARD|AFT)/)?.[0];
    const frame = prompt.match(/FR (\d+)/)?.[1];
    const axis = prompt.match(/\/\s*(\d+) ft (AMA|BMA)/);
    const buttock = prompt.match(/\/\s*(\d+) ft (PORT|STARBOARD) CL/);
    const existing = prompt.match(/\/\s*(\d+) (ft|in) from existing structure/);
    assert.ok(view && frame && axis && buttock && existing, 'sample address contains all random-only reference fields');

    await checkStep(page, 'view-direction', async () => {
      const id = view === 'LOOKING FORWARD' ? 'viewForward' : 'viewAft';
      const other = id === 'viewForward' ? 'viewAft' : 'viewForward';
      await clearMark(page, other);
      await selectMark(page, id);
    });
    await checkStep(page, 'frame', async () => {
      await fillNumber(page, 'frame', frame);
    });
    await checkStep(page, 'axis', async () => {
      await fillNumber(page, 'axisFeet', axis[1]);
      const id = axis[2] === 'AMA' ? 'axisAma' : 'axisBma';
      await clearMark(page, id === 'axisAma' ? 'axisBma' : 'axisAma');
      await selectMark(page, id);
    });
    await checkStep(page, 'buttock', async () => {
      await fillNumber(page, 'buttockFeet', buttock[1]);
      const sideId = buttock[2] === 'PORT' ? 'buttockPort' : 'buttockStarboard';
      const otherId = sideId === 'buttockPort' ? 'buttockStarboard' : 'buttockPort';
      await clearMark(page, otherId);
      await selectMark(page, sideId);
    });
    await checkStep(page, 'existing-structure', async () => {
      await fillNumber(page, 'existingValue', existing[1]);
    });
    await checkStep(page, 'existing-unit', async () => {
      const id = existing[2] === 'ft' ? 'existingFt' : 'existingIn';
      await clearMark(page, id === 'existingFt' ? 'existingIn' : 'existingFt');
      await selectMark(page, id);
    });
    await skipStep(page, 'classroom-order');
    await skipStep(page, 'book-four-references');
    guided = page.getByTestId('guided');
    assert.equal(await guided.getAttribute('data-step-id'), 'verify');
    await selectMark(page, 'viewChecked');
    await selectMark(page, 'unitsChecked');
    await selectMark(page, 'fourRefsChecked');
    await page.locator('.ad-check').click();
    await page.getByRole('button', { name: 'Another Checklist (new numbers)' }).waitFor({ state: 'visible' });
    const oldPrompt = prompt;
    await page.getByRole('button', { name: 'Another Checklist (new numbers)' }).click();
    guided = page.getByTestId('guided');
    await guided.waitFor({ state: 'visible' });
    assert.equal(await guided.getAttribute('data-step-id'), 'view-direction');
    const newPrompt = await guided.getByTestId('prompt').innerText();
    assert.notEqual(newPrompt, oldPrompt, 'new checklist uses a changed random address');

    await skipStep(page, 'view-direction');
    guided = page.getByTestId('guided');
    assert.equal(await guided.getAttribute('data-step-id'), 'frame');
    await page.getByTestId('paper-live').locator('input[data-blank="frame"]').fill('999');
    await page.locator('.ad-check').click();
    const errorKind = page.getByTestId('error-kind');
    await errorKind.waitFor({ state: 'visible' });
    assert.equal(await errorKind.getAttribute('data-error-kind'), 'blueprint', 'wrong frame reference is diagnosed as a blueprint error');
    await axeClean(page, `FAB guided freeze ${viewport.width}x${viewport.height}`);

    const overflow = await page.evaluate(() => ({
      client: document.documentElement.clientWidth,
      scroll: document.documentElement.scrollWidth,
    }));
    assert.ok(overflow.scroll <= overflow.client + 1, `horizontal overflow at ${viewport.width}px: ${JSON.stringify(overflow)}`);
    await context.close();
  } finally {
    await browser.close();
  }
}

try {
  await waitForServer();
  await checkViewport({ width: 1280, height: 800 });
  await checkViewport({ width: 390, height: 844 });
  process.stdout.write('P13 FAB location decoder: desktop/mobile, one-field flow, classroom workflow, hint gating, error diagnosis, and axe checks passed.\n');
} finally {
  server.kill('SIGTERM');
}
