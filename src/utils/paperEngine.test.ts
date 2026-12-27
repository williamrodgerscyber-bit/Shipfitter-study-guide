import { describe, expect, it } from 'vitest';
import {
  analyzeDecimal,
  calcMatchesDecimal,
  divisionMatchesDecimal,
  evaluateCalculator,
  gcdInt,
  isVerifyExpression,
  makeSoloDecimal,
  ratFromDecimal,
  rationalToDecimal,
  twinSteps,
} from './paperEngine';
import { TOPICS, getTopic, isPlayable, searchTopics } from './registry';

describe('decimal to fraction analysis (whole integers only)', () => {
  it('0.375 -> 375/1000 -> divisor 125 -> 3/8', () => {
    const p = analyzeDecimal('0.375');
    expect(p).not.toBeNull();
    expect(p?.digits).toBe('375');
    expect(p?.places).toBe(3);
    expect(p?.numerator).toBe(375);
    expect(p?.denominator).toBe(1000);
    expect(p?.divisor).toBe(125);
    expect(p?.reducedNum).toBe(3);
    expect(p?.reducedDen).toBe(8);
    expect(p?.reducedText).toBe('3/8');
    expect(p?.verifyDecimal).toBe('0.375');
    expect(p?.verifyText).toBe('3 ÷ 8 = 0.375');
  });

  it('.625 -> 5/8 and 0.4 -> 2/5', () => {
    expect(analyzeDecimal('.625')?.reducedText).toBe('5/8');
    const p = analyzeDecimal('0.4');
    expect(p?.numerator).toBe(4);
    expect(p?.denominator).toBe(10);
    expect(p?.divisor).toBe(2);
    expect(p?.reducedText).toBe('2/5');
    expect(p?.verifyDecimal).toBe('0.4');
  });

  it('rejects wrong shapes and zero', () => {
    expect(analyzeDecimal('1.5')).toBeNull();
    expect(analyzeDecimal('0.12345')).toBeNull();
    expect(analyzeDecimal('abc')).toBeNull();
    expect(analyzeDecimal('0.000')).toBeNull();
    expect(analyzeDecimal('')).toBeNull();
  });

  it('gcdInt is exact and never returns zero', () => {
    expect(gcdInt(375, 1000)).toBe(125);
    expect(gcdInt(625, 1000)).toBe(125);
    expect(gcdInt(0, 0)).toBe(1);
    expect(gcdInt(7, 32)).toBe(1);
  });

  it('twin steps for 0.625 name the exact place value and divisor', () => {
    const p = analyzeDecimal('0.625');
    expect(p).not.toBeNull();
    const steps = twinSteps(p!);
    expect(steps).toHaveLength(4);
    expect(steps[0].body).toContain('625');
    expect(steps[1].body).toContain('1000');
    expect(steps[2].body).toContain('125');
    expect(steps[2].body).toContain('5 over 8');
    expect(steps[3].body).toContain('5 ÷ 8 =');
    expect(steps[3].body).toContain('0.625');
  });
});

describe('exact rational helper', () => {
  it('converts terminating rationals to exact decimals', () => {
    expect(rationalToDecimal({ n: 3n, d: 8n })).toEqual({ text: '0.375', exact: true });
    expect(rationalToDecimal({ n: 7n, d: 20n })).toEqual({ text: '0.35', exact: true });
    expect(rationalToDecimal({ n: 1n, d: 1n })).toEqual({ text: '1', exact: true });
  });

  it('marks non-terminating rationals as not exact', () => {
    const r = rationalToDecimal({ n: 1n, d: 3n });
    expect(r.exact).toBe(false);
    expect(r.text).toBe('≈ 0.333333');
  });

  it('parses decimals to exact rationals', () => {
    expect(ratFromDecimal('0.625')).toEqual({ n: 5n, d: 8n });
    expect(ratFromDecimal('.5')).toEqual({ n: 1n, d: 2n });
    expect(ratFromDecimal('abc')).toBeNull();
  });
});

