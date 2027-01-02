import { titles } from './paperCourse';
import {
  cleanSave,
  exportSave,
  importSave,
  loadSave,
  STORE_KEY,
  stableStringify,
  sha256Hex,
  type SaveData,
} from './storage';

export const paperKey =
  'sf-paper:' +
  (typeof location === 'undefined' ? '/' : location.pathname) +
  ':1';
const recoveryKey = paperKey + ':recovery';
export const fresh = () => ({
  seed: Math.floor(Math.random() * 2 ** 32),
  answer: '',
  scratch: '',
  attempt: '',
  step: 0,
  hints: 0,
  mid: '',
  checked: false,
  independent: false,
  helped: false,
  done: false,
  contrast: true as boolean | undefined,
});
export type Page = ReturnType<typeof fresh>;
export type Book = {
  id: number;
  mode: string;
  resume?: string;
  pages: Record<number, Page>;
};
const plain = (x: unknown): x is Record<string, unknown> =>
  !!x && typeof x === 'object' && !Array.isArray(x);
const int = (x: unknown, max: number) =>
  typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x <= max;
const pageFields = new Set(Object.keys(fresh()));
const screens = ['Teach Me', 'Help Me', 'Practice'];
export function validBook(b: unknown): b is Book {
  if (
    !plain(b) ||
    Object.keys(b).some(
      (k) => !['id', 'mode', 'resume', 'pages'].includes(k),
    ) ||
    !int(b.id, titles.length - 1) ||
    !plain(b.pages) ||
    typeof b.mode !== 'string' ||
    !['', 'Choose', ...screens].includes(b.mode)
  )
    return false;
  if (
    b.resume !== undefined &&
    (typeof b.resume !== 'string' || !screens.includes(b.resume))
  )
    return false;
  if (screens.includes(b.mode) && !Object.hasOwn(b.pages, String(b.id)))
    return false;
  return Object.entries(b.pages).every(([id, p]) => {
    if (
      !int(Number(id), titles.length - 1) ||
      String(Number(id)) !== id ||
      !plain(p)
    )
      return false;
    const limits = { answer: 40, attempt: 40, scratch: 1500, mid: 30 };
    return (
      Object.keys(p).every((k) => pageFields.has(k)) &&
      int(p.seed, 2 ** 40) &&
      int(p.step, 64) &&
      int(p.hints, 10) &&
      Object.entries(limits).every(
        ([k, n]) => typeof p[k] === 'string' && p[k].length <= n,
      ) &&
      ['checked', 'independent', 'helped', 'done'].every(
        (k) => typeof p[k] === 'boolean',
      ) &&
      (p.contrast === undefined || typeof p.contrast === 'boolean')
    );
  });
}
export function readPaper(): Book | null {
  const raw = localStorage.getItem(paperKey);
  if (raw === null) return null;
  const b = JSON.parse(raw);
  if (!validBook(b))
    throw Error('Unreadable Paper Math record. It has been left intact.');
  return b;
}
type Records = { classic?: SaveData; paper?: Book };
function checked(d: unknown): Records {
  if (
    !plain(d) ||
    !Object.keys(d).length ||
    Object.keys(d).some((k) => !['classic', 'paper'].includes(k))
  )
    throw Error('Invalid record list.');
  if (
    'paper' in d &&
    (!validBook(d.paper) || !Object.keys(d.paper.pages).length)
  )
    throw Error('Invalid Paper Math record.');
  if ('classic' in d) {
    const clean = cleanSave(d.classic);
    if (!clean || stableStringify(clean) !== stableStringify(d.classic))
      throw Error('Invalid classic record.');
  }
  return d as Records;
}
export async function portableExport() {
  const paper = readPaper();
  const raw = localStorage.getItem(STORE_KEY);
  if (!paper || !Object.keys(paper.pages).length) {
    if (raw === null) throw Error('No saved Paper Math or classic record yet.');
    const current = cleanSave(JSON.parse(raw));
    if (!current) throw Error('Unreadable classic record.');
    return exportSave(current);
  }
  const data: Records = { paper };
  if (raw !== null) {
    const classic = cleanSave(JSON.parse(raw));
    if (!classic) throw Error('Unreadable classic record.');
    data.classic = classic;
  }
  return JSON.stringify(
    {
      schemaVersion: 3,
      exported_at: new Date().toISOString(),
      data,
      sha256: await sha256Hex(stableStringify(data)),
    },
    null,
    2,
  );
}
type Snapshot = { classic?: string | null; paper?: string | null };
const keys = { classic: STORE_KEY, paper: paperKey };
type Name = keyof Snapshot;
function snapshot(names: Name[]): Snapshot {
  const result: Snapshot = {};
  for (const name of names) result[name] = localStorage.getItem(keys[name]);
  return result;
}
function validateSnapshot(obj: unknown): asserts obj is Snapshot {
  if (!plain(obj) || !Object.keys(obj).length)
    throw Error('Empty recovery record.');
  for (const [name, raw] of Object.entries(obj)) {
    if (!Object.hasOwn(keys, name)) throw Error('Invalid record name.');
    if (raw === null) continue;
    if (
      typeof raw !== 'string' ||
      !(name === 'classic'
        ? cleanSave(JSON.parse(raw))
        : validBook(JSON.parse(raw)))
    )
      throw Error('Cannot safely replace this device record.');
  }
}
function replace(next: Snapshot) {
  validateSnapshot(next);
  const names = Object.keys(next) as Name[];
  const previous = snapshot(names);
  validateSnapshot(previous);
  const priorRecovery = localStorage.getItem(recoveryKey);
  const put = (k: string, v: string | null) =>
    v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
  // Store the exact pre-image before the first change. Keep it available after an interrupted import.
  localStorage.setItem(recoveryKey, JSON.stringify(previous));
  const written: Name[] = [];
  try {
    for (const name of names) {
      put(keys[name], next[name]!);
      written.push(name);
    }
  } catch {
    for (const name of written.reverse()) put(keys[name], previous[name]!);
    put(recoveryKey, priorRecovery);
    throw Error('Storage is full. Import cancelled.');
  }
  return loadSave();
}
export function hasPaperRecovery() {
  try {
    return localStorage.getItem(recoveryKey) !== null;
  } catch {
    return false;
  }
}
export function restorePaperImport() {
  const saved: unknown = JSON.parse(
    localStorage.getItem(recoveryKey) ?? 'null',
  );
  validateSnapshot(saved);
  if (
    !window.confirm(
      'Restore ' +
        Object.keys(saved).join(' and ') +
        ' to before import? Current versions will become the recovery copy.',
    )
  )
    return;
  return replace(saved);
}
export async function portableImport(text: string) {
  const file = JSON.parse(text);
  if (file?.schemaVersion !== 3) {
    if (
      file?.schemaVersion === 2 &&
      (!plain(file.data) ||
        !plain(file.data.doors) ||
        !plain(file.data.jobs) ||
        !plain(file.data.ledger) ||
        ('sha256' in file && typeof file.sha256 !== 'string'))
    )
      throw Error('Incomplete classic record.');
    if (
      localStorage.getItem(paperKey) !== null &&
      !window.confirm(
        'Replace only classic practice? Paper Math stays unchanged.',
      )
    )
      return null;
    return importSave(text);
  }
  const data = checked(file.data);
  if (
    typeof file.exported_at !== 'string' ||
    Number.isNaN(Date.parse(file.exported_at)) ||
    file.sha256 !== (await sha256Hex(stableStringify(data)))
  )
    throw Error('Invalid date or SHA-256 checksum. Nothing changed.');
  if (
    !window.confirm(
      'Replace ' +
        Object.keys(data).join(' and ') +
        ' on this device? Missing records stay untouched. A recovery copy will replace the prior import snapshot.',
    )
  )
    return null;
  const next: Snapshot = {};
  if (data.paper) next.paper = JSON.stringify(data.paper);
  if (data.classic) next.classic = JSON.stringify(data.classic);
  return {
    ok: true as const,
    data: replace(next),
    legacy: false,
    portable: true,
  };
}
