import { describe, expect, it } from 'vitest';
import {
  classifyMistake,
  diagnoseMistake,
  evaluateNumericExpression,
  evaluateShopExpression,
  evaluateShopValue,
  formatFrom32nds,
  formatInchesFrom32nds,
  parseTo32nds,
  type MistakeContext,
} from './shopMath';

describe('parseTo32nds', () => {
  it('parses feet, inches and fractions', () => {
    expect(parseTo32nds(`14' 6 3/8"`)).toBe(5580);
    expect(parseTo32nds(`14' 6-3/8"`)).toBe(5580);
    expect(parseTo32nds(`14' 6"`)).toBe(5568);
    expect(parseTo32nds(`14'`)).toBe(5376);
    expect(parseTo32nds(`4' 0"`)).toBe(1536);
    expect(parseTo32nds(`3' 10 1/2"`)).toBe(1488);
    expect(parseTo32nds(`14'6 3/8"`)).toBe(5580);
  });

  it('parses inches, fractions and decimals', () => {
    expect(parseTo32nds('15/32"')).toBe(15);
    expect(parseTo32nds('15/32')).toBe(15);
    expect(parseTo32nds('5/16"')).toBe(10);
    expect(parseTo32nds('6 3/8"')).toBe(204);
    expect(parseTo32nds('46 1/2"')).toBe(1488);
    expect(parseTo32nds('14"')).toBe(448);
    expect(parseTo32nds('14')).toBe(448);
    expect(parseTo32nds('6.375"')).toBe(204);
    expect(parseTo32nds("14.5'")).toBe(5568);
    expect(parseTo32nds('46.5 in')).toBe(1488);
    expect(parseTo32nds('2 ft 3 inches')).toBe(864);
  });

  it('accepts unicode marks and negative values', () => {
    expect(parseTo32nds('14\u2032 6 3/8\u2033')).toBe(5580);
    expect(parseTo32nds('14\u2019 6 3/8\u201D')).toBe(5580);
    expect(parseTo32nds(`-0' 6 3/8"`)).toBe(-204);
    expect(parseTo32nds('-6 3/8"')).toBe(-204);
  });

  it('rejects invalid text', () => {
    expect(parseTo32nds('')).toBeNull();
    expect(parseTo32nds('abc')).toBeNull();
    expect(parseTo32nds('3/0"')).toBeNull();
    expect(parseTo32nds(`14' - 6"`)).toBeNull();
    expect(parseTo32nds(`14' 6 3/8 9"`)).toBeNull();
    expect(parseTo32nds('1/2/3')).toBeNull();
  });
});

describe('formatFrom32nds', () => {
  it('reduces fractions and keeps shop notation', () => {
    expect(formatFrom32nds(5580)).toBe(`14' 6 3/8"`);
    expect(formatFrom32nds(15)).toBe(`15/32"`);
    expect(formatFrom32nds(10)).toBe(`5/16"`);
    expect(formatFrom32nds(1536)).toBe(`4' 0"`);
    expect(formatFrom32nds(204)).toBe(`6 3/8"`);
    expect(formatFrom32nds(0)).toBe(`0"`);
    expect(formatFrom32nds(1488)).toBe(`3' 10 1/2"`);
    expect(formatFrom32nds(8928)).toBe(`23' 3"`);
    expect(formatFrom32nds(7680)).toBe(`20' 0"`);
    expect(formatFrom32nds(10752)).toBe(`28' 0"`);
    expect(formatFrom32nds(-204)).toBe(`-6 3/8"`);
    expect(formatFrom32nds(-5580)).toBe(`-14' 6 3/8"`);
  });

  it('formats inches only for tape labels', () => {
    expect(formatInchesFrom32nds(1488)).toBe(`46 1/2"`);
    expect(formatInchesFrom32nds(15)).toBe(`15/32"`);
    expect(formatInchesFrom32nds(1536)).toBe(`48"`);
  });

  it('round-trips through parseTo32nds', () => {
    const samples = [0, 1, 7, 15, 16, 204, 246, 1488, 1536, 5580, 7680, 8928, 10752];
    for (const units of samples) {
      expect(parseTo32nds(formatFrom32nds(units))).toBe(units);
    }
  });
});