describe('basic calculator (exact, no fraction magic)', () => {
  it('5 ÷ 8 = 0.625 exactly', () => {
    const outcome = evaluateCalculator('5 ÷ 8');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.result.display).toBe('0.625');
    expect(outcome.result.exact).toBe(true);
    expect(cmp(outcome.result.rational, '0.625')).toBe(true);
  });

  it('0.1 + 0.2 = 0.3 exactly, with no float drift', () => {
    const outcome = evaluateCalculator('0.1 + 0.2');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.result.display).toBe('0.3');
    expect(outcome.result.exact).toBe(true);
  });

  it('uses normal precedence for × ÷ before + −', () => {
    const a = evaluateCalculator('2 × 3 + 4');
    const b = evaluateCalculator('8 ÷ 2 × 3');
    expect(a.ok && a.result.display).toBe('10');
    expect(b.ok && b.result.display).toBe('12');
  });

  it('handles subtraction and negative results', () => {
    const outcome = evaluateCalculator('3 − 5');
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.result.display).toBe('-2');
    expect(outcome.result.exact).toBe(true);
  });

  it('rejects divide by zero and bad input', () => {
    expect(evaluateCalculator('5 ÷ 0').ok).toBe(false);
    expect(evaluateCalculator('5 ÷').ok).toBe(false);
    expect(evaluateCalculator('x + 1').ok).toBe(false);
    expect(evaluateCalculator('').ok).toBe(false);
    expect(evaluateCalculator('1..2 + 1').ok).toBe(false);
  });

  it('verifies top ÷ bottom against the decimal exactly', () => {
    expect(divisionMatchesDecimal(3, 8, '0.375')).toBe(true);
    expect(divisionMatchesDecimal(5, 8, '0.625')).toBe(true);
    expect(divisionMatchesDecimal(3, 8, '0.38')).toBe(false);
    expect(divisionMatchesDecimal(3, 0, '0.375')).toBe(false);
  });

  it('verify expression must be the reduced top divided by the reduced bottom', () => {
    expect(isVerifyExpression('3÷8', 3, 8)).toBe(true);
    expect(isVerifyExpression('3 / 8', 3, 8)).toBe(true);
    expect(isVerifyExpression('0.375', 3, 8)).toBe(false);
    expect(isVerifyExpression('75÷200', 3, 8)).toBe(false);
    expect(isVerifyExpression('3÷8+0', 3, 8)).toBe(false);
    expect(isVerifyExpression('3−8', 3, 8)).toBe(false);
    expect(isVerifyExpression('3÷8', 0, 8)).toBe(false);
  });

  it('calcMatchesDecimal compares exact rationals', () => {
    const fiveEighths = ratFromDecimal('0.625');
    expect(fiveEighths).not.toBeNull();
    expect(calcMatchesDecimal(fiveEighths!, '0.625')).toBe(true);
    expect(calcMatchesDecimal(fiveEighths!, '0.62')).toBe(false);
  });
});

function cmp(r: { n: bigint; d: bigint }, decimal: string): boolean {
  const target = ratFromDecimal(decimal);
  return target !== null && r.n * target.d === target.n * r.d;
}

describe('solo decimal generator', () => {
  it('is deterministic for the same seed', () => {
    const a = makeSoloDecimal(42, ['0.625', '0.375']);
    const b = makeSoloDecimal(42, ['0.625', '0.375']);
    expect(a).toEqual(b);
  });

  it('makes a 1-3 place decimal with no trailing zero and avoids the list', () => {
    let seed = 7;
    const avoid = ['0.625', '0.375'];
    for (let i = 0; i < 40; i += 1) {
      const next = makeSoloDecimal(seed, avoid);
      expect(next.decimal).toMatch(/^0\.\d{1,3}$/);
      expect(next.decimal.endsWith('0')).toBe(false);
      expect(avoid).not.toContain(next.decimal);
      expect(analyzeDecimal(next.decimal)).not.toBeNull();
      seed = next.seed;
    }
  });
});

describe('topic registry', () => {
  it('has unique ids and a playable Decimals -> Fractions paper topic', () => {
    const ids = TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    const dec = getTopic('dec-to-frac');
    expect(dec?.source_status).toBe('VERIFIED');
    expect(dec?.scored).toBe(true);
    expect(dec?.scene_mode).toBe('PAPER');
    expect(dec?.twin_id).toBe('dec-to-frac-twin');
    expect(dec?.coach_broken_step).toBe(2);
    expect(dec?.highlight_target).toBe('step-2');
    expect(dec?.install_gate).toBe(false);
    expect(dec?.checklist).toHaveLength(4);
    expect(dec?.aliases).toContain('decimals into fractions');
  });

  it('keeps every UNVERIFIED topic unscored with no playable flag', () => {
    const unv = TOPICS.filter((t) => t.source_status === 'UNVERIFIED');
    expect(unv.length).toBeGreaterThan(0);
    for (const t of unv) {
      expect(t.scored).toBe(false);
      expect(isPlayable(t)).toBe(false);
      expect(t.unv).toBeTruthy();
    }
  });

  it('marks the gated blueprint topics install_gate true', () => {
    expect(getTopic('welds')?.install_gate).toBe(true);
    expect(getTopic('preheat')?.install_gate).toBe(true);
    expect(getTopic('frames')?.install_gate).toBe(true);
    expect(getTopic('chains')?.install_gate).toBe(true);
    expect(getTopic('geometry')?.install_gate).toBe(false);
  });

  it('own-words search finds skills and refuses non-matches', () => {
    expect(searchTopics('decimals into fractions').map((t) => t.id)).toContain('dec-to-frac');
    expect(searchTopics('reduce place value').map((t) => t.id)).toContain('dec-to-frac');
    expect(searchTopics('weld').map((t) => t.id)).toContain('welds');
    expect(searchTopics('ruler').map((t) => t.id)).toContain('ruler');
    expect(searchTopics('frames').map((t) => t.id)).toContain('frames');
    expect(searchTopics('zzzz')).toHaveLength(0);
    expect(searchTopics('').length).toBe(TOPICS.length);
  });
});
