/**
 * Exact integer-32nds fraction math for lessons and drills.
 *
 * Every value is an integer count of 1/32" ticks. There is no float fraction
 * arithmetic here. A value that is not an exact 32nd returns null. It is never
 * rounded into a scored answer.
 */

import { UNITS_PER_INCH, formatFrom32nds, formatInchesFrom32nds } from './shopMath';

export interface ExactDecimal32 {
  ticks: number;
  fraction: string;
}

export interface FractionMethodStep {
  label: string;
  work: string;
  result: string;
}

/** Whole inches plus a proper fraction -> integer 32nds. Rejects any fraction that is not an exact 32nd. */
export function ticksFromWholeAndFraction(whole: number, num: number, den: number): number | null {
  if (!Number.isInteger(whole) || !Number.isInteger(num) || !Number.isInteger(den)) return null;
  if (whole < 0 || num < 0 || den <= 0 || num >= den) return null;
  const scaled = num * UNITS_PER_INCH;
  if (scaled % den !== 0) return null;
  return whole * UNITS_PER_INCH + scaled / den;
}

/**
 * Parse an inch fraction string into integer 32nds.
 * Accepts: 5 3/16", 2 7/16, 3/8", 15/32, 46 1/2", 12".
 * Rejects feet, decimals, and fractions that are not exact 32nds (for example 1/3").
 */