describe('evaluateShopExpression', () => {
  it('evaluates multi-term shop expressions with precedence', () => {
    expect(evaluateShopExpression(`14' 6" + (5 - 1) * 24"`)).toBe(8640);
    expect(evaluateShopExpression(`6 × 3' 10 1/2"`)).toBe(8928);
    expect(evaluateShopExpression(`7 × 4' 0"`)).toBe(10752);
    expect(evaluateShopExpression(`(14' 6" + 10") / 2`)).toBe(2944); // 92" = 7' 8"
    expect(evaluateShopExpression(`4' - 6"`)).toBe(1344);
    expect(evaluateShopExpression(`46 1/2"`)).toBe(1488);
    expect(evaluateShopExpression(`14' 6 3/8" - 3' 0"`)).toBe(4428);
    expect(evaluateShopExpression(`2' + 3" + 1/8"`)).toBe(868);
    expect(evaluateShopExpression(`6 * 3' 10-1/2"`)).toBe(8928);
  });

  it('treats pure-number expressions as inches', () => {
    expect(evaluateShopExpression('2 + 3')).toBe(160);
    expect(evaluateShopExpression('5 × 6')).toBe(960);
    expect(evaluateShopExpression('6 / 2')).toBe(96);
    expect(evaluateShopExpression('15/32')).toBe(15);
  });

  it('rejects dimension errors and bad syntax', () => {
    expect(evaluateShopExpression(`2' + 3`)).toBeNull();
    expect(evaluateShopExpression(`24" / 6"`)).toBeNull();
    expect(evaluateShopExpression(`24" / 0`)).toBeNull();
    expect(evaluateShopExpression(`2' * 2'`)).toBeNull();
    expect(evaluateShopExpression(`14' +`)).toBeNull();
    expect(evaluateShopExpression('(2 + 3')).toBeNull();
    expect(evaluateShopExpression('2 ** 3')).toBeNull();
    expect(evaluateShopExpression('')).toBeNull();
    expect(evaluateShopExpression('hello')).toBeNull();
  });

  it('evaluates raw values with kinds', () => {
    expect(evaluateShopValue(`24" / 6"`)).toEqual({ kind: 'scalar', value: 4 });
    expect(evaluateShopValue(`6 × 4' 0"`)).toEqual({ kind: 'length', units: 9216 });
    expect(evaluateShopValue('(5 - 1)')).toEqual({ kind: 'scalar', value: 4 });
  });
});

describe('evaluateNumericExpression', () => {
  it('handles decimals, angles and operators', () => {
    expect(evaluateNumericExpression('45 × 2')).toBe(90);
    expect(evaluateNumericExpression('(180 - 90) / 2')).toBe(45);
    expect(evaluateNumericExpression('45°')).toBe(45);
    expect(evaluateNumericExpression('174.0')).toBe(174);
    expect(evaluateNumericExpression(`12" + 6"`)).toBe(18);
    expect(evaluateNumericExpression('-3 + 10')).toBe(7);
  });

  it('rejects bad input', () => {
    expect(evaluateNumericExpression('')).toBeNull();
    expect(evaluateNumericExpression('4 ×')).toBeNull();
    expect(evaluateNumericExpression('abc')).toBeNull();
    expect(evaluateNumericExpression('1 / 0')).toBeNull();
  });
});

