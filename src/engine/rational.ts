/**
 * Exact integer (BigInt) rational math. Every answer check in the trainer
 * compares integers or exact rationals. There is no floating-point equality.
 */

export interface Rational {
  n: bigint;
  d: bigint;
}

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

export function rat(n: number | bigint, d: number | bigint = 1): Rational {
  return normalizeRational(BigInt(n), BigInt(d));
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

/** "12.40", ".5", "7" -> exact rational. Anything else -> null. */
export function ratFromDecimal(text: string): Rational | null {
  if (typeof text !== 'string') return null;
  const s = text.trim().replace(/^\+/, '');
  if (!/^(?:\d+\.?\d*|\.\d+)$/.test(s)) return null;
  const dot = s.indexOf('.');
  const intPart = dot === -1 ? s : s.slice(0, dot) || '0';
  const fracPart = dot === -1 ? '' : s.slice(dot + 1);
  const digits = BigInt((intPart || '0') + fracPart);
  return normalizeRational(digits, 10n ** BigInt(fracPart.length));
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
 * Decimal text for a rational. Exact when it terminates; otherwise cut to
 * maxDp places (the way a basic calculator screen cuts it) with exact=false.
 */
export function rationalToDecimal(r: Rational, maxDp = 8): { text: string; exact: boolean } {
  const neg = r.n < 0n;
  const n = neg ? -r.n : r.n;
  let dd = r.d;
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
  const exact = dd === 1n && Math.max(twos, fives) <= maxDp;
  const k = exact ? Math.max(twos, fives) : maxDp;
  const text = formatScaled((n * 10n ** BigInt(k)) / r.d, k);
  return { text: neg ? `-${text}` : text, exact };
}

/** Parse a whole number box. "" or non-digits -> null. */
export function intOf(value: string | undefined): number | null {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  if (!/^\d{1,9}$/.test(v)) return null;
  return Number.parseInt(v, 10);
}
