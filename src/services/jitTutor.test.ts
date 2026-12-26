import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AtomicStep, MistakeRecord, ProblemSpec } from '../types/tutor';
import { PRESET_PROBLEMS } from '../utils/problems';
import {
  askInstructor,
  buildLocalInstructorReply,
  buildLocalRemedial,
  generateAtomicSteps,
  generateRemedialDrill,
  mergeAiSteps,
  validateRemedial,
} from './jitTutor';

const blueprint = PRESET_PROBLEMS.find((p) => p.id === 'blueprint-fwd')!;
const boat = PRESET_PROBLEMS.find((p) => p.id === 'boat-orient')!;

function aiRawFrom(steps: AtomicStep[]) {
  return {
    steps: steps.map((s) => ({
      stepNumber: s.stepNumber,
      title: `AI wording: ${s.title}`.slice(0, 70),
      think: `AI wording only. ${s.think}`,
      doAction: `AI wording. ${s.doAction}`,
      fallbackHint: `AI hint. ${s.fallbackHint}`,
      unitMode: s.unitMode,
      expectedValue32nds: s.expectedValue32nds,
    })),
  };
}

function geminiReply(text: string) {
  return {
    ok: true,
    json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }),
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('mergeAiSteps acceptance check (wording only, never math)', () => {
  it('accepts reworded text and keeps every deterministic field', () => {
    const merged = mergeAiSteps(blueprint.steps, aiRawFrom(blueprint.steps));
    expect(merged).not.toBeNull();
    expect(merged).toHaveLength(blueprint.steps.length);
    merged!.forEach((step, i) => {
      const base = blueprint.steps[i];
      expect(step.title).toMatch(/^AI wording:/);
      expect(step.think).toMatch(/^AI wording only\./);
      // Deterministic fields stay from the step plan.
      expect(step.expectedValue32nds).toBe(base.expectedValue32nds);
      expect(step.unitMode).toBe(base.unitMode);
      expect(step.writeFormula).toBe(base.writeFormula);
      expect(step.thinkCheckQuestion).toEqual(base.thinkCheckQuestion);
      expect(step.doTarget).toBe(base.doTarget);
      expect(step.highlightTarget).toBe(base.highlightTarget);
    });
  });

  it('ignores AI attempts to change the formula or add expected values', () => {
    const raw = aiRawFrom(blueprint.steps) as { steps: Array<Record<string, unknown>> };
    raw.steps[0].writeFormula = 'Spaces = 71 - 64 + 1';
    raw.steps[0].doTarget = 'mark:99';
    raw.steps[0].expectedValue32nds = blueprint.steps[0].expectedValue32nds;
    const merged = mergeAiSteps(blueprint.steps, raw);
    expect(merged).not.toBeNull();
    expect(merged![0].writeFormula).toBe(blueprint.steps[0].writeFormula);
    expect(merged![0].doTarget).toBe(blueprint.steps[0].doTarget);
  });

  it('rejects a changed numeric target, unit, step number, count, or missing field', () => {
    const badValue = aiRawFrom(blueprint.steps) as { steps: Array<Record<string, unknown>> };
    badValue.steps[0].expectedValue32nds = 8; // wrong math
    expect(mergeAiSteps(blueprint.steps, badValue)).toBeNull();

    const badUnit = aiRawFrom(blueprint.steps) as { steps: Array<Record<string, unknown>> };
    badUnit.steps[0].unitMode = 'degrees';
    expect(mergeAiSteps(blueprint.steps, badUnit)).toBeNull();

    const badStepNo = aiRawFrom(blueprint.steps) as { steps: Array<Record<string, unknown>> };
    badStepNo.steps[1].stepNumber = 9;
    expect(mergeAiSteps(blueprint.steps, badStepNo)).toBeNull();

    const short = aiRawFrom(blueprint.steps) as { steps: unknown[] };
    short.steps = short.steps.slice(0, 2);
    expect(mergeAiSteps(blueprint.steps, short)).toBeNull();

    const emptyTitle = aiRawFrom(blueprint.steps) as { steps: Array<Record<string, unknown>> };
    emptyTitle.steps[2].title = '   ';
    expect(mergeAiSteps(blueprint.steps, emptyTitle)).toBeNull();

    expect(mergeAiSteps(blueprint.steps, null)).toBeNull();
    expect(mergeAiSteps(blueprint.steps, { steps: 'no' })).toBeNull();
    expect(mergeAiSteps(blueprint.steps, [1, 2, 3])).toBeNull();
  });

  it('caps AI wording length and refuses non-finite values', () => {
    const long = aiRawFrom(blueprint.steps) as { steps: Array<Record<string, unknown>> };
    long.steps[0].title = 'A'.repeat(300);
    const merged = mergeAiSteps(blueprint.steps, long);
    expect(merged).not.toBeNull();
    expect(merged![0].title.length).toBeLessThanOrEqual(80);

    const nan = aiRawFrom(blueprint.steps) as { steps: Array<Record<string, unknown>> };
    nan.steps[0].expectedValue32nds = 'seven spaces';
    expect(mergeAiSteps(blueprint.steps, nan)).toBeNull();
  });
});

