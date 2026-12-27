import { describe, expect, it } from 'vitest';
import {
  analyzeDecimal,
  calcMatchesDecimal,
  divisionMatchesDecimal,
  emptyPaperBoxes,
  evaluateCalculator,
  fieldStep,
  gcdInt,
  isVerifyExpression,
  loadPaperProgress,
  makeSoloDecimal,
  ratFromDecimal,
  rationalToDecimal,
  sanitizeSoloDraft,
  savePaperProgress,
  twinSteps,
  wrongCoachText,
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

  it('makes 200 fresh valid decimals with no repeat in a row (many solo reps)', () => {
    let seed = 11;
    let prev = '';
    const avoid = ['0.625', '0.375'];
    const seen = new Set<string>();
    for (let i = 0; i < 200; i += 1) {
      const next = makeSoloDecimal(seed, [...avoid, prev]);
      const p = analyzeDecimal(next.decimal);
      expect(p).not.toBeNull();
      expect(p!.numerator % 10).not.toBe(0);
      expect(Number.isInteger(p?.numerator)).toBe(true);
      expect(Number.isInteger(p?.denominator)).toBe(true);
      expect(Number.isInteger(p?.divisor)).toBe(true);
      expect(p?.numerator).toBe(p!.reducedNum * p!.divisor);
      expect(p?.denominator).toBe(p!.reducedDen * p!.divisor);
      expect(next.decimal).not.toBe(prev);
      expect(avoid).not.toContain(next.decimal);
      seen.add(next.decimal);
      prev = next.decimal;
      seed = next.seed;
    }
    expect(seen.size).toBeGreaterThanOrEqual(100);
  });
});

describe('exact coach wording (no repeated label)', () => {
  const p = analyzeDecimal('0.375')!;
  it('maps every box to its exact step', () => {
    expect(fieldStep('num')).toBe(1);
    expect(fieldStep('den')).toBe(2);
    expect(fieldStep('div')).toBe(3);
    expect(fieldStep('cross')).toBe(3);
    expect(fieldStep('redNum')).toBe(3);
    expect(fieldStep('redDen')).toBe(3);
    expect(fieldStep('verify')).toBe(4);
  });

  it('names the exact broken box and the exact fix for 0.375', () => {
    expect(wrongCoachText(p, 'num')).toBe(
      'Step 1 (numerator) is frozen. Write the decimal digits and drop the point. 0.375 → write 375. Fix this box, then check again.',
    );
    expect(wrongCoachText(p, 'den')).toBe(
      'Step 2 (denominator) is frozen. Place value: 0.375 has 3 decimal places, so write 1 with 3 zeros = 1000. Fix this box, then check again.',
    );
    expect(wrongCoachText(p, 'div')).toBe(
      'Step 3 (common divisor) is frozen. Find the largest number that divides both 375 and 1000. That number is 125. Fix this box, then check again.',
    );
    expect(wrongCoachText(p, 'cross')).toBe(
      'Step 3 (cross-out) is frozen. Cross out the old top (375) and the old bottom (1000) before you write the reduced stack. Tap both Cross out buttons, then check again.',
    );
    expect(wrongCoachText(p, 'redNum')).toBe(
      'Step 3 (reduced numerator) is frozen. Divide 375 by 125: 3. Write 3 on top, then check again.',
    );
    expect(wrongCoachText(p, 'redDen')).toBe(
      'Step 3 (reduced denominator) is frozen. Divide 1000 by 125: 8. Write 8 on the bottom, then check again.',
    );
    expect(wrongCoachText(p, 'verify')).toBe(
      'Step 4 (verify) is frozen. On the calculator press 3 ÷ 8 =. The result must equal 0.375. Then check again.',
    );
    for (const field of ['num', 'den', 'div', 'cross', 'redNum', 'redDen', 'verify'] as const) {
      expect(wrongCoachText(p, field)).not.toContain('Time-Freeze');
      expect(wrongCoachText(p, field).startsWith(`Step ${fieldStep(field)} (`)).toBe(true);
    }
  });

  it('uses one place and one zero for 0.4', () => {
    const q = analyzeDecimal('0.4')!;
    expect(wrongCoachText(q, 'den')).toBe(
      'Step 2 (denominator) is frozen. Place value: 0.4 has 1 decimal place, so write 1 with 1 zero = 10. Fix this box, then check again.',
    );
    expect(wrongCoachText(q, 'num')).toContain('0.4 → write 4.');
  });
});

