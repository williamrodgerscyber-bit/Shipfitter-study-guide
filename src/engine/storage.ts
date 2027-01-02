/**
 * Saved progress, schema v2. Everything stays in this browser (localStorage).
 * v1 (Slice 1) keys are migrated once, safely; bad data is dropped, never trusted.
 */
import { buildProblem, MATH_IMPLS, solvedEntries } from './mathDoors';
import { getDoor } from './registry';
import { ERROR_KINDS, type Entries, type ErrorKind, type Params } from './types';

export const SCHEMA_VERSION = 2;
/**
 * One save per app folder. /demo/ and /preview-slice2/ share one origin (and one localStorage),
 * so each folder keeps its own key and never resumes or resets the other's progress.
 * At the site root (dev server, tests) the plain key is used.
 */
const APP_FOLDER = typeof location === 'undefined' ? '/' : location.pathname.replace(/[^/]*$/, '') || '/';
const FOLDER_SUFFIX = APP_FOLDER === '/' ? '' : `@${APP_FOLDER}`;
export const STORE_KEY = `sf-trainer-v2${FOLDER_SUFFIX}`;
const V1_PROGRESS = 'sf-paper-progress-v1';
const V1_LEDGER = 'sf-paper-ledger-v1';

export type Stage = 'twin' | 'guided' | 'solo';

export interface Draft {
  params: Params;
  step: number;
  entries: Entries;
  /** Optional learner notes, independent of checked answer fields. */
  scratchpad?: string;
  done: boolean[];
  /** reveal = second miss on this box: value shown, a fresh rep is required. */
  frozen: { step: number; blank: string; reveal?: boolean; kind?: ErrorKind } | null;
  freezes: number;
  /** Misses per box ("step:blank"), so the second miss on the same box reveals it. */
  misses?: Record<string, number>;
  skipped: boolean;
  helped: boolean;
  solved: boolean;
  /** Solo: calculator check revealed (only after he answers). */
  revealed: boolean;
  /** Job doors only: last stage and Twin step, so Resume returns to the exact stage and step. */
  stage?: Stage;
  twinStep?: number;
}

export interface DoorSave {
  stage: Stage;
  twinStep: number;
  guided: Draft | null;
  solo: Draft | null;
  recent: string[];
  seed: number;
}

export interface Mastery {
  reps: number;
  cleanReps: number;
  streak: number;
}

export interface Jump {
  jobId: string;
  step: number;
  mathDoor: string;
  params: Params;
  draft: Draft | null;
}

export interface SaveData {
  schemaVersion: 2;
  last: string | null;
  /** Resume goes back into a math jump (job step -> math door). */
  lastJump: boolean;
  doors: Record<string, DoorSave>;
  jobs: Record<string, Draft>;
  ledger: Record<string, number>;
  mastery: Record<string, Mastery>;
  /** Help level 0-3 per door (3 = full help). */
  help: Record<string, number>;
  jump: Jump | null;
}

export function emptySave(): SaveData {
  return { schemaVersion: 2, last: null, lastJump: false, doors: {}, jobs: {}, ledger: {}, mastery: {}, help: {}, jump: null };
}

export function newDraft(params: Params, steps: number): Draft {
  return {
    params,
    step: 0,
    entries: {},
    done: Array.from({ length: steps }, () => false),
    frozen: null,
    misses: {},
    freezes: 0,
    skipped: false,
    helped: false,
    solved: false,
    revealed: false,
  };
}

/* ---------------- sanitizers ---------------- */

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const nat = (v: unknown, max = 1e6): number | null =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= max ? v : null;

function cleanParams(v: unknown): Params | null {
  if (!isObj(v)) return null;
  const out: Params = {};
  for (const [k, val] of Object.entries(v)) {
    if (!/^[a-zA-Z]{1,12}$/.test(k)) return null;
    if (typeof val === 'string' && val.length <= 20 && /^[0-9./]*$/.test(val)) out[k] = val;
    else if (typeof val === 'number' && Number.isInteger(val) && val >= 0 && val < 1e6) out[k] = val;
    else return null;
  }
  return out;
}

