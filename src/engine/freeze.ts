/**
 * Time-Freeze text. First miss on a box: name the broken step, give the method in words, and show it
 * worked on DIFFERENT numbers. It never shows this problem's value for that box. Second miss on the
 * same box: reveal the value, then a fresh random rep of the skill is required.
 */
import { MATH_IMPLS, mulberry32, solvedEntries } from './mathDoors';
import type { BlankInst, DoorEntry, Entries, Params, ProblemInst, StepInst, StepTemplate } from './types';

export interface FirstMissFreeze {
  /** What broke, in words (no numbers from this problem). */
  broken: string;
  /** The method for this step, in words. */
  method: string;
  /** The method worked on different numbers. */
  examples: { prompt: string; text: string }[];
}

/**
 * Wider example numbers for the freeze only (never drilled or scored): used when the door's own
 * generator cannot give an example free of this box's value (e.g. a value of 1 in Adding Fractions).
 */
const LOOSE_EXAMPLES: Record<string, (rnd: () => number) => Params> = {
  'frac-add': (rnd) => {
    const bots = [3, 4, 5, 6, 8, 9, 12, 16];
    const b = bots[Math.floor(rnd() * bots.length)];
    const d = bots[Math.floor(rnd() * bots.length)];
    return { a: 2 + Math.floor(rnd() * (b - 2)), b, c: 2 + Math.floor(rnd() * (d - 2)), d };
  },
};

/** Number tokens in a text: "4.75", "12", "0". */
export function numberTokens(text: string): string[] {
  return text.match(/\d+(?:\.\d+)?/g) ?? [];
}

function blankOf(step: StepInst, blankId: string): BlankInst | undefined {
  return step.blanks.find((b) => b.id === blankId);
}

/** Values from this problem that a first-miss freeze must not show for this box. */
export function leakValues(step: StepInst, blankId: string, e: Entries): string[] {
  const bl = blankOf(step, blankId);
  if (!bl) return [];
  if (bl.leak) return bl.leak(e).filter((v) => v !== '');
  if (bl.kind === 'num' || bl.kind === 'dec') {
    const a = bl.answer(e);
    return a === '' ? [] : [a];
  }
  return [];
}

function clean(text: string): string {
  return text.replace(/^Step \d+,\s*/, '');
}

function tplOf(door: DoorEntry, id: string): StepTemplate | undefined {
  return door.steps.find((s) => s.id === id);
}

