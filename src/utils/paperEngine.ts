/**
 * Interactive Paper Engine math and saved progress.
 *
 * Decimal -> fraction work uses whole integers and BigInt rationals only.
 * There is no float grading: every check compares exact integer values.
 */

export type PaperStage = 'twin' | 'guided' | 'solo';
export interface DecimalParts {
  /** Normalised decimal text, for example "0.625". */
  decimal: string;
  /** Decimal digits without the point, for example "625". */
  digits: string;
  places: number;
  numerator: number;
  denominator: number;
  divisor: number;
  reducedNum: number;
  reducedDen: number;
  reducedText: string;
  /** The value after reducing, for example "0.625". */
  verifyDecimal: string;
  verifyText: string;
}

export interface TwinStep {
  title: string;
  body: string;
}

export interface Rational {
  n: bigint;
  d: bigint;
}

/* ------------------------------------------------------------------ */
/* Integer helpers                                                     */
/* ------------------------------------------------------------------ */

export function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

function gcdBig(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1n;
}

function absBig(x: bigint): bigint {
  return x < 0n ? -x : x;
}

export function normalizeRational(n: bigint, d: bigint): Rational {
  if (d === 0n) throw new Error('Zero denominator');
  let nn = n;
  let dd = d;
  if (dd < 0n) {
    nn = -nn;
    dd = -dd;
  }
  const g = gcdBig(nn, dd);
  return { n: nn / g, d: dd / g };
}

export function ratFromInt(n: number | bigint): Rational {
  return { n: typeof n === 'bigint' ? n : BigInt(n), d: 1n };
}

export function ratFromDecimal(text: string): Rational | null {
  if (typeof text !== 'string') return null;
  const s = text.trim().replace(/^\+/, '');
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const dot = s.indexOf('.');
  const intPart = dot === -1 ? s : s.slice(0, dot) || '0';
  const fracPart = dot === -1 ? '' : s.slice(dot + 1);
  const digits = BigInt((intPart || '0') + fracPart);
  const den = 10n ** BigInt(fracPart.length);
  return normalizeRational(digits, den);
}

export function ratAdd(a: Rational, b: Rational): Rational {
  return normalizeRational(a.n * b.d + b.n * a.d, a.d * b.d);
}

export function ratSub(a: Rational, b: Rational): Rational {
  return normalizeRational(a.n * b.d - b.n * a.d, a.d * b.d);
}

export function ratMul(a: Rational, b: Rational): Rational {
  return normalizeRational(a.n * b.n, a.d * b.d);
}

export function ratDiv(a: Rational, b: Rational): Rational | null {
  if (b.n === 0n) return null;
  return normalizeRational(a.n * b.d, a.d * b.n);
}

export function ratEqual(a: Rational, b: Rational): boolean {
  return a.n * b.d === b.n * a.d;
}

function formatScaled(scaled: bigint, dp: number): string {
  if (dp === 0) return scaled.toString();
  const s = scaled.toString().padStart(dp + 1, '0');
  const ip = s.slice(0, s.length - dp);
  const fp = s.slice(s.length - dp).replace(/0+$/, '');
  return fp ? `${ip}.${fp}` : ip;
}

/**
 * Exact decimal text when the rational terminates. Otherwise a 6-place
 * rounded value marked with "≈". No float math is used.
 */
export function rationalToDecimal(r: Rational, maxDp = 6): { text: string; exact: boolean } {
  const neg = r.n < 0n;
  const n = absBig(r.n);
  const d = r.d;
  let dd = d;
  let twos = 0;
  let fives = 0;
  while (dd % 2n === 0n) {
    dd /= 2n;
    twos += 1;
  }
  while (dd % 5n === 0n) {
    dd /= 5n;
    fives += 1;
  }
  const exact = dd === 1n;
  if (exact) {
    const k = Math.max(twos, fives);
    const scaled = (n * 10n ** BigInt(k)) / d;
    const text = formatScaled(scaled, k);
    return { text: neg ? `-${text}` : text, exact: true };
  }
  const scaled = (n * 10n ** BigInt(maxDp)) / d;
  const text = formatScaled(scaled, maxDp);
  return { text: `${neg ? '-' : '≈ '}${text}`, exact: false };
}

/* ------------------------------------------------------------------ */
/* Decimal -> fraction analysis                                       */
/* ------------------------------------------------------------------ */

/**
 * Parse a decimal less than 1 (up to 4 places) into exact whole integers.
 * 0.625 -> 625/1000, divisor 125, reduced 5/8.
 */
