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