function cleanEntries(v: unknown): Entries {
  const out: Entries = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    if (/^[a-zA-Z0-9_-]{1,20}$/.test(k) && typeof val === 'string' && val.length <= 60) out[k] = val;
  }
  return out;
}

export function cleanDraft(v: unknown): Draft | null {
  if (!isObj(v)) return null;
  const params = cleanParams(v.params);
  if (!params) return null;
  if (!Array.isArray(v.done) || v.done.length > 40 || v.done.some((x) => typeof x !== 'boolean')) return null;
  const done = v.done as boolean[];
  const step = nat(v.step, 40) ?? 0;
  let frozen: Draft['frozen'] = null;
  if (isObj(v.frozen) && nat(v.frozen.step, 40) !== null && typeof v.frozen.blank === 'string') {
    const kind = ERROR_KINDS.includes(v.frozen.kind as ErrorKind) ? (v.frozen.kind as ErrorKind) : undefined;
    frozen = { step: v.frozen.step as number, blank: String(v.frozen.blank).slice(0, 20), ...(v.frozen.reveal === true ? { reveal: true } : {}), ...(kind ? { kind } : {}) };
  }
  const misses: Record<string, number> = {};
  if (isObj(v.misses)) {
    for (const [k, n] of Object.entries(v.misses)) if (/^\d{1,2}:[a-zA-Z0-9_-]{1,20}$/.test(k) && nat(n, 99) !== null) misses[k] = n as number;
  }
  const draftStage: Stage | undefined = v.stage === 'twin' || v.stage === 'guided' || v.stage === 'solo' ? v.stage : undefined;
  const draftTwinStep = nat(v.twinStep, 40);
  return {
    params,
    step: Math.min(step, Math.max(done.length - 1, 0)),
    entries: cleanEntries(v.entries),
    ...(typeof v.scratchpad === "string" ? { scratchpad: v.scratchpad.slice(0, 1200) } : {}),
    done: [...done],
    frozen,
    freezes: nat(v.freezes) ?? 0,
    misses,
    skipped: v.skipped === true,
    helped: v.helped === true,
    solved: v.solved === true,
    revealed: v.revealed === true,
    ...(draftStage ? { stage: draftStage } : {}),
    ...(draftTwinStep !== null ? { twinStep: draftTwinStep } : {}),
  };
}

function cleanDoorSave(v: unknown): DoorSave | null {
  if (!isObj(v)) return null;
  const stage: Stage = v.stage === 'guided' || v.stage === 'solo' ? v.stage : 'twin';
  return {
    stage,
    twinStep: nat(v.twinStep, 40) ?? 0,
    guided: cleanDraft(v.guided),
    solo: cleanDraft(v.solo),
    recent: Array.isArray(v.recent) ? v.recent.filter((x): x is string => typeof x === 'string').slice(-6) : [],
    seed: nat(v.seed, 0xffffffff) ?? 1,
  };
}

function cleanCounts(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (!isObj(v)) return out;
  for (const [k, val] of Object.entries(v)) {
    const n = nat(val);
    if (n !== null && n > 0 && k.length <= 60) out[k] = n;
  }
  return out;
}

