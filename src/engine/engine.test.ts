import { beforeEach, describe, expect, it } from 'vitest';
import { calcInit, calcPress, runMatches, tokenize, CALC_KEYS } from './basicCalc';
import { rat, ratEqual, ratFromDecimal, rationalToDecimal } from './rational';
import {
  analyzeDecAdd,
  analyzeDecimal,
  analyzeFracToDec,
  analyzeFeetInches,
  buildFeetInches,
  buildFabLocation,
  FAB_LOCATION_TWIN,
  buildDecAdd,
  buildDecToFrac,
  buildFracToDec,
  buildFracAdd,
  FEET_INCHES_ADD_TWIN,
  FEET_INCHES_SUB_TWIN,
  freshParams,
  MATH_IMPLS,
  solvedEntries,
} from './mathDoors';
import { firstMissFreeze, firstMissText, leakValues, numberTokens, revealValue } from './freeze';
import { buildJobProblem, INSTALL_OFFSETS, MANUFACTURING_DECIMAL } from './jobDoors';
import { DOORS, GENERIC_NOTE, getDoor, searchDoors } from './registry';
import { validateRegistry } from './validate';
import { cleanSave, emptySave, exportSave, hasBackup, importSave, loadSave, migrateV1, newDraft, resetSave, restoreBackup, STORE_KEY, writeSave } from './storage';
import type { Entries, ProblemInst } from './types';

function press(keys: string[]) {
  let s = calcInit();
  for (const k of keys) s = calcPress(s, k);
  return s;
}

/** Fill every blank of every step with its answer, then the calculator flag. */
function solveAll(inst: ProblemInst): Entries {
  const e = solvedEntries(inst);
  return e;
}

describe('basic calculator: keys only, left-to-right like a desk calculator', () => {
  it('has exactly the basic keys', () => {
    expect([...CALC_KEYS].sort()).toEqual(['+', '.', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '=', '×', '÷', '−', '⌫'].sort());
  });
  it('5 ÷ 8 = 0.625 exactly', () => {
    const s = press(['5', '÷', '8', '=']);
    expect(s.screen).toBe('0.625');
    expect(ratEqual(s.last!.value, rat(5, 8))).toBe(true);
  });
  it('0.1 + 0.2 = 0.3 with no float drift', () => {
    expect(press(['.', '1', '+', '.', '2', '=']).screen).toBe('0.3');
  });
  it('runs left to right: 2 + 3 × 4 = 20 (no precedence)', () => {
    expect(press(['2', '+', '3', '×', '4', '=']).screen).toBe('20');
  });
  it('backspace, clear, divide by zero', () => {
    expect(press(['1', '2', '⌫', '+', '1', '=']).screen).toBe('2');
    expect(press(['9', 'C']).screen).toBe('0');
    expect(press(['1', '÷', '0', '=']).screen).toBe('Error');
  });
  it('1 ÷ 3 shows a cut screen value but keeps the exact value', () => {
    const s = press(['1', '÷', '3', '=']);
    expect(s.screen).toBe('0.33333333');
    expect(ratEqual(s.last!.value, rat(1, 3))).toBe(true);
  });
  it('run matching compares numbers exactly and needs the right result', () => {
    const run = press(['1', '2', '.', '4', '0', '+', '3', '.', '7', '5', '=']).last;
    expect(tokenize(run!.keys)).toEqual(['12.40', '+', '3.75', '=']);
    expect(runMatches(run, ['1', '2', '.', '4', '+', '3', '.', '7', '5', '='], ratFromDecimal('16.15')!)).toBe(true);
    expect(runMatches(run, ['3', '.', '7', '5', '+', '1', '2', '.', '4', '='], ratFromDecimal('16.15')!)).toBe(false);
    expect(runMatches(press(['8', '÷', '3', '=']).last, ['3', '÷', '8', '='], rat(3, 8))).toBe(false);
  });
  it('rationalToDecimal is exact for terminating values', () => {
    expect(rationalToDecimal(rat(5, 8)).text).toBe('0.625');
    expect(rationalToDecimal(rat(7, 4)).text).toBe('1.75');
  });
});

