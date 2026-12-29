/**
 * Problem generators for the proved math doors. Every expected value is an
 * integer (or exact integer rational). No floating-point equality anywhere.
 */
import { gcdInt, intOf, rat, ratAdd, ratEqual, ratFromDecimal, type Rational } from './rational';
import { keysFor } from './basicCalc';
import type { Cell, Entries, Params, PaperRow, ProblemInst, StepInst } from './types';

/* ---------------- seeded random (mulberry32) ---------------- */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rnd: () => number, list: readonly T[]): T {
  return list[Math.floor(rnd() * list.length)];
}
function intBetween(rnd: () => number, lo: number, hi: number): number {
  return lo + Math.floor(rnd() * (hi - lo + 1));
}

const t = (text: string, id?: string, crossBy?: string): Cell => ({ k: 't', t: text, id, crossBy });
const b = (id: string, crossBy?: string, wide?: boolean): Cell => ({ k: 'b', id, crossBy, wide });
const op = (text: string): Cell => ({ k: 'op', t: text });
const f = (top: Cell, bot: Cell, id?: string): Cell => ({ k: 'f', top, bot, id });
const ref = (r: string, crossBy?: string): Cell => ({ k: 'ref', ref: r, crossBy });

function eqInt(v: string | undefined, n: number): boolean {
  const x = intOf(v);
  return x !== null && x === n;
}
const markOn = (v: string | undefined) => v === '1';

/* ================= Decimals to Fractions ================= */

export interface DecToFracParts {
  decimal: string;
  digits: string;
  places: number;
  den: number;
  num: number;
  div: number;
  rt: number;
  rb: number;
  parts: { decimal: string; fraction: string; numerator: number; id: string }[];
}

const DISSECT_KEYS = [
  { decimal: '0.5', fraction: '1/2', denominator: 2 },
  { decimal: '0.25', fraction: '1/4', denominator: 4 },
  { decimal: '0.125', fraction: '1/8', denominator: 8 },
  { decimal: '0.0625', fraction: '1/16', denominator: 16 },
  { decimal: '0.03125', fraction: '1/32', denominator: 32 },
] as const;

/** Only accept decimals exactly representable by the book's matching halves-to-32nds scale. */
export function analyzeDecimal(input: string): DecToFracParts | null {
  const m = /^0?\.(\d{1,5})$/.exec(String(input).trim());
  if (!m) return null;
  const digits = m[1];
  const places = digits.length;
  const den = 2 ** places;
  const decimalNumerator = Number.parseInt(digits, 10);
  const scale10 = 10 ** places;
  const scaled = (decimalNumerator * den) / scale10;
  if (!Number.isInteger(scaled) || scaled <= 0 || scaled >= den) return null;
  let remaining = scaled;
  const parts: DecToFracParts['parts'] = [];
  DISSECT_KEYS.slice(0, places).forEach((key, index) => {
    const weight = den / key.denominator;
    if (remaining >= weight) {
      parts.push({ decimal: key.decimal, fraction: key.fraction, numerator: weight, id: 'p' + index });
      remaining -= weight;
    }
  });
  if (remaining !== 0) return null;
  const div = gcdInt(scaled, den);
  return {
    decimal: '0.' + digits,
    digits,
    places,
    den,
    num: scaled,
    div,
    rt: scaled / div,
    rb: den / div,
    parts,
  };
}

export const DEC_TO_FRAC_TWIN: Params = { decimal: '0.625' };

export function genDecToFrac(rnd: () => number, avoid: string[]): Params {
  for (let i = 0; i < 300; i += 1) {
    const places = pick(rnd, [1, 2, 2, 3, 3, 4, 4, 5]);
    const den = 2 ** places;
    const n = intBetween(rnd, 1, den - 1);
    const digits = String((n * 10 ** places) / den).padStart(places, '0');
    const decimal = '0.' + digits;
    if (avoid.includes(decimal)) continue;
    return { decimal };
  }
  return { decimal: '0.875' };
}

