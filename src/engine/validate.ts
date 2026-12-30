/** Registry validation: every door and step carries every field the spec requires. */
import { MATH_IMPLS } from './mathDoors';
import { buildJobProblem } from './jobDoors';
import type { DoorEntry, StepTemplate } from './types';

const DOOR_TYPES = ['math', 'blueprint', 'manufacturing', 'installation', 'spots-dots', 'boat', 'classroom', 'test'];
const STEP_STRING_FIELDS: (keyof StepTemplate)[] = [
  'id',
  'title',
  'before_state',
  'instruction',
  'why',
  'check',
  'after_state',
  'highlight_target',
  'coach_broken_step',
  'common_trap',
  'mistake_ledger_key',
];
const FORBIDDEN_AS_FACT = [/s\s*=\s*1\/2\s*t/i, /\brfr\s*(77|65)\b/i, /\bJ0039[JK]\b/];

export function validateRegistry(doors: readonly DoorEntry[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const d of doors) {
    const at = `door ${d.id}`;
    if (!d.id || ids.has(d.id)) errors.push(`${at}: missing or duplicate id`);
    ids.add(d.id);
    if (!d.title?.trim()) errors.push(`${at}: no title`);
    if (!Array.isArray(d.aliases) || d.aliases.length === 0 || d.aliases.some((a) => !a.trim())) errors.push(`${at}: aliases missing`);
    if (!DOOR_TYPES.includes(d.door_type)) errors.push(`${at}: bad door_type`);
    if (d.source_status !== 'VERIFIED' && d.source_status !== 'UNVERIFIED') errors.push(`${at}: bad source_status`);
    if (d.source_status === 'UNVERIFIED' && d.scored) errors.push(`${at}: UNVERIFIED but scored`);
    if (d.scored && d.source_status !== 'VERIFIED') errors.push(`${at}: scored without VERIFIED`);
    if (!d.status_note?.trim()) errors.push(`${at}: no status_note`);
    if (!d.source?.trim()) errors.push(`${at}: no source`);
    if (!d.scene_mode) errors.push(`${at}: no scene_mode`);
    if (!d.mistake_ledger_key?.trim()) errors.push(`${at}: no mistake_ledger_key`);
    if (d.install_gate && (!d.prerequisite || !doors.some((x) => x.id === d.prerequisite))) errors.push(`${at}: install_gate without a real prerequisite`);
    if (d.engine === 'math') {
      if (!d.twin_id) errors.push(`${at}: math door without twin_id`);
      if (!MATH_IMPLS[d.id]) errors.push(`${at}: math door without a generator`);
      if (d.door_type === 'math' && !d.calculator_key_sequence) errors.push(`${at}: arithmetic math door without calculator_key_sequence`);
    }
    if (!Array.isArray(d.steps) || d.steps.length === 0) errors.push(`${at}: no steps`);
    const stepIds = new Set<string>();
    for (const s of d.steps ?? []) {
      const sat = `${at} step ${s.id}`;
      if (stepIds.has(s.id)) errors.push(`${sat}: duplicate step id`);
      stepIds.add(s.id);
      for (const f of STEP_STRING_FIELDS) {
        const v = s[f];
        if (typeof v !== 'string' || !v.trim()) errors.push(`${sat}: missing ${String(f)}`);
      }
      if (!Array.isArray(s.procedure_order) || s.procedure_order.length === 0) errors.push(`${sat}: no procedure_order`);
      if (!Array.isArray(s.blank_fields) || s.blank_fields.length === 0) errors.push(`${sat}: no blank_fields`);
      const text = [s.instruction, s.why, ...s.procedure_order].join(' ');
      for (const re of FORBIDDEN_AS_FACT) if (re.test(text)) errors.push(`${sat}: forbidden rule taught as fact (${re})`);
      if (d.source_status === 'VERIFIED' && /UNVERIFIED|CANNOT DETERMINE/.test(text)) errors.push(`${sat}: VERIFIED door with placeholder text`);
    }
    // Every generated step must map to a template of this door.
    if (d.engine === 'math' && MATH_IMPLS[d.id]) {
      const inst = MATH_IMPLS[d.id].build(MATH_IMPLS[d.id].twin);
      for (const s of inst.steps) if (!stepIds.has(s.tpl)) errors.push(`${at}: generated step ${s.id} has no template ${s.tpl}`);
    }
    if (d.engine === 'job' || d.engine === 'placeholder') {
      const inst = buildJobProblem(d.id);
      if (inst.steps.length !== d.steps.length) errors.push(`${at}: job steps do not match templates`);
    }
  }
  return errors;
}
