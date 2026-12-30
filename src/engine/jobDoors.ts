/**
 * Job doors and placeholder doors use the same step contract as math doors.
 * Every worked value is SAMPLE / generic. Every door is UNVERIFIED + unscored.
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
const FLAGS_NOTE =
  'FLAGGED UNSCORED — no answer is drilled: RFR 77 (book says frame line at aft side) vs RFR 65 (other book page says aft side at FR 65) — the pages disagree, do not pick one; J0039 J/E (Sheet 19) vs K/F (JSI) — stop and ask, do not drill a chosen pair; bevel 6-3 inference; C1V.2 root/angle UNVERIFIED. Confirm with the book, blueprint, or instructor.';

const DATA: Record<string, Record<string, JobStepData>> = {
  blueprint: {
    'find-title': { options: ['Title block', 'Notes area', 'Front view'], answer: 'Title block', note: 'SAMPLE sheet drawn for practice. Not an EB drawing.' },
    'find-mark': { options: ['P-1', 'SHEET 2', 'NOTE 1'], answer: 'P-1', note: 'The sample part is labelled on the drawing.' },
    'epl-row': {
      options: [
        'SAMPLE-P1 · SAMPLE-A1 · Sheet 19 · Zone 2C · sample steel',
        'SAMPLE-P2 · SAMPLE-A1 · Sheet 19 · Zone 3C · sample steel',
        'SAMPLE-P3 · SAMPLE-A1 · Sheet 20 · Zone 2C · sample steel',
      ],
      answer: 'SAMPLE-P1 · SAMPLE-A1 · Sheet 19 · Zone 2C · sample steel',
      note: 'SAMPLE EPL rows. Match every character of the piece mark, then read across that one row only. Not an EB parts list.',
    },
    'jsi-row': {
      options: [
        'SAMPLE-J1 · Sheet 19 · Zone 2C · sample steel · SAMPLE-WS',
        'SAMPLE-J2 · Sheet 20 · Zone 2C · sample steel · SAMPLE-WS',
        'SAMPLE-J3 · Sheet 19 · Zone 3C · sample steel · SAMPLE-WS',
      ],
      answer: 'SAMPLE-J1 · Sheet 19 · Zone 2C · sample steel · SAMPLE-WS',
      note: 'SAMPLE JSI rows. The joint row must agree with the EPL sheet and zone. Weld size and tolerance are UNVERIFIED.',
    },
    'chain-check': { note: 'SAMPLE chain only: piece mark → EPL row → JSI row → sheet/zone → view → dimension from its named datum. Never scale the drawing. EB reading order awaits the book/blueprint/instructor.' },
    flags: { note: FLAGS_NOTE },
  },
  'j0039-test': {
    'j0039-run-1': { note: 'SAMPLE extent-only view. This is not the J0039 source drawing.' },
    'j0039-run-2': { note: 'SAMPLE extent-only view. The J0039 J/E versus K/F reference conflict remains unresolved.' },
    'j0039-run-3': { note: 'SAMPLE extent-only view. Weld size, bevel, root, angle, and procedure are not supplied.' },
    'j0039-flat-edge': { note: 'SAMPLE extent-only view. The flat fourth edge remains unwelded.' },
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
    'measure-piece': { note: 'SAMPLE only. Measure the sample length and width. Real EB dimensions, tolerances, and spacing are UNVERIFIED and never guessed.' },
    'mark-piece': { note: 'SAMPLE piece identity mark only. The six-marking sequence is sample order; exact EB marking detail is UNVERIFIED.' },
    'mark-reference': { note: 'FLAGGED UNSCORED: BAJ / datum term, format, and placement are UNVERIFIED. Confirm the term and its place on the piece with the blueprint or instructor; no guess is taught.' },
    'mark-weld': { note: `${FLAGS_NOTE} 3 SIDES = weld extent; bevel = edge prep is separate.` },
    'mark-arrow': { note: 'SAMPLE arrow place and direction only. Exact EB arrow place, edge, and direction are UNVERIFIED.' },
    'check-marks': { note: 'Teacher check required before release. SAMPLE sequence only; EB marking procedure, tolerances, and page ranges are UNVERIFIED.' },
  },
  installation: {
    orient: { options: [LOW, 'Toward the high frame numbers', 'Toward the door I came in'], answer: LOW },
    'offset-total': {
      note: 'SAMPLE offsets: 3/8 in and 1/8 in. Generic practice numbers, not a real layout. Adding Fractions book method UNVERIFIED.',
      needsMath: { door: 'frac-add', params: INSTALL_OFFSETS, label: 'Do the math: 3/8 + 1/8' },
      frac: { top: 1, bot: 2 },
    },
    'fit-centerline': {
      options: ['The marked centerline / main axis on the sample work', 'The edge of the bench', 'The door I came in'],
      answer: 'The marked centerline / main axis on the sample work',
      note: 'SAMPLE: set the piece from the marked centerline / main axis. Spacing and offsets come from the real drawing or instructor, never invented here.',
    },
    'fit-tolerance': { note: 'FLAGGED UNSCORED: tolerance, clearance, and spacing values are UNVERIFIED. Use the real drawing or instructor; no remembered tolerance is taught.' },
    'weld-points': {
      options: ['The JSI joint row and its weld symbol', 'A remembered weld rule', 'The edge of the bench'],
      answer: 'The JSI joint row and its weld symbol',
      note: 'SAMPLE: the JSI row names the joint, material, and weld symbol; weld size, procedure, and WPS callout stay UNVERIFIED.',
    },
    'weld-check': { note: 'Teacher / instructor check is required after fit and weld points. Recognition only; never live-work authorization.' },
    'fit-weld': { note: 'FLAGGED UNSCORED: exact fit-up, tolerance, weld size, and weld procedure await the book, blueprint, or instructor. Nothing here authorizes live work.' },
  },
  'spots-dots': {
    'find-centerline': { options: ['CL', 'Plate edge', 'Frame line'], answer: 'CL', note: 'SAMPLE plate with a line labelled CL.' },
    rules: { note: 'FLAGGED UNSCORED: spot, dot, cross, and tolerance rules await the book, blueprint, or instructor; no tolerance is guessed.' },
  },
  boat: {
    'find-bulkhead': {
      options: ['The wall across the boat near my piece', 'The curved hull', 'The far end of the boat'],
      answer: 'The wall across the boat near my piece',
      note: 'SAMPLE schematic. No real dimensions or spacing are invented.',
    },
    forward: { options: [LOW, 'Toward the high frame numbers'], answer: LOW },
    next: { options: ['Port / starboard', 'Weld the piece', 'Measure the boat'], answer: 'Port / starboard' },
  },
  classroom: {
    walls: { options: ['3', '4', '6'], answer: '4', note: 'SAMPLE schematic. Picture 08 is missing; no cell dimensions or spacing are invented.' },
    forward: { options: [LOW, 'Toward the high frame numbers'], answer: LOW, note: 'SAMPLE schematic. Whole real cell layout awaits the book/blueprint/instructor.' },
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