export function buildDecToFrac(params: Params): ProblemInst {
  const p = analyzeDecimal(String(params.decimal)) ?? analyzeDecimal('0.375')!;
  const selected = new Set(p.parts.map((part) => part.id));
  const pieceRows: PaperRow[] = DISSECT_KEYS.slice(0, p.places).map((key, index) => ({
    id: 'r-piece-' + index,
    kind: 'line',
    fromStep: 1,
    cells: [t(key.decimal + ' = ' + key.fraction), b('p' + index)],
  }));
  const paper: PaperRow[] = [
    { id: 'r-source', kind: 'line', fromStep: 0, cells: [t(p.decimal), op('='), f(b('sumTop'), b('den'), 'sum')] },
    ...pieceRows,
    { id: 'r-reduced', kind: 'line', fromStep: 3, cells: [op('='), f(b('rt'), b('rb'), 'reduced'), op('÷'), b('div')] },
  ];
  const steps: StepInst[] = [
    {
      id: 'denominator', tpl: 'denominator', title: 'Choose the fraction denominator',
      blanks: [{ id: 'den', label: 'Fraction bottom', kind: 'num', answer: () => String(p.den) }],
      firstWrong: (e) => (eqInt(e.den, p.den) ? null : 'den'),
      show: () => p.places + ' decimal place' + (p.places === 1 ? '' : 's') + ' means ' + p.den + 'ths. Write ' + p.den + ' as the common bottom.',
      fix: () => 'Count the digits after the point: ' + p.places + '. Use the matching fraction scale: ' + p.den + 'ths.',
      spot: ['prompt'],
    },
    {
      id: 'dissect', tpl: 'dissect', title: 'Dissect the decimal',
      blanks: DISSECT_KEYS.slice(0, p.places).map((key, index) => ({
        id: 'p' + index, label: 'Key fraction piece', kind: 'mark' as const,
        answer: () => (selected.has('p' + index) ? '1' : ''),
      })),
      firstWrong: (e) => {
        for (let index = 0; index < p.places; index += 1) {
          if (markOn(e['p' + index]) !== selected.has('p' + index)) return 'p' + index;
        }
        return null;
      },
      show: () => p.decimal + ' = ' + p.parts.map((part) => part.decimal).join(' + ') + '. Take the largest key decimal that fits, subtract it, and repeat until the remainder is zero.',
      fix: () => 'Start with the largest key decimal that does not go over the remaining amount. Record its fraction, subtract it, and continue down the key list until nothing remains.',
      spot: ['prompt'],
    },
    {
      id: 'add-pieces', tpl: 'add-pieces', title: 'Convert pieces and add',
      blanks: [{ id: 'sumTop', label: 'Added numerator', kind: 'num', answer: () => String(p.num) }],
      firstWrong: (e) => (eqInt(e.sumTop, p.num) ? null : 'sumTop'),
      show: () => p.parts.map((part) => part.fraction + ' = ' + part.numerator + '/' + p.den).join('; ') + '. Add the tops: ' + p.num + '/' + p.den + '.',
      fix: () => 'Convert each recorded key fraction to the common bottom ' + p.den + ', then add the numerators. Keep the common bottom.',
      spot: ['r-piece-0'],
    },
    {
      id: 'reduce-divisor', tpl: 'reduce-divisor', title: 'Find a common divisor if needed',
      blanks: [{ id: 'div', label: 'Common divisor', kind: 'num', answer: () => String(p.div) }],
      firstWrong: (e) => (eqInt(e.div, p.div) ? null : 'div'),
      show: () => 'The largest number dividing ' + p.num + ' and ' + p.den + ' evenly is ' + p.div + '. If it is 1, the fraction is already reduced.',
      fix: () => 'Find the largest whole number that divides both the added top and the common bottom with no remainder. If none larger than 1 works, use 1.',
      spot: ['sum'],
    },
    {
      id: 'reduced-top', tpl: 'reduced-top', title: 'Reduce the top',
      blanks: [{ id: 'rt', label: 'Reduced top', kind: 'num', answer: () => String(p.rt) }],
      firstWrong: (e) => (eqInt(e.rt, p.rt) ? null : 'rt'),
      show: () => p.num + ' ÷ ' + p.div + ' = ' + p.rt + '. Write the reduced top.',
      fix: () => 'Divide the added numerator by the common divisor: ' + p.num + ' ÷ ' + p.div + '.',
      spot: ['sum'],
    },
    {
      id: 'reduced-bottom', tpl: 'reduced-bottom', title: 'Reduce the bottom',
      blanks: [{ id: 'rb', label: 'Reduced bottom', kind: 'num', answer: () => String(p.rb) }],
      firstWrong: (e) => (eqInt(e.rb, p.rb) ? null : 'rb'),
      show: () => p.den + ' ÷ ' + p.div + ' = ' + p.rb + '. Use the same divisor on the bottom.',
      fix: () => 'Divide the common bottom by the same divisor: ' + p.den + ' ÷ ' + p.div + '.',
      spot: ['sum'],
    },
    {
      id: 'calc', tpl: 'calc', title: 'Verify on the calculator',
      blanks: [{ id: 'calc', label: 'Calculator check', kind: 'calc', answer: () => 'ok' }],
      firstWrong: (e) => (e.calc === 'ok' ? null : 'calc'),
      show: () => 'Press ' + p.rt + ' ÷ ' + p.rb + ' =. The screen should show ' + p.decimal + '.',
      fix: () => 'Enter the reduced top, ÷, the reduced bottom, and =. Compare the screen with ' + p.decimal + '.',
      spot: ['reduced'],
      calc: {
        keys: () => [...keysFor(String(p.rt)), '÷', ...keysFor(String(p.rb)), '='],
        target: () => ratFromDecimal(p.decimal)!,
      },
    },
  ];
  return { doorId: 'dec-to-frac', params: { decimal: p.decimal }, prompt: p.decimal + ' = ? (as a fraction)', paper, steps, answer: p.rt + '/' + p.rb };
}


/* ================= Fractions to Decimals ================= */

const FRACTION_KEY_DECIMALS: Record<number, { decimal: string; digits: string; places: number }> = {
  2: { decimal: '0.500', digits: '500', places: 3 },
  4: { decimal: '0.250', digits: '250', places: 3 },
  8: { decimal: '0.125', digits: '125', places: 3 },
  16: { decimal: '0.0625', digits: '0625', places: 4 },
  32: { decimal: '0.03125', digits: '03125', places: 5 },
  64: { decimal: '0.015625', digits: '015625', places: 6 },
};

export interface FracToDecParts {
  numerator: number;
  denominator: number;
  keyDecimal: string;
  digits: string;
  places: number;
  product: number;
  decimal: string;
}