describe('saved progress keeps the exact Solo paper', () => {
  function withStorage(initial: Record<string, string>, run: () => void): void {
    const store = new Map<string, string>(Object.entries(initial));
    const mockStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      get length() {
        return store.size;
      },
    };
    const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { value: mockStorage, configurable: true });
    try {
      run();
    } finally {
      if (original) Object.defineProperty(globalThis, 'localStorage', original);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  }

  it('accepts a complete Solo draft and rejects bad shapes', () => {
    const draft = {
      decimal: '0.4',
      seed: 123,
      boxes: { ...emptyPaperBoxes(), num: '4', den: '10' },
      done: [false, false, false, false],
      step: 0,
    };
    expect(sanitizeSoloDraft(draft)).toEqual(draft);
    expect(sanitizeSoloDraft({ ...draft, decimal: '1.5' })).toBeNull();
    expect(sanitizeSoloDraft({ ...draft, done: [true] })).toBeNull();
    expect(sanitizeSoloDraft({ ...draft, seed: -3 })).toBeNull();
    expect(sanitizeSoloDraft({ ...draft, boxes: { ...draft.boxes, crossNum: 'yes' } })).toBeNull();
    expect(sanitizeSoloDraft({ ...draft, boxes: { ...draft.boxes, num: '4x' } })?.boxes.num).toBe('4');
    expect(sanitizeSoloDraft(null)).toBeNull();
  });

  it('round-trips Solo progress through localStorage', () => {
    withStorage({}, () => {
      const draft = {
        decimal: '0.9',
        seed: 55,
        boxes: { ...emptyPaperBoxes(), num: '9', den: '10', div: '1' },
        done: [true, true, false, false],
        step: 2,
      };
      savePaperProgress({ topicId: 'dec-to-frac', stage: 'solo', step: 2, solo: draft });
      expect(loadPaperProgress()).toEqual({ topicId: 'dec-to-frac', stage: 'solo', step: 2, solo: draft });
    });
  });

  it('drops a bad draft and clamps steps for older saved data', () => {
    withStorage(
      {
        'sf-paper-progress-v1': JSON.stringify({
          topicId: 'dec-to-frac',
          stage: 'solo',
          step: 99,
          solo: { decimal: 'bad' },
        }),
      },
      () => {
        expect(loadPaperProgress()).toEqual({ topicId: 'dec-to-frac', stage: 'solo', step: 4, solo: null });
      },
    );
    withStorage(
      { 'sf-paper-progress-v1': JSON.stringify({ topicId: 'dec-to-frac', stage: 'guided', step: 7, solo: null }) },
      () => {
        expect(loadPaperProgress()).toEqual({ topicId: 'dec-to-frac', stage: 'guided', step: 3, solo: null });
      },
    );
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

  it('gives every topic every required field with valid values', () => {
    const scenes = ['PAPER', 'BLUEPRINT', 'BOAT_ORIENT', 'CLASSROOM_CELL'];
    const ids = new Set<string>();
    const twins = new Set<string>();
    for (const t of TOPICS) {
      expect(typeof t.id).toBe('string');
      expect(t.id.length).toBeGreaterThan(0);
      expect(typeof t.title).toBe('string');
      expect(t.title.length).toBeGreaterThan(0);
      expect(Array.isArray(t.aliases)).toBe(true);
      expect(t.aliases.length).toBeGreaterThan(0);
      expect(t.aliases.every((alias) => typeof alias === 'string' && alias.length > 0)).toBe(true);
      expect(['VERIFIED', 'UNVERIFIED']).toContain(t.source_status);
      expect(typeof t.scored).toBe('boolean');
      if (t.source_status === 'UNVERIFIED') {
        expect(t.scored).toBe(false);
        expect(t.unv).toBeTruthy();
      }
      expect(Array.isArray(t.checklist)).toBe(true);
      expect(t.checklist.length).toBeGreaterThanOrEqual(1);
      expect(t.checklist.length).toBeLessThanOrEqual(4);
      expect(t.checklist.every((item) => typeof item === 'string' && item.length > 0)).toBe(true);
      expect(t.twin_id).toBe(`${t.id}-twin`);
      expect(Number.isInteger(t.coach_broken_step)).toBe(true);
      expect(t.coach_broken_step).toBeGreaterThanOrEqual(1);
      expect(t.coach_broken_step).toBeLessThanOrEqual(4);
      expect(t.highlight_target).toBe(`step-${t.coach_broken_step}`);
      expect(scenes).toContain(t.scene_mode);
      expect(typeof t.install_gate).toBe('boolean');
      if (t.install_gate) expect(t.scene_mode).not.toBe('PAPER');
      ids.add(t.id);
      twins.add(t.twin_id);
    }
    expect(ids.size).toBe(TOPICS.length);
    expect(twins.size).toBe(TOPICS.length);
    expect(TOPICS).toHaveLength(17);
    expect(TOPICS.filter(isPlayable).map((t) => t.id)).toEqual(['dec-to-frac']);
  });
});