describe('Decimals to Fractions — Dissect the Decimal (VERIFIED) engine steps', () => {
  it('0.375 -> 1/4 + 1/8 -> 3/8', () => {
    const p = analyzeDecimal('0.375')!;
    expect([p.num, p.den, p.div, p.rt, p.rb]).toEqual([3, 8, 1, 3, 8]);
    expect(p.parts.map((part) => part.fraction)).toEqual(['1/4', '1/8']);
  });
  it('has 7 atomic steps in order and every one passes with correct entries', () => {
    const inst = buildDecToFrac({ decimal: '0.375' });
    expect(inst.steps.map((s) => s.id)).toEqual(['denominator', 'dissect', 'add-pieces', 'reduce-divisor', 'reduced-top', 'reduced-bottom', 'calc']);
    const e = solveAll(inst);
    inst.steps.forEach((s) => expect(s.firstWrong(e)).toBeNull());
  });
  it('freezes the exact broken box', () => {
    const inst = buildDecToFrac({ decimal: '0.375' });
    const e = solveAll(inst);
    expect(inst.steps[0].firstWrong({ ...e, den: '16' })).toBe('den');
    expect(inst.steps[1].firstWrong({ ...e, p1: '' })).toBe('p1');
    expect(inst.steps[1].firstWrong({ ...e, rem1: '0.25' })).toBe('rem1');
    expect(inst.steps[2].firstWrong({ ...e, sumTop: '4' })).toBe('sumTop');
    expect(inst.steps[3].firstWrong({ ...e, div: '2' })).toBe('div');
    expect(inst.steps[6].firstWrong({ ...e, calc: '' })).toBe('calc');
    expect(inst.steps[2].fix(e)).toContain('common bottom 8');
  });
  it('calculator check uses new top ÷ new bottom', () => {
    const inst = buildDecToFrac({ decimal: '0.375' });
    const calc = inst.steps[6].calc!;
    const e = solveAll(inst);
    expect(calc.keys(e)).toEqual(['3', '÷', '8', '=']);
    expect(runMatches(press(['3', '÷', '8', '=']).last, calc.keys(e), calc.target(e))).toBe(true);
  });
  it('200 fresh problems: valid, reducible, never the twin, no repeat in a row', () => {
    let prev = '';
    for (let seed = 1; seed <= 200; seed += 1) {
      const params = freshParams('dec-to-frac', seed * 7919, prev ? [prev] : []);
      const d = String(params.decimal);
      expect(d).not.toBe('0.625');
      expect(d).not.toBe(prev);
      const p = analyzeDecimal(d)!;
      expect(p.rt * p.den).toBe(p.num * p.rb);
      expect(p.parts.length).toBeGreaterThan(0);
      prev = d;
    }
  });
});

describe('Fractions to Decimals — key-decimal multiplication (VERIFIED)', () => {
  it('7/32 uses the 0.03125 key decimal, multiplies 3125 by 7, and restores five places', () => {
    const p = analyzeFracToDec({ numerator: 7, denominator: 32 })!;
    expect([p.keyDecimal, p.digits, p.places, p.product, p.decimal]).toEqual(['0.03125', '03125', 5, 21875, '0.21875']);
    expect(buildFracToDec({ numerator: 7, denominator: 32 }).answer).toBe('0.21875');
  });
  it('has five source-ordered steps and every step checks the correct entries', () => {
    const inst = buildFracToDec({ numerator: 7, denominator: 32 });
    expect(inst.steps.map((s) => s.id)).toEqual(['key-decimal', 'remove-point', 'multiply-numerator', 'restore-point', 'calculator-check']);
    const e = solveAll(inst);
    inst.steps.forEach((s) => expect(s.firstWrong(e)).toBeNull());
    expect(inst.steps[1].firstWrong({ ...e, digits: '312' })).toBe('digits');
    expect(inst.steps[2].firstWrong({ ...e, product: '2187' })).toBe('product');
    expect(inst.steps[3].firstWrong({ ...e, result: '0.2187' })).toBe('result');
  });
  it('calculator division is a separate exact check', () => {
    const inst = buildFracToDec({ numerator: 7, denominator: 32 });
    const e = solveAll(inst);
    const calc = inst.steps[4].calc!;
    expect(calc.keys(e)).toEqual(['7', '÷', '3', '2', '=']);
    expect(runMatches(press(calc.keys(e)).last, calc.keys(e), calc.target(e))).toBe(true);
  });
  it('generated problems use only source-table denominators, stay exact, and avoid the twin/recent item', () => {
    let prev = '';
    for (let seed = 1; seed <= 200; seed += 1) {
      const params = freshParams('frac-to-dec', seed * 7919, prev ? [prev] : []);
      const key = String(params.numerator) + '/' + String(params.denominator);
      expect(key).not.toBe('7/32');
      expect(key).not.toBe(prev);
      expect(analyzeFracToDec(params)).not.toBeNull();
      prev = key;
    }
  });
});

