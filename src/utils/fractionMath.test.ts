import { describe, expect, it } from 'vitest';
import {
  centerline32nds,
  decimalTicksExact,
  decimalToExact32nds,
  frameSpanTicks,
  parseExactFractionTo32nds,
  subtractTicksWithBorrow,
  ticksFromWholeAndFraction,
} from './fractionMath';

describe('parseExactFractionTo32nds (integer 32nds only)', () => {
  it('parses mixed numbers and fractions exactly', () => {
    expect(parseExactFractionTo32nds(`5 3/16"`)).toBe(166);
    expect(parseExactFractionTo32nds(`2 7/16"`)).toBe(78);
    expect(parseExactFractionTo32nds('46 1/2"')).toBe(1488);
    expect(parseExactFractionTo32nds(`3' 10 1/2"`)).toBeNull();
    expect(parseExactFractionTo32nds('7/16')).toBe(14);
    expect(parseExactFractionTo32nds('15/32"')).toBe(15);
    expect(parseExactFractionTo32nds('12 in')).toBe(384);
    expect(parseExactFractionTo32nds('2 3/8')).toBe(76);
  });

  it('rejects fractions that are not exact 32nds', () => {
    expect(parseExactFractionTo32nds('1/3"')).toBeNull();
    expect(parseExactFractionTo32nds('2 1/5"')).toBeNull();
    expect(parseExactFractionTo32nds('6.375"')).toBeNull();
    expect(parseExactFractionTo32nds('5 4/4"')).toBeNull();
    expect(parseExactFractionTo32nds('')).toBeNull();
    expect(parseExactFractionTo32nds('abc')).toBeNull();
    expect(ticksFromWholeAndFraction(1, 1, 3)).toBeNull();
  });
});

describe('decimalToExact32nds (decimal x 32, exact only)', () => {
  it('converts exact decimals', () => {
    expect(decimalToExact32nds('.375')).toEqual({ ticks: 12, fraction: `3/8"` });
    expect(decimalToExact32nds('0.375"')).toEqual({ ticks: 12, fraction: `3/8"` });
    expect(decimalToExact32nds('0.5')).toEqual({ ticks: 16, fraction: `1/2"` });
    expect(decimalToExact32nds('0.03125')).toEqual({ ticks: 1, fraction: `1/32"` });
    expect(decimalToExact32nds('0.46875')).toEqual({ ticks: 15, fraction: `15/32"` });
    expect(decimalToExact32nds('1.25')).toEqual({ ticks: 40, fraction: `1 1/4"` });
    expect(decimalToExact32nds(0.625)).toEqual({ ticks: 20, fraction: `5/8"` });
    expect(decimalToExact32nds('.375 in')).toEqual({ ticks: 12, fraction: `3/8"` });
  });

  it('never rounds a decimal that is not an exact 32nd', () => {
    expect(decimalToExact32nds('0.1')).toBeNull();
    expect(decimalToExact32nds('0.33')).toBeNull();
    expect(decimalToExact32nds('0.0313')).toBeNull();
    expect(decimalToExact32nds('1.1')).toBeNull();
    expect(decimalToExact32nds('0.333')).toBeNull();
    expect(decimalToExact32nds('0.001')).toBeNull();
    expect(decimalToExact32nds('0')).toBeNull();
    expect(decimalToExact32nds('25.5')).toBeNull();
    expect(decimalToExact32nds('abc')).toBeNull();
    expect(decimalToExact32nds('')).toBeNull();
  });

  it('checks feet decimals at 384 ticks per foot (no rounding)', () => {
    expect(decimalTicksExact('14.5', 384)).toBe(5568);
    expect(decimalTicksExact('0.0078125', 384)).toBe(3);
    expect(decimalTicksExact('0.1', 384)).toBeNull();
    expect(decimalTicksExact('0.1', 32)).toBeNull();
    expect(decimalTicksExact('14.5', 32)).toBe(464);
  });
});

describe('subtractTicksWithBorrow', () => {
  it('borrows 1 inch and reduces: 5 3/16" - 2 7/16" = 2 3/4"', () => {
    const out = subtractTicksWithBorrow(166, 78)!;
    expect(out).not.toBeNull();
    expect(out.borrowed).toBe(true);
    expect(out.resultTicks).toBe(88);
    expect(out.answer).toBe(`2 3/4"`);
    expect(out.steps.map((s) => s.label)).toContain('Borrow 1 inch');
    expect(out.steps.find((s) => s.label === 'Borrow 1 inch')!.result).toBe('166 ticks (same value)');
  });

  it('borrows for 7 1/8" - 3 5/8" and returns 3 1/2"', () => {
    const out = subtractTicksWithBorrow(228, 116)!;
    expect(out.borrowed).toBe(true);
    expect(out.resultTicks).toBe(112);
    expect(out.answer).toBe(`3 1/2"`);
  });

  it('keeps integer ticks for every 32nd', () => {
    const result = 228 - 116;
    expect(result).toBe(112);
    expect(result % 1).toBe(0);
    for (let a = 32; a <= 320; a += 7) {
      for (let b = 0; b <= a; b += 5) {
        const out = subtractTicksWithBorrow(a, b);
        expect(out).not.toBeNull();
        expect(Number.isInteger(out!.resultTicks)).toBe(true);
        expect(out!.resultTicks).toBe(a - b);
      }
    }
  });

  it('rejects invalid input', () => {
    expect(subtractTicksWithBorrow(78, 166)).toBeNull();
    expect(subtractTicksWithBorrow(-1, 0)).toBeNull();
    expect(subtractTicksWithBorrow(1.5, 0)).toBeNull();
  });
});

describe('centerline32nds', () => {
  it('returns the exact midpoint in integer ticks', () => {
    expect(centerline32nds(768, 1152)).toBe(960);
    expect(centerline32nds(512, 960)).toBe(736);
    expect(centerline32nds(384, 896)).toBe(640);
  });

  it('returns null when the midpoint is not an exact 32nd', () => {
    expect(centerline32nds(256, 257)).toBeNull();
    expect(centerline32nds(1, 2)).toBeNull();
    expect(centerline32nds(-32, 64)).toBeNull();
    expect(centerline32nds(1.5, 2.5)).toBeNull();
  });
});

describe('frameSpanTicks', () => {
  it('multiplies integer spaces by integer spacing', () => {
    expect(frameSpanTicks(7, 1536)).toBe(10752);
    expect(frameSpanTicks(6, 1488)).toBe(8928);
    expect(frameSpanTicks(8, 1536)).toBe(12288);
    expect(frameSpanTicks(-1, 1536)).toBeNull();
    expect(frameSpanTicks(1.5, 1536)).toBeNull();
  });
});
