/**
 * Job doors and placeholder doors use the same step contract as math doors.
 * Every value here is SAMPLE / generic and every door is UNVERIFIED + unscored.
 */
import { intOf } from './rational';
import { getDoor } from './registry';
import type { DoorEntry, Entries, Params, ProblemInst, StepInst, StepTemplate } from './types';

interface JobStepData {
  options?: string[];
  answer?: string;
  note?: string;
  needsMath?: { door: string; params: Params; label: string };
  /** For num steps: expected top/bottom. */
  frac?: { top: number; bot: number };
}

export const MANUFACTURING_DECIMAL = '0.375';
export const INSTALL_OFFSETS: Params = { a: 3, b: 8, c: 1, d: 8 };

const LOW = 'Toward the low frame numbers';
const DATA: Record<string, Record<string, JobStepData>> = {
  blueprint: {
    'find-title': { options: ['Title block', 'Notes area', 'Front view'], answer: 'Title block', note: 'SAMPLE sheet drawn for practice. Not an EB drawing.' },
    'find-mark': { options: ['P-1', 'SHEET 2', 'NOTE 1'], answer: 'P-1', note: 'The sample part is labelled on the drawing.' },
  },
  manufacturing: {
    'match-piece': {
      options: ['Line A · P-1 · 0.375 in', 'Line B · P-2 · 0.5 in', 'Line C · P-3 · 0.75 in'],
      answer: 'Line A · P-1 · 0.375 in',
      note: 'SAMPLE: the piece on the bench is marked P-1. SAMPLE list lines A–C. Generic numbers, not an EB specification.',
    },
    'size-fraction': {
      note: `SAMPLE list size: ${MANUFACTURING_DECIMAL} in. Write it as a fraction in lowest terms.`,
      needsMath: { door: 'dec-to-frac', params: { decimal: MANUFACTURING_DECIMAL }, label: `Do the math: ${MANUFACTURING_DECIMAL} to a fraction` },
      frac: { top: 3, bot: 8 },
    },
  },
  installation: {
    orient: { options: [LOW, 'Toward the high frame numbers', 'Toward the door I came in'], answer: LOW },
    'offset-total': {
      note: 'SAMPLE offsets: 3/8 in and 1/8 in. Generic practice numbers, not a real layout.',
      needsMath: { door: 'frac-add', params: INSTALL_OFFSETS, label: 'Do the math: 3/8 + 1/8' },
      frac: { top: 1, bot: 2 },
    },
  },
  'spots-dots': {
    'find-centerline': { options: ['CL', 'Plate edge', 'Frame line'], answer: 'CL', note: 'SAMPLE plate with a line labelled CL.' },
  },
  boat: {
    'find-bulkhead': {
      options: ['The wall across the boat near my piece', 'The curved hull', 'The far end of the boat'],
      answer: 'The wall across the boat near my piece',
    },
    forward: { options: [LOW, 'Toward the high frame numbers'], answer: LOW },
    next: { options: ['Port / starboard', 'Weld the piece', 'Measure the boat'], answer: 'Port / starboard' },
  },
  classroom: {
    walls: { options: ['3', '4', '6'], answer: '4' },
    forward: { options: [LOW, 'Toward the high frame numbers'], answer: LOW },
  },
};

function buildStep(door: DoorEntry, tpl: StepTemplate): StepInst {
  const d = DATA[door.id]?.[tpl.id] ?? {};
  const kind = tpl.blank_fields[0].kind;
  if (d.frac) {
    const { top, bot } = d.frac;
    return {
      id: tpl.id, tpl: tpl.id, title: tpl.title,
      blanks: [
        { id: 'top', label: tpl.blank_fields[0].label, kind: 'num', answer: () => String(top) },
        { id: 'bot', label: tpl.blank_fields[1].label, kind: 'num', answer: () => String(bot) },
      ],
      firstWrong: (e: Entries) => (intOf(e.top) !== top ? 'top' : intOf(e.bot) !== bot ? 'bot' : null),
      show: () => `${top}/${bot}`,
      fix: () => `${tpl.coach_broken_step} Use “Do the math” and copy your reduced top and bottom.`,
      spot: [tpl.highlight_target],
      needsMath: d.needsMath,
      note: d.note,
    };
  }
  if (kind === 'choice' && d.options && d.answer) {
    const answer = d.answer;
    return {
      id: tpl.id, tpl: tpl.id, title: tpl.title,
      blanks: [{ id: tpl.blank_fields[0].id, label: tpl.blank_fields[0].label, kind: 'choice', options: d.options, answer: () => answer }],
      firstWrong: (e: Entries) => (e[tpl.blank_fields[0].id] === answer ? null : tpl.blank_fields[0].id),
      show: () => answer,
      fix: () => tpl.coach_broken_step,
      spot: [tpl.highlight_target],
      note: d.note,
    };
  }
  // mark (acknowledge) step
  const id = tpl.blank_fields[0].id;
  return {
    id: tpl.id, tpl: tpl.id, title: tpl.title,
    blanks: [{ id, label: tpl.blank_fields[0].label, kind: 'mark', answer: () => '1' }],
    firstWrong: (e: Entries) => (e[id] === '1' ? null : id),
    show: () => 'Marked.',
    fix: () => tpl.coach_broken_step,
    spot: [tpl.highlight_target],
    note: d.note,
  };
}

export function buildJobProblem(doorId: string): ProblemInst {
  const door = getDoor(doorId);
  if (!door) throw new Error(`Unknown door ${doorId}`);
  return {
    doorId: door.id,
    params: {},
    prompt: door.title,
    paper: [],
    steps: door.steps.map((tpl) => buildStep(door, tpl)),
    answer: '',
  };
}