function decimalFromIntegerProduct(product: number, places: number): string {
  const digits = String(product).padStart(places + 1, '0');
  return digits.slice(0, -places) + '.' + digits.slice(-places);
}

export function analyzeFracToDec(params: Params): FracToDecParts | null {
  const numerator = Number(params.numerator);
  const denominator = Number(params.denominator);
  const key = FRACTION_KEY_DECIMALS[denominator];
  if (!Number.isInteger(numerator) || !key || numerator < 1 || numerator >= denominator) return null;
  const product = Number(key.digits) * numerator;
  if (!Number.isSafeInteger(product) || product >= 10 ** key.places) return null;
  return {
    numerator,
    denominator,
    keyDecimal: key.decimal,
    digits: key.digits,
    places: key.places,
    product,
    decimal: decimalFromIntegerProduct(product, key.places),
  };
}

export const FRAC_TO_DEC_TWIN: Params = { numerator: 7, denominator: 32 };

export function genFracToDec(rnd: () => number, avoid: string[]): Params {
  const denominators = [2, 4, 8, 16, 32, 64];
  for (let i = 0; i < 400; i += 1) {
    const denominator = pick(rnd, denominators);
    const numerator = intBetween(rnd, 1, denominator - 1);
    const key = numerator + '/' + denominator;
    if (avoid.includes(key)) continue;
    return { numerator, denominator };
  }
  return { numerator: 5, denominator: 16 };
}

export function fracToDecKey(p: Params): string {
  return String(p.numerator) + '/' + String(p.denominator);
}

export function buildFracToDec(params: Params): ProblemInst {
  const p = analyzeFracToDec(params) ?? analyzeFracToDec(FRAC_TO_DEC_TWIN)!;
  const target = rat(p.numerator, p.denominator);
  const paper: PaperRow[] = [
    { id: 'r-fraction', kind: 'line', fromStep: 0, cells: [f(t(String(p.numerator)), t(String(p.denominator)), 'fraction'), op('=')] },
    { id: 'r-key', kind: 'line', fromStep: 0, cells: [t('1/' + p.denominator), op('='), b('keyDecimal')] },
    { id: 'r-multiply', kind: 'line', fromStep: 1, cells: [b('digits'), op('×'), t(String(p.numerator)), op('='), b('product')] },
    { id: 'r-result', kind: 'line', fromStep: 3, cells: [b('result')] },
  ];
  const steps: StepInst[] = [
    {
      id: 'key-decimal', tpl: 'key-decimal', title: 'Find the matching key decimal',
      blanks: [{ id: 'keyDecimal', label: 'Unit-fraction key decimal', kind: 'dec', answer: () => p.keyDecimal }],
      firstWrong: (e) => {
        const entered = ratFromDecimal(String(e.keyDecimal ?? ''));
        return entered && ratEqual(entered, rat(1, p.denominator)) ? null : 'keyDecimal';
      },
      show: () => 'Use the key table: 1/' + p.denominator + ' = ' + p.keyDecimal + '.',
      fix: () => 'Find the unit fraction with bottom ' + p.denominator + ' in the key-decimal table. Use ' + p.keyDecimal + '.',
      spot: ['fraction'],
    },
    {
      id: 'remove-point', tpl: 'remove-point', title: 'Remove the decimal point',
      blanks: [{ id: 'digits', label: 'Digits without decimal point', kind: 'num', answer: () => p.digits }],
      firstWrong: (e) => (eqInt(e.digits, Number(p.digits)) ? null : 'digits'),
      show: () => 'Remove the point from ' + p.keyDecimal + ' and write the digits ' + p.digits + '. Keep the number of decimal places in mind: ' + p.places + '.',
      fix: () => 'Copy the digits from ' + p.keyDecimal + ' without the decimal point. Do not change their order or drop leading zeroes.',
      spot: ['keyDecimal'],
    },
    {
      id: 'multiply-numerator', tpl: 'multiply-numerator', title: 'Multiply by the fraction numerator',
      blanks: [{ id: 'product', label: 'Whole-number product', kind: 'num', answer: () => String(p.product) }],
      firstWrong: (e) => (eqInt(e.product, p.product) ? null : 'product'),
      show: () => p.digits + ' × ' + p.numerator + ' = ' + p.product + '.',
      fix: () => 'Multiply the digits without the point (' + p.digits + ') by the numerator (' + p.numerator + '). Keep the product as a whole number for now.',
      spot: ['digits', 'fraction'],
    },
    {
      id: 'restore-point', tpl: 'restore-point', title: 'Restore the decimal point',
      blanks: [{ id: 'result', label: 'Decimal result', kind: 'dec', answer: () => p.decimal }],
      firstWrong: (e) => {
        const entered = ratFromDecimal(String(e.result ?? ''));
        return entered && ratEqual(entered, target) ? null : 'result';
      },
      show: () => 'Put the point back ' + p.places + ' places from the right: ' + p.decimal + '.',
      fix: () => 'Count ' + p.places + ' places from the right side of ' + p.product + '. Place the decimal point there, adding a leading zero if needed.',
      spot: ['product'],
    },
    {
      id: 'calculator-check', tpl: 'calculator-check', title: 'Check by division on the calculator',
      blanks: [{ id: 'calc', label: 'Calculator check', kind: 'calc', answer: () => 'ok' }],
      firstWrong: (e) => (e.calc === 'ok' ? null : 'calc'),
      show: () => 'Press ' + p.numerator + ' ÷ ' + p.denominator + ' =. The screen should agree with ' + p.decimal + '.',
      fix: () => 'Enter numerator, ÷, denominator, and =. Compare the screen with the decimal you made by hand.',
      spot: ['fraction', 'result'],
      calc: {
        keys: () => [...keysFor(String(p.numerator)), '÷', ...keysFor(String(p.denominator)), '='],
        target: () => target,
      },
    },
  ];
  return {
    doorId: 'frac-to-dec',
    params: { numerator: p.numerator, denominator: p.denominator },
    prompt: p.numerator + '/' + p.denominator + ' = ? (as a decimal)',
    paper,
    steps,
    answer: p.decimal,
  };
}

