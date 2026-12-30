import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const TARGETS = ['demo', 'preview-slice2'];
const REQUIRED = [
  'index.html',
  'sw.js',
  'manifest.webmanifest',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon-maskable-512.png',
  'icons/apple-touch-icon.png',
];

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  throw new Error('dist/index.html is missing. Run npm run build first.');
}
for (const file of REQUIRED) {
  if (!fs.existsSync(path.join(DIST, file))) {
    throw new Error(`Build output is missing required PWA file: ${file}`);
  }
}

function listFiles(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory()
      ? listFiles(full, base)
      : [path.relative(base, full).replace(/\\/g, '/')];
  }).sort();
}

for (const target of TARGETS) {
  const targetDir = path.join(ROOT, target);
  const readmePath = path.join(targetDir, 'README.md');
  const readme = fs.existsSync(readmePath) ? fs.readFileSync(readmePath) : null;

  fs.rmSync(targetDir, { recursive: true, force: true });
  fs.mkdirSync(targetDir, { recursive: true });
  fs.cpSync(DIST, targetDir, { recursive: true, force: true });
  if (readme) fs.writeFileSync(path.join(targetDir, 'README.md'), readme);

  for (const file of REQUIRED) {
    if (!fs.existsSync(path.join(targetDir, file))) {
      throw new Error(`${target}/${file} missing after sync`);
    }
  }
  const files = listFiles(targetDir).filter((file) => file !== 'README.md');
  console.log(`Synced ${target}/ from dist/: ${files.length} files`);
}

const demoFiles = listFiles(path.join(ROOT, 'demo')).filter((file) => file !== 'README.md');
const previewFiles = listFiles(path.join(ROOT, 'preview-slice2')).filter((file) => file !== 'README.md');
const distFiles = listFiles(DIST);
if (JSON.stringify(demoFiles) !== JSON.stringify(previewFiles) || JSON.stringify(demoFiles) !== JSON.stringify(distFiles)) {
  throw new Error('demo/, preview-slice2/, and dist/ file lists do not match after sync');
}
console.log('PASS: demo/, preview-slice2/, and dist/ contain identical build files.');
