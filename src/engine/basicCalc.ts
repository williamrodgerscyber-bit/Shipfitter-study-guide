/**
 * A plain basic calculator: keys 0-9 . + − × ÷ C ⌫ = only.
 * It works like a cheap desk calculator: each operation runs left to right
 * when the next operator or = is pressed (no "×÷ before +−" precedence).
 * All values are exact rationals; the screen is cut to 8 decimal places.
 */
import { ratAdd, ratDiv, ratEqual, ratFromDecimal, ratMul, ratSub, rationalToDecimal, type Rational } from './rational';

export const CALC_KEYS = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '⌫', '+', 'C', '='] as const;
export type CalcKey = (typeof CALC_KEYS)[number];
const OPS = ['+', '−', '×', '÷'];

export interface CalcState {
  /** Number being typed, or null when the screen shows a result. */
  entry: string | null;
  acc: Rational | null;
  op: string | null;
  screen: string;
  error: boolean;
  /** Keys pressed since the last C or since the last finished "=". */
  keys: string[];
  /** Keys and exact value of the last finished "=" run. */
  last: { keys: string[]; value: Rational } | null;
}

export function calcInit(): CalcState {
  return { entry: null, acc: null, op: null, screen: '0', error: false, keys: [], last: null };
}

function apply(a: Rational, op: string, b: Rational): Rational | null {
  if (op === '+') return ratAdd(a, b);
  if (op === '−') return ratSub(a, b);
  if (op === '×') return ratMul(a, b);
  return ratDiv(a, b);
}

function show(r: Rational): string {
  return rationalToDecimal(r, 8).text;
}

export function calcPress(s: CalcState, key: string): CalcState {
  if (key === 'C') return calcInit();
  if (s.error) return s;
  if (/^\d$/.test(key) || key === '.') {
    const fresh = s.entry === null;
    const base = fresh ? '' : s.entry!;
    if (key === '.' && base.includes('.')) return s;
    if (base.replace('.', '').length >= 12) return s;
    const entry = base === '0' && key !== '.' ? key : base + key;
    const keys = fresh && s.op === null ? [key] : [...s.keys, key];
    return { ...s, entry, screen: entry.startsWith('.') ? `0${entry}` : entry, keys, acc: fresh && s.op === null ? null : s.acc };
  }
  if (key === '⌫') {
    if (s.entry === null || s.entry === '') return s;
    const entry = s.entry.slice(0, -1);
    return { ...s, entry, screen: entry || '0', keys: s.keys.slice(0, -1) };
  }
  if (OPS.includes(key)) {
    let acc = s.acc;
    if (s.entry !== null) {
      const cur = ratFromDecimal(s.entry);
      if (!cur) return s;
      if (acc && s.op) {
        const r = apply(acc, s.op, cur);
        if (!r) return { ...calcInit(), screen: 'Error', error: true };
        acc = r;
      } else acc = cur;
    }
    if (!acc) return s;
    const keys = s.entry === null && s.op && s.keys.length ? [...s.keys.slice(0, -1), key] : s.keys.length ? [...s.keys, key] : [show(acc), key];
    return { ...s, acc, op: key, entry: null, screen: show(acc), keys };
  }
  if (key === '=') {
    if (!s.acc || !s.op || s.entry === null) return s;
    const cur = ratFromDecimal(s.entry);
    if (!cur) return s;
    const r = apply(s.acc, s.op, cur);
    if (!r) return { ...calcInit(), screen: 'Error', error: true };
    const keys = [...s.keys, '='];
    return { entry: null, acc: r, op: null, screen: show(r), error: false, keys: [], last: { keys, value: r } };
  }
  return s;
}

/** Split a key list into number and operator tokens: ["1","2",".","5","+","3","="] -> ["12.5","+","3","="]. */
export function tokenize(keys: string[]): string[] {
  const out: string[] = [];
  let num = '';
  for (const k of keys) {
    if (/^\d$/.test(k) || k === '.') num += k;
    else {
      if (num) out.push(num);
      num = '';
      out.push(k);
    }
  }
  if (num) out.push(num);
  return out;
}

/**
 * True when the pressed keys are the taught sequence (numbers compared as
 * exact values, so "12.40" matches "12.4") and the result equals the target.
 */
export function runMatches(run: { keys: string[]; value: Rational } | null, expected: string[], target: Rational): boolean {
  if (!run) return false;
  const a = tokenize(run.keys);
  const b = tokenize(expected);
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    const ra = ratFromDecimal(a[i]);
    const rb = ratFromDecimal(b[i]);
    if (ra && rb) {
      if (!ratEqual(ra, rb)) return false;
    } else if (a[i] !== b[i]) return false;
  }
  return ratEqual(run.value, target);
}

/** "12.4" -> ["1","2",".","4"] */
export function keysFor(numberText: string): string[] {
  return numberText.split('');
}
