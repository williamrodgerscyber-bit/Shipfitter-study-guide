import { describe, expect, it } from 'vitest';
import {
  LESSONS,
  UNVERIFIED_ITEMS,
  getLesson,
  lessonTwinVisibility,
  searchLessons,
  type LessonDef,
} from './lessons';
import { PRESET_PROBLEMS } from './problems';
import { decimalToExact32nds, parseExactFractionTo32nds } from './fractionMath';

const EXPECTED_IDS = [
  'frame-spacing-direction',
  'decimal-to-fraction',
  'adding-subtracting-fractions',
  'reading-tape-marks',
  'centerline-offsets',
  'blueprint-dimensions',
];

describe('lesson registry (single source)', () => {
  it('has the six topics with unique ids and titles', () => {
    expect(LESSONS.map((l) => l.id)).toEqual(EXPECTED_IDS);
    expect(new Set(LESSONS.map((l) => l.title)).size).toBe(6);
  });

  it('every lesson has chips, source/status, and a linked drill that exists', () => {
    const presetIds = new Set(PRESET_PROBLEMS.map((p) => p.id));
    for (const lesson of LESSONS) {
      expect(lesson.chips.datum.length).toBeGreaterThan(0);
      expect(lesson.chips.piece.length).toBeGreaterThan(0);
      expect(lesson.chips.material.length).toBeGreaterThan(0);
      expect(lesson.source.length).toBeGreaterThan(10);
      expect(['training', 'unverified']).toContain(lesson.status);
      expect(lesson.linkedDrill).not.toBeNull();
      const link = lesson.linkedDrill!;
      if (link.kind === 'preset') {
        expect(presetIds.has(link.id)).toBe(true);
      } else {
        const dec = decimalToExact32nds(link.id);
        expect(dec).not.toBeNull();
        expect(dec!.ticks).toBeGreaterThan(0);
      }
    }
  });

  it('only verified-training lessons can score', () => {
    for (const lesson of LESSONS) {
      expect(lesson.scored).toBe(lesson.status === 'training');
    }
  });

  it('every lesson has 5 Whys, a 1 How method, and a twin with different numbers', () => {
    for (const lesson of LESSONS) {
      expect(lesson.why).toHaveLength(5);
      expect(new Set(lesson.why.map((w) => w.id)).size).toBe(5);
      for (const w of lesson.why) {
        expect(w.question.endsWith('?')).toBe(true);
        expect(w.answer.length).toBeGreaterThan(10);
        expect(w.answer).not.toBe(w.wrong);
        expect(w.rule.length).toBeGreaterThan(5);
        expect(w.math.length).toBeGreaterThan(0);
        expect(w.spotlight.length).toBeGreaterThan(0);
      }
      expect(lesson.how.length).toBeGreaterThanOrEqual(3);
      expect(lesson.howAnswer.length).toBeGreaterThan(0);
      expect(lesson.twin.byHand.length).toBeGreaterThanOrEqual(3);
      expect(lesson.twin.question).not.toBe(lesson.check.prompt);
      expect(lesson.twin.answer).not.toBe(lesson.check.options[lesson.check.correctIndex]);
      expect(lesson.cheat.length).toBeGreaterThanOrEqual(3);
      expect(lesson.tapeRule.length).toBeGreaterThanOrEqual(3);
      expect(lesson.blueprint.length).toBeGreaterThanOrEqual(3);
      expect(lesson.shopRule.length).toBeGreaterThan(10);
      expect(lesson.handMath.result.length).toBeGreaterThan(0);
    }
  });

  it('every check has a valid correct option and exact coaching for each wrong option', () => {
    for (const lesson of LESSONS) {
      const c = lesson.check;
      expect(c.options.length).toBeGreaterThanOrEqual(2);
      expect(c.options.length).toBeLessThanOrEqual(4);
      expect(c.correctIndex).toBeGreaterThanOrEqual(0);
      expect(c.correctIndex).toBeLessThan(c.options.length);
      expect(new Set(c.options).size).toBe(c.options.length);
      expect(c.step.length).toBeGreaterThan(3);
      expect(c.method).toMatch(/[0-9]/);
      for (let i = 0; i < c.options.length; i++) {
        if (i === c.correctIndex) continue;
        expect(typeof c.wrongWhy[i]).toBe('string');
        expect(c.wrongWhy[i].length).toBeGreaterThan(10);
      }
    }
  });

  it('lesson math is exact integer 32nds (no rounding)', () => {
    expect(parseExactFractionTo32nds('5 3/16"')).toBe(166);
    expect(parseExactFractionTo32nds('2 7/16"')).toBe(78);
    expect(166 - 78).toBe(88);
    expect(decimalToExact32nds('.375')!.ticks).toBe(12);
    expect(decimalToExact32nds('.625')!.ticks).toBe(20);
    expect(decimalToExact32nds('.46875')!.ticks).toBe(15);
    expect(parseExactFractionTo32nds('46 1/2"')).toBe(1488);
    expect(6 * 1488).toBe(8928);
    expect(768 + 1152).toBe(1920);
    expect(1920 / 2).toBe(960);
  });
});