/** Build the first-miss freeze for step `stepIdx`, box `blankId` of `inst`. */
export function firstMissFreeze(door: DoorEntry, inst: ProblemInst, stepIdx: number, blankId: string, e: Entries): FirstMissFreeze {
  const step = inst.steps[stepIdx];
  const tpl = tplOf(door, step.tpl);
  const broken = clean(tpl?.coach_broken_step ?? step.title);
  const method = tpl?.instruction ?? '';
  const impl = MATH_IMPLS[door.id];
  const examples: FirstMissFreeze['examples'] = [];
  if (!impl) return { broken, method, examples };
  // Rule constants written in the method itself (e.g. "10 or more", "write 1") are the method, not a leak.
  const ruleTokens = new Set(numberTokens(method));
  if (door.id === 'fab-location') ruleTokens.add('4'); // verified four-foot Buttock-line spacing is a rule, not an answer leak
  const leakedValues = leakValues(step, blankId, e);
  const banned = new Set(leakedValues.filter((v) => !ruleTokens.has(v)));
  const curKey = impl.key(inst.params);
  const sameNums = (a: string, b: string) => {
    const aNums = numberTokens(a);
    const bNums = numberTokens(b);
    if (aNums.length === 0 && bNums.length === 0) {
      return a.trim().replace(/\s+/g, ' ').toLowerCase() === b.trim().replace(/\s+/g, ' ').toLowerCase();
    }
    return aNums.sort().join(' ') === bNums.sort().join(' ');
  };
  const curShow = step.show(solvedEntries(inst, stepIdx));
  const ok = (text: string) => !numberTokens(text).some((tok) => banned.has(tok));
  // Carry: show both outcomes (one carry, one no carry) so the example never decides this column.
  const wantKinds: (string | null)[] = step.tpl === 'carry' ? ['carry', 'none'] : [null];
  const salt = [...curKey].reduce((h, ch) => (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0, 7);
  for (const want of wantKinds) {
    const loose = LOOSE_EXAMPLES[door.id];
    for (let i = 1; i <= 600; i += 1) {
      const rnd = mulberry32((salt + i * 2654435761) >>> 0);
      const params = i > 300 && loose ? loose(rnd) : impl.gen(rnd, [curKey]);
      if (impl.key(params) === curKey) continue;
      const ex = impl.build(params);
      const cands = ex.steps
        .map((s, idx) => ({ s, idx }))
        .filter(({ s }) => s.tpl === step.tpl)
        // Prefer the same column / position when the door repeats a step.
        .sort((a, b) => Number(b.s.id === step.id) - Number(a.s.id === step.id));
      let found = false;
      for (const { s, idx } of cands) {
        const exEntries = solvedEntries(ex, idx);
        if (want) {
          const carries = s.blanks[0].answer(exEntries) === '1';
          if ((want === 'carry') !== carries) continue;
        }
        const text = s.show(exEntries);
        if (!ok(text) || !ok(ex.prompt) || sameNums(text, curShow)) continue;
        examples.push({ prompt: ex.prompt, text });
        found = true;
        break;
      }
      if (found) break;
    }
  }
  if (examples.length === 0 && door.id === 'fab-location') {
    const p = inst.params;
    const frame = Number(p.frame);
    const axisFeet = Number(p.axisFeet);
    const buttockFeet = Number(p.buttockFeet);
    const existingValue = Number(p.existingValue);
    const avoidAnswer = new Set(leakedValues);
    const choose = (values: number[], current: number) => values.find((value) => value !== current && !avoidAnswer.has(String(value))) ?? values.find((value) => !avoidAnswer.has(String(value))) ?? values[0];
    const altParams: Params = {
      ...p,
      frame: choose([20, 21, 22, 23, 24, 25], frame),
      axisFeet: choose([1, 2, 3, 4], axisFeet),
      buttockFeet: choose([4, 8, 12], buttockFeet),
      existingValue: choose(p.existingUnit === 'ft' ? [1, 2, 3, 4, 5] : [6, 7, 8, 9, 10], existingValue),
      existingUnit: p.existingUnit === 'ft' ? 'in' : 'ft',
      view: p.view === 'LOOKING FORWARD' ? 'LOOKING AFT' : 'LOOKING FORWARD',
      axisSide: p.axisSide === 'AMA' ? 'BMA' : 'AMA',
      buttockSide: p.buttockSide === 'PORT' ? 'STARBOARD' : 'PORT',
    };
    const ex = impl.build(altParams);
    const idx = ex.steps.findIndex((s) => s.tpl === step.tpl);
    if (idx >= 0) {
      const s = ex.steps[idx];
      const text = s.show(solvedEntries(ex, idx));
      if (ok(text) && ok(ex.prompt) && !sameNums(text, curShow) && ex.prompt !== inst.prompt) {
        examples.push({ prompt: ex.prompt, text });
      }
    }
  }
  return { broken, method, examples };
}

/** The value text revealed on a second miss. */
export function revealValue(step: StepInst, blankId: string, e: Entries): string {
  const bl = blankOf(step, blankId);
  if (!bl) return '';
  if (bl.kind === 'mark') return 'cross it out';
  if (bl.kind === 'calc') return step.calc ? step.calc.keys(e).join(' ') : '';
  if (bl.kind === 'col') return 'the point column, straight under the lined-up points';
  const a = bl.answer(e);
  return a === '' ? 'leave it empty' : a;
}

/** Plain text of a first-miss freeze body (what the learner reads). */
export function firstMissText(f: FirstMissFreeze): string {
  const ex = f.examples.map((x) => `Example with different numbers (${x.prompt}): ${x.text}`).join(' ');
  return `Broken: ${f.broken} Method: ${f.method} ${ex}`.trim();
}
