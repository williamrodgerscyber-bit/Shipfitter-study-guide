#!/usr/bin/env node
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scanRepository, scanDirectory } from './privacy-scan.mjs';

const result = scanRepository(process.cwd());
const temp = mkdtempSync(join(tmpdir(), 'shipfitter-privacy-canary-'));
try {
  const marker = ['SHIPFITTER', 'PRIVATE_SOURCE_CANARY', '7D9C4E2A'].join('_');
  writeFileSync(join(temp, 'ordinary-note.txt'), 'This planted test marker must never pass: ' + marker);
  writeFileSync(join(temp, 'unreviewed.webp'), Buffer.from([0, 1, 2, 3]));
  const planted = scanDirectory(temp);
  assert.ok(planted.findings.some(f => f.path === 'unreviewed.webp' && f.rule === 'unallowlisted-binary'),
    'Unknown WebP bytes must never enter the generated site.');
  assert.ok(
    planted.findings.some((finding) => finding.rule === 'private-canary'),
    'The scanner must reject a planted private-source canary file.'
  );
} finally {
  rmSync(temp, { recursive: true, force: true });
}

const referenceCanary = ['TR','NG','123456'].join('');
const referenceDir = mkdtempSync(join(tmpdir(), 'shipfitter-reference-canary-'));
try {
  writeFileSync(join(referenceDir, 'synthetic-reference.txt'), 'Synthetic forbidden reference: ' + referenceCanary);
  assert.ok(scanDirectory(referenceDir).findings.some((finding) => finding.rule === 'private-package-reference'), 'The scanner must reject a planted private-reference pattern.');
} finally { rmSync(referenceDir, { recursive: true, force: true }); }

console.log('P14A canary checks: PASS (private-source marker and synthetic private-reference marker rejected).');
if (result.findings.length) {
  console.error('P14A privacy scan findings (' + result.findings.length + '):\n' + JSON.stringify(result.findings, null, 2));
  process.exitCode = 1;
} else {
  console.log('OK P14A: allowlist, repository/output/history scan, canary, source-map, and image-metadata checks passed.');
}