/* ================= Adding Fractions ================= */

export const FRAC_ADD_TWIN: Params = { a: 1, b: 6, c: 1, d: 3 };
const BOTTOMS = [2, 3, 4, 6, 8, 12, 16] as const;

export function lcm(a: number, b: number): number {
  return (a / gcdInt(a, b)) * b;
}

export function genFracAdd(rnd: () => number, avoid: string[]): Params {
  for (let i = 0; i < 400; i += 1) {
    const bb = pick(rnd, BOTTOMS);
    const dd = pick(rnd, BOTTOMS);
    const a = intBetween(rnd, 1, bb - 1);
    const c = intBetween(rnd, 1, dd - 1);
    if (gcdInt(a, bb) !== 1 || gcdInt(c, dd) !== 1) continue;
    if (a * dd + c * bb >= bb * dd) continue; // keep the sum under 1
    const L = lcm(bb, dd);
    const S = (a * L) / bb + (c * L) / dd;
    if (gcdInt(S, L) === 1) continue; // keep the reduce steps meaningful
    const key = `${a}/${bb}+${c}/${dd}`;
    if (avoid.includes(key)) continue;
    return { a, b: bb, c, d: dd };
  }
  return { a: 1, b: 4, c: 5, d: 12 };
}

export function fracAddKey(p: Params): string {
  return `${p.a}/${p.b}+${p.c}/${p.d}`;
}