describe('Feet and Inches — Chapter 1, 1d (VERIFIED)', () => {
  it('addition adds tenths, carries 10 tenths to inches, regroups 12 inches to feet', () => {
    const p = analyzeFeetInches(FEET_INCHES_ADD_TWIN)!;
    expect([p.tenthsSum, p.tenthsCarry, p.tenthsResult, p.inchesSum, p.inchesCarry, p.inchesResult, p.feetResult])
      .toEqual([12, 1, 2, 14, 1, 2, 9]);
    const inst = buildFeetInches(FEET_INCHES_ADD_TWIN);
    expect(inst.doorId).toBe('add-ft-in');
    expect(inst.answer).toBe('9 ft 2.2 in');
    const e = solveAll(inst);
    inst.steps.forEach((s) => expect(s.firstWrong(e)).toBeNull());
  });
  it('subtraction keeps the 10-tenths borrow separate from the 12-inch foot borrow', () => {
    const p = analyzeFeetInches(FEET_INCHES_SUB_TWIN)!;
    expect([p.tenthsBorrow, p.tenthsResult, p.inchesBorrow, p.inchesResult, p.feetResult])
      .toEqual([1, 5, 1, 6, 3]);
    const inst = buildFeetInches(FEET_INCHES_SUB_TWIN);
    expect(inst.doorId).toBe('sub-ft-in');
    expect(inst.answer).toBe('3 ft 6.5 in');
    const e = solveAll(inst);
    inst.steps.forEach((s) => expect(s.firstWrong(e)).toBeNull());
  });
  it('calculator checks convert each measure separately, then combine total inches', () => {
    const add = buildFeetInches(FEET_INCHES_ADD_TWIN);
    const addEntries = solveAll(add);
    expect(add.steps[5].calc!.keys(addEntries)).toEqual(['6', '×', '1', '2', '+', '7', '.', '4', '=']);
    expect(runMatches(press(add.steps[5].calc!.keys(addEntries)).last, add.steps[5].calc!.keys(addEntries), add.steps[5].calc!.target(addEntries))).toBe(true);
    const sub = buildFeetInches(FEET_INCHES_SUB_TWIN);
    const subEntries = solveAll(sub);
    const finalCalc = sub.steps[sub.steps.length - 1].calc!;
    expect(finalCalc.keys(subEntries)).toEqual(['7', '4', '.', '3', '−', '3', '1', '.', '8', '=']);
    expect(runMatches(press(finalCalc.keys(subEntries)).last, finalCalc.keys(subEntries), finalCalc.target(subEntries))).toBe(true);
  });
  it('generated addition and subtraction remain valid, seeded, fresh, and operation-specific', () => {
    let previousAdd = '';
    let previousSub = '';
    for (let seed = 1; seed <= 150; seed += 1) {
      const add = freshParams('add-ft-in', seed * 104729, previousAdd ? [previousAdd] : []);
      const sub = freshParams('sub-ft-in', seed * 7919, previousSub ? [previousSub] : []);
      expect(String(add.operation)).toBe('+');
      expect(String(sub.operation)).toBe('-');
      expect(analyzeFeetInches(add)).not.toBeNull();
      expect(analyzeFeetInches(sub)).not.toBeNull();
      expect(feetKey(add)).not.toBe(feetKey(FEET_INCHES_ADD_TWIN));
      expect(feetKey(sub)).not.toBe(feetKey(FEET_INCHES_SUB_TWIN));
      expect(feetKey(add)).not.toBe(previousAdd);
      expect(feetKey(sub)).not.toBe(previousSub);
      previousAdd = feetKey(add);
      previousSub = feetKey(sub);
    }
  });
});

function feetKey(p: Record<string, string | number>): string {
  return [p.operation, p.topFeet, p.topInches, p.topTenths, p.bottomFeet, p.bottomInches, p.bottomTenths].join('|');
}

describe('Adding Fractions (UNVERIFIED generic practice) engine steps', () => {
  it('twin 1/6 + 1/3 = 1/2 through all 9 steps', () => {
    const inst = buildFracAdd(MATH_IMPLS['frac-add'].twin);
    expect(inst.steps.length).toBe(9);
    const e = solveAll(inst);
    expect(e.L).toBe('6');
    expect([e.ra, e.rc, e.S, e.g, e.rt, e.rb]).toEqual(['1', '2', '3', '3', '1', '2']);
    inst.steps.slice(0, 8).forEach((s) => expect(s.firstWrong(e)).toBeNull());
    expect(inst.answer).toBe('1/2');
  });
  it('accepts any common bottom, and later steps follow the bottom he chose', () => {
    const inst = buildFracAdd({ a: 1, b: 6, c: 1, d: 3 });
    const e: Entries = { L: '18' };
    expect(inst.steps[0].firstWrong(e)).toBeNull();
    expect(inst.steps[0].firstWrong({ L: '9' })).toBe('L');
    expect(inst.steps[0].firstWrong({ L: '9' + '' })).toBe('L');
    expect(inst.steps[1].firstWrong({ ...e, ra: '3' })).toBeNull();
    expect(inst.steps[2].firstWrong({ ...e, rc: '6' })).toBeNull();
    expect(inst.steps[3].firstWrong({ ...e, S: '9' })).toBeNull();
    expect(inst.steps[4].firstWrong({ ...e, g: '9' })).toBeNull();
    expect(inst.steps[6].firstWrong({ ...e, rt: '1', g: '9', S: '9' })).toBeNull();
    expect(inst.steps[7].firstWrong({ ...e, rb: '2', g: '9', S: '9' })).toBeNull();
  });
  it('adding the bottoms is caught at the exact step', () => {
    const inst = buildFracAdd({ a: 1, b: 4, c: 5, d: 12 });
    expect(inst.steps[0].firstWrong({ L: '16' })).toBe('L');
  });
  it('300 fresh problems: proper, reducible, exact answer by integers', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const p = freshParams('frac-add', seed * 104729, []);
      const inst = buildFracAdd(p);
      const e = solveAll(inst);
      const top = Number(e.rt);
      const bot = Number(e.rb);
      const a = Number(p.a), b = Number(p.b), c = Number(p.c), d = Number(p.d);
      expect(top * b * d).toBe(bot * (a * d + c * b));
      expect(top).toBeLessThan(bot);
      expect(Number(e.g)).toBeGreaterThan(1);
      expect(`${p.a}/${p.b}+${p.c}/${p.d}`).not.toBe('1/6+1/3');
    }
  });
});

