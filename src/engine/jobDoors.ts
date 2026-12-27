/**
 * Job doors and placeholder doors use the same step contract as math doors.
 * Safety and Tools/Torch content is traced from the book (front matter safety, Ch. 4 torch).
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
  safety: {
    jha: {
      options: ['Job Hazard Analysis (JHA)', 'No analysis needed', 'Only a tool list'],
      answer: 'Job Hazard Analysis (JHA)',
      note: 'Book safety requirement: complete a JHA at the start of every shift for your work area. Recognition only.',
    },
    clothing: {
      options: ['Long pants + long-sleeve natural-fiber shirt + welding jacket', 'Shorts + synthetic shirt', 'Sweatpants + hoodie'],
      answer: 'Long pants + long-sleeve natural-fiber shirt + welding jacket',
      note: 'Book shop requirements: natural cotton/wool, no shorts, no synthetics, dark long-sleeve shirt in the lab, welding jacket in lab and production.',
    },
    boots: {
      options: ['5 inches minimum', '3 inches minimum', 'No minimum'],
      answer: '5 inches minimum',
      note: 'Book shop requirements: all-leather steel/composite toe, minimum 5 inches high, heel between 3/8 and 1-1/2 inches; pant leg covers tongue and laces.',
    },
    eyes: {
      options: ['Flash burn to the eyes', 'Only a sunburn on the arm', 'No effect'],
      answer: 'Flash burn to the eyes',
      note: 'Book: arc UV causes arc burn to skin and flash burn to eyes. Never view an arc directly or indirectly without a helmet and face shield; helmet lens minimum shade 10.',
    },
    hearing: {
      options: ['Earplugs', 'Ear buds', 'No protection'],
      answer: 'Earplugs',
      note: 'Book: earplugs are required and provided in the lab. Ear buds are not acceptable hearing protection and shall not be worn.',
    },
    grinding: {
      options: ['Goggles + face shield + shroud', 'Safety glasses only', 'Gloves only'],
      answer: 'Goggles + face shield + shroud',
      note: 'Book: grinding requires goggles with a face shield and shroud. Shroud: long side across the face shield, short side hangs down (sample recognition; follow the figure and instructor).',
    },
    hotwork: {
      options: ['Nonflammable blankets over nearby flammables', 'Nothing; sparks stay nearby', 'A paper towel'],
      answer: 'Nonflammable blankets over nearby flammables',
      note: 'Book: molten sparks can exceed 9,900°F and travel far; cover nearby flammables with nonflammable blankets and tell the instructor if overheated.',
    },
    'ppe-matrix': {
      options: ['Welding/tacking, burning, grinding, sanding', 'Burning only', 'Sanding only'],
      answer: 'Welding/tacking, burning, grinding, sanding',
      note: 'FLAGGED UNSCORED: PPE Matrix safety shoes row is X in all four task columns. The matrix is scanned at an angle — verify with the printed book / instructor.',
    },
    'stop-work': {
      note: 'Book: replace any and all damaged PPE before a task, ask the instructor when unsure. Safety / PPE reference only; never work authorization. EB / instructor overrides the book.',
    },
  },
  tools: {
    setup: {
      options: ['To the side of the valve', 'Directly in front of the valve', 'Behind the torch tip'],
      answer: 'To the side of the valve',
      note: 'Book set-up: inspect, caps off, crack valves standing to the side, trace lines, regulators on with adjusting screws backed off, hoses to torch with ID tags, do not overtighten. Recognition only.',
    },
    adjust: {
      options: ['35 PSI oxygen / 5 PSI propane', '5 PSI oxygen / 35 PSI propane', 'Oxygen only, no fuel'],
      answer: '35 PSI oxygen / 5 PSI propane',
      note: 'Book training settings: 35 PSI oxygen / 5 PSI propane; propane cylinder about 1-1/2 turns. Line pressure Drop Test is mandatory every time a torch is set up: close supply valves, steady needle passes, drop = leak.',
    },
    light: {
      options: ['Striker', 'Cigarette lighter', 'Match'],
      answer: 'Striker',
      note: 'Book: striker is the only safe way to light a torch. Open fuel about 1/4 turn, light with striker, adjust to neutral flame (clear blue), then trim the feather with cutting oxygen.',
    },
    cut: {
      options: ['Bright cherry red', 'Dull grey', 'Blue'],
      answer: 'Bright cherry red',
      note: 'Book cutting: draw a soapstone line, preheat to kindling temperature (bright cherry red), squeeze cutting oxygen, hold tip vertically at an even distance, advance at uniform speed.',
    },
    secure: {
      options: ['Fuel off first, then oxygen', 'Oxygen off first, then fuel (normal)', 'Leave both open to bleed'],
      answer: 'Fuel off first, then oxygen',
      note: 'Book normal securing: fuel off first, then oxygen; supply off; bleed lines; back off regulators; disconnect.',
    },
    backfire: {
      options: ['Close fuel valve, then oxygen; find the cause', 'Close oxygen first, then fuel', 'Ignore it and relight'],
      answer: 'Close fuel valve, then oxygen; find the cause',
      note: 'Book: backfire = rapid popping, flame goes out and re-ignites. Close fuel valve, then oxygen; find and fix the cause before relighting.',
    },
    flashback: {
      options: ['Oxygen valve first, then fuel', 'Fuel valve first, then oxygen', 'Neither; keep cutting'],
      answer: 'Oxygen valve first, then fuel',
      note: 'Book: flashback = loud whistle or shrill hissing; fire burns back into the mixing chamber and hoses. Close OXYGEN valve first, then fuel — the only exception to normal securing. Cause: improper gas pressure. Check valves help prevent it.',
    },
    oxygen: {
      options: ['Never use oxygen for cleaning or ventilation', 'Use oxygen to blow off dust', 'Use oxygen to ventilate a tank'],
      answer: 'Never use oxygen for cleaning or ventilation',
      note: 'Book general safety: never use oxygen for cleaning or ventilation; oxygen under pressure accumulates and makes any flame burn violently. Never heat concrete directly.',
    },
    stop: {
      note: 'Simulation / recognition only. This door never authorizes live torch work. Exact settings, tip charts, and procedures must be checked with the printed book and instructor.',
    },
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