export function buildFracAdd(params: Params): ProblemInst {
  const a = Number(params.a);
  const bb = Number(params.b);
  const c = Number(params.c);
  const dd = Number(params.d);
  const LCD = lcm(bb, dd);
  const exact: Rational = ratAdd(rat(a, bb), rat(c, dd));
  const validL = (e: Entries) => {
    const L = intOf(e.L);
    return L !== null && L > 0 && L <= 100000 && L % bb === 0 && L % dd === 0 ? L : null;
  };
  const Lof = (e: Entries) => validL(e) ?? LCD;
  const ra = (e: Entries) => (a * Lof(e)) / bb;
  const rc = (e: Entries) => (c * Lof(e)) / dd;
  const S = (e: Entries) => ra(e) + rc(e);
  const g = (e: Entries) => gcdInt(S(e), Lof(e));
  const paper: PaperRow[] = [
    { id: 'r-prob', kind: 'line', fromStep: 0, cells: [f(t(String(a)), t(String(bb)), 'f1'), op('+'), f(t(String(c)), t(String(dd)), 'f2')] },
    { id: 'r-L', kind: 'line', fromStep: 0, label: 'Common bottom', cells: [b('L')] },
    { id: 'r-ren', kind: 'line', fromStep: 1, cells: [op('='), f(b('ra'), ref('L')), op('+'), f(b('rc'), ref('L'))] },
    { id: 'r-sum', kind: 'line', fromStep: 3, cells: [op('='), f(b('S', 'xS'), ref('L', 'xL'), 'sum'), op('÷'), b('g')] },
    { id: 'r-marks', kind: 'marks', fromStep: 5, cells: [b('xS'), b('xL')] },
    { id: 'r-red', kind: 'line', fromStep: 6, cells: [op('='), f(b('rt'), b('rb'), 'reduced')] },
  ];
  const steps: StepInst[] = [
    {
      id: 'common-bottom', tpl: 'common-bottom', title: 'Pick a common bottom',
      blanks: [{ id: 'L', label: 'Common bottom box', kind: 'num', answer: (e) => String(validL(e) ?? LCD) }],
      firstWrong: (e) => (validL(e) ? null : 'L'),
      show: () => `${bb} and ${dd} both go into ${LCD}. Write ${LCD}.`,
      fix: () => `The common bottom must be a number both ${bb} and ${dd} go into evenly. The smallest is ${LCD}; any common multiple also works.`,
      spot: ['f1', 'f2'],
    },
    {
      id: 'rename-first', tpl: 'rename-first', title: 'Rename the first top',
      blanks: [{ id: 'ra', label: 'First new top', kind: 'num', answer: (e) => String(ra(e)) }],
      firstWrong: (e) => (eqInt(e.ra, ra(e)) ? null : 'ra'),
      show: (e) => `${Lof(e)} ÷ ${bb} = ${Lof(e) / bb}. ${a} × ${Lof(e) / bb} = ${ra(e)}. Write ${ra(e)}.`,
      fix: (e) => `Common bottom ÷ first bottom: ${Lof(e)} ÷ ${bb} = ${Lof(e) / bb}. Then first top × that: ${a} × ${Lof(e) / bb} = ${ra(e)}.`,
      spot: ['f1'],
    },
    {
      id: 'rename-second', tpl: 'rename-second', title: 'Rename the second top',
      blanks: [{ id: 'rc', label: 'Second new top', kind: 'num', answer: (e) => String(rc(e)) }],
      firstWrong: (e) => (eqInt(e.rc, rc(e)) ? null : 'rc'),
      show: (e) => `${Lof(e)} ÷ ${dd} = ${Lof(e) / dd}. ${c} × ${Lof(e) / dd} = ${rc(e)}. Write ${rc(e)}.`,
      fix: (e) => `Common bottom ÷ second bottom: ${Lof(e)} ÷ ${dd} = ${Lof(e) / dd}. Then second top × that: ${c} × ${Lof(e) / dd} = ${rc(e)}.`,
      spot: ['f2'],
    },
    {
      id: 'add-tops', tpl: 'add-tops', title: 'Add the tops',
      blanks: [{ id: 'S', label: 'Sum top box', kind: 'num', answer: (e) => String(S(e)) }],
      firstWrong: (e) => (eqInt(e.S, S(e)) ? null : 'S'),
      show: (e) => `${ra(e)} + ${rc(e)} = ${S(e)}. Write ${S(e)} over ${Lof(e)}.`,
      fix: (e) => `Add only the new tops: ${ra(e)} + ${rc(e)} = ${S(e)}. The bottom stays ${Lof(e)}.`,
      spot: [],
    },
    {
      id: 'divisor', tpl: 'divisor', title: 'Write the common divisor',
      blanks: [{ id: 'g', label: 'Divisor box', kind: 'num', answer: (e) => String(g(e)) }],
      firstWrong: (e) => (eqInt(e.g, g(e)) ? null : 'g'),
      show: (e) => `The largest number dividing ${S(e)} and ${Lof(e)} is ${g(e)}. Write ${g(e)}.`,
      fix: (e) => `Find the largest number that goes into both ${S(e)} and ${Lof(e)}: ${g(e)}.`,
      spot: ['sum'],
    },
    {
      id: 'cross', tpl: 'cross', title: 'Cross out the old numbers',
      blanks: [
        { id: 'xS', label: 'Cross out top', kind: 'mark', answer: () => '1' },
        { id: 'xL', label: 'Cross out bottom', kind: 'mark', answer: () => '1' },
      ],
      firstWrong: (e) => (!markOn(e.xS) ? 'xS' : !markOn(e.xL) ? 'xL' : null),
      show: (e) => `Cross out ${S(e)} and ${Lof(e)}.`,
      fix: (e) => `Tap both cross-out buttons: the sum top (${S(e)}) and its bottom (${Lof(e)}).`,
      spot: ['sum'],
    },
    {
      id: 'reduced-top', tpl: 'reduced-top', title: 'Write the reduced top',
      blanks: [{ id: 'rt', label: 'Reduced top box', kind: 'num', answer: (e) => String(S(e) / g(e)) }],
      firstWrong: (e) => (eqInt(e.rt, S(e) / g(e)) ? null : 'rt'),
      show: (e) => `${S(e)} ÷ ${g(e)} = ${S(e) / g(e)}. Write it on top.`,
      fix: (e) => `Sum top ÷ divisor: ${S(e)} ÷ ${g(e)} = ${S(e) / g(e)}.`,
      spot: ['sum'],
    },
    {
      id: 'reduced-bottom', tpl: 'reduced-bottom', title: 'Write the reduced bottom',
      blanks: [{ id: 'rb', label: 'Reduced bottom box', kind: 'num', answer: (e) => String(Lof(e) / g(e)) }],
      firstWrong: (e) => (eqInt(e.rb, Lof(e) / g(e)) ? null : 'rb'),
      show: (e) => `${Lof(e)} ÷ ${g(e)} = ${Lof(e) / g(e)}. Write it on the bottom.`,
      fix: (e) => `Bottom ÷ the same divisor: ${Lof(e)} ÷ ${g(e)} = ${Lof(e) / g(e)}.`,
      spot: ['sum'],
    },
    {
      id: 'calc', tpl: 'calc', title: 'Check on the calculator',
      blanks: [{ id: 'calc', label: 'Calculator check', kind: 'calc', answer: () => 'ok' }],
      firstWrong: (e) => (e.calc === 'ok' ? null : 'calc'),
      show: (e) => `Press ${S(e) / g(e)} ÷ ${Lof(e) / g(e)} =. It equals ${a}/${bb} + ${c}/${dd} exactly. Answer: ${exact.n}/${exact.d}.`,
      fix: (e) => `Press ${intOf(e.rt) ?? S(e) / g(e)} ÷ ${intOf(e.rb) ?? Lof(e) / g(e)} = on the calculator.`,
      spot: ['reduced'],
      calc: {
        keys: (e) => [...keysFor(String(intOf(e.rt) ?? S(e) / g(e))), '÷', ...keysFor(String(intOf(e.rb) ?? Lof(e) / g(e))), '='],
        target: () => exact,
      },
    },
  ];
  return {
    doorId: 'frac-add',
    params: { a, b: bb, c, d: dd },
    prompt: `${a}/${bb} + ${c}/${dd} = ?`,
    paper,
    steps,
    answer: `${exact.n}/${exact.d}`,
  };
}

/* ================= Adding Decimals ================= */

export const DEC_ADD_TWIN: Params = { x: '4.75', y: '2.6' };
const COL_NAMES = ['hundredths', 'tenths', 'ones', 'tens', 'hundreds'];