describe('Adding Decimals (VERIFIED method direction) engine steps', () => {
  it('twin 4.75 + 2.6: line up, fill zero, columns right to left with separate carries, drop point, reverse-check', () => {
    const inst = buildDecAdd({ x: '4.75', y: '2.6' });
    expect(inst.steps.map((s) => s.id)).toEqual(['lineup', 'pad', 'add-0', 'carry-0', 'add-1', 'carry-1', 'add-2', 'carry-2', 'point', 'calc']);
    const e = solveAll(inst);
    expect([e.x2, e.x1, e.x0, e.y2, e.y1, e.y0]).toEqual(['4', '7', '5', '2', '6', '0']);
    expect([e.d0, e.c0, e.d1, e.c1, e.d2, e.c2, e.pt]).toEqual(['5', '', '3', '1', '7', '', '2']);
    inst.steps.slice(0, -1).forEach((s) => expect(s.firstWrong(e)).toBeNull());
  });
  it('line-up is checked: right-edge alignment freezes the line-up step', () => {
    const inst = buildDecAdd({ x: '4.75', y: '2.6' });
    const lineup = inst.steps[0];
    // 2.6 written right-aligned under 4.75: 2 in tenths, 6 in hundredths.
    expect(lineup.firstWrong({ x2: '4', x1: '7', x0: '5', y2: '', y1: '2', y0: '6' })).toBe('y2');
    expect(lineup.firstWrong({ x2: '4', x1: '7', x0: '5', y2: '2', y1: '6', y0: '' })).toBeNull();
  });
  it('fill zeros is its own step on the empty decimal place', () => {
    const inst = buildDecAdd({ x: '4.75', y: '2.6' });
    const pad = inst.steps[1];
    expect(pad.blanks.map((b) => b.id)).toEqual(['y0']);
    expect(pad.firstWrong({ y0: '' })).toBe('y0');
    expect(pad.firstWrong({ y0: '0' })).toBeNull();
    expect(buildDecAdd({ x: '1.25', y: '3.41' }).steps.some((s) => s.id === 'pad')).toBe(false);
  });
  it('the point is dropped straight down: only the point column passes', () => {
    const inst = buildDecAdd({ x: '4.75', y: '2.6' });
    const point = inst.steps.find((s) => s.id === 'point')!;
    expect(point.firstWrong({ pt: '2' })).toBeNull();
    expect(point.firstWrong({ pt: '3' })).toBe('pt');
    expect(point.firstWrong({ pt: '1' })).toBe('pt');
    expect(point.firstWrong({})).toBe('pt');
  });
  it('a missed carry freezes the carry step, a stray carry too', () => {
    const inst = buildDecAdd({ x: '4.75', y: '2.6' });
    const carry1 = inst.steps.find((s) => s.id === 'carry-1')!;
    expect(carry1.firstWrong({ c1: '' })).toBe('c1');
    const carry0 = inst.steps.find((s) => s.id === 'carry-0')!;
    expect(carry0.firstWrong({ c0: '1' })).toBe('c0');
    expect(carry0.firstWrong({ c0: '0' })).toBeNull();
  });
  it('reverse-check is answer − second number = first number', () => {
    const inst = buildDecAdd({ x: '4.75', y: '2.6' });
    const calc = inst.steps[inst.steps.length - 1];
    const e = solveAll(inst);
    expect(calc.calc!.keys(e)).toEqual(['7', '.', '3', '5', '−', '2', '.', '6', '=']);
    expect(runMatches(press(['7', '.', '3', '5', '−', '2', '.', '6', '=']).last, calc.calc!.keys(e), calc.calc!.target(e))).toBe(true);
    expect(runMatches(press(['4', '.', '7', '5', '+', '2', '.', '6', '=']).last, calc.calc!.keys(e), calc.calc!.target(e))).toBe(false);
  });
  it('300 fresh problems: column digits and final carry rebuild the exact sum', () => {
    for (let seed = 1; seed <= 300; seed += 1) {
      const p = freshParams('dec-add', seed * 7907, []);
      const A = analyzeDecAdd(p);
      const front = A.carries[A.carries.length - 1] ? '1' : '';
      const digits = front + [...A.digits].reverse().join('');
      const text = `${digits.slice(0, digits.length - A.P)}.${digits.slice(digits.length - A.P)}`;
      expect(ratEqual(ratFromDecimal(text)!, A.sum)).toBe(true);
      const inst = buildDecAdd(p);
      const e = solveAll(inst);
      inst.steps.slice(0, -1).forEach((s) => expect(s.firstWrong(e)).toBeNull());
      const calc = inst.steps[inst.steps.length - 1].calc!;
      expect(ratEqual(calc.target(e), ratFromDecimal(String(p.x))!)).toBe(true);
    }
  });
  it('focus on the weak carry step brings back problems with a carry', () => {
    for (let seed = 1; seed <= 50; seed += 1) {
      const A = analyzeDecAdd(freshParams('dec-add', seed * 31, [], 'dec-add.carry'));
      expect(A.carries.some((c) => c === 1)).toBe(true);
    }
  });
});