describe('diagnoseMistake', () => {
  const frameContext: MistakeContext = {
    topic: 'frame-spacing',
    unitMode: 'ft-in-32',
    spacing32nds: 1536,
    frameSpaces: 7,
    datumFrame: 64,
    targetFrame: 71,
    expectedDirection: 'FWD',
  };

  it('flags off-by-one frame spaces for a count answer', () => {
    const message = diagnoseMistake(8, 7, { ...frameContext, unitMode: 'count' });
    expect(message).toMatch(/spaces|gaps/i);
    expect(diagnoseMistake(6, 7, { ...frameContext, unitMode: 'count' })).toMatch(/space/i);
    expect(diagnoseMistake(5, 7, { ...frameContext, unitMode: 'count' })).toBeNull();
  });

  it('flags off-by-one frame spaces for a length answer', () => {
    const high = diagnoseMistake(10752 + 1536, 10752, frameContext);
    expect(high).toMatch(/one frame space/i);
    expect(classifyMistake(10752 + 1536, 10752, frameContext)?.code).toBe('off-by-one-spaces');
    const low = diagnoseMistake(10752 - 1536, 10752, frameContext);
    expect(low).toMatch(/one frame space short/i);
  });

  it('flags 1/32 and 1/16 ruler tick misreads', () => {
    expect(diagnoseMistake(14, 15, { topic: 'ruler', unitMode: 'ft-in-32' })).toMatch(/1\/32/);
    expect(classifyMistake(14, 15, { topic: 'ruler' })?.code).toBe('ruler-tick-1');
    const two = diagnoseMistake(17, 15, { topic: 'ruler', unitMode: 'ft-in-32' });
    expect(two).toMatch(/1\/16/);
    expect(classifyMistake(17, 15, { topic: 'ruler' })?.code).toBe('ruler-tick-2');
    expect(diagnoseMistake(20, 15, { topic: 'ruler' })).toBeNull();
  });

  it('flags feet-to-inches x10 slips', () => {
    const expected = parseTo32nds(`14' 6"`) as number;
    const wrongTen = (14 * 10 + 6) * 32; // 146"
    expect(classifyMistake(wrongTen, expected, { topic: 'frame-offset' })?.code).toBe('feet-x10');
    expect(diagnoseMistake(wrongTen, expected, { topic: 'frame-offset' })).toMatch(/12 in/i);

    const expectedSpacing = parseTo32nds(`4' 0"`) as number;
    const wrongRatio = Math.round(expectedSpacing * 10 / 12); // 40"
    expect(classifyMistake(wrongRatio, expectedSpacing, { topic: 'frame-spacing' })?.code).toBe('feet-x10');

    const expectedSpan = parseTo32nds(`28' 0"`) as number;
    const wrongSpan = Math.round(expectedSpan * 10 / 12); // 280"
    expect(classifyMistake(wrongSpan, expectedSpan, { topic: 'frame-spacing' })?.code).toBe('feet-x10');
  });

  it('flags the wrong direction from the datum', () => {
    const expected = parseTo32nds(`20' 0"`) as number;
    const message = diagnoseMistake(-expected, expected, {
      topic: 'frame-offset',
      unitMode: 'ft-in-32',
      datumFrame: 52,
      targetFrame: 47,
      expectedDirection: 'AFT',
    });
    expect(message).toMatch(/AFT/);
    expect(classifyMistake(-expected, expected, { expectedDirection: 'FWD' })?.code).toBe('wrong-direction');
  });

  it('coaches the real-boat direction rule: lower FR = FWD', () => {
    const expected = parseTo32nds(`32' 0"`) as number; // 8 spaces x 4' 0"
    const boatMessage = diagnoseMistake(-expected, expected, {
      topic: 'frame-offset',
      unitMode: 'ft-in-32',
      datumFrame: 26,
      targetFrame: 18,
      expectedDirection: 'FWD',
      forwardIsIncreasing: false,
    });
    expect(boatMessage).toMatch(/Wrong direction from the datum/);
    expect(boatMessage).toMatch(/goes FWD of the datum, not AFT/);
    expect(boatMessage).toMatch(/lower frame numbers are FWD/);
    expect(boatMessage).not.toMatch(/higher frame numbers are FWD/);
    expect(classifyMistake(-expected, expected, { expectedDirection: 'FWD', forwardIsIncreasing: false })?.code).toBe(
      'wrong-direction',
    );
  });

  it('returns null for a correct answer or an unknown trap', () => {
    expect(diagnoseMistake(10752, 10752, frameContext)).toBeNull();
    expect(diagnoseMistake(10752 + 500, 10752, frameContext)).toBeNull();
    expect(diagnoseMistake(8, 7, { unitMode: 'count' })).toBeNull();
    expect(diagnoseMistake(62, 60, { unitMode: 'degrees' })).toBeNull();
  });
});