function decText(whole: number, frac: number, places: number): string {
  return `${whole}.${String(frac).padStart(places, '0')}`;
}

export function genDecAdd(rnd: () => number, avoid: string[], focus?: string): Params {
  for (let i = 0; i < 400; i += 1) {
    const px = pick(rnd, [1, 2]);
    const py = pick(rnd, [1, 2]);
    const wx = intBetween(rnd, 0, 15);
    const wy = intBetween(rnd, 0, 9);
    const fx = intBetween(rnd, 1, 10 ** px - 1);
    const fy = intBetween(rnd, 1, 10 ** py - 1);
    if (fx % 10 === 0 || fy % 10 === 0) continue;
    if (wx === 0 && wy === 0) continue;
    const x = decText(wx, fx, px);
    const y = decText(wy, fy, py);
    const key = `${x}+${y}`;
    if (avoid.includes(key)) continue;
    const params = { x, y };
    if (focus === 'dec-add.carry' || focus === 'dec-add.add-col') {
      const inst = analyzeDecAdd(params);
      if (!inst.carries.some((cv) => cv === 1)) continue;
    }
    if (focus === 'dec-add.pad' && px === py) continue;
    return params;
  }
  return { x: '12.4', y: '3.75' };
}

export function decAddKey(p: Params): string {
  return `${p.x}+${p.y}`;
}

interface DecAddParts {
  x: string;
  y: string;
  P: number;
  W: number;
  /** Digits per column, right to left: [x digit or null, y digit or null]. */
  cols: { name: string; dx: number | null; dy: number | null }[];
  digits: number[];
  carries: number[];
  padOn: 'x' | 'y' | null;
  sum: Rational;
}

function splitDec(s: string): { whole: string; frac: string } {
  const [w, fr = ''] = s.split('.');
  return { whole: w, frac: fr };
}

export function analyzeDecAdd(params: Params): DecAddParts {
  const x = String(params.x);
  const y = String(params.y);
  const X = splitDec(x);
  const Y = splitDec(y);
  const P = Math.max(X.frac.length, Y.frac.length);
  const W = Math.max(X.whole.length, Y.whole.length);
  const cols: DecAddParts['cols'] = [];
  for (let j = P - 1; j >= 0; j -= 1) {
    cols.push({
      name: COL_NAMES[P - 1 - j + (P === 1 ? 1 : 0)],
      dx: j < X.frac.length ? Number(X.frac[j]) : null,
      dy: j < Y.frac.length ? Number(Y.frac[j]) : null,
    });
  }
  for (let i = 0; i < W; i += 1) {
    const xi = X.whole.length - 1 - i;
    const yi = Y.whole.length - 1 - i;
    cols.push({ name: COL_NAMES[2 + i], dx: xi >= 0 ? Number(X.whole[xi]) : null, dy: yi >= 0 ? Number(Y.whole[yi]) : null });
  }
  const digits: number[] = [];
  const carries: number[] = [];
  let cin = 0;
  for (const col of cols) {
    const total = (col.dx ?? 0) + (col.dy ?? 0) + cin;
    digits.push(total % 10);
    cin = total >= 10 ? 1 : 0;
    carries.push(cin);
  }
  const padOn = X.frac.length < P ? 'x' : Y.frac.length < P ? 'y' : null;
  const sum = ratAdd(ratFromDecimal(x)!, ratFromDecimal(y)!);
  return { x, y, P, W, cols, digits, carries, padOn, sum };
}

/** Exact decimal text of a rational with `places` places (sum of two terminating decimals). */
function fixedText(r: Rational, places: number): string {
  const scaled = (r.n * 10n ** BigInt(places)) / r.d;
  const str = scaled.toString().padStart(places + 1, '0');
  return places ? `${str.slice(0, str.length - places)}.${str.slice(str.length - places)}` : str;
}

/**
 * Adding Decimals (method direction verified by Scout): line up the points, fill zeros where needed,
 * work column by column right to left, carry as its own step, drop the point straight down into the
 * answer, then reverse-check (answer − second number = first number).
 */
