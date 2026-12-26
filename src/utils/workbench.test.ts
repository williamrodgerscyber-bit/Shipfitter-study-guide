import { describe, expect, it } from 'vitest';
import {
  MODES,
  buildWorkedTwin,
  decimalFractionFromQuery,
  loadSaved,
  modeConfig,
  saveState,
  searchWorkbench,
  starsForMistakes,
  xpForDrill,
} from './workbench';
import { PRESET_PROBLEMS, buildDecimalFractionProblem, directionOf, directionRuleShort } from './problems';

const blueprint = PRESET_PROBLEMS.find((p) => p.id === 'blueprint-fwd')!;
const boat = PRESET_PROBLEMS.find((p) => p.id === 'boat-orient')!;

describe('direction rules', () => {
  it('uses higher FR = FWD on classroom drawings', () => {
    expect(directionOf(64, 71)).toBe('FWD');
    expect(directionOf(52, 47)).toBe('AFT');
  });

  it('uses lower FR = FWD on the real-boat view', () => {
    expect(directionOf(26, 18, false)).toBe('FWD');
    expect(directionOf(26, 30, false)).toBe('AFT');
    expect(directionRuleShort(false)).toMatch(/lower FR = FWD/i);
  });

  it('boat preset keeps FR 18 forward of FR 26 and made-up spacing', () => {
    expect(boat.forwardIsIncreasing).toBe(false);
    expect(boat.datumFrame).toBe(26);
    expect(boat.targetFrame).toBe(18);
    expect(boat.steps[0].expectedValue32nds).toBe(8);
    expect(boat.steps[3].think).toMatch(/FWD/);
    expect(boat.prompt).toMatch(/not verified/i);
  });
});

describe('decimal to fraction', () => {
  it('reads common decimal inches', () => {
    expect(decimalFractionFromQuery('.375')).toEqual({ decimal: '.375', value: 0.375, ticks: 12, fraction: '3/8"' });
    expect(decimalFractionFromQuery('0.5')).toMatchObject({ ticks: 16, fraction: '1/2"' });
    expect(decimalFractionFromQuery('0.03125')).toMatchObject({ ticks: 1, fraction: '1/32"' });
    expect(decimalFractionFromQuery('0.375"')).toMatchObject({ ticks: 12 });
  });

  it('rejects words and invalid values', () => {
    expect(decimalFractionFromQuery('')).toBeNull();
    expect(decimalFractionFromQuery('abc')).toBeNull();
    expect(decimalFractionFromQuery('375')).toBeNull();
    expect(decimalFractionFromQuery('0.001')).toBeNull();
    expect(decimalFractionFromQuery('25.5')).toBeNull();
  });

  it('builds a tape drill with count, fraction and tick steps', () => {
    const problem = buildDecimalFractionProblem('.375', 12)!;
    expect(problem.visual).toBe('tape');
    expect(problem.steps).toHaveLength(2);
    expect(problem.steps[0]).toMatchObject({ unitMode: 'count', expectedValue32nds: 12, doTarget: 'tick:12' });
    expect(problem.steps[1]).toMatchObject({ unitMode: 'ft-in-32', expectedValue32nds: 12, doTarget: 'tick:12' });
    expect(problem.steps[0].tapeWindowStartInches).toBe(0);
    expect(buildDecimalFractionProblem('.375', 0)).toBeNull();
  });
});

describe('own-words search', () => {
  it('puts the decimal drill first for a decimal query', () => {
    const results = searchWorkbench('0.375');
    expect(results[0].kind).toBe('decimal');
    if (results[0].kind === 'decimal') {
      expect(results[0].ticks).toBe(12);
      expect(results[0].title).toMatch(/3\/8/);
    }
  });

  it('finds drills and study cards by own words', () => {
    expect(searchWorkbench('boat scale').some((r) => r.kind === 'drill' && r.problemId === 'boat-orient')).toBe(true);
    expect(searchWorkbench('frame spaces').some((r) => r.kind === 'drill' && r.problemId === 'blueprint-fwd')).toBe(true);
    expect(searchWorkbench('torch').some((r) => r.kind === 'card' && r.id === 'tools-torch')).toBe(true);
    expect(searchWorkbench('PPE').some((r) => r.kind === 'card' && r.id === 'safety-ppe')).toBe(true);
    expect(searchWorkbench('test readiness').some((r) => r.kind === 'card' && r.id === 'test-readiness')).toBe(true);
  });

  it('flags unresolved items and never returns a drill for them', () => {
    const results = searchWorkbench('J0039J');
    expect(results.some((r) => r.kind === 'card' && r.id === 'unresolved-flagged' && r.flagged)).toBe(true);
    expect(results.some((r) => r.kind === 'drill')).toBe(false);
    expect(searchWorkbench('RFR 77/65').some((r) => r.kind === 'card' && r.id === 'unresolved-flagged')).toBe(true);
  });

  it('returns drills and core cards for an empty query', () => {
    const ids = searchWorkbench('').map((r) => r.id);
    expect(ids).toContain('blueprint-fwd');
    expect(ids).toContain('boat-orient');
    expect(ids).toContain('safety-ppe');
    expect(ids).toContain('tools-torch');
    expect(ids).toContain('test-readiness');
  });
});

describe('Worked Twin', () => {
  it('uses different numbers and keeps the shop rule', () => {
    const twin = buildWorkedTwin(blueprint, 3)!;
    expect(twin).not.toBeNull();
    expect(twin.spaces).toBeGreaterThan(0);
    expect(twin.targetFrame - twin.datumFrame).toBe(twin.direction === 'FWD' ? twin.spaces : -twin.spaces);
    expect(twin.datumFrame).not.toBe(blueprint.datumFrame);
    expect(twin.byHand).toHaveLength(4);
    expect(twin.calculator).toHaveLength(2);
    expect(twin.byHand[2].result).toMatch(/'/);
  });

  it('keeps the real-boat direction on the twin', () => {
    const twin = buildWorkedTwin(boat, 4)!;
    expect(twin.direction).toBe('FWD');
    expect(twin.targetFrame).toBeLessThan(twin.datumFrame);
  });

  it('returns null for a tape-only drill', () => {
    const problem = buildDecimalFractionProblem('.375', 12)!;
    expect(buildWorkedTwin(problem, 1)).toBeNull();
  });
});

describe('modes, stars and saved state', () => {
  it('fades help from Learn to Challenge', () => {
    expect(MODES.map((m) => m.id)).toEqual(['learn', 'guided', 'practice', 'challenge', 'review']);
    expect(modeConfig('learn')).toMatchObject({ twin: 'open', hints: true });
    expect(modeConfig('challenge')).toMatchObject({ twin: 'hidden', hints: false });
  });

  it('awards stars and XP', () => {
    expect(starsForMistakes(0)).toBe(3);
    expect(starsForMistakes(1)).toBe(2);
    expect(starsForMistakes(2)).toBe(2);
    expect(starsForMistakes(3)).toBe(1);
    expect(xpForDrill(4, 0)).toBeGreaterThan(xpForDrill(4, 3));
  });

  it('saves and loads state safely when storage is missing', () => {
    const empty = loadSaved();
    expect(empty).toMatchObject({ xp: 0, mode: 'learn', mistakes: [] });
    expect(() => saveState({ ...empty, xp: 10 })).not.toThrow();
  });
});