describe('Time-Freeze: first miss never gives the answer', () => {
  const wrongFor = (bl: { kind: string; id: string }, ans: string): string => {
    if (bl.kind === 'mark') return '';
    if (bl.kind === 'col') return '1';
    if (bl.kind === 'calc') return '';
    if (ans === '') return '7';
    return ans === '9' ? '8' : String(Number(ans) + 1 || 9);
  };
  it('for every box of 40 fresh problems per door: freeze text has no current-step answer value; examples use different numbers', () => {
    let checked = 0;
    for (const id of Object.keys(MATH_IMPLS)) {
      const door = getDoor(id)!;
      for (let seed = 1; seed <= 40; seed += 1) {
        const inst = MATH_IMPLS[id].build(freshParams(id, seed * 104729, []));
        const good = solvedEntries(inst);
        inst.steps.forEach((step, si) => {
          step.blanks.forEach((bl) => {
            const before = solvedEntries(inst, si);
            const ans = bl.answer(before);
            const e = { ...before, [bl.id]: wrongFor(bl, ans) };
            const f = firstMissFreeze(door, inst, si, bl.id, e);
            const text = firstMissText(f);
            const ruleTokens = new Set(numberTokens(f.method));
            const banned = leakValues(step, bl.id, before).filter((v) => !ruleTokens.has(v));
            const toks = numberTokens(text);
            for (const v of banned) expect(toks, `${id} ${inst.prompt} ${step.id}/${bl.id} leaked ${v}: ${text}`).not.toContain(v);
            // never the current problem's own worked line or fix line
            expect(text).not.toContain(step.fix(good));
            expect(text).not.toContain(step.show(good));
            expect(f.examples.length, `${id} ${step.id} has an example`).toBeGreaterThan(0);
            f.examples.forEach((x) => expect(x.prompt).not.toBe(inst.prompt));
            checked += 1;
          });
        });
      }
    }
    expect(checked).toBeGreaterThan(500);
  });
  it('the value box answer itself is never in the first-miss text (decimal conversion boxes, explicit)', () => {
    const inst = buildDecToFrac({ decimal: '0.375' });
    const door = getDoor('dec-to-frac')!;
    for (const [si, bid, ans, wrong] of [[0, 'den', '8', '9'], [2, 'sumTop', '3', '4'], [4, 'rt', '3', '4'], [5, 'rb', '8', '9']] as const) {
      const e = { ...solvedEntries(inst, si), [bid]: wrong };
      const text = firstMissText(firstMissFreeze(door, inst, si, bid, e));
      expect(numberTokens(text)).not.toContain(ans);
    }
  });
  it('carry: example shows both outcomes and never this column total', () => {
    const inst = buildDecAdd({ x: '4.75', y: '2.6' });
    const si = inst.steps.findIndex((s) => s.id === 'carry-1');
    const f = firstMissFreeze(getDoor('dec-add')!, inst, si, 'c1', { ...solvedEntries(inst, si), c1: '' });
    expect(f.examples).toHaveLength(2);
    f.examples.forEach((x) => expect(numberTokens(x.text)).not.toContain('13'));
  });
  it('second miss on the same box reveals the value', () => {
    const inst = buildDecToFrac({ decimal: '0.375' });
    expect(revealValue(inst.steps[3], 'div', {})).toBe('1');
    expect(inst.steps[3].fix({})).toContain('1');
  });
});

describe('no answer leakage in blank labels', () => {
  it('blank labels are neutral words with no digits', () => {
    for (const id of Object.keys(MATH_IMPLS)) {
      for (let seed = 1; seed <= 20; seed += 1) {
        const inst = MATH_IMPLS[id].build(freshParams(id, seed, []));
        inst.steps.forEach((s) => s.blanks.forEach((b) => expect(b.label).not.toMatch(/\d/)));
      }
    }
  });
});