export function buildDecAdd(params: Params): ProblemInst {
  const A = analyzeDecAdd(params);
  const { P, W, cols } = A;
  const nCols = cols.length;
  const X = splitDec(A.x);
  const Y = splitDec(A.y);
  // Grid layout, left to right: front, whole columns (W), point, frac columns (P).
  // Column index k (right-to-left in `cols`) -> grid position.
  const gridPos = (k: number) => (k < P ? 1 + W + 1 + (P - 1 - k) : 1 + (W - 1 - (k - P)));
  const width = 1 + W + 1 + P;
  const pointPos = 1 + W;
  const blankRow = (): Cell[] => Array.from({ length: width }, () => t(''));
  const placeName = (k: number) => cols[k].name;

  /** What belongs in each box of the copied rows: a digit, or '' (nothing there). */
  const digitAt = (which: 'x' | 'y', k: number): string => {
    const part = which === 'x' ? X : Y;
    if (k < P) {
      const j = P - 1 - k; // index into the frac string
      return j < part.frac.length ? part.frac[j] : '';
    }
    const i = part.whole.length - 1 - (k - P);
    return i >= 0 ? part.whole[i] : '';
  };
  /** Boxes that need a zero filled in (empty decimal places on the shorter number). */
  const padIds: string[] = [];
  (['x', 'y'] as const).forEach((which) => {
    for (let k = 0; k < P; k += 1) if (digitAt(which, k) === '') padIds.push(`${which}${k}`);
  });

  const carryRow = blankRow();
  for (let k = 0; k < nCols - 1; k += 1) carryRow[gridPos(k + 1)] = b(`c${k}`);
  const rowFor = (which: 'x' | 'y'): Cell[] => {
    const r = blankRow();
    if (which === 'y') r[0] = op('+');
    r[pointPos] = t('.');
    for (let k = 0; k < nCols; k += 1) r[gridPos(k)] = b(`${which}${k}`);
    return r;
  };
  const ansRow = blankRow();
  ansRow[0] = b(`c${nCols - 1}`);
  cols.forEach((_, k) => {
    ansRow[gridPos(k)] = b(`d${k}`);
  });
  const dropRow = blankRow();
  for (let pos = 1; pos < width; pos += 1) dropRow[pos] = { k: 'drop', id: 'pt', col: pos };

  const steps: StepInst[] = [];
  const paper: PaperRow[] = [
    { id: 'r-carry', kind: 'grid', fromStep: 0, cells: carryRow, label: 'carry' },
    { id: 'r-x', kind: 'grid', fromStep: 0, cells: rowFor('x') },
    { id: 'r-y', kind: 'grid', fromStep: 0, cells: rowFor('y') },
    { id: 'r-rule', kind: 'rule', fromStep: 0, cells: [] },
    { id: 'r-ans', kind: 'grid', fromStep: 0, cells: ansRow },
  ];

  /* 1. Line up the decimal points: copy both numbers into the columns. */
  const lineBlanks = (['x', 'y'] as const).flatMap((which) =>
    Array.from({ length: nCols }, (_, i) => nCols - 1 - i).map((k) => ({
      id: `${which}${k}`,
      label: `${which === 'x' ? 'Top' : 'Second'} number, ${placeName(k)} place`,
      kind: 'num' as const,
      answer: () => digitAt(which, k),
    })),
  );
  steps.push({
    id: 'lineup', tpl: 'lineup', title: 'Line up the decimal points',
    blanks: lineBlanks,
    firstWrong: (e) => {
      for (const bl of lineBlanks) {
        const want = bl.answer();
        const got = (e[bl.id] ?? '').trim();
        if (want === '') {
          if (got !== '' && got !== '0') return bl.id; // an empty place may stay empty (or already hold 0)
        } else if (got !== want) return bl.id;
      }
      return null;
    },
    show: () => `Write ${A.x} on top and ${A.y} under it, each digit in its place, so both points sit in the one point column.`,
    fix: () => `Copy ${A.x} and ${A.y} digit by digit with both points in the point column: ones under ones, tenths under tenths.`,
    spot: [],
  });

  /* 2. Fill zeros where needed. */
  if (padIds.length) {
    const who = padIds[0].startsWith('x') ? A.x : A.y;
    steps.push({
      id: 'pad', tpl: 'pad', title: 'Fill zeros where needed',
      blanks: padIds.map((id) => ({ id, label: `Empty place, ${placeName(Number(id.slice(1)))}`, kind: 'num' as const, answer: () => '0', leak: () => [] })),
      firstWrong: (e) => padIds.find((id) => !eqInt(e[id], 0) || (e[id] ?? '').trim() !== '0') ?? null,
      show: () => `${who} has fewer decimal places. Write 0 in its empty place so every column has a digit.`,
      fix: () => `With the points lined up, ${who} has an empty decimal place on the right. Write 0 there.`,
      spot: padIds,
    });
  }

  /* 3. Column by column, right to left, each carry its own step. */
  cols.forEach((col, k) => {
    const cin = k === 0 ? 0 : A.carries[k - 1];
    const total = (col.dx ?? 0) + (col.dy ?? 0) + cin;
    const parts = `${col.dx ?? 0} + ${col.dy ?? 0}${cin ? ' + 1 (carry)' : ''}`;
    steps.push({
      id: `add-${k}`, tpl: 'add-col', title: `Add the ${col.name} column`,
      blanks: [{ id: `d${k}`, label: `Answer digit, ${col.name}`, kind: 'num', answer: () => String(A.digits[k]) }],
      firstWrong: (e) => (eqInt(e[`d${k}`], A.digits[k]) && (e[`d${k}`] ?? '').trim().length === 1 ? null : `d${k}`),
      show: () => `${col.name}: ${parts} = ${total}. Write ${A.digits[k]} under the line.`,
      fix: () => `${col.name} column: ${parts} = ${total}. Write only the ones digit: ${A.digits[k]}.`,
      spot: [`x${k}`, `y${k}`, ...(k > 0 ? [`c${k - 1}`] : [])],
    });
    const last = k === nCols - 1;
    const cv = A.carries[k];
    steps.push({
      id: `carry-${k}`, tpl: 'carry', title: last ? `Carry from the ${col.name} (front)` : `Carry from the ${col.name}`,
      blanks: [{ id: `c${k}`, label: last ? 'Front box' : 'Carry box', kind: 'num', answer: () => (cv ? '1' : ''), leak: () => [String(total)] }],
      firstWrong: (e) => {
        const v = (e[`c${k}`] ?? '').trim();
        if (cv === 1) return v === '1' ? null : `c${k}`;
        return v === '' || v === '0' ? null : `c${k}`;
      },
      show: () =>
        cv
          ? `${col.name} total was ${total}: 10 or more. Write 1 ${last ? 'in front' : 'above the next column'}.`
          : `${col.name} total was ${total}: under 10. No carry. Leave it empty.`,
      fix: () =>
        cv
          ? `The ${col.name} total is ${total}, which is 10 or more. Carry 1 ${last ? 'in front of the answer' : 'above the next column left'}.`
          : `The ${col.name} total is ${total}, under 10. There is no carry: leave the box empty.`,
      spot: [`d${k}`],
    });
  });

  /* 4. Drop the point straight down into the answer. */
  const sumText = fixedText(A.sum, P);
  const pointStep = steps.length;
  steps.push({
    id: 'point', tpl: 'point', title: 'Drop the point into the answer',
    blanks: [{ id: 'pt', label: 'Point column in the answer', kind: 'col', cols: Array.from({ length: width - 1 }, (_, i) => i + 1), answer: () => String(pointPos), leak: () => [sumText] }],
    firstWrong: (e) => ((e.pt ?? '') === String(pointPos) ? null : 'pt'),
    show: () => `The points are lined up in one column. Drop the point straight down into the answer in that column: ${sumText}.`,
    fix: () => `The point goes in the answer straight under the lined-up points, in the point column. Your answer reads ${sumText}.`,
    spot: [],
  });
  paper.push({ id: 'r-drop', kind: 'grid', fromStep: pointStep, cells: dropRow, label: 'point' });

  /* 5. Reverse-check on the calculator: answer − second number = first number. */
  const hisAnswer = (e: Entries): string => {
    const front = (e[`c${nCols - 1}`] ?? '').trim() === '1' ? '1' : '';
    let whole = front;
    for (let k = nCols - 1; k >= P; k -= 1) whole += (e[`d${k}`] ?? '').trim();
    let frac = '';
    for (let k = P - 1; k >= 0; k -= 1) frac += (e[`d${k}`] ?? '').trim();
    const txt = `${whole.replace(/^0+(?=\d)/, '') || '0'}.${frac}`;
    const r = ratFromDecimal(txt);
    return r && ratEqual(r, A.sum) ? txt : sumText;
  };
  steps.push({
    id: 'calc', tpl: 'calc', title: 'Reverse-check',
    blanks: [{ id: 'calc', label: 'Reverse-check', kind: 'calc', answer: () => 'ok' }],
    firstWrong: (e) => (e.calc === 'ok' ? null : 'calc'),
    show: (e) => `Reverse-check: press ${hisAnswer(e)} − ${A.y} =. The screen shows ${A.x}, the first number. It checks.`,
    fix: (e) => `Press your answer − the second number: ${hisAnswer(e)} − ${A.y} =. The screen must show the first number, ${A.x}.`,
    spot: ['x0', 'y0'],
    calc: { keys: (e) => [...keysFor(hisAnswer(e)), '−', ...keysFor(A.y), '='], target: () => ratFromDecimal(A.x)! },
  });
  return { doorId: 'dec-add', params: { x: A.x, y: A.y }, prompt: `${A.x} + ${A.y} = ?`, paper, steps, answer: sumText };
}

