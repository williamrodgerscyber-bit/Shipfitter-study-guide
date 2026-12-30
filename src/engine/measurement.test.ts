import { describe, expect, it } from 'vitest';
import { parseNumber, parseLength, checkLength } from './measurement';
import { rat } from './rational';
import { MATH_IMPLS, freshParams, solvedEntries } from './mathDoors';

describe('P16 exact generic measurement parsing', () => {
  it('supports exact decimals, fractions, mixed values and signed numbers', () => {
    expect(parseNumber('.125')).toEqual(rat(1, 8));
    expect(parseNumber('2 3/8')).toEqual(rat(19, 8));
    expect(parseNumber('-2 3/8')).toEqual(rat(-19, 8));
    expect(parseNumber('6/4')).toEqual(rat(3, 2));
    expect(parseNumber('0.100')).toEqual(rat(1, 10));
  });
  it('rejects invalid or ambiguous inputs', () => {
    for (const s of ['', '1/0', '1 5/4', '1e3', '1+2', '--2', '1,5', 'Infinity', '9'.repeat(101)]) expect(parseNumber(s)).toBeNull();
    for (const s of ['48', '4 ft 12 in', '4 ft -1 in', '4 ft +1 in', '4 ft 2', '4 cm']) expect(parseLength(s)).toBeNull();
  });
  it('converts explicit feet and inches without floating point', () => {
    expect(checkLength('4 ft', rat(48))).toBe(true);
    expect(checkLength('3 ft 11 1/2 in', rat(95, 2))).toBe(true);
    expect(checkLength("3' 11.5\"", rat(95, 2))).toBe(true);
    expect(checkLength('-0 ft 2 in', rat(-2))).toBe(true);
    expect(checkLength('47.499 in', rat(95, 2))).toBe(false);
  });
});
describe('P16 seed contract for existing generators', () => {
  for (const [id, impl] of Object.entries(MATH_IMPLS)) {
    it(id + ': reproducible, valid generated steps and different twin', () => {
      for (let seed = 1; seed <= 120; seed++) {
        const p = freshParams(id, seed, []);
        expect(freshParams(id, seed, [])).toEqual(p);
        expect(impl.key(p)).not.toBe(impl.key(impl.twin));
        const problem = impl.build(p);
        const entries = solvedEntries(problem);
        expect(problem.steps.length).toBeGreaterThan(0);
        for (const step of problem.steps) {
          if (!step.calc) expect(step.firstWrong(entries)).toBeNull();
        }
      }
    });
  }
});
