import { firstMissFreeze } from './freeze';
import type { DoorEntry, Entries, ProblemInst } from './types';

export interface LessonHintLadder {
  clue: string;
  firstStep: string;
  example: { prompt: string; text: string } | null;
}

/**
 * Build the optional hint ladder only for source-verified math lessons.
 * The parallel example is generated with the same leak protections as Time-Freeze:
 * it uses different numbers and never reveals this step's answer.
 */
export function buildLessonHintLadder(
  door: DoorEntry,
  inst: ProblemInst,
  stepIndex: number,
  entries: Entries,
): LessonHintLadder | null {
  if (door.engine !== 'math' || door.source_status !== 'VERIFIED' || !door.scored) return null;
  const step = inst.steps[stepIndex];
  const template = step && door.steps.find((item) => item.id === step.tpl);
  const blank = step?.blanks[0];
  if (!step || !template || !blank) return null;

  const freeze = firstMissFreeze(door, inst, stepIndex, blank.id, entries);
  return {
    clue: `${template.before_state} Watch for: ${template.common_trap}`,
    firstStep: template.procedure_order[0] ?? template.instruction,
    example: freeze.examples[0] ?? null,
  };
}

/** Fade one rung after a clean solo rep; restore one rung after a rep that needed help. */
export function nextHelpAmount(current: number, clean: boolean): number {
  const safe = Math.max(0, Math.min(3, Math.trunc(Number.isFinite(current) ? current : 3)));
  return clean ? Math.max(0, safe - 1) : Math.min(3, safe + 1);
}

/** 0 = no hint, 1 = clue, 2 = clue + first step, 3 = full ladder. */
export function visibleHintSteps(hints: LessonHintLadder, helpAmount: number): { label: string; text: string }[] {
  const amount = Math.max(0, Math.min(3, Math.trunc(Number.isFinite(helpAmount) ? helpAmount : 3)));
  if (amount === 0) return [];
  const steps = [{ label: 'Clue', text: hints.clue }];
  if (amount >= 2) steps.push({ label: 'First step', text: hints.firstStep });
  if (amount >= 3) steps.push({ label: 'Parallel example', text: hints.example ? `${hints.example.prompt} → ${hints.example.text}` : 'No safe parallel example is available for this step.' });
  return steps;
}