/* ================= Dispatch ================= */

export interface MathDoorImpl {
  twin: Params;
  build: (p: Params) => ProblemInst;
  gen: (rnd: () => number, avoid: string[], focus?: string) => Params;
  key: (p: Params) => string;
}

export const MATH_IMPLS: Record<string, MathDoorImpl> = {
  'dec-to-frac': {
    twin: DEC_TO_FRAC_TWIN,
    build: buildDecToFrac,
    gen: (rnd, avoid) => genDecToFrac(rnd, avoid),
    key: (p) => String(p.decimal),
  },
  'frac-to-dec': { twin: FRAC_TO_DEC_TWIN, build: buildFracToDec, gen: genFracToDec, key: fracToDecKey },
  'frac-add': { twin: FRAC_ADD_TWIN, build: buildFracAdd, gen: (rnd, avoid) => genFracAdd(rnd, avoid), key: fracAddKey },
  'dec-add': { twin: DEC_ADD_TWIN, build: buildDecAdd, gen: genDecAdd, key: decAddKey },
};

/** Fresh problem params, never the twin and never the last one. */
export function freshParams(doorId: string, seed: number, recent: string[], focus?: string): Params {
  const impl = MATH_IMPLS[doorId];
  const rnd = mulberry32(seed);
  return impl.gen(rnd, [impl.key(impl.twin), ...recent], focus);
}

/** Build a problem from saved params; falls back to a fresh one when params are bad. */
export function buildProblem(doorId: string, params: Params | null | undefined): ProblemInst {
  const impl = MATH_IMPLS[doorId];
  try {
    if (params && Object.keys(params).length) {
      const inst = impl.build(params);
      if (inst.steps.length) return inst;
    }
  } catch {
    // fall through
  }
  return impl.build(impl.gen(mulberry32(1), [impl.key(impl.twin)]));
}

/** Twin worked entries: every blank filled with its correct answer, step by step. */
export function solvedEntries(inst: ProblemInst, upTo = inst.steps.length): Entries {
  const e: Entries = {};
  inst.steps.slice(0, upTo).forEach((s) => {
    s.blanks.forEach((bl) => {
      e[bl.id] = bl.answer(e);
    });
  });
  return e;
}