describe('generateAtomicSteps offline fallback and mocked AI', () => {
  it('returns null (use local steps) when the network fails or no key', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    await expect(generateAtomicSteps(blueprint)).resolves.toBeNull();
    expect(fetchMock).toHaveBeenCalled();
  });

  it('returns null when the proxy says 503 (no GEMINI_API_KEY)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, status: 503, json: async () => ({ error: 'No key' }) }));
    await expect(generateAtomicSteps(blueprint)).resolves.toBeNull();
  });

  it('accepts a valid mocked AI reply and rejects one with wrong math', async () => {
    const good = JSON.stringify(aiRawFrom(blueprint.steps));
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(geminiReply(good)));
    const merged = await generateAtomicSteps(blueprint);
    expect(merged).not.toBeNull();
    expect(merged![0].expectedValue32nds).toBe(blueprint.steps[0].expectedValue32nds);

    const badRaw = aiRawFrom(blueprint.steps) as { steps: Array<Record<string, unknown>> };
    badRaw.steps[3].expectedValue32nds = 1;
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(geminiReply(JSON.stringify(badRaw))));
    await expect(generateAtomicSteps(blueprint)).resolves.toBeNull();
  });
});

describe('validateRemedial acceptance check', () => {
  const valid = {
    title: 'Frame spaces check',
    prompt: 'How many gaps are between FR 10 and FR 14?',
    options: ['3', '4', '5'],
    correctIndex: 1,
    explanation: 'Spaces = frame lines - 1. Count the gaps.',
  };

  it('accepts a valid micro-drill and marks it as AI', () => {
    expect(validateRemedial(valid)).toEqual({ ...valid, source: 'ai' });
  });

  it('rejects out-of-range, duplicated, or missing options', () => {
    expect(validateRemedial({ ...valid, correctIndex: 3 })).toBeNull();
    expect(validateRemedial({ ...valid, correctIndex: -1 })).toBeNull();
    expect(validateRemedial({ ...valid, correctIndex: 1.5 })).toBeNull();
    expect(validateRemedial({ ...valid, correctIndex: '1' })).toBeNull();
    expect(validateRemedial({ ...valid, options: ['one'] })).toBeNull();
    expect(validateRemedial({ ...valid, options: ['a', 'b', 'c', 'd', 'e'] })).toBeNull();
    expect(validateRemedial({ ...valid, options: ['same', 'same', 'other'] })).toBeNull();
    expect(validateRemedial({ ...valid, options: ['ok', '   '] })).toBeNull();
  });

  it('rejects missing or empty text fields and non-object input', () => {
    expect(validateRemedial({ ...valid, title: '' })).toBeNull();
    expect(validateRemedial({ ...valid, prompt: '  ' })).toBeNull();
    expect(validateRemedial({ ...valid, explanation: undefined })).toBeNull();
    expect(validateRemedial(null)).toBeNull();
    expect(validateRemedial('text')).toBeNull();
    expect(validateRemedial([])).toBeNull();
  });

  it('generateRemedialDrill returns null offline so the local coach is used', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const step = blueprint.steps[0];
    const mistake: MistakeRecord = {
      stepNumber: step.stepNumber,
      userValue: 8,
      expectedValue: step.expectedValue32nds,
      rawExpr: '71 - 64 + 1',
      instantFeedback: null,
      trapCode: 'off-by-one-spaces',
    };
    await expect(generateRemedialDrill({ problem: blueprint, step, mistake })).resolves.toBeNull();
  });
});