export function cleanSave(v: unknown): SaveData | null {
  if (!isObj(v) || v.schemaVersion !== 2) return null;
  const out = emptySave();
  out.last = typeof v.last === 'string' && getDoor(v.last) ? getDoor(v.last)!.id : null;
  if (isObj(v.doors)) {
    for (const [k, val] of Object.entries(v.doors)) {
      const d = cleanDoorSave(val);
      if (d && MATH_IMPLS[k]) out.doors[k] = d;
    }
  }
  if (isObj(v.jobs)) {
    for (const [k, val] of Object.entries(v.jobs)) {
      const d = cleanDraft(val);
      if (d && getDoor(k)) out.jobs[k] = d;
    }
  }
  out.ledger = cleanCounts(v.ledger);
  if (isObj(v.mastery)) {
    for (const [k, val] of Object.entries(v.mastery)) {
      if (isObj(val) && getDoor(k)) out.mastery[k] = { reps: nat(val.reps) ?? 0, cleanReps: nat(val.cleanReps) ?? 0, streak: nat(val.streak) ?? 0 };
    }
  }
  if (isObj(v.help)) {
    for (const [k, val] of Object.entries(v.help)) {
      const n = nat(val, 3);
      if (n !== null && getDoor(k)) out.help[k] = n;
    }
  }
  if (isObj(v.jump) && typeof v.jump.jobId === 'string' && typeof v.jump.mathDoor === 'string' && MATH_IMPLS[v.jump.mathDoor] && getDoor(v.jump.jobId)) {
    const params = cleanParams(v.jump.params);
    if (params) {
      out.jump = { jobId: v.jump.jobId, step: nat(v.jump.step, 40) ?? 0, mathDoor: v.jump.mathDoor, params, draft: cleanDraft(v.jump.draft) };
    }
  }
  out.lastJump = v.lastJump === true && out.jump !== null && out.last === out.jump.mathDoor;
  return out;
}

/* ---------------- v1 -> v2 migration ---------------- */

const V1_TWIN_STEP = [0, 1, 2, 6];
const V1_LEDGER_KEYS: Record<string, string> = {
  '1': 'dec-to-frac.numerator',
  '2': 'dec-to-frac.denominator',
  '3': 'dec-to-frac.divisor',
  '4': 'dec-to-frac.calc',
};

export function migrateV1(progressRaw: string | null, ledgerRaw: string | null): SaveData | null {
  if (!progressRaw && !ledgerRaw) return null;
  const out = emptySave();
  try {
    const p = progressRaw ? JSON.parse(progressRaw) : null;
    if (isObj(p)) {
      const door = getDoor(typeof p.topicId === 'string' ? p.topicId : null);
      out.last = door ? door.id : 'dec-to-frac';
      if (out.last === 'dec-to-frac') {
        const step = nat(p.step, 10) ?? 0;
        const ds: DoorSave = { stage: 'twin', twinStep: 0, guided: null, solo: null, recent: [], seed: 1 };
        if (p.stage === 'twin') ds.twinStep = V1_TWIN_STEP[Math.min(step, 3)];
        if (p.stage === 'guided') {
          const inst = buildProblem('dec-to-frac', { decimal: '0.375' });
          const s = V1_TWIN_STEP[Math.min(step, 3)];
          const d = newDraft(inst.params, inst.steps.length);
          d.entries = solvedEntries(inst, s);
          d.done = d.done.map((_, i) => i < s);
          d.step = s;
          ds.stage = 'guided';
          ds.guided = d;
        }
        if (p.stage === 'solo' && isObj(p.solo) && typeof p.solo.decimal === 'string') {
          const inst = buildProblem('dec-to-frac', { decimal: p.solo.decimal });
          const d = newDraft(inst.params, inst.steps.length);
          const bx = isObj(p.solo.boxes) ? p.solo.boxes : {};
          const dig = (x: unknown) => (typeof x === 'string' ? x.replace(/[^0-9]/g, '').slice(0, 8) : '');
          d.entries = {
            num: dig(bx.num),
            den: dig(bx.den),
            div: dig(bx.div),
            xNum: bx.crossNum === true ? '1' : '',
            xDen: bx.crossDen === true ? '1' : '',
            rt: dig(bx.redNum),
            rb: dig(bx.redDen),
          };
          const od = Array.isArray(p.solo.done) ? p.solo.done : [];
          d.done = [od[0] === true, od[1] === true, od[2] === true, od[2] === true, od[2] === true, od[2] === true, od[3] === true];
          d.solved = d.done.every(Boolean);
          ds.stage = 'solo';
          ds.solo = d;
        }
        out.doors['dec-to-frac'] = ds;
      }
    }
  } catch {
    // unreadable v1 progress: start clean
  }
  try {
    const l = ledgerRaw ? JSON.parse(ledgerRaw) : null;
    if (isObj(l) && isObj(l.weak)) {
      for (const [k, v] of Object.entries(l.weak)) {
        const key = V1_LEDGER_KEYS[k];
        const n = nat(v);
        if (key && n) out.ledger[key] = (out.ledger[key] ?? 0) + n;
      }
    }
  } catch {
    // unreadable v1 ledger: skip
  }
  return out;
}

