#!/usr/bin/env node
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { join, relative, extname, sep } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const MANIFEST_PATH = 'docs/privacy/public-allowlist.json';
const MANIFEST = JSON.parse(readFileSync(join(process.cwd(), MANIFEST_PATH), 'utf8'));

function compile(pattern) {
  let value = pattern;
  let flags = 'g';
  if (value.startsWith('(?i)')) { value = value.slice(4); flags += 'i'; }
  return new RegExp(value, flags);
}
const deniedPaths = MANIFEST.deniedPaths.map(compile);
const deniedContent = MANIFEST.deniedContentPatterns.map((item) => ({ id: item.id, regex: compile(item.pattern) }));
const historyProvenancePaths = new Set(MANIFEST.historyProvenancePaths || []);
const privateReferencePatterns = (MANIFEST.privateReferencePatterns || []).map((item) => ({ id: item.id, regex: compile(item.pattern) }));

function historyException(list, path, context) {
  const prefix = context.startsWith('git-history:') ? 'git-history:' : context.startsWith('git-bundle-history:') ? 'git-bundle-history:' : null;
  if (!prefix) return false;
  const blobSha = context.slice(prefix.length);
  return (list || []).some((item) => item.path === path && item.blobSha === blobSha);
}
function safeHistoricalReference(path, context) {
  return (context.startsWith('git-history:') || context.startsWith('git-bundle-history:')) && historyProvenancePaths.has(path);
}
function hasJpegExif(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return false;
  let p = 2;
  while (p + 4 <= buf.length) {
    while (p < buf.length && buf[p] === 0xff) p++;
    if (p >= buf.length) break;
    const marker = buf[p++];
    if (marker === 0xd9 || marker === 0xda) break;
    if (p + 2 > buf.length) break;
    const length = buf.readUInt16BE(p);
    if (length < 2 || p + length > buf.length) break;
    if (marker === 0xe1 && buf.subarray(p + 2, p + 8).toString('binary') === 'Exif\0\0') return true;
    p += length;
  }
  return false;
}
function hasPngExif(buf) {
  if (buf.length < 8 || buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') return false;
  let p = 8;
  while (p + 12 <= buf.length) {
    const length = buf.readUInt32BE(p);
    if (p + 12 + length > buf.length) break;
    const type = buf.subarray(p + 4, p + 8).toString('ascii');
    if (type === 'eXIf') return true;
    p += 12 + length;
    if (type === 'IEND') break;
  }
  return false;
}
function hasWebpExif(buf) {
  if (buf.length < 16 || buf.subarray(0, 4).toString('ascii') !== 'RIFF' || buf.subarray(8, 12).toString('ascii') !== 'WEBP') return false;
  let p = 12;
  while (p + 8 <= buf.length) {
    const type = buf.subarray(p, p + 4).toString('ascii');
    const size = buf.readUInt32LE(p + 4);
    if (type === 'EXIF') return true;
    p += 8 + size + (size % 2);
  }
  return false;
}
function scanBytes(path, buf, context = 'working-tree', options = {}) {
  const findings = [];
  const normalized = path.split(sep).join('/');
  const ext = extname(normalized).toLowerCase();
  for (const regex of deniedPaths) {
    regex.lastIndex = 0;
    if (regex.test(normalized)) findings.push({ path: normalized, rule: 'denied-path', context });
  }
  for (const item of privateReferencePatterns) {
    item.regex.lastIndex = 0;
    if (item.regex.test(normalized) && !safeHistoricalReference(normalized, context)) findings.push({ path: normalized, rule: item.id + '-path', context });
  }
  if (MANIFEST.imageMetadata.denyJpegExif && (ext === '.jpg' || ext === '.jpeg')) {
    if (hasJpegExif(buf) && !historyException(MANIFEST.historyExifExceptions, normalized, context)) findings.push({ path: normalized, rule: 'jpeg-exif', context });
  }
  if (MANIFEST.imageMetadata.denyPngExifChunk && ext === '.png' && hasPngExif(buf)) {
    findings.push({ path: normalized, rule: 'png-exif', context });
  }
  if (MANIFEST.imageMetadata.denyWebpExifChunk && ext === '.webp' && hasWebpExif(buf)) {
    findings.push({ path: normalized, rule: 'webp-exif', context });
  }
  if (MANIFEST.imageMetadata.denySourceMaps && ext === '.map') {
    findings.push({ path: normalized, rule: 'source-map-file', context });
  }
  const isText = !MANIFEST.allowedBinaryExtensions.includes(ext) && !buf.subarray(0, Math.min(buf.length, 4096)).includes(0);
  const allowedHistoricalBundle = ext === '.bundle' && historyException(MANIFEST.historyBundleExceptions, normalized, context);
  // Repository-only UI references. Never authorize a WebP in generated or published output.
  // Path, bytes and context must all match. All metadata and content rules still apply.
  const reviewedReference = ext === '.webp' && normalized.startsWith('THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/') &&
    (context === 'working-tree' || context.startsWith('git-history:')) &&
    MANIFEST.reviewedUiReferencesSha256?.[normalized] === createHash('sha256').update(buf).digest('hex');
  if (!isText && !reviewedReference && MANIFEST.unknownBinaryPolicy === 'deny' && !MANIFEST.allowedBinaryExtensions.includes(ext) && !allowedHistoricalBundle) {
    findings.push({ path: normalized, rule: 'unallowlisted-binary', context });
  }
  if (ext !== '.woff2') {
    const content = buf.toString('latin1');
    if (MANIFEST.imageMetadata.denySourceMappingUrl && /sourceMappingURL\s*=/.test(content)) {
      findings.push({ path: normalized, rule: 'source-map-reference', context });
    }
    for (const item of deniedContent) {
      item.regex.lastIndex = 0;
      if (item.regex.test(content) && !(item.id === 'private-canary' && historyException(MANIFEST.historyCanaryExceptions, normalized, context))) findings.push({ path: normalized, rule: item.id, context });
    }
    if (!context.startsWith('git-history-message')) {
      for (const item of privateReferencePatterns) {
        item.regex.lastIndex = 0;
        if (item.regex.test(content) && !safeHistoricalReference(normalized, context)) findings.push({ path: normalized, rule: item.id, context });
      }
    }
  }
  return findings;
}
function walk(dir, root, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir).sort()) {
    if (name === '.git' || name === 'node_modules') continue;
    const full = join(dir, name);
    const stat = statSync(full);
    if (stat.isDirectory()) walk(full, root, out);
    else if (stat.isFile()) out.push({ full, path: relative(root, full) });
  }
  return out;
}
export function scanDirectory(root, manifest = MANIFEST) {
  const findings = [];
  const files = walk(root, root);
  for (const file of files) {
    const bytes = readFileSync(file.full);
    findings.push(...scanBytes(file.path, bytes, 'directory'));
  }
  return { findings, files: files.length };
}
function scanGitBundle(data, path, blobSha, sourceRepo) {
  const temp = mkdtempSync(join(tmpdir(), 'shipfitter-history-bundle-'));
  const bundleFile = join(temp, 'history.bundle');
  const repoDir = join(temp, 'bundle.git');
  try {
    writeFileSync(bundleFile, data);
    execFileSync('git', ['clone', '--mirror', sourceRepo, repoDir], { cwd: temp, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
    execFileSync('git', ['bundle', 'verify', bundleFile], { cwd: repoDir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    execFileSync('git', ['fetch', bundleFile, '+refs/*:refs/bundle/*'], { cwd: repoDir, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
    const nested = scanHistory(repoDir, { scanBundles: false, bundleHistory: true });
    return nested.findings.map((finding) => ({ ...finding, context: 'git-bundle:' + blobSha + ':' + finding.context }));
  } catch (error) {
    return [{ path, rule: 'bundle-scan-failed', context: String(error.message) }];
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}
function scanHistory(root, options = {}) {
  const findings = [];
  let listing;
  try {
    listing = execFileSync('git', ['rev-list', '--objects', '--all'], { cwd: root, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024 });
  } catch (error) {
    return { findings: [{ path: '.git', rule: 'history-unavailable', context: String(error.message) }], blobs: 0 };
  }
  const historyPathLog = execFileSync('git', ['log', '--all', '--name-only', '--pretty=format:'], {
    cwd: root, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024
  });
  for (const historicalPath of historyPathLog.split(/\r?\n/).filter(Boolean)) {
    for (const regex of deniedPaths) {
      regex.lastIndex = 0;
      if (regex.test(historicalPath)) findings.push({ path: historicalPath, rule: 'denied-history-path', context: 'git-history-path' });
    }
    for (const item of privateReferencePatterns) {
      item.regex.lastIndex = 0;
      if (item.regex.test(historicalPath) && !safeHistoricalReference(historicalPath, 'git-history:path')) findings.push({ path: historicalPath, rule: item.id + '-history-path', context: 'git-history-path' });
    }
  }
  const paths = new Map();
  for (const line of listing.split(/\r?\n/)) {
    if (!line) continue;
    const space = line.indexOf(' ');
    const sha = space < 0 ? line : line.slice(0, space);
    const path = space < 0 ? '' : line.slice(space + 1);
    if (!paths.has(sha)) paths.set(sha, path);
  }
  const shas = [...paths.keys()];
  if (!shas.length) return { findings, blobs: 0 };
  let batch;
  try {
    batch = execFileSync('git', ['cat-file', '--batch'], {
      cwd: root,
      input: shas.join('\n') + '\n',
      encoding: null,
      maxBuffer: 1024 * 1024 * 1024
    });
  } catch (error) {
    return { findings: [{ path: '.git', rule: 'history-read-failed', context: String(error.message) }], blobs: 0 };
  }
  let p = 0, blobs = 0;
  while (p < batch.length) {
    const eol = batch.indexOf(10, p);
    if (eol < 0) break;
    const header = batch.subarray(p, eol).toString('utf8').split(' ');
    p = eol + 1;
    if (header.length < 3 || header[1] === 'missing') continue;
    const [sha, type, sizeText] = header;
    const size = Number(sizeText);
    if (!Number.isFinite(size) || size < 0 || p + size > batch.length) break;
    const data = batch.subarray(p, p + size);
    p += size;
    if (batch[p] === 10) p++;
    if (type !== 'blob') continue;
    blobs++;
    const path = paths.get(sha) || '(path unavailable)';
    const context = (options.bundleHistory ? 'git-bundle-history:' : 'git-history:') + sha;
    findings.push(...scanBytes(path, data, context));
    if (options.scanBundles !== false && path.endsWith('.bundle') && historyException(MANIFEST.historyBundleExceptions, path, context)) {
      findings.push(...scanGitBundle(data, path, sha, root));
    }
  }
  if (MANIFEST.history.scanCommitMessages) {
    const log = execFileSync('git', ['log', '--all', '--format=%H%x00%B%x00'], {
      cwd: root, encoding: 'utf8', maxBuffer: 128 * 1024 * 1024
    });
    const parts = log.split('\0');
    for (let i = 0; i + 1 < parts.length; i += 2) {
      const sha = parts[i].trim();
      const message = parts[i + 1];
      if (sha && message) {
        findings.push(...scanBytes('commit-message-' + sha + '.txt', Buffer.from(message), 'git-history-message'));
      }
    }
  }
  return { findings, blobs };
}
export function scanRepository(root = process.cwd(), options = {}) {
  const findings = [];
  const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    .split(/\r?\n/).filter(Boolean);
  let scanned = 0;
  for (const path of tracked) {
    const full = join(root, path);
    if (!existsSync(full) || !statSync(full).isFile()) continue;
    scanned++;
    findings.push(...scanBytes(path, readFileSync(full), 'working-tree'));
  }
  const buildRoot = join(root, MANIFEST.pagesOutput.generatedBuildRoot.replace(/\/$/, ''));
  if (existsSync(buildRoot)) {
    const build = scanDirectory(buildRoot, MANIFEST);
    scanned += build.files;
    findings.push(...build.findings.map((x) => ({ ...x, context: 'generated-output' })));
  } else {
    findings.push({ path: MANIFEST.pagesOutput.generatedBuildRoot, rule: 'generated-build-missing', context: 'allowlist' });
  }
  for (const item of MANIFEST.pagesOutput.roots) {
    const publishedRoot = join(root, item);
    if (!existsSync(publishedRoot)) {
      findings.push({ path: item, rule: 'missing-published-root', context: 'allowlist' });
    } else if (walk(publishedRoot, root).length === 0) {
      findings.push({ path: item, rule: 'empty-published-root', context: 'allowlist' });
    }
  }
  for (const item of MANIFEST.pagesOutput.rootFiles) {
    if (!existsSync(join(root, item))) findings.push({ path: item, rule: 'missing-published-root-file', context: 'allowlist' });
  }
  const workflowPath = join(root, MANIFEST.pagesOutput.workflow);
  if (existsSync(workflowPath)) {
    const workflow = readFileSync(workflowPath, 'utf8');
    for (const item of MANIFEST.pagesOutput.roots) {
      if (!workflow.includes(item.replace(/\/$/, ''))) findings.push({ path: MANIFEST.pagesOutput.workflow, rule: 'pages-root-not-in-workflow:' + item, context: 'allowlist' });
    }
    for (const item of MANIFEST.pagesOutput.rootFiles) {
      if (!workflow.includes(item)) findings.push({ path: MANIFEST.pagesOutput.workflow, rule: 'pages-root-file-not-in-workflow:' + item, context: 'allowlist' });
    }
  } else {
    findings.push({ path: MANIFEST.pagesOutput.workflow, rule: 'pages-workflow-missing', context: 'allowlist' });
  }
  const history = options.includeHistory === false ? { findings: [], blobs: 0 } : scanHistory(root);
  findings.push(...history.findings);
  return { findings, scannedFiles: scanned, historyBlobs: history.blobs };
}
if (process.argv[1] && process.argv[1].endsWith('privacy-scan.mjs')) {
  const result = scanRepository(process.cwd());
  console.log(JSON.stringify({ scannedFiles: result.scannedFiles, historyBlobs: result.historyBlobs, findings: result.findings }, null, 2));
  if (result.findings.length) process.exitCode = 1;
}