describe('registry validation', () => {
  it('every door and step has every required field', () => {
    expect(validateRegistry(DOORS)).toEqual([]);
  });
  it('UNVERIFIED => unscored; only source-verified math lessons are exposed as VERIFIED and scored', () => {
    for (const d of DOORS) if (d.source_status === 'UNVERIFIED') expect(d.scored).toBe(false);
    expect(DOORS.filter((d) => d.scored).map((d) => d.id)).toEqual(['dec-to-frac', 'frac-to-dec', 'dec-add', 'add-ft-in', 'sub-ft-in', 'fab-location']);
    expect(DOORS.filter((d) => d.source_status === 'VERIFIED').map((d) => d.id)).toEqual(['dec-to-frac', 'frac-to-dec', 'dec-add', 'add-ft-in', 'sub-ft-in', 'fab-location']);
    const lockedDecimal = getDoor('dec-to-frac')!;
    expect(lockedDecimal.engine).toBe('math');
    expect(lockedDecimal.scored).toBe(true);
    expect(lockedDecimal.steps.map((step) => step.id)).toEqual(['denominator', 'dissect', 'add-pieces', 'reduce-divisor', 'reduced-top', 'reduced-bottom', 'calc']);
    expect(lockedDecimal.source).toContain('pp. 60–61');
  });
  it('Adding Fractions stays playable generic practice, UNVERIFIED, labelled', () => {
    const d = getDoor('frac-add')!;
    expect(d.engine).toBe('math');
    expect(d.status_note).toBe(GENERIC_NOTE);
    expect(d.scored).toBe(false);
  });
  it('source page ranges appear only on source-traced doors', () => {
    expect(getDoor('dec-add')!.source).toMatch(/verified by Scout/i);
    expect(getDoor('dec-to-frac')!.source).toMatch(/pp\. 60–61/);
    expect(getDoor('frac-to-dec')!.source).toMatch(/pp\. 55–59/);
    expect(getDoor('add-ft-in')!.source).toMatch(/pp\. 50–51/);
    expect(getDoor('sub-ft-in')!.source).toMatch(/p\. 52/);
  });
  it('catches a broken entry', () => {
    const bad = { ...getDoor('frac-add')!, scored: true };
    expect(validateRegistry([bad]).join(' ')).toMatch(/UNVERIFIED but scored/);
    const noWhy = { ...getDoor('dec-to-frac')!, steps: [{ ...getDoor('dec-to-frac')!.steps[0], why: '' }] };
    expect(validateRegistry([noWhy]).join(' ')).toMatch(/missing why/);
  });
  it('installation is gated behind manufacturing', () => {
    const inst = getDoor('installation')!;
    expect(inst.install_gate).toBe(true);
    expect(inst.prerequisite).toBe('manufacturing');
  });
});

describe('own-words search', () => {
  const first = (q: string) => searchDoors(q)[0]?.id;
  it('reaches the right door first', () => {
    expect(first('decimals into fractions')).toBe('dec-to-frac');
    expect(first('fractions into decimals')).toBe('frac-to-dec');
    expect(first('adding feet and inches')).toBe('add-ft-in');
    expect(first('subtracting feet and inches')).toBe('sub-ft-in');
    expect(first('frame axis buttock')).toBe('fab-location');
    expect(first('adding fractions')).toBe('frac-add');
    expect(first('adding decimals')).toBe('dec-add');
    expect(first('spots and dots')).toBe('spots-dots');
    expect(first('manufacturing')).toBe('manufacturing');
    expect(first('installation')).toBe('installation');
    expect(searchDoors('zzzz')).toEqual([]);
  });
});

