import { describe, expect, it } from 'vitest';
import { parseNumber, parseLength, checkLength } from './measurement';
import { rat } from './rational';
import { MATH_IMPLS, freshParams, solvedEntries, analyzeDecimal, analyzeFracToDec, analyzeFeetInches, analyzeFrameAxisButtock, analyzeDecAdd } from './mathDoors';

describe('P16 exact generic measurement parsing', () => {
  it('supports exact decimals, fractions, mixed values and signed numbers', () => {
    expect(parseNumber('.125')).toEqual(rat(1, 8));
    expect(parseNumber('2 3/8')).toEqual(rat(19, 8));
    expect(parseNumber('-2 3/8')).toEqual(rat(-19, 8));
    expect(parseNumber('6/4')).toEqual(rat(3, 2));
    expect(parseNumber('0.100')).toEqual(rat(1, 10));
  });
  it('rejects invalid or ambiguous inputs', () => {
    for (const s of ['', '1/0', '1 5/4', '1e3', '1+2', '--2', '++2', '-+2', '+-2', '1,5', 'Infinity', '9'.repeat(101)]) expect(parseNumber(s)).toBeNull();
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

describe('P16 generated practice range invariants', () => {
  it('checks independent bounds and arithmetic for all existing generators', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const d = analyzeDecimal(String(freshParams('dec-to-frac', seed, []).decimal));
      expect(d).not.toBeNull();
      expect(d!.num).toBeGreaterThan(0);
      expect(d!.num).toBeLessThan(d!.den);
      expect(parseNumber(d!.decimal)).toEqual(rat(d!.num, d!.den));
      const f = analyzeFracToDec(freshParams('frac-to-dec', seed, []));
      expect(f).not.toBeNull();
      expect([2, 4, 8, 16, 32, 64]).toContain(f!.denominator);
      expect(parseNumber(f!.decimal)).toEqual(rat(f!.numerator, f!.denominator));
      for (const id of ['add-ft-in', 'sub-ft-in']) {
        const m = analyzeFeetInches(freshParams(id, seed, []));
        expect(m).not.toBeNull();
        expect(m!.inchesResult).toBeGreaterThanOrEqual(0);
        expect(m!.inchesResult).toBeLessThan(12);
        expect(m!.tenthsResult).toBeGreaterThanOrEqual(0);
        expect(m!.tenthsResult).toBeLessThan(10);
        expect(m!.feetResult * 120 + m!.inchesResult * 10 + m!.tenthsResult).toBe(m!.resultTotalTenths);
        expect(m!.resultTotalTenths).toBe(m!.topTotalTenths + (id === 'add-ft-in' ? 1 : -1) * m!.bottomTotalTenths);
      }
      const p = freshParams('frac-add', seed, []);
      expect(Number(p.a)).toBeGreaterThan(0);
      expect(Number(p.a)).toBeLessThan(Number(p.b));
      expect(Number(p.c)).toBeGreaterThan(0);
      expect(Number(p.c)).toBeLessThan(Number(p.d));
      expect(Number(p.a) * Number(p.d) + Number(p.c) * Number(p.b)).toBeLessThan(Number(p.b) * Number(p.d));
      const dec = analyzeDecAdd(freshParams('dec-add', seed, []));
      expect(dec.P).toBeGreaterThanOrEqual(1);
      expect(dec.P).toBeLessThanOrEqual(2);
      expect(dec.digits.every(n => n >= 0 && n <= 9)).toBe(true);
      const fab = analyzeFrameAxisButtock(freshParams('fab-location', seed, []));
      expect(fab).not.toBeNull();
      expect(fab!.frame).toBeGreaterThanOrEqual(8);
      expect(fab!.frame).toBeLessThanOrEqual(48);
      expect([4, 8, 12]).toContain(fab!.buttockFeet);
    }
  });
});

import { jobPracticeMatches, jobPracticeParams, pendingCalculatorStep, buildProblem } from './mathDoors';
import { MANUFACTURING_DECIMAL, INSTALL_OFFSETS } from './jobDoors';
import { calcInit, calcPress, runMatches } from './basicCalc';

describe('P17 job practice isolation', () => {
  for (const [door, original] of [
    ['dec-to-frac', { decimal: MANUFACTURING_DECIMAL }],
    ['frac-add', INSTALL_OFFSETS],
  ] as const) {
    it(door + ': excludes job and equivalent answer across repeated and resumed seeds', () => {
      const recent: string[] = [];
      for (let seed = 0; seed < 300; seed++) {
        const candidate = jobPracticeParams(door, original, seed, recent);
        expect(jobPracticeMatches(door, original, candidate)).toBe(false);
        expect(MATH_IMPLS[door].key(candidate)).not.toBe(MATH_IMPLS[door].key(original));
        expect(recent).not.toContain(MATH_IMPLS[door].key(candidate));
        const resumed = JSON.parse(JSON.stringify(candidate));
        expect(jobPracticeMatches(door, original, resumed)).toBe(false);
        recent.push(MATH_IMPLS[door].key(candidate));
        if (recent.length > 6) recent.shift();
      }
    });
  }
  it('recognizes equivalent original values', () => {
    expect(jobPracticeMatches('dec-to-frac', { decimal: '0.375' }, { decimal: '0.3750' })).toBe(true);
    expect(jobPracticeMatches('frac-add', INSTALL_OFFSETS, { a: 1, b: 8, c: 3, d: 8 })).toBe(true);
  });
});
describe('P17 independent calculator sequence', () => {
  it('recognizes reference-only drills with no calculator', () => {
    const p = buildProblem('fab-location', freshParams('fab-location', 9, []));
    expect(pendingCalculatorStep(p, p.steps.map(() => false))).toBe(-1);
  });
  for (const door of ['add-ft-in', 'sub-ft-in', 'dec-add', 'dec-to-frac', 'frac-to-dec', 'frac-add']) {
    it(door + ': verifies all calculator steps in order, with actual blank identifiers', () => {
      const p = buildProblem(door, freshParams(door, 91, []));
      const entries = solvedEntries(p);
      const done = p.steps.map(s => !s.calc);
      const expected = p.steps.flatMap((s, i) => s.calc ? [i] : []);
      if (door.endsWith('ft-in')) expect(expected).toHaveLength(3);
      for (const index of expected) {
        expect(pendingCalculatorStep(p, done)).toBe(index);
        const step = p.steps[index], calc = step.calc!;
        const keys = calc.keys(entries);
        const state = keys.reduce((s, k) => calcPress(s, k), calcInit());
        expect(runMatches(state.last, keys, calc.target(entries))).toBe(true);
        expect(step.blanks.some(b => b.kind === 'calc')).toBe(true);
        done[index] = true;
      }
      expect(done.every(Boolean)).toBe(true);
      expect(pendingCalculatorStep(p, done)).toBe(-1);
    });
  }
});
