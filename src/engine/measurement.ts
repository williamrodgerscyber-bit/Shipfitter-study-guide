import { rat, ratAdd, ratMul, ratEqual, ratFromDecimal, type Rational } from './rational';

/** Generic arithmetic only, not a book-specific procedure. No implicit unit conversion. */
export function parseNumber(input: string): Rational | null {
  if (typeof input !== 'string' || input.length > 100) return null;
  const s = input.trim();
  const sign = s.startsWith('-') ? -1n : 1n;
  const body = s.replace(/^[+-]/, '');
  if (/^[+-]/.test(body)) return null;
  const mixed = /^(?:(\d{1,12})\s+)?(\d{1,12})\s*\/\s*(\d{1,12})$/.exec(body);
  if (mixed) {
    const whole = BigInt(mixed[1] ?? '0'), n = BigInt(mixed[2]), d = BigInt(mixed[3]);
    if (d === 0n || (mixed[1] !== undefined && n >= d)) return null;
    return rat(sign * (whole * d + n), d);
  }
  const decimal = ratFromDecimal(body);
  return decimal ? rat(sign * decimal.n, decimal.d) : null;
}

export type LengthUnit = 'in' | 'ft';
export interface ParsedLength { inches: Rational; unit: LengthUnit | 'ft-in'; }

/** Explicit units only; mixed feet/inches uses a nonnegative inch component below 12. */
export function parseLength(input: string): ParsedLength | null {
  if (typeof input !== 'string' || input.length > 100) return null;
  const s = input.trim().toLowerCase().replace(/[’′]/g, "'").replace(/[”″]/g, '"');
  const compound = /^([+-]?\d{1,12})\s*(?:ft|')\s*(.+?)\s*(?:in|")$/.exec(s);
  if (compound) {
    const inches = parseNumber(compound[2]);
    if (!inches || /^[+-]/.test(compound[2]) || inches.n < 0n || inches.n >= 12n * inches.d) return null;
    const feet = BigInt(compound[1]);
    const sign = compound[1].startsWith('-') ? -1n : 1n;
    return { inches: ratAdd(rat(feet * 12n), ratMul(inches, rat(sign))), unit: 'ft-in' };
  }
  const single = /^(.+?)\s*(ft|in|'|")$/.exec(s);
  if (!single) return null;
  const value = parseNumber(single[1]);
  if (!value) return null;
  const unit = single[2] === 'ft' || single[2] === "'" ? 'ft' : 'in';
  return { inches: unit === 'ft' ? ratMul(value, rat(12)) : value, unit };
}

/** Exact equality with unit conversion; tolerance must be explicitly supplied by a verified lesson. */
export function checkLength(input: string, expectedInches: Rational): boolean {
  const parsed = parseLength(input);
  return parsed !== null && ratEqual(parsed.inches, expectedInches);
}
