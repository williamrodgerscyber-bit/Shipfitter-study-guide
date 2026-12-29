import { describe, expect, it } from 'vitest';
import { getDoor } from './registry';
import { buildProblem } from './mathDoors';
import { buildJobProblem } from './jobDoors';
import { buildLessonHintLadder, nextHelpAmount, visibleHintSteps } from './hints';
import { numberTokens } from './freeze';

describe('lesson hint ladder', () => {
  it('is available only for verified math lessons and uses a different-number example', () => {
    const door = getDoor('dec-to-frac')!;
    const inst = buildProblem(door.id, { decimal: '0.375' });
    const hints = buildLessonHintLadder(door, inst, 0, {});

    expect(hints).not.toBeNull();
    expect(hints?.clue).toContain('Watch for:');
    expect(hints?.firstStep).toBeTruthy();
    expect(hints?.example).not.toBeNull();
    expect(hints?.example?.prompt).not.toBe(inst.prompt);

    const currentAnswer = inst.steps[0].blanks[0].answer({});
    expect(numberTokens(hints?.example?.text ?? '')).not.toContain(currentAnswer);
  });

  it('fades the hint ladder from full help to clue-only and then no hints', () => {
    const door = getDoor('dec-to-frac')!;
    const inst = buildProblem(door.id, { decimal: '0.375' });
    const hints = buildLessonHintLadder(door, inst, 0, {})!;
    expect(visibleHintSteps(hints, 3).map((item) => item.label)).toEqual(['Clue', 'First step', 'Parallel example']);
    expect(visibleHintSteps(hints, 2).map((item) => item.label)).toEqual(['Clue', 'First step']);
    expect(visibleHintSteps(hints, 1).map((item) => item.label)).toEqual(['Clue']);
    expect(visibleHintSteps(hints, 0)).toEqual([]);
  });

  it('reduces help after a clean rep and restores it after a rep needing help', () => {
    expect(nextHelpAmount(3, true)).toBe(2);
    expect(nextHelpAmount(2, true)).toBe(1);
    expect(nextHelpAmount(1, true)).toBe(0);
    expect(nextHelpAmount(0, true)).toBe(0);
    expect(nextHelpAmount(0, false)).toBe(1);
    expect(nextHelpAmount(3, false)).toBe(3);
  });

  it('does not build hints for unverified generic fraction practice', () => {
    const door = getDoor('frac-add')!;
    const inst = buildProblem(door.id, { a: 1, b: 6, c: 1, d: 3 });
    expect(buildLessonHintLadder(door, inst, 0, {})).toBeNull();
  });

  it('does not build hints for job doors or missing steps', () => {
    const door = getDoor('blueprint')!;
    const inst = buildJobProblem(door.id);
    expect(buildLessonHintLadder(door, inst, 0, {})).toBeNull();

    const math = getDoor('dec-to-frac')!;
    const mathInst = buildProblem(math.id, { decimal: '0.375' });
    expect(buildLessonHintLadder(math, mathInst, 99, {})).toBeNull();
  });
});
