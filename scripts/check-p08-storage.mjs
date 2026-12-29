#!/usr/bin/env node
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';

const base = 'http://127.0.0.1:4173';
const storeKey = 'sf-trainer-v2';
const temp = mkdtempSync(join(tmpdir(), 'shipfitter-p08-'));
const server = spawn('npm', ['run', 'preview', '--', '--host', '127.0.0.1', '--port', '4173', '--strictPort'], {
  stdio: 'ignore',
  env: process.env,
});

const stableStringify = (value) => {
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
};

const seed = (last, ledger) => ({
  schemaVersion: 2,
  last,
  lastJump: false,
  doors: {},
  jobs: {},
  ledger,
  mastery: {},
  help: {},
  jump: null,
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
    const exportContext = await browser.newContext({ viewport, acceptDownloads: true });
    const exportPage = await exportContext.newPage();
    await exportPage.addInitScript((initial) => localStorage.setItem('sf-trainer-v2', JSON.stringify(initial)), seed('frac-add', { 'frac-add.denominator': 5 }));
    await exportPage.goto(`${base}/?view=settings`, { waitUntil: 'networkidle' });

    assert.equal(await exportPage.getByTestId('p05-settings').count(), 1);
    assert.equal(await exportPage.getByTestId('restore-backup').isDisabled(), true);
    await axeClean(exportPage, `Settings ${viewport.width}x${viewport.height}`);

    const [download] = await Promise.all([
      exportPage.waitForEvent('download'),
      exportPage.getByRole('button', { name: 'Export' }).click(),
    ]);
    const exportedPath = await download.path();
    assert.ok(exportedPath, 'export download has a readable path');
    const exportedText = readFileSync(exportedPath, 'utf8');
    const exportedCopy = join(temp, `exported-${viewport.width}.json`);
    writeFileSync(exportedCopy, exportedText);
    const envelope = JSON.parse(exportedText);
    assert.deepEqual(Object.keys(envelope).sort(), ['data', 'exported_at', 'schemaVersion', 'sha256']);
    assert.equal(envelope.schemaVersion, 2);
    assert.ok(!Number.isNaN(Date.parse(envelope.exported_at)));
    const expectedHash = createHash('sha256').update(stableStringify(envelope.data)).digest('hex');
    assert.equal(envelope.sha256, expectedHash, 'export contains a valid SHA-256 checksum');

    const tampered = structuredClone(envelope);
    tampered.data.last = 'tampered';
    const tamperedPath = join(temp, `tampered-${viewport.width}.json`);
    writeFileSync(tamperedPath, JSON.stringify(tampered, null, 2));

    await exportContext.close();

    const importContext = await browser.newContext({ viewport });
    const page = await importContext.newPage();
    await page.addInitScript((initial) => localStorage.setItem('sf-trainer-v2', JSON.stringify(initial)), seed('dec-add', { 'dec-add.carry': 9 }));
    await page.goto(`${base}/?view=settings`, { waitUntil: 'networkidle' });
    assert.equal(await page.getByTestId('restore-backup').isDisabled(), true);

    await page.locator('input[type="file"]').setInputFiles(exportedCopy);
    await page.getByRole('status').filter({ hasText: 'Imported after SHA-256 verification' }).waitFor({ state: 'visible' });
    assert.equal(await page.getByTestId('restore-backup').isEnabled(), true);

    let raw = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storeKey);
    assert.equal(raw.last, 'frac-add', 'imported record is active');
    assert.equal(JSON.parse(raw.__backup).last, 'dec-add', 'pre-import record was backed up first');
    const keys = await page.evaluate(() => Object.keys(localStorage));
    assert.deepEqual(keys.filter((key) => key.startsWith('sf-trainer-v2')), [storeKey], 'only one app-folder save key is used');
    assert.equal(keys.some((key) => key.includes('backup')), false, 'no separate backup key is created');

    const beforeTamperedImport = JSON.stringify(raw);
    await page.locator('input[type="file"]').setInputFiles(tamperedPath);
    await page.getByRole('status').filter({ hasText: 'SHA-256 checksum does not match' }).waitFor({ state: 'visible' });
    raw = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storeKey);
    assert.equal(JSON.stringify(raw), beforeTamperedImport, 'tampered import leaves current data and backup unchanged');

    await page.getByTestId('restore-backup').click();
    await page.getByRole('status').filter({ hasText: 'Restored the last on-device backup' }).waitFor({ state: 'visible' });
    raw = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storeKey);
    assert.equal(raw.last, 'dec-add', 'restore returns the prior device record');
    assert.equal(JSON.parse(raw.__backup).last, 'frac-add', 'the replaced record becomes the next backup');

    await page.reload({ waitUntil: 'networkidle' });
    const reloadDebug = await page.evaluate((key) => {
      const saved = JSON.parse(localStorage.getItem(key) || 'null');
      let backup = null;
      try { backup = saved?.__backup ? JSON.parse(saved.__backup) : null; } catch {}
      return { keys: Object.keys(localStorage), last: saved?.last, backupLast: backup?.last, hasBackup: typeof saved?.__backup === 'string' };
    }, storeKey);
    process.stdout.write(`P08 reload debug: ${JSON.stringify(reloadDebug)}\\n`);
    assert.equal(await page.getByTestId('restore-backup').isEnabled(), true, 'backup remains available after reload');
    raw = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storeKey);
    assert.equal(raw.last, 'dec-add', 'restored record survives reload');

    page.on('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Reset' }).click();
    await page.getByRole('status').filter({ hasText: 'Progress reset.' }).waitFor({ state: 'visible' });
    raw = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storeKey);
    assert.equal(raw.last, null, 'reset creates a fresh record');
    assert.equal(JSON.parse(raw.__backup).last, 'dec-add', 'reset keeps the previous record in the same save key');

    await page.getByTestId('restore-backup').click();
    await page.getByRole('status').filter({ hasText: 'Restored the last on-device backup' }).waitFor({ state: 'visible' });
    raw = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), storeKey);
    assert.equal(raw.last, 'dec-add', 'reset backup can be restored');

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `no horizontal overflow at ${viewport.width}px`);
    await axeClean(page, `Settings after restore ${viewport.width}x${viewport.height}`);
    await importContext.close();
  } finally {
    await browser.close();
  }
}

try {
  await waitForServer();
  await checkViewport({ width: 1280, height: 800 });
  await checkViewport({ width: 390, height: 844 });
  process.stdout.write('OK P08: SHA-256 export, checksum refusal, backup-first import, restore, reset recovery, single-key storage, axe and desktop/phone viewports.\\n');
} finally {
  server.kill('SIGTERM');
  rmSync(temp, { recursive: true, force: true });
}
