/**
 * Deterministic shop math.
 *
 * Every linear measurement is stored as an exact integer number of 32nds of an inch:
 *   1 inch = 32 units, 1 foot = 384 units.
 * Fraction arithmetic never goes through a language model.
 */

import type { TrapCode, UnitMode } from '../types/tutor';

export const UNITS_PER_INCH = 32;
export const UNITS_PER_FOOT = 384;

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

/** Trim a float to a short shop-style decimal string (no trailing zeros). */
export function formatNumber(value: number, maxDecimals = 4): string {
  if (!Number.isFinite(value)) return '0';
  const fixed = value.toFixed(maxDecimals);
  return fixed.replace(/\.?0+$/, '') || '0';
}

function normalizeMeasurementText(input: string): string {
  return input
    .replace(/[\u2032\u2019\u02B9]/g, "'")
    .replace(/[\u2033\u201D\u02BA\u3003]/g, '"')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/[\u00A0,]/g, ' ')
    .replace(/\b(feet|foot|ft)\b\.?/gi, "'")
    .replace(/\b(inches|inch|in)\b\.?/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Parse an inch-only value: "6 3/8", "6-3/8", "15/32", "6.375", "6". Returns inches as a float. */
function parseInchesValue(text: string): number | null {
  const s = text.trim();
  if (!s) return null;
  let m = /^(\d+)\s*[-\s]\s*(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (m) {
    const den = Number(m[3]);
    if (!den) return null;
    return Number(m[1]) + Number(m[2]) / den;
  }
  m = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (m) {
    const den = Number(m[2]);
    if (!den) return null;
    return Number(m[1]) / den;
  }
  m = /^(\d+(?:\.\d+)?)$/.exec(s);
  if (m) return Number(m[1]);
  return null;
}

/**
 * Parse a shop measurement string into integer 32nds.
 * Accepts: 14' 6 3/8", 14' 6-3/8", 14' 6", 14', 6 3/8", 15/32", 46 1/2", 6.375", 14.5'.
 * A bare number is read as inches. The calculator buffer reads input as typed, so values
 * finer than 1/32" round to the nearest 32nd here. Scored lesson and drill answers use
 * fractionMath.ts instead: decimals must be exact 32nds (see decimalToExact32nds).
 * Returns null when the text is not a valid measurement.
 */
export function parseTo32nds(input: string): number | null {
  if (typeof input !== 'string') return null;
  let s = normalizeMeasurementText(input);
  if (!s) return null;

  let sign = 1;
  if (s.startsWith('-')) {
    sign = -1;
    s = s.slice(1).trim();
  } else if (s.startsWith('+')) {
    s = s.slice(1).trim();
  }
  if (!s) return null;

  const ftMatch = /^(\d+(?:\.\d+)?)\s*'\s*(.*)$/.exec(s);
  if (ftMatch) {
    const feet = Number(ftMatch[1]);
    let rest = ftMatch[2].trim();
    if (!rest) return sign * Math.round(feet * UNITS_PER_FOOT);
    if (rest.startsWith('-') || rest.startsWith('+')) return null;
    rest = rest.replace(/"$/, '').trim();
    const inchVal = parseInchesValue(rest);
    if (inchVal === null) return null;
    return sign * Math.round(feet * UNITS_PER_FOOT + inchVal * UNITS_PER_INCH);
  }

  if (s.includes("'")) return null;
  const noQuote = s.replace(/"$/, '').trim();
  if (!noQuote) return null;
  const inches = parseInchesValue(noQuote);
  if (inches === null) return null;
  return sign * Math.round(inches * UNITS_PER_INCH);
}

/** Format 32nds as inches only, reduced: 1488 -> 46 1/2". */
export function formatInchesFrom32nds(total32nds: number): string {
  const rounded = Math.round(total32nds);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  const whole = Math.floor(abs / UNITS_PER_INCH);
  const ticks = abs % UNITS_PER_INCH;
  if (ticks === 0) return `${sign}${whole}"`;
  const g = gcd(ticks, UNITS_PER_INCH);
  const n = ticks / g;
  const d = UNITS_PER_INCH / g;
  return whole === 0 ? `${sign}${n}/${d}"` : `${sign}${whole} ${n}/${d}"`;
}

/** Format integer 32nds as reduced shop notation: 5580 -> 14' 6 3/8". */
export function formatFrom32nds(total32nds: number): string {
  const rounded = Math.round(total32nds);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);
  const feet = Math.floor(abs / UNITS_PER_FOOT);
  const rem = abs % UNITS_PER_FOOT;
  const inches = formatInchesFrom32nds(rem);
  if (feet === 0) return `${sign}${inches}`;
  return `${sign}${feet}' ${inches}`;
}

/** Display a step value according to its unit mode. */
export function formatStepValue(value: number, unitMode: UnitMode): string {
  if (unitMode === 'ft-in-32') return formatFrom32nds(value);
  if (unitMode === 'degrees') return `${formatNumber(value)}°`;
  return formatNumber(value);
}

/* ------------------------------------------------------------------ */
/* Expression evaluator                                                */
/* ------------------------------------------------------------------ */

export interface LengthValue {
  kind: 'length';
  /** 32nds of an inch (may be fractional in the middle of an expression). */
  units: number;
}

export interface ScalarValue {
  kind: 'scalar';
  /** A count or ratio. It has no length unit. */
  value: number;
}

export type EvalValue = LengthValue | ScalarValue;

type Token =
  | { type: 'value'; value: EvalValue }
  | { type: 'op'; op: '+' | '-' | '*' | '/' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function normalizeExpression(expr: string): string {
  return normalizeMeasurementText(expr)
    .replace(/[\u00D7\u2715\u2217]/g, '*')
    .replace(/[\u00F7\u2215]/g, '/')
    .replace(/\u00B0/g, ' ')
    .replace(/\b(deg|degree|degrees)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Token rules:
 *  - A number with ' or " is a length (feet / inches).
 *  - 14' 6 3/8" and 6 3/8" are one length literal.
 *  - 15/32" is a fractional-inch length literal.
 *  - A plain number is a scalar (count or ratio).
 *  - A / with no spaces between digits (6/2) starts a fraction literal.
 */
function tokenizeShopExpression(expr: string): { tokens: Token[]; hasLength: boolean } | null {
  if (typeof expr !== 'string') return null;
  const s = normalizeExpression(expr);
  if (!s) return null;

  const tokens: Token[] = [];
  let hasLength = false;
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (ch === ' ') {
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '\u00B7') {
      tokens.push({ type: 'op', op: ch === '\u00B7' ? '*' : ch });
      i++;
      continue;
    }
    if (!/[0-9.]/.test(ch)) return null;

    const numMatch = /^(?:\d+(?:\.\d+)?|\.\d+)/.exec(s.slice(i));
    if (!numMatch) return null;
    const n1 = Number(numMatch[0]);
    i += numMatch[0].length;
    const next = s[i];

    if (next === "'") {
      i++;
      while (s[i] === ' ') i++;
      const rest = s.slice(i);
      let inches = 0;
      let m = /^(\d+)(?:\s+|-)(\d+)\s*\/\s*(\d+)/.exec(rest);
      if (m && Number(m[3]) !== 0) {
        inches = Number(m[1]) + Number(m[2]) / Number(m[3]);
        i += m[0].length;
        if (s[i] === '"') i++;
      } else {
        m = /^(\d+)\s*\/\s*(\d+)/.exec(rest);
        if (m && Number(m[2]) !== 0) {
          inches = Number(m[1]) / Number(m[2]);
          i += m[0].length;
          if (s[i] === '"') i++;
        } else {
          m = /^(\d+(?:\.\d+)?)/.exec(rest);
          if (m) {
            inches = Number(m[1]);
            i += m[0].length;
            if (s[i] === '"') i++;
          }
        }
      }
      tokens.push({ type: 'value', value: { kind: 'length', units: (n1 * 12 + inches) * UNITS_PER_INCH } });
      hasLength = true;
      continue;
    }

    if (next === '"') {
      i++;
      tokens.push({ type: 'value', value: { kind: 'length', units: n1 * UNITS_PER_INCH } });
      hasLength = true;
      continue;
    }

    if (next === '/') {
      const fracMatch = /^\/(\d+)/.exec(s.slice(i));
      if (!fracMatch) return null;
      const den = Number(fracMatch[1]);
      if (!den) return null;
      i += fracMatch[0].length;
      const value = n1 / den;
      if (s[i] === '"') {
        i++;
        tokens.push({ type: 'value', value: { kind: 'length', units: value * UNITS_PER_INCH } });
        hasLength = true;
      } else {
        tokens.push({ type: 'value', value: { kind: 'scalar', value } });
      }
      continue;
    }

    const rest = s.slice(i);
    const mixedUnit = /^\s+(\d+)\s*\/\s*(\d+)\s*"/.exec(rest);
    if (mixedUnit && Number(mixedUnit[2]) !== 0) {
      const value = n1 + Number(mixedUnit[1]) / Number(mixedUnit[2]);
      i += mixedUnit[0].length;
      tokens.push({ type: 'value', value: { kind: 'length', units: value * UNITS_PER_INCH } });
      hasLength = true;
      continue;
    }
    const mixedScalar = /^\s+(\d+)\s*\/\s*(\d+)(?![\d/])/.exec(rest);
    if (mixedScalar && Number(mixedScalar[2]) !== 0) {
      const value = n1 + Number(mixedScalar[1]) / Number(mixedScalar[2]);
      i += mixedScalar[0].length;
      tokens.push({ type: 'value', value: { kind: 'scalar', value } });
      continue;
    }
    const mixedDash = /^-(\d+)\s*\/\s*(\d+)\s*"/.exec(rest);
    if (mixedDash && Number(mixedDash[2]) !== 0) {
      const value = n1 + Number(mixedDash[1]) / Number(mixedDash[2]);
      i += mixedDash[0].length;
      tokens.push({ type: 'value', value: { kind: 'length', units: value * UNITS_PER_INCH } });
      hasLength = true;
      continue;
    }

    tokens.push({ type: 'value', value: { kind: 'scalar', value: n1 } });
  }

  return { tokens, hasLength };
}

function applyBinary(op: '+' | '-' | '*' | '/', a: EvalValue, b: EvalValue): EvalValue | null {
  if (op === '+' || op === '-') {
    if (a.kind === 'length' && b.kind === 'length') {
      return { kind: 'length', units: op === '+' ? a.units + b.units : a.units - b.units };
    }
    if (a.kind === 'scalar' && b.kind === 'scalar') {
      return { kind: 'scalar', value: op === '+' ? a.value + b.value : a.value - b.value };
    }
    return null;
  }
  if (op === '*') {
    if (a.kind === 'length' && b.kind === 'scalar') return { kind: 'length', units: a.units * b.value };
    if (a.kind === 'scalar' && b.kind === 'length') return { kind: 'length', units: a.value * b.units };
    if (a.kind === 'scalar' && b.kind === 'scalar') return { kind: 'scalar', value: a.value * b.value };
    return null;
  }
  if (a.kind === 'length' && b.kind === 'scalar') {
    return b.value === 0 ? null : { kind: 'length', units: a.units / b.value };
  }
  if (a.kind === 'scalar' && b.kind === 'scalar') {
    return b.value === 0 ? null : { kind: 'scalar', value: a.value / b.value };
  }
  if (a.kind === 'length' && b.kind === 'length') {
    return b.units === 0 ? null : { kind: 'scalar', value: a.units / b.units };
  }
  return null;
}

class ExpressionParser {
  private pos = 0;
  private readonly tokens: Token[];

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  parse(): EvalValue | null {
    if (this.tokens.length === 0) return null;
    const value = this.parseSum();
    if (!value || this.pos !== this.tokens.length) return null;
    if (value.kind === 'length') return Number.isFinite(value.units) ? value : null;
    return Number.isFinite(value.value) ? value : null;
  }

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private parseSum(): EvalValue | null {
    let left = this.parseProduct();
    if (!left) return null;
    for (;;) {
      const t = this.peek();
      if (!t || t.type !== 'op' || (t.op !== '+' && t.op !== '-')) break;
      this.pos++;
      const right = this.parseProduct();
      if (!right) return null;
      const next = applyBinary(t.op, left, right);
      if (!next) return null;
      left = next;
    }
    return left;
  }

  private parseProduct(): EvalValue | null {
    let left = this.parseUnary();
    if (!left) return null;
    for (;;) {
      const t = this.peek();
      if (!t || t.type !== 'op' || (t.op !== '*' && t.op !== '/')) break;
      this.pos++;
      const right = this.parseUnary();
      if (!right) return null;
      const next = applyBinary(t.op, left, right);
      if (!next) return null;
      left = next;
    }
    return left;
  }

  private parseUnary(): EvalValue | null {
    const t = this.peek();
    if (t && t.type === 'op' && (t.op === '+' || t.op === '-')) {
      this.pos++;
      const inner = this.parseUnary();
      if (!inner) return null;
      if (t.op === '+') return inner;
      return inner.kind === 'length'
        ? { kind: 'length', units: -inner.units }
        : { kind: 'scalar', value: -inner.value };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): EvalValue | null {
    const t = this.peek();
    if (!t) return null;
    if (t.type === 'value') {
      this.pos++;
      return t.value;
    }
    if (t.type === 'lparen') {
      this.pos++;
      const inner = this.parseSum();
      const close = this.peek();
      if (!inner || !close || close.type !== 'rparen') return null;
      this.pos++;
      return inner;
    }
    return null;
  }
}

function evaluateWithMeta(expr: string): { value: EvalValue; hasLength: boolean } | null {
  const tokenized = tokenizeShopExpression(expr);
  if (!tokenized) return null;
  const value = new ExpressionParser(tokenized.tokens).parse();
  if (!value) return null;
  return { value, hasLength: tokenized.hasLength };
}

/** Evaluate an expression and keep the kind (length in 32nds, or scalar). */
export function evaluateShopValue(expr: string): EvalValue | null {
  return evaluateWithMeta(expr)?.value ?? null;
}

/**
 * Evaluate a shop expression and return integer 32nds.
 * Example: 14' 6" + (5 - 1) * 24" -> 8640.
 * A pure-number expression with no length unit is read as inches (2 + 3 -> 160).
 * A count or ratio result from an expression that also contains lengths returns null.
 */
export function evaluateShopExpression(expr: string): number | null {
  const result = evaluateWithMeta(expr);
  if (!result) return null;
  if (result.value.kind === 'length') return Math.round(result.value.units);
  if (result.hasLength) return null;
  return Math.round(result.value.value * UNITS_PER_INCH);
}

/** Evaluate decimals and angles. Length literals are converted to inches. */
export function evaluateNumericExpression(expr: string): number | null {
  const value = evaluateShopValue(expr);
  if (!value) return null;
  if (value.kind === 'scalar') return Number.isFinite(value.value) ? value.value : null;
  const inches = value.units / UNITS_PER_INCH;
  return Number.isFinite(inches) ? inches : null;
}

/* ------------------------------------------------------------------ */
/* Instant trap diagnosis (0 ms, no network)                           */
/* ------------------------------------------------------------------ */

export type MistakeTopic = 'frame-spacing' | 'frame-offset' | 'ruler' | 'dimension-chain' | 'generic';

export interface MistakeContext {
  topic?: MistakeTopic;
  unitMode?: UnitMode;
  /** One frame spacing in 32nds. Used to spot an off-by-one space. */
  spacing32nds?: number;
  /** Correct number of frame spaces. */
  frameSpaces?: number;
  datumFrame?: number;
  targetFrame?: number;
  expectedDirection?: 'FWD' | 'AFT';
  forwardIsIncreasing?: boolean;
}

export interface MistakeDiagnosis {
  code: TrapCode;
  message: string;
}

function frameRangeText(datumFrame?: number, targetFrame?: number): string {
  if (typeof datumFrame === 'number' && typeof targetFrame === 'number') {
    return `FR ${datumFrame} to FR ${targetFrame}`;
  }
  return 'the datum frame to the target frame';
}

/**
 * Compare the user's value with the expected value and name the shop trap, if any.
 * Works in the step's own stored units: 32nds for lengths, or the scalar for counts / degrees.
 */
export function classifyMistake(
  userValue: number,
  expectedValue: number,
  context: MistakeContext = {},
): MistakeDiagnosis | null {
  if (!Number.isFinite(userValue) || !Number.isFinite(expectedValue)) return null;
  const diff = userValue - expectedValue;
  if (diff === 0) return null;

  const unitMode = context.unitMode ?? 'ft-in-32';
  const isLength = unitMode === 'ft-in-32';
  const frameTopic = context.topic === 'frame-spacing' || context.topic === 'frame-offset';
  const absDiff = Math.abs(diff);
  const range = frameRangeText(context.datumFrame, context.targetFrame);
  const spaces = context.frameSpaces;

  // 1. Off-by-one frame spaces: n frames make n - 1 spaces.
  if (frameTopic) {
    if (unitMode === 'count' && absDiff === 1) {
      const message =
        diff > 0
          ? typeof spaces === 'number'
            ? `Off by one frame space. ${range} has ${spaces} spaces, not ${spaces + 1}. Count the gaps between the frame lines, not the lines.`
            : 'Off by one frame space. Count the gaps between the frame lines, not the lines.'
          : typeof spaces === 'number'
            ? `One frame space short. ${range} has ${spaces} spaces. Count every gap, including the first gap next to the datum.`
            : 'One frame space short. Count every gap between the frame lines, including the first one next to the datum.';
      return { code: 'off-by-one-spaces', message };
    }
    if (isLength && typeof context.spacing32nds === 'number' && context.spacing32nds > 0 && absDiff === context.spacing32nds) {
      const message =
        diff > 0
          ? typeof spaces === 'number'
            ? `Off by one frame space. ${range} has ${spaces} spaces, not ${spaces + 1}. Use spaces = frames − 1.`
            : 'Off by one frame space. Use spaces = frames − 1, then multiply by one spacing.'
          : typeof spaces === 'number'
            ? `One frame space short. ${range} has ${spaces} spaces. Count every gap between the frame lines.`
            : 'One frame space short. Count every gap between the frame lines.';
      return { code: 'off-by-one-spaces', message };
    }
  }

  // 2. Wrong direction from the datum (FWD vs AFT).
  if (context.expectedDirection && expectedValue !== 0 && userValue === -expectedValue) {
    const other = context.expectedDirection === 'FWD' ? 'AFT' : 'FWD';
    const rule =
      context.forwardIsIncreasing === false
        ? 'On this real-boat view, lower frame numbers are FWD (frame numbers increase AFT).'
        : 'On this drawing, higher frame numbers are FWD.';
    return {
      code: 'wrong-direction',
      message: `Wrong direction from the datum. This offset goes ${context.expectedDirection} of the datum, not ${other}. Check the frame numbers: ${rule}`,
    };
  }

  // 3. Feet-to-inches x10 vs x12 conversion slips.
  if (isLength) {
    const absExpected = Math.abs(expectedValue);
    const sign = expectedValue < 0 ? -1 : 1;
    const expectedInches = absExpected / UNITS_PER_INCH;
    const feet = Math.floor(expectedInches / 12);
    const remInches = expectedInches - feet * 12;
    if (feet > 0) {
      const wrongOnes = sign * (feet * 10 + remInches) * UNITS_PER_INCH;
      const wrongDivideBy12 = (expectedValue * 10) / 12;
      const wrongMultiplyBy12 = (expectedValue * 12) / 10;
      if (
        Math.abs(userValue - wrongOnes) <= 0.5 ||
        Math.abs(userValue - wrongDivideBy12) <= 1 ||
        Math.abs(userValue - wrongMultiplyBy12) <= 1
      ) {
        return {
          code: 'feet-x10',
          message: 'Check the feet-to-inches conversion: 1 ft = 12 in, not 10. Multiply feet by 12, then add the inches.',
        };
      }
    }
  }

  // 4. Ruler tick misreads: 1/32 (one tick) or 1/16 (two ticks).
  if (isLength) {
    if (absDiff === 1) {
      return {
        code: 'ruler-tick-1',
        message: 'Off by one 1/32" tick. Each small tick on the shop ruler is 1/32 in (0.03125). Count the ticks again.',
      };
    }
    if (absDiff === 2) {
      return {
        code: 'ruler-tick-2',
        message:
          'Off by 1/16 in (2/32). You may have counted a 1/16" mark as 1/32", or missed two small ticks. Each small tick is 1/32 in.',
      };
    }
  }

  return null;
}

/** 0 ms feedback for classic shipfitting traps. Returns null when no known trap matches. */
export function diagnoseMistake(
  user32nds: number,
  expected32nds: number,
  context: MistakeContext = {},
): string | null {
  return classifyMistake(user32nds, expected32nds, context)?.message ?? null;
}