describe('unverified items stay unscored', () => {
  it('lists RFR 77/65 and the J0039J vs J0039K conflict as UNVERIFIED and unlinked', () => {
    const labels = UNVERIFIED_ITEMS.map((u) => u.label).join(' | ');
    expect(labels).toMatch(/RFR 77\/65/);
    expect(labels).toMatch(/J0039J/);
    expect(labels).toMatch(/J0039K/);
    for (const item of UNVERIFIED_ITEMS) {
      expect(item.note).toMatch(/UNVERIFIED/);
      expect(item.note).toMatch(/not scored/);
      expect(getLesson(item.id)).toBeNull();
    }
    for (const lesson of LESSONS) {
      expect(lesson.id).not.toMatch(/rfr|j0039/i);
      expect(lesson.title).not.toMatch(/RFR|J0039/i);
    }
  });

  it('never returns a lesson or drill for unresolved items', () => {
    expect(searchLessons('RFR 77/65')).toHaveLength(0);
    expect(searchLessons('J0039J')).toHaveLength(0);
    expect(searchLessons('J0039K')).toHaveLength(0);
  });
});

describe('lesson twin fades across modes', () => {
  it('opens in Learn, fades in Guided/Review, folds in Practice, hides in Challenge', () => {
    expect(lessonTwinVisibility('learn')).toBe('open');
    expect(lessonTwinVisibility('guided')).toBe('faded');
    expect(lessonTwinVisibility('review')).toBe('faded');
    expect(lessonTwinVisibility('practice')).toBe('folded');
    expect(lessonTwinVisibility('challenge')).toBe('hidden');
  });
});

describe('searchLessons finds lessons by plain words', () => {
  it('finds each lesson by title words and keywords', () => {
    const cases: Array<[string, string]> = [
      ['frame spaces', 'frame-spacing-direction'],
      ['boat scale', 'frame-spacing-direction'],
      ['decimal to fraction', 'decimal-to-fraction'],
      ['borrow', 'adding-subtracting-fractions'],
      ['.375', 'decimal-to-fraction'],
      ['cut marks', 'adding-subtracting-fractions'],
      ['tape marks', 'reading-tape-marks'],
      ['centerline', 'centerline-offsets'],
      ['blueprint dimensions', 'blueprint-dimensions'],
    ];
    for (const [query, id] of cases) {
      expect(searchLessons(query).some((l) => l.id === id)).toBe(true);
    }
  });

  it('returns all lessons for an empty query and copies the list', () => {
    const all = searchLessons('');
    expect(all).toHaveLength(6);
    all.pop();
    expect(LESSONS).toHaveLength(6);
  });
});

describe('registry content guards', () => {
  it('uses only training labels and flags real boat spacing as UNVERIFIED', () => {
    const frame = getLesson('frame-spacing-direction') as LessonDef;
    const text = [...frame.blueprint, ...frame.why.map((w) => w.answer + w.rule)].join(' ');
    expect(text).toMatch(/UNVERIFIED/);
    expect(text).toMatch(/lower FR = FWD/i);
    expect(frame.source).toMatch(/UNVERIFIED/);
  });
});