describe('Coach-mode fallback (local remedial and local instructor)', () => {
  it('builds a local remedial for the off-by-one trap', () => {
    const drill = buildLocalRemedial(blueprint.steps[0], 'off-by-one-spaces');
    expect(drill.source).toBe('local');
    expect(drill.options[drill.correctIndex]).toMatch(/8 spaces/);
  });

  it('builds a real-boat wrong-direction remedial with lower FR = FWD', () => {
    const drill = buildLocalRemedial(boat.steps[3], 'wrong-direction', {
      datumFrame: 26,
      targetFrame: 18,
      expectedDirection: 'FWD',
      forwardIsIncreasing: false,
    });
    expect(drill.source).toBe('local');
    expect(drill.prompt).toMatch(/lower FR = FWD/i);
    expect(drill.prompt).not.toMatch(/frame numbers increase FWD/i);
    expect(drill.options[0]).toMatch(/lower frame numbers/i);
    expect(drill.correctIndex).toBe(0);
  });

  it('builds a classroom wrong-direction remedial with higher FR = FWD', () => {
    const drill = buildLocalRemedial(blueprint.steps[3], 'wrong-direction', {
      datumFrame: 64,
      targetFrame: 71,
      expectedDirection: 'FWD',
    });
    expect(drill.prompt).toMatch(/higher FR = FWD/i);
    expect(drill.options[0]).toMatch(/higher frame numbers/i);
  });

  it('falls back to the step think check for other traps', () => {
    const drill = buildLocalRemedial(blueprint.steps[1], 'feet-x10');
    expect(drill.source).toBe('local');
    expect(drill.options.length).toBeGreaterThanOrEqual(2);
  });

  it('answers chat offline with the local instructor reply', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    const context = {
      problemTitle: blueprint.title,
      problemPrompt: blueprint.prompt,
      step: blueprint.steps[0],
      stepNumber: 1,
      totalSteps: blueprint.steps.length,
      phase: 'write' as const,
      tape: [],
      recentMistakes: [],
    };
    const local = await askInstructor('I need a hint', context);
    expect(local.source).toBe('local');
    expect(local.reply).toMatch(/Hint for step 1/);
    expect(buildLocalInstructorReply('hello', context)).toMatch(/Formula:/);
  });

  it('uses AI text when the proxy answers', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(geminiReply('Count the gaps, then try again.')));
    const context = {
      problemTitle: blueprint.title,
      problemPrompt: blueprint.prompt,
      step: blueprint.steps[0],
      stepNumber: 1,
      totalSteps: blueprint.steps.length,
      phase: 'write' as const,
      tape: [],
      recentMistakes: [],
    };
    const ai = await askInstructor('hint?', context);
    expect(ai).toEqual({ reply: 'Count the gaps, then try again.', source: 'ai' });
  });
});

describe('step plan integrity', () => {
  it('AI wording can never change the expected values of a preset problem', () => {
    const before = JSON.stringify(blueprint.steps.map((s) => [s.stepNumber, s.expectedValue32nds, s.unitMode, s.writeFormula]));
    const merged = mergeAiSteps(blueprint.steps, aiRawFrom(blueprint.steps));
    expect(merged).not.toBeNull();
    const after = JSON.stringify(merged!.map((s) => [s.stepNumber, s.expectedValue32nds, s.unitMode, s.writeFormula]));
    expect(after).toBe(before);
  });
});