describe('FAB reference recognition — source-verified coordinate subset', () => {
  it('builds the four-reference location decoder with one question at a time', () => {
    const twin = buildFabLocation(FAB_LOCATION_TWIN);
    expect(twin.doorId).toBe('fab-location');
    expect(twin.steps.map((step) => step.id)).toEqual([
      'view-direction', 'frame', 'axis', 'buttock', 'existing-structure', 'existing-unit', 'classroom-order', 'book-four-references', 'verify',
    ]);
    expect(twin.prompt).toContain('FR 42');
    expect(twin.prompt).toContain('3 ft AMA');
    expect(twin.prompt).toContain('8 ft PORT CL');
    expect(twin.prompt).toContain('2 ft from existing structure');
    expect(twin.steps.map((step) => step.tpl)).toEqual(twin.steps.map((step) => step.id));

    const params = freshParams('fab-location', 88421, [MATH_IMPLS['fab-location'].key(FAB_LOCATION_TWIN)]);
    expect(['LOOKING FORWARD', 'LOOKING AFT']).toContain(params.view);
    expect(Number.isInteger(Number(params.frame))).toBe(true);
    expect(Number.isInteger(Number(params.axisFeet))).toBe(true);
    expect(['AMA', 'BMA']).toContain(params.axisSide);
    expect([4, 8, 12]).toContain(Number(params.buttockFeet));
    expect(['PORT', 'STARBOARD']).toContain(params.buttockSide);
    expect(['ft', 'in']).toContain(params.existingUnit);
    expect(Number.isInteger(Number(params.existingValue))).toBe(true);
    expect(MATH_IMPLS['fab-location'].key(params)).not.toBe(MATH_IMPLS['fab-location'].key(FAB_LOCATION_TWIN));

    const drill = buildFabLocation(params);
    expect(drill.steps).toHaveLength(9);
    expect(drill.steps.flatMap((step) => step.blanks).every((blank) => blank.kind !== 'choice')).toBe(true);
    expect(drill.steps[0].blanks.map((blank) => blank.id)).toEqual(['viewForward', 'viewAft']);
    expect(drill.steps[2].blanks.map((blank) => blank.kind)).toEqual(['num', 'mark', 'mark']);
    expect(drill.steps[3].blanks.map((blank) => blank.kind)).toEqual(['num', 'mark', 'mark']);
    expect(drill.steps[5].blanks.map((blank) => blank.kind)).toEqual(['mark', 'mark']);
    expect(drill.steps[6].blanks.map((blank) => blank.id)).toEqual(['orderFrame', 'orderAxis', 'orderButtock']);
    const solved = solvedEntries(drill);
    drill.steps.forEach((step) => expect(step.firstWrong(solved)).toBeNull());

    const twinSolved = solvedEntries(twin);
    expect(twin.steps[1].firstWrong({ ...twinSolved, frame: '999' })).toBe('frame');
    expect(twin.steps[2].firstWrong({ ...twinSolved, axisAma: '', axisBma: '1' })).toBe('axisAma');
    expect(twin.steps[3].firstWrong({ ...twinSolved, buttockPort: '', buttockStarboard: '1' })).toBe('buttockPort');
    expect(twin.steps[5].firstWrong({ ...twinSolved, existingFt: '', existingIn: '1' })).toBe('existingFt');
    expect(twin.steps[6].firstWrong({ ...twinSolved, orderAxis: '' })).toBe('orderAxis');
    expect(getDoor('fab-location')?.scene_mode).toBe('ship-reference');
  });

  it('generates only valid Buttock intervals and preserves the printed existing-structure unit', () => {
    for (let seed = 1; seed <= 120; seed += 1) {
      const params = freshParams('fab-location', seed * 7919, []);
      expect([4, 8, 12]).toContain(Number(params.buttockFeet));
      expect(['ft', 'in']).toContain(params.existingUnit);
      if (params.existingUnit === 'ft') expect(Number(params.existingValue)).toBeGreaterThanOrEqual(1);
      if (params.existingUnit === 'in') expect(Number(params.existingValue)).toBeGreaterThanOrEqual(6);
      const inst = buildFabLocation(params);
      expect(inst.answer).toContain(String(params.existingUnit));
      expect(inst.steps.every((step) => step.firstWrong(solvedEntries(inst)) === null)).toBe(true);
    }
  });
});
describe('job doors use the same step contract', () => {
  it('every job and placeholder door builds', () => {
    for (const d of DOORS) if (d.engine === 'job' || d.engine === 'placeholder') expect(buildJobProblem(d.id).steps.length).toBe(d.steps.length);
  });
  it('held Safety/PPE and Tools/Torch doors are not in the public registry', () => {
    expect(getDoor('safety')).toBeNull();
    expect(getDoor('tools')).toBeNull();
  });
  it('manufacturing math step matches the Decimals to Fractions result', () => {
    const job = buildJobProblem('manufacturing');
    const step = job.steps[1];
    expect(step.needsMath?.door).toBe('dec-to-frac');
    const math = buildDecToFrac({ decimal: MANUFACTURING_DECIMAL });
    expect(math.answer).toBe('3/8');
    expect(step.firstWrong({ top: '3', bot: '8' })).toBeNull();
    expect(step.firstWrong({ top: '375', bot: '1000' })).toBe('top');
  });
  it('installation math step matches the Adding Fractions result', () => {
    const job = buildJobProblem('installation');
    const step = job.steps[1];
    expect(step.needsMath?.door).toBe('frac-add');
    expect(buildFracAdd(INSTALL_OFFSETS).answer).toBe('1/2');
    expect(step.firstWrong({ top: '1', bot: '2' })).toBeNull();
    expect(step.firstWrong({ top: '4', bot: '8' })).toBe('top');
  });
});