export function analyzeDecimal(input: string): DecimalParts | null {
  if (typeof input !== 'string') return null;
  const text = input.trim().replace(/\s*(?:in|inch|inches|")\s*$/i, '');
  const m = /^(?:0)?\.(\d{1,4})$/.exec(text);
  if (!m) return null;
  const digits = m[1];
  const numerator = parseInt(digits, 10);
  if (!Number.isSafeInteger(numerator) || numerator <= 0) return null;
  if (/^0+$/.test(digits)) return null;
  const places = digits.length;
  const denominator = 10 ** places;
  if (!Number.isSafeInteger(denominator)) return null;
  const divisor = gcdInt(numerator, denominator);
  const reducedNum = numerator / divisor;
  const reducedDen = denominator / divisor;
  const reduced = normalizeRational(BigInt(reducedNum), BigInt(reducedDen));
  const verifyDecimal = rationalToDecimal(reduced).text;
  const decimal = `0.${digits}`;
  return {
    decimal,
    digits,
    places,
    numerator,
    denominator,
    divisor,
    reducedNum,
    reducedDen,
    reducedText: `${reducedNum}/${reducedDen}`,
    verifyDecimal,
    verifyText: `${reducedNum} ÷ ${reducedDen} = ${verifyDecimal}`,
  };
}

/** Four twin/guided steps for a decimal -> fraction problem. */
export function twinSteps(p: DecimalParts): TwinStep[] {
  const placeWord = p.places === 1 ? 'place' : 'places';
  const zeroWord = p.places === 1 ? 'zero' : 'zeros';
  return [
    {
      title: 'Write the numerator',
      body: `The decimal is ${p.decimal}. The digits after the point are ${p.digits}. Write ${p.digits} on top. Drop the point.`,
    },
    {
      title: 'Write the denominator',
      body: `${p.decimal} has ${p.places} decimal ${placeWord}. Place value is 1 with ${p.places} ${zeroWord} = ${p.denominator}. Write ${p.denominator} under the slash.`,
    },
    {
      title: 'Reduce and cross out',
      body: `The common divisor of ${p.numerator} and ${p.denominator} is ${p.divisor}. ${p.numerator} ÷ ${p.divisor} = ${p.reducedNum}. ${p.denominator} ÷ ${p.divisor} = ${p.reducedDen}. Cross out ${p.numerator} and ${p.denominator}. Write ${p.reducedNum} over ${p.reducedDen}.`,
    },
    {
      title: 'Verify on the calculator',
      body: `Press ${p.reducedNum} ÷ ${p.reducedDen} = on the basic calculator. The result is ${p.verifyDecimal}. It matches the decimal. Answer: ${p.reducedNum}/${p.reducedDen} = ${p.verifyDecimal}.`,
    },
  ];
}

/** True when a calculator rational equals the problem decimal exactly. */
export function calcMatchesDecimal(result: Rational, decimal: string): boolean {
  const target = ratFromDecimal(decimal);
  if (!target) return false;
  return ratEqual(result, target);
}

/**
 * True when the calculator expression is exactly reduced top ÷ reduced bottom.
 * Accepts ÷ or / with optional spaces. Rejects a bare decimal or other numbers.
 */
export function isVerifyExpression(input: string, top: number, bottom: number): boolean {
  if (!Number.isInteger(top) || !Number.isInteger(bottom)) return false;
  if (top <= 0 || bottom <= 0) return false;
  const normalized = input.replace(/\s+/g, '');
  const m = /^(\d+)(?:÷|\/)(\d+)$/.exec(normalized);
  if (!m) return false;
  return Number(m[1]) === top && Number(m[2]) === bottom;
}

/** True when top / bottom equals the decimal exactly. */
export function divisionMatchesDecimal(top: number, bottom: number, decimal: string): boolean {
  if (!Number.isInteger(top) || !Number.isInteger(bottom)) return false;
  if (top <= 0 || bottom <= 0) return false;
  const target = ratFromDecimal(decimal);
  if (!target) return false;
  return ratEqual(normalizeRational(BigInt(top), BigInt(bottom)), target);
}

/* ------------------------------------------------------------------ */
/* Basic calculator: exact rational evaluation                         */
/* ------------------------------------------------------------------ */

export interface CalcOk {
  display: string;
  exact: boolean;
  rational: Rational;
}

export type CalcOutcome = { ok: true; result: CalcOk } | { ok: false; reason: string };

/**
 * Evaluate a basic calculator expression with + − × ÷ and decimal numbers.
 * Uses BigInt rationals: no float math. Rejects bad characters and ÷ 0.
 */
export function evaluateCalculator(input: string): CalcOutcome {
  const raw = input.replace(/\s+/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!raw) return { ok: false, reason: 'Enter a calculation first.' };
  if (!/^[0-9.+\-*/]+$/.test(raw)) return { ok: false, reason: 'Use only 0-9, the decimal point, + − × ÷.' };

  const parts = raw.split(/([+\-*/])/);
  if (parts.some((p) => p === '')) return { ok: false, reason: 'Check the operators. Two signs cannot touch.' };

  const numbers: Rational[] = [];
  const ops: string[] = [];
  for (let i = 0; i < parts.length; i += 1) {
    const part = parts[i];
    if (i % 2 === 0) {
      if (!/^(?:\d+\.?\d*|\.\d+)$/.test(part)) return { ok: false, reason: 'Check the numbers. Use digits and one decimal point.' };
      const r = ratFromDecimal(part);
      if (!r) return { ok: false, reason: 'Check the numbers. Use digits and one decimal point.' };
      numbers.push(r);
    } else {
      if (!'+-*/'.includes(part) || part.length !== 1) return { ok: false, reason: 'Use only + − × ÷.' };
      ops.push(part);
    }
  }

  // First pass: × and ÷ left to right.
  const addTerms: Rational[] = [numbers[0]];
  const addOps: string[] = [];
  for (let i = 0; i < ops.length; i += 1) {
    const op = ops[i];
    const next = numbers[i + 1];
    if (op === '*') {
      addTerms[addTerms.length - 1] = ratMul(addTerms[addTerms.length - 1], next);
    } else if (op === '/') {
      const divided = ratDiv(addTerms[addTerms.length - 1], next);
      if (!divided) return { ok: false, reason: 'Cannot divide by zero.' };
      addTerms[addTerms.length - 1] = divided;
    } else {
      addOps.push(op);
      addTerms.push(next);
    }
  }

  // Second pass: + and − left to right.
  let total = addTerms[0];
  for (let i = 0; i < addOps.length; i += 1) {
    total = addOps[i] === '+' ? ratAdd(total, addTerms[i + 1]) : ratSub(total, addTerms[i + 1]);
  }

  const decimal = rationalToDecimal(total);
  const display = decimal.exact ? decimal.text : decimal.text.startsWith('-') ? `-${decimal.text.slice(2)}` : decimal.text;
  return { ok: true, result: { display, exact: decimal.exact, rational: total } };
}

/* ------------------------------------------------------------------ */
/* Random solo numbers (deterministic from a seed)                     */
/* ------------------------------------------------------------------ */

/**
 * Make a fresh decimal for Solo Blank. Whole-integer LCG seed, 1-3 places,
 * no trailing zero in the last place, never a value already in `avoid`.
 */
export function makeSoloDecimal(seed: number, avoid: string[]): { decimal: string; seed: number } {
  let s = (Math.floor(Math.abs(seed)) >>> 0) || 1;
  for (let tries = 0; tries < 80; tries += 1) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const places = 1 + (s % 3);
    const lo = places === 1 ? 1 : places === 2 ? 10 : 100;
    const span = places === 1 ? 9 : places === 2 ? 90 : 900;
    const n = lo + ((s >>> 4) % span);
    if (n % 10 === 0) continue;
    const decimal = `0.${n}`;
    if (avoid.includes(decimal)) continue;
    return { decimal, seed: s };
  }
  return { decimal: '0.875', seed: s };
}

/* ------------------------------------------------------------------ */
/* Saved progress and mistake ledger (this browser only)              */
/* ------------------------------------------------------------------ */

export interface PaperProgress {
  topicId: string;
  stage: PaperStage;
  step: number;
}

export interface PaperLedger {
  weak: Record<string, number>;
  cleanStreak: number;
}

const PROGRESS_KEY = 'sf-paper-progress-v1';
const LEDGER_KEY = 'sf-paper-ledger-v1';

function isStage(value: unknown): value is PaperStage {
  return value === 'twin' || value === 'guided' || value === 'solo';
}

export function defaultPaperProgress(): PaperProgress {
  return { topicId: 'dec-to-frac', stage: 'twin', step: 0 };
}

export function loadPaperProgress(): PaperProgress {
  try {
    if (typeof localStorage === 'undefined') return defaultPaperProgress();
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return defaultPaperProgress();
    const data = JSON.parse(raw) as Partial<PaperProgress>;
    return {
      topicId: typeof data.topicId === 'string' && data.topicId ? data.topicId : 'dec-to-frac',
      stage: isStage(data.stage) ? data.stage : 'twin',
      step: typeof data.step === 'number' && Number.isInteger(data.step) && data.step >= 0 ? data.step : 0,
    };
  } catch {
    return defaultPaperProgress();
  }
}

export function savePaperProgress(progress: PaperProgress): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Storage can be blocked. The engine still works for this session.
  }
}

export function loadPaperLedger(): PaperLedger {
  try {
    if (typeof localStorage === 'undefined') return { weak: {}, cleanStreak: 0 };
    const raw = localStorage.getItem(LEDGER_KEY);
    if (!raw) return { weak: {}, cleanStreak: 0 };
    const data = JSON.parse(raw) as Partial<PaperLedger>;
    const weak: Record<string, number> = {};
    if (data.weak && typeof data.weak === 'object') {
      for (const [key, value] of Object.entries(data.weak)) {
        if (typeof value === 'number' && Number.isFinite(value) && value > 0) weak[key] = Math.floor(value);
      }
    }
    return {
      weak,
      cleanStreak: typeof data.cleanStreak === 'number' && data.cleanStreak >= 0 ? Math.floor(data.cleanStreak) : 0,
    };
  } catch {
    return { weak: {}, cleanStreak: 0 };
  }
}

export function savePaperLedger(ledger: PaperLedger): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LEDGER_KEY, JSON.stringify(ledger));
  } catch {
    // Storage can be blocked. The engine still works for this session.
  }
}