/* ---------------- load / save / export / import / reset ---------------- */

function ls(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function loadSave(): SaveData {
  const s = ls();
  if (!s) return emptySave();
  try {
    const raw = s.getItem(STORE_KEY);
    if (raw) {
      const parsed = cleanSave(JSON.parse(raw));
      if (parsed) return parsed;
    }
  } catch {
    // corrupt v2: fall through to migration / empty
  }
  const migrated = migrateV1(s.getItem(V1_PROGRESS), s.getItem(V1_LEDGER));
  if (migrated) {
    writeSave(migrated);
    return migrated;
  }
  return emptySave();
}

function readEmbeddedBackup(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return isObj(parsed) && typeof parsed.__backup === 'string' ? parsed.__backup : null;
  } catch {
    return null;
  }
}

export function writeSave(data: SaveData, backupRaw?: string | null): boolean {
  const s = ls();
  if (!s) return false;
  try {
    const backup = backupRaw === undefined ? readEmbeddedBackup(s.getItem(STORE_KEY)) : backupRaw;
    const stored = backup ? { ...data, __backup: backup } : data;
    s.setItem(STORE_KEY, JSON.stringify(stored));
    return true;
  } catch {
    // storage blocked or full: the app still works for this session
    return false;
  }
}

export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map((item) => stableStringify(item)).join(',')}]`;
  if (isObj(value)) {
    return `{${Object.keys(value).sort().map((key) => `${JSON.stringify(key)}:${stableStringify(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value) ?? 'null';
}

export async function sha256Hex(value: string): Promise<string> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) throw new Error('SHA-256 verification is unavailable in this browser.');
  const digest = await subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function exportSave(data: SaveData, now = new Date()): Promise<string> {
  const clean = cleanSave(data);
  if (!clean) throw new Error('The current saved data is not valid and cannot be exported.');
  const envelope = {
    schemaVersion: SCHEMA_VERSION,
    exported_at: now.toISOString(),
    data: clean,
    sha256: await sha256Hex(stableStringify(clean)),
  };
  return JSON.stringify(envelope, null, 2);
}

export type ImportSaveResult =
  | { ok: true; data: SaveData; legacy: boolean }
  | { ok: false; reason: string };

export async function importSave(text: string): Promise<ImportSaveResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'That file is not readable JSON.' };
  }
  if (!isObj(parsed)) return { ok: false, reason: 'That file is not a Shipfitter Trainer export.' };
  if (parsed.schemaVersion !== SCHEMA_VERSION) return { ok: false, reason: `Export version ${String(parsed.schemaVersion)} is not supported.` };
  if (typeof parsed.exported_at !== 'string' || Number.isNaN(Date.parse(parsed.exported_at))) {
    return { ok: false, reason: 'The export timestamp is missing or invalid.' };
  }

  let legacy = false;
  if (typeof parsed.sha256 === 'string') {
    if (!/^[a-f0-9]{64}$/i.test(parsed.sha256)) return { ok: false, reason: 'The SHA-256 checksum is malformed.' };
    let actual: string;
    try {
      actual = await sha256Hex(stableStringify(parsed.data));
    } catch (error) {
      return { ok: false, reason: error instanceof Error ? error.message : 'SHA-256 verification is unavailable.' };
    }
    if (actual !== parsed.sha256.toLowerCase()) return { ok: false, reason: 'The SHA-256 checksum does not match. Nothing was changed.' };
  } else if (parsed.app === 'shipfitter-trainer') {
    // Compatibility for earlier schema-v2 exports created before checksum support.
    legacy = true;
  } else {
    return { ok: false, reason: 'This export is missing its SHA-256 checksum.' };
  }

  const data = cleanSave(parsed.data);
  if (!data) return { ok: false, reason: 'The saved data inside the file is damaged.' };
  const s = ls();
  if (!s) return { ok: false, reason: 'Local storage is unavailable; nothing was changed.' };

  let backupRaw: string | null = null;
  let currentRaw: string | null;
  try {
    currentRaw = s.getItem(STORE_KEY);
  } catch {
    return { ok: false, reason: 'Current device data could not be read; nothing was changed.' };
  }
  if (currentRaw) {
    let current: SaveData | null = null;
    try {
      current = cleanSave(JSON.parse(currentRaw));
    } catch {
      current = null;
    }
    if (!current) return { ok: false, reason: 'Current device data could not be backed up safely. Import was cancelled.' };
    backupRaw = JSON.stringify(current);
    try {
      // First write: preserve the current data and its backup in the single app-folder key.
      s.setItem(STORE_KEY, JSON.stringify({ ...current, __backup: backupRaw }));
    } catch {
      return { ok: false, reason: 'A backup could not be created. Import was cancelled; current data is unchanged.' };
    }
  }

  try {
    // Second write: only after the backup write succeeds do we replace the active record.
    const stored = backupRaw ? { ...data, __backup: backupRaw } : data;
    s.setItem(STORE_KEY, JSON.stringify(stored));
  } catch {
    return { ok: false, reason: 'The restore could not be saved. Your previous data and backup remain in place.' };
  }
  return { ok: true, data, legacy };
}

export function hasBackup(): boolean {
  const s = ls();
  if (!s) return false;
  try {
    const backupRaw = readEmbeddedBackup(s.getItem(STORE_KEY));
    return backupRaw ? cleanSave(JSON.parse(backupRaw)) !== null : false;
  } catch {
    return false;
  }
}

export function restoreBackup(): ImportSaveResult {
  const s = ls();
  if (!s) return { ok: false, reason: 'Local storage is unavailable; nothing was changed.' };
  let currentRaw: string | null;
  try {
    currentRaw = s.getItem(STORE_KEY);
  } catch {
    return { ok: false, reason: 'The current device record could not be read; nothing was changed.' };
  }
  const backupRaw = readEmbeddedBackup(currentRaw);
  if (!backupRaw) return { ok: false, reason: 'There is no valid on-device backup to restore.' };

  let data: SaveData | null = null;
  try {
    data = cleanSave(JSON.parse(backupRaw));
  } catch {
    data = null;
  }
  if (!data) return { ok: false, reason: 'The on-device backup is damaged and cannot be restored.' };

  let current: SaveData | null = null;
  try {
    current = currentRaw ? cleanSave(JSON.parse(currentRaw)) : null;
  } catch {
    current = null;
  }
  const nextBackup = current ? JSON.stringify(current) : backupRaw;
  try {
    // One atomic write restores the prior snapshot and preserves the record being replaced as the new backup.
    s.setItem(STORE_KEY, JSON.stringify({ ...data, __backup: nextBackup }));
  } catch {
    return { ok: false, reason: 'The backup could not be restored; current data remains in place.' };
  }
  return { ok: true, data, legacy: false };
}

export function resetSave(): SaveData {
  const s = ls();
  let backupRaw: string | null = null;
  if (s) {
    try {
      const currentRaw = s.getItem(STORE_KEY);
      if (currentRaw) {
        try {
          const current = cleanSave(JSON.parse(currentRaw));
          backupRaw = current ? JSON.stringify(current) : currentRaw;
        } catch {
          backupRaw = currentRaw;
        }
      }
    } catch {
      backupRaw = null;
    }
  }
  const fresh = emptySave();
  // Reset and its backup remain inside the single app-folder save key.
  writeSave(fresh, backupRaw);
  return fresh;
}