describe('saved data schema v2', () => {
  beforeEach(() => {
    const store: Record<string, string> = {};
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      getItem: (k: string) => (k in store ? store[k] : null),
      setItem: (k: string, v: string) => {
        store[k] = String(v);
      },
      removeItem: (k: string) => {
        delete store[k];
      },
      clear: () => Object.keys(store).forEach((k) => delete store[k]),
      key: () => null,
      length: 0,
    } as Storage;
  });

  it('migrates a Slice 1 solo draft and ledger safely', () => {
    const v1 = JSON.stringify({
      topicId: 'dec-to-frac',
      stage: 'solo',
      step: 2,
      solo: { decimal: '0.25', seed: 5, boxes: { num: '25', den: '100', div: '', crossNum: false, crossDen: false, redNum: '', redDen: '' }, done: [true, true, false, false], step: 2 },
    });
    const m = migrateV1(v1, JSON.stringify({ weak: { '2': 3, '9': 1 }, cleanStreak: 0 }))!;
    expect(m.last).toBe('dec-to-frac');
    expect(m.doors['dec-to-frac'].stage).toBe('solo');
    expect(m.doors['dec-to-frac'].solo?.entries.num).toBe('25'); // Legacy v1 fields are preserved for migration compatibility.
    expect(m.doors['dec-to-frac'].solo?.done.slice(0, 3)).toEqual([true, true, false]);
    expect(m.ledger).toEqual({ 'dec-to-frac.denominator': 3 });
  });
  it('migration survives garbage', () => {
    expect(migrateV1('{not json', 'also bad')).not.toBeNull();
    expect(migrateV1(null, null)).toBeNull();
  });
  it('loadSave migrates v1 keys once into v2', () => {
    localStorage.setItem('sf-paper-progress-v1', JSON.stringify({ topicId: 'frac-add', stage: 'twin', step: 0 }));
    const s = loadSave();
    expect(s.last).toBe('frac-add');
    expect(localStorage.getItem(STORE_KEY)).not.toBeNull();
  });
  it('rejects unknown versions and bad drafts', () => {
    expect(cleanSave({ schemaVersion: 3 })).toBeNull();
    const s = cleanSave({ ...emptySave(), doors: { 'dec-to-frac': { stage: 'solo', solo: { params: { decimal: '<script>' }, done: [] } } } })!;
    expect(s.doors['dec-to-frac'].solo).toBeNull();
  });
  it('preserves only recognized error kinds in a frozen draft', () => {
    const good = newDraft({ decimal: '0.375' }, 7);
    good.frozen = { step: 0, blank: 'num', kind: 'arithmetic' };
    const saved = cleanSave({
      ...emptySave(),
      doors: { 'dec-to-frac': { stage: 'guided', twinStep: 0, guided: good, solo: null, recent: [], seed: 1 } },
    })!;
    expect(saved.doors['dec-to-frac'].guided?.frozen?.kind).toBe('arithmetic');

    const invalid = { ...good, frozen: { step: 0, blank: 'num', kind: 'made-up' } };
    const sanitized = cleanSave({
      ...emptySave(),
      doors: { 'dec-to-frac': { stage: 'guided', twinStep: 0, guided: invalid, solo: null, recent: [], seed: 1 } },
    })!;
    expect(sanitized.doors['dec-to-frac'].guided?.frozen).toEqual({ step: 0, blank: 'num' });
  });
  it('exports a SHA-256 envelope, imports safely, and restores the previous record', async () => {
    const current = emptySave();
    current.last = 'frac-add';
    current.ledger['frac-add.denominator'] = 4;
    writeSave(current);

    const imported = emptySave();
    imported.last = 'dec-add';
    imported.ledger['dec-add.carry'] = 2;
    imported.jobs.manufacturing = { ...newDraft({}, 4), done: [true, true, false, false], step: 2, entries: { top: '3', bot: '8' } };

    const text = await exportSave(imported, new Date('2026-12-29T12:00:00.000Z'));
    const envelope = JSON.parse(text);
    expect(Object.keys(envelope).sort()).toEqual(['data', 'exported_at', 'schemaVersion', 'sha256']);
    expect(envelope.schemaVersion).toBe(2);
    expect(envelope.exported_at).toBe('2026-12-29T12:00:00.000Z');
    expect(envelope.sha256).toMatch(/^[a-f0-9]{64}$/);

    const result = await importSave(text);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.legacy).toBe(false);
    expect(loadSave()).toEqual(imported);
    expect(hasBackup()).toBe(true);
    expect(localStorage.getItem('sf-trainer-v2-backup')).toBeNull();
    expect(JSON.parse(localStorage.getItem(STORE_KEY)!).__backup).toBe(JSON.stringify(current));

    const tampered = JSON.parse(text);
    tampered.data.last = 'tampered';
    const refused = await importSave(JSON.stringify(tampered));
    expect(refused.ok).toBe(false);
    expect(loadSave()).toEqual(imported);

    const restored = restoreBackup();
    expect(restored.ok).toBe(true);
    expect(loadSave()).toEqual(current);
    expect(hasBackup()).toBe(true);
  });

  it('accepts a sanitized legacy schema-v2 export without a checksum and labels it legacy', async () => {
    const legacyData = emptySave();
    legacyData.last = 'dec-add';
    const legacy = { app: 'shipfitter-trainer', schemaVersion: 2, exported_at: '2026-12-29T12:00:00.000Z', data: legacyData };
    const result = await importSave(JSON.stringify(legacy));
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.legacy).toBe(true);
    expect(loadSave()).toEqual(legacyData);
  });

  it('reset keeps the previous record as an in-key backup that can be restored', () => {
    const d = emptySave();
    d.last = 'dec-add';
    writeSave(d);
    expect(resetSave().last).toBeNull();
    expect(loadSave().last).toBeNull();
    expect(hasBackup()).toBe(true);
    const restored = restoreBackup();
    expect(restored.ok).toBe(true);
    expect(loadSave().last).toBe('dec-add');
  });
});

describe('J0039J three-side extent sample stays honest about the reference conflict', () => {
  it('shows three highlighted runs and a dark fourth edge without resolving J/E versus K/F', () => {
    const door = getDoor('j0039-test');
    expect(door).not.toBeNull();
    expect(door!.source_status).toBe('UNVERIFIED');
    expect(door!.scored).toBe(false);
    expect(door!.steps.map((step) => step.id)).toEqual([
      'j0039-run-1',
      'j0039-run-2',
      'j0039-run-3',
      'j0039-flat-edge',
    ]);
    const lesson = buildJobProblem('j0039-test');
    expect(lesson.steps).toHaveLength(4);
    expect(lesson.steps.every((step) => step.blanks[0].kind === 'mark')).toBe(true);
    expect(door!.source).toContain('classroom · Will-provided clarification');
    expect(door!.source).toContain('blueprint · Sheet 19 + JSI J0039 pair · status: unverified');
    expect(door!.steps.map((step) => step.instruction).join(' ')).not.toMatch(/J\/E is correct|K\/F is correct/i);
    expect(searchDoors('J0039').some((match) => match.id === 'j0039-test')).toBe(true);
  });
});