export function parseExactFractionTo32nds(input: string): number | null {
  if (typeof input !== 'string') return null;
  let s = input
    .replace(/[\u2032\u2019\u02B9]/g, "'")
    .replace(/[\u2033\u201D\u02BA\u3003]/g, '"')
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
  if (!s) return null;
  s = s.replace(/\s*(?:in|inch|inches)\.?$/i, '').trim();
  s = s.replace(/"$/, '').trim();
  if (s.includes("'") || s.includes('.')) return null;

  let m = /^(\d+)\s*[- ]\s*(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (m) return ticksFromWholeAndFraction(Number(m[1]), Number(m[2]), Number(m[3]));
  m = /^(\d+)\s*\/\s*(\d+)$/.exec(s);
  if (m) return ticksFromWholeAndFraction(0, Number(m[1]), Number(m[2]));
  m = /^(\d+)$/.exec(s);
  if (m) return ticksFromWholeAndFraction(Number(m[1]), 0, 1);
  return null;
}

/**
 * Convert a decimal value to exact ticks with a given number of ticks per unit
 * (32 for inches, 384 for feet). Returns null when the result is not a whole tick.
 * Uses BigInt only: no float multiply and no rounding.
 */
export function decimalTicksExact(input: string | number, ticksPerUnit: number): number | null {
  if (!Number.isInteger(ticksPerUnit) || ticksPerUnit <= 0) return null;
  let text: string;
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) return null;
    text = String(input);
  } else if (typeof input === 'string') {
    text = input.trim().replace(/\s*(?:in|inch|inches|")\s*$/i, '').trim();
  } else {
    return null;
  }
  text = text.replace(/^\+/, '');
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(text)) return null;

  const dot = text.indexOf('.');
  const intPart = dot === -1 ? text : text.slice(0, dot) || '0';
  const fracPart = dot === -1 ? '' : text.slice(dot + 1);
  if (!/^\d+$/.test(intPart) || !/^\d*$/.test(fracPart)) return null;

  const digits = BigInt(intPart + fracPart);
  const denom = 10n ** BigInt(fracPart.length);
  const scaled = digits * BigInt(ticksPerUnit);
  if (scaled % denom !== 0n) return null;
  const ticksBig = scaled / denom;
  if (ticksBig < 0n || ticksBig > BigInt(24 * UNITS_PER_INCH * 16)) return null;
  const ticks = Number(ticksBig);
  return Number.isSafeInteger(ticks) ? ticks : null;
}

/**
 * Convert a decimal inch value to exact integer 32nds (decimal x 32).
 * .375 -> 12 ticks -> 3/8".
 * Non-exact values (0.1 in = 3.2 ticks) return null. They are never rounded.
 */
export function decimalToExact32nds(input: string | number): ExactDecimal32 | null {
  let cleaned = input;
  if (typeof input === 'string') cleaned = input.trim().replace(/\s*(?:in|inch|inches|")\s*$/i, '').trim();
  const ticks = decimalTicksExact(cleaned, UNITS_PER_INCH);
  if (ticks === null || ticks <= 0 || ticks > 24 * UNITS_PER_INCH) return null;
  return { ticks, fraction: formatInchesFrom32nds(ticks) };
}

/**
 * Subtract two lengths in integer 32nds with a borrow of 1 inch (32 ticks) when needed.
 * 5 3/16" (166) - 2 7/16" (78) = 88 ticks = 2 3/4".
 */
export function subtractTicksWithBorrow(
  minuendTicks: number,
  subtrahendTicks: number,
): { resultTicks: number; answer: string; borrowed: boolean; steps: FractionMethodStep[] } | null {
  if (!Number.isInteger(minuendTicks) || !Number.isInteger(subtrahendTicks)) return null;
  if (minuendTicks < 0 || subtrahendTicks < 0 || subtrahendTicks > minuendTicks) return null;

  const wholeA = Math.trunc(minuendTicks / UNITS_PER_INCH);
  const fracA = minuendTicks % UNITS_PER_INCH;
  const wholeB = Math.trunc(subtrahendTicks / UNITS_PER_INCH);
  const fracB = subtrahendTicks % UNITS_PER_INCH;
  const steps: FractionMethodStep[] = [];

  let whole = wholeA;
  let frac = fracA;
  const borrowed = fracA < fracB;
  if (borrowed) {
    steps.push({
      label: 'Check the fractions',
      work: `${fracA}/32 is smaller than ${fracB}/32`,
      result: 'borrow 1 inch',
    });
    steps.push({
      label: 'Borrow 1 inch',
      work: `${wholeA} ${fracA}/32 = ${wholeA - 1} and ${fracA + UNITS_PER_INCH}/32`,
      result: `${minuendTicks} ticks (same value)`,
    });
    whole -= 1;
    frac += UNITS_PER_INCH;
  } else {
    steps.push({
      label: 'Check the fractions',
      work: `${fracA}/32 is not smaller than ${fracB}/32`,
      result: 'no borrow',
    });
  }

  const wholeResult = whole - wholeB;
  const fracResult = frac - fracB;
  steps.push({
    label: 'Subtract the whole inches',
    work: `${whole} − ${wholeB}`,
    result: `${wholeResult}`,
  });
  steps.push({
    label: 'Subtract the 32nd ticks',
    work: `${frac} − ${fracB}`,
    result: `${fracResult} ticks`,
  });
  const resultTicks = minuendTicks - subtrahendTicks;
  steps.push({
    label: 'Reduce and write',
    work: `${wholeResult} in + ${fracResult}/32 in`,
    result: formatFrom32nds(resultTicks),
  });
  return { resultTicks, answer: formatFrom32nds(resultTicks), borrowed, steps };
}

/**
 * Centerline (midpoint) of two offsets from the same datum, in integer 32nds.
 * An odd tick sum gives a half tick (1/64"). That is not an exact 32nd, so it returns null.
 */
export function centerline32nds(aTicks: number, bTicks: number): number | null {
  if (!Number.isInteger(aTicks) || !Number.isInteger(bTicks)) return null;
  if (aTicks < 0 || bTicks < 0) return null;
  const sum = aTicks + bTicks;
  if (sum % 2 !== 0) return null;
  return sum / 2;
}

/** Frame span in integer 32nds: spaces x one spacing. */
export function frameSpanTicks(spaces: number, spacingTicks: number): number | null {
  if (!Number.isInteger(spaces) || !Number.isInteger(spacingTicks)) return null;
  if (spaces < 0 || spacingTicks < 0) return null;
  return spaces * spacingTicks;
}
