import { describe, expect, it } from 'vitest';
import {
  checkAction,
  parsePair,
  tenthsSteps,
  type Pair,
} from './teachingSteps';

describe('Paper teacher', () => {
  it('uses exact tenths for carry, borrow, no trade, zero and long results', () => {
    for (const op of [0, 1] as const)
      for (let x = 0; x < 10; x++)
        for (let y = 0; y < 10; y++) {
          const pair: Pair = ['999.' + x, '19.' + y];
          const steps = tenthsSteps(op, pair);
          const expected = 9990 + x + (op ? -1 : 1) * (190 + y);
          expect(+steps[3].expected * 10 + Number(steps[2].expected)).toBe(
            expected,
          );
          expect(steps[1].expected).toBe(
            String(Number(op ? x < y : x + y >= 10)),
          );
          for (const step of steps) {
            expect(checkAction(step, step.expected)).toBe('Matches.');
            expect(checkAction(step, '')).not.toBe('Matches.');
            expect(checkAction(step, '?')).not.toBe('Matches.');
          }
        }
    expect(tenthsSteps(1, ['0.0', '0.0'])[3].expected).toBe('0');
  });
  it('rejects ambiguous measurements and never rounds the input', () => {
    for (const value of ['', '3.14', '3.', '-3', '1 ft', '1/2', '3e2', '1000'])
      expect(parsePair(0, [value, '1'])).toBeNull();
    expect(parsePair(1, ['2', '2.1'])).toBeNull();
    expect(parsePair(1, ['02', ' 0 '])).toEqual(['2.0', '0.0']);
    expect(checkAction(tenthsSteps(1, ['2.0', '0.0'])[4], '2')).toBe(
      'Matches.',
    );
  });
});
