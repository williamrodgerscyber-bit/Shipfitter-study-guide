/**
 * Single topic/lesson registry for the phone-first Lessons screen.
 *
 * This registry is the only source for Lessons cards and their linked drills.
 * All numbers are made-up training values. Book truth is UNVERIFIED unless it
 * is already verified in this repo/thread. UNVERIFIED items are unscored and
 * never link to a scored drill.
 */

import type { PracticeMode } from '../types/tutor';

export type LessonStatus = 'training' | 'unverified';

export type LessonShape = 'span' | 'cut' | 'tape' | 'center' | 'dimension' | 'direction';

export interface LessonChips {
  datum: string;
  piece: string;
  material: string;
}

export interface LessonWhy {
  id: string;
  question: string;
  answer: string;
  /** A wrong reason the learner can pick. The coach corrects it exactly. */
  wrong: string;
  rule: string;
  math: string[];
  spotlight: string;
}

export interface LessonMathStep {
  label: string;
  work: string;
  result: string;
}

export interface LessonTwin {
  question: string;
  byHand: LessonMathStep[];
  answer: string;
}

export interface LessonCheck {
  /** Name of the scored step, used in exact coaching. */
  step: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  /** words shown when a wrong option is picked. Keyed by option index. */
  wrongWhy: Record<number, string>;
  /** Exact method with the correct value. */
  method: string;
}

export interface LessonDrillLink {
  kind: 'preset' | 'decimal';
  id: string;
  label: string;
}

export interface LessonDef {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  /** 'training' = made-up numbers with math verified in this repo. 'unverified' = unscored. */
  status: LessonStatus;
  scored: boolean;
  source: string;
  linkedDrill: LessonDrillLink | null;
  keywords: string[];
  chips: LessonChips;
  leadFitter: { problem: string; answer: string; spotlight: string };
  why: LessonWhy[];
  how: LessonMathStep[];
  howAnswer: string;
  twin: LessonTwin;
  tapeRule: string[];
  cheat: LessonMathStep[];
  shopRule: string;
  blueprint: string[];
  check: LessonCheck;
  shape: LessonShape;
  handMath: { lineA: string; lineB: string; result: string };
}

export interface UnverifiedItem {
  id: string;
  label: string;
  note: string;
}

/** Unresolved or unverified items. They never start a scored drill and never gate progress. */
export const UNVERIFIED_ITEMS: UnverifiedItem[] = [
  {
    id: 'rfr-77-65',
    label: 'RFR 77/65',
    note: 'UNVERIFIED · not scored. No drill uses it.',
  },
  {
    id: 'j0039j-k',
    label: 'J0039J (3 SIDES) vs J0039K (2 SIDES)',
    note: 'Conflict: UNVERIFIED · not scored. No drill uses it.',
  },
  {
    id: 'boat-frame-spacing',
    label: 'Real-boat frame spacing',
    note: 'UNVERIFIED · not scored. Boat Scale drills use a made-up 4\' 0" training spacing.',
  },
];

const LESSONS_LIST: LessonDef[] = [
  {
    id: 'frame-spacing-direction',
    title: 'Frame Spacing & Direction',
    subtitle: 'Count spaces, multiply spacing, set FWD / AFT',
    tag: 'Blueprint',
    status: 'training',
    scored: true,
    source:
      'Made-up training numbers. Classroom drawing: higher FR = FWD. Real-boat view: lower FR = FWD (FR 26 → FR 18). Real boat spacing UNVERIFIED.',
    linkedDrill: { kind: 'preset', id: 'blueprint-fwd', label: 'Drill: FR 64 → FR 71 blueprint' },
    keywords: ['frame', 'frames', 'spacing', 'direction', 'fwd', 'aft', 'boat', 'boat scale', 'spaces', 'gaps', 'datum'],
    chips: { datum: 'FR 64', piece: 'Frame line FR 71', material: 'Blueprint · classroom wood' },
    leadFitter: {
      problem: 'Datum FR 64 to FR 71. One training spacing is 4\' 0". How far is FR 71 from the datum?',
      answer:
        'Count the gaps: 71 − 64 = 7 spaces. 7 × 4\' 0" = 28\' 0" FWD. Frame spaces are gaps, not frame lines.',
      spotlight: '7 GAPS, NOT 8',
    },
    why: [
      {
        id: 'why-spaces',
        question: 'Why 7 spaces and not 8 frame lines?',
        answer: 'FR 64 and FR 71 make 8 frame lines, but only 7 gaps. Count the gaps, not the lines.',
        wrong: 'Each frame line counts as one space.',
        rule: 'Spaces = larger FR − smaller FR.',
        math: ['Spaces = 71 − 64 = 7', 'Frame lines = 8 · spaces = 7'],
        spotlight: 'COUNT GAPS',
      },
      {
        id: 'why-spacing',
        question: 'Why write the spacing as 4\' 0"?',
        answer: 'The training chart gives one frame space. 4\' 0" = 48" = 1536 ticks of 1/32".',
        wrong: '4\' 0" means 4 inches.',
        rule: '1 ft = 12 in. 1 in = 32 ticks.',
        math: ['4\' = 4 × 12 = 48"', '48" × 32 = 1536 ticks'],
        spotlight: '4\' 0" = 1536 TICKS',
      },
      {
        id: 'why-span',
        question: 'Why multiply spaces by spacing?',
        answer:
          'Each of the 7 spaces is 4\' 0" long. 7 × 4\' 0" = 28\' 0". That span is the piece length. Manufacture the piece first.',
        wrong: 'Add the frame numbers: 64 + 71.',
        rule: 'Span = spaces × spacing. Manufacturing comes before installation.',
        math: ['7 × 4\' 0" = 28\' 0"', '7 × 1536 = 10752 ticks'],
        spotlight: 'SPAN = 28\' 0"',
      },
      {
        id: 'why-fwd',
        question: 'Why is FR 71 FWD of FR 64?',
        answer: 'On classroom drawings, frame numbers increase FWD. 71 is higher than 64, so FR 71 is FWD of the datum.',
        wrong: 'Higher frame numbers are AFT.',
        rule: 'Classroom drawing: higher FR = FWD.',
        math: ['71 > 64 → FWD'],
        spotlight: 'HIGHER FR = FWD',
      },
      {
        id: 'why-boat',
        question: 'Why does Boat Scale work the other way?',
        answer:
          'On the real-boat view, frame numbers increase AFT. Lower FR = FWD. FR 18 is FWD of FR 26: 26 − 18 = 8 spaces. Real boat spacing is UNVERIFIED, so the drill uses a made-up 4\' 0".',
        wrong: 'Boat Scale also uses higher FR = FWD.',
        rule: 'Real-boat view: lower FR = FWD. Real spacing UNVERIFIED (made-up training spacing).',
        math: ['26 − 18 = 8 spaces', 'FR 18 is FWD of FR 26'],
        spotlight: 'LOWER FR = FWD',
      },
    ],
    how: [
      { label: 'Count the spaces', work: '71 − 64', result: '7 spaces' },
      { label: 'Write one spacing', work: '4\' 0" (training chart)', result: '4\' 0"' },
      { label: 'Multiply', work: '7 × 4\' 0"', result: '28\' 0"' },
      { label: 'Set the direction', work: '71 > 64 on the classroom drawing', result: 'FWD of FR 64' },
    ],
    howAnswer: '28\' 0" FWD of datum FR 64',
    twin: {
      question: 'Datum FR 44, target FR 50, one training spacing 3\' 0" on the classroom drawing. How far is FR 50 from the datum?',
      byHand: [
        { label: 'Count the spaces', work: '50 − 44', result: '6 spaces' },
        { label: 'One spacing', work: '3\' 0"', result: '3\' 0"' },
        { label: 'Multiply', work: '6 × 3\' 0"', result: '18\' 0"' },
        { label: 'Direction', work: '50 > 44 on the classroom drawing', result: 'FWD of FR 44' },
      ],
      answer: '18\' 0" FWD of datum FR 44',
    },
    tapeRule: [
      'Count gaps between frame lines, not the lines.',
      'Keep one spacing in feet and inches (1 ft = 12 in).',
      'Classroom drawing: higher FR = FWD. Real-boat view: lower FR = FWD.',
    ],
    cheat: [
      { label: 'Spaces', work: '71 − 64', result: '7' },
      { label: 'One spacing', work: '4\' 0" = 48"', result: '1536 ticks' },
      { label: 'Span', work: '7 × 4\' 0"', result: '28\' 0"' },
      { label: 'Direction', work: '71 > 64 (classroom)', result: 'FWD' },
    ],
    shopRule: 'Measure twice from the datum frame. Manufacturing comes before installation.',
    blueprint: [
      'Datum frame: FR 64',
      'Target frame: FR 71',
      'One training spacing: 4\' 0"',
      'Span: 28\' 0" FWD of datum FR 64',
      'Boat Scale: FR 26 → FR 18 is FWD (lower FR = FWD). Training spacing 4\' 0" is made up. Real spacing UNVERIFIED.',
    ],
    check: {
      step: 'Count the frame spaces',
      prompt: 'Datum FR 30. Target FR 39. How many frame spaces?',
      options: ['10 spaces', '9 spaces', '8 spaces'],
      correctIndex: 1,
      wrongWhy: {
        0: 'You counted frame lines, not gaps. FR 30 to FR 39 is 10 lines but 9 gaps.',
        2: 'One space short. Count every gap from FR 30 to FR 39.',
      },
      method: 'Spaces = larger FR − smaller FR = 39 − 30 = 9. Count the gaps, not the frame lines.',
    },
    shape: 'span',
    handMath: {
      lineA: 'FR 64 ── 7 spaces × 4\' 0" ──▶ FR 71',
      lineB: '71 − 64 = 7  ·  7 × 4\' 0" = 28\' 0"',
      result: '28\' 0" FWD of datum FR 64',
    },
  },
  {
    id: 'decimal-to-fraction',
    title: 'Decimal to Fraction',
    subtitle: 'Exact 32nds: .375 in = 12/32 = 3/8"',
    tag: 'Tape',
    status: 'training',
    scored: true,
    source: 'Exact integer 32nds. 1 in = 32 ticks. Non-exact decimals are not rounded into scored answers.',
    linkedDrill: { kind: 'decimal', id: '.375', label: 'Drill: .375 in → 3/8" (tape)' },
    keywords: ['decimal', 'fraction', 'ticks', '32nds', '.375', '0.375', 'convert', 'reduce'],
    chips: { datum: '.375 in (decimal)', piece: 'Tape tick 12', material: 'Tape measure · classroom' },
    leadFitter: {
      problem: 'Change .375 inches to a fraction of an inch. The tape counts ticks of 1/32".',
      answer: 'Multiply by 32: .375 × 32 = 12 ticks. 12/32 reduces to 3/8".',
      spotlight: '× 32 → TICKS',
    },
    why: [
      {
        id: 'why-x32',
        question: 'Why multiply the decimal by 32?',
        answer: 'One inch has 32 small ticks. The decimal is a part of one inch, so .375 × 32 gives the tick count.',
        wrong: 'Divide the decimal by 32.',
        rule: '1 in = 32 ticks.',
        math: ['.375 × 32 = 12'],
        spotlight: '1 IN = 32 TICKS',
      },
      {
        id: 'why-exact',
        question: 'Why is .375 an exact 32nd?',
        answer: '.375 = 375/1000 = 3/8 = 12/32. 12 is a whole tick count, so the value is exact.',
        wrong: 'Every decimal fits 32nds after rounding.',
        rule: 'A decimal that is not an exact 32nd (for example 0.1 in) is not rounded into a scored answer.',
        math: ['.375 = 12/32 (exact)', '0.1 × 32 = 3.2 → not an exact tick → not scored'],
        spotlight: 'EXACT ONLY',
      },
      {
        id: 'why-reduce',
        question: 'Why reduce 12/32 to 3/8?',
        answer: 'Divide the top and the bottom by the same number: 12 ÷ 4 = 3 and 32 ÷ 4 = 8.',
        wrong: 'Add 4 to the top and the bottom.',
        rule: 'Reduce by the same factor top and bottom.',
        math: ['12/32 = (12 ÷ 4)/(32 ÷ 4) = 3/8"'],
        spotlight: '12/32 = 3/8"',
      },
      {
        id: 'why-tick12',
        question: 'Why is 3/8" tick 12 on the tape?',
        answer: 'Count 12 small ticks after the 0 mark. 8 ticks = 1/4" and 16 ticks = 1/2". Tick 12 is halfway between them.',
        wrong: '3/8" is tick 8.',
        rule: 'Half an inch = 16 ticks, so 3/8" = 12 ticks.',
        math: ['3/8 × 32 = 12 ticks', '1/4" = 8 ticks · 1/2" = 16 ticks'],
        spotlight: 'TICK 12',
      },
      {
        id: 'why-inches',
        question: 'Why write inches, not feet, for .375?',
        answer: '.375 in is less than 1 inch. Only change to feet when the value reaches 12 in.',
        wrong: 'Divide by 12 to change it to feet.',
        rule: '1 ft = 12 in. Keep tape readings in inches below 12 in.',
        math: ['.375" = 0\' + 3/8"'],
        spotlight: 'LESS THAN 1 IN',
      },
    ],
    how: [
      { label: 'Count the ticks', work: '.375 × 32', result: '12 ticks' },
      { label: 'Write the fraction', work: '12/32"', result: '12/32"' },
      { label: 'Reduce', work: '12 ÷ 4 and 32 ÷ 4', result: '3/8"' },
      { label: 'Read the tape', work: '12 ticks after the inch mark', result: 'tick 12 = 3/8"' },
    ],
    howAnswer: '3/8" (tick 12)',
    twin: {
      question: 'Worked Twin: change .625 in to a fraction of an inch.',
      byHand: [
        { label: 'Count the ticks', work: '.625 × 32', result: '20 ticks' },
        { label: 'Write the fraction', work: '20/32"', result: '20/32"' },
        { label: 'Reduce', work: '20 ÷ 4 and 32 ÷ 4', result: '5/8"' },
      ],
      answer: '5/8" (tick 20)',
    },
    tapeRule: [
      'Multiply the decimal by 32 to count ticks.',
      'Reduce the fraction.',
      'A decimal that is not an exact 32nd is not rounded into a scored answer.',
    ],
    cheat: [
      { label: 'Decimal', work: '.375 × 32', result: '12 ticks' },
      { label: 'Fraction', work: '12/32"', result: '12/32"' },
      { label: 'Reduce', work: '12 ÷ 4, 32 ÷ 4', result: '3/8"' },
      { label: 'Tape', work: 'tick 12 in the 0"–1" window', result: '3/8"' },
    ],
    shopRule: 'Read the tape twice. Each small tick is 1/32 in (0.03125).',
    blueprint: [
      'Decimal: .375 in',
      'Ticks: .375 × 32 = 12',
      'Fraction: 12/32 = 3/8"',
      'Tape: 0" to 1" window, tick 12',
    ],
    check: {
      step: 'Change the decimal to 32nds',
      prompt: 'What is 0.5 in as a fraction of an inch?',
      options: ['16/32 = 1/2"', '12/32 = 3/8"', '32/16 = 2"'],
      correctIndex: 0,
      wrongWhy: {
        1: 'That is .375 in. Multiply 0.5 × 32 = 16 ticks.',
        2: 'The numbers are flipped. 0.5 × 32 = 16 ticks out of 32 → 16/32.',
      },
      method: 'Ticks = 0.5 × 32 = 16. 16/32 = 1/2".',
    },
    shape: 'tape',
    handMath: {
      lineA: '.375 × 32 = 12',
      lineB: '12/32 ÷ 4 = 3/8"',
      result: '3/8" = tick 12',
    },
  },
  {
    id: 'adding-subtracting-fractions',
    title: 'Adding & Subtracting Fractions',
    subtitle: 'Tape Borrowing: 5 3/16" − 2 7/16", cut marks, reduce',
    tag: 'Fractions',
    status: 'training',
    scored: true,
    source: 'Made-up training numbers from the Slice 1 reference card. Integer 32nds only. Real steel: paint pen.',
    linkedDrill: { kind: 'preset', id: 'blueprint-fraction', label: 'Drill: fractional chart spacing (FR 40 → 46)' },
    keywords: ['fraction', 'fractions', 'subtract', 'add', 'borrow', 'tape borrowing', 'cut mark', 'cut marks', 'reduce', 'mixed'],
    chips: { datum: 'Cut mark 5 3/16"', piece: '#STIFF-BKT-42', material: '1/2" AH36 steel · paint pen' },
    leadFitter: {
      problem: 'Cut mark: 5 3/16" − 2 7/16". The top fraction 3/16 is smaller than 7/16.',
      answer: 'Borrow 1 inch (16/16): 5 3/16 becomes 4 19/16. Then 19/16 − 7/16 = 12/16 = 3/4, and 4 − 2 = 2. Cut at 2 3/4".',
      spotlight: 'BORROW 1 INCH',
    },
    why: [
      {
        id: 'why-cant',
        question: 'Why can\'t you subtract 3/16 − 7/16?',
        answer: '3 is smaller than 7. Taking 7 from 3 gives a negative sixteenth. In 32nds: 6 ticks is smaller than 14 ticks.',
        wrong: 'Reverse it to 7 − 3 = 4.',
        rule: 'The top fraction must be the same or larger before you subtract.',
        math: ['3/16 = 6/32', '7/16 = 14/32', '6 < 14 → borrow'],
        spotlight: '3/16 < 7/16',
      },
      {
        id: 'why-borrow',
        question: 'Why borrow a full inch?',
        answer:
          '1 inch = 16/16. Add it to 3/16: 3/16 + 16/16 = 19/16. The whole 5 drops to 4. The value does not change: 4 19/16 = 5 3/16 = 166 ticks.',
        wrong: 'Add 1 to the top only: 4/16.',
        rule: 'Borrow 1 inch from the whole number and trade it for 16 sixteenths.',
        math: ['5 3/16 = 4 + 16/16 + 3/16 = 4 19/16', '4 × 32 + 38 = 166 ticks (same value)'],
        spotlight: 'BORROW 1 INCH',
      },
      {
        id: 'why-wholes',
        question: 'Why subtract the whole numbers separately?',
        answer: '4 − 2 = 2 whole inches. Keep the whole inches apart from the sixteenths.',
        wrong: '4 + 2 = 6 whole inches.',
        rule: 'Subtract wholes, then subtract fractions.',
        math: ['4 − 2 = 2'],
        spotlight: 'WHOLE INCHES',
      },
      {
        id: 'why-tops',
        question: 'Why is 19/16 − 7/16 = 12/16?',
        answer: 'The denominators match (both in sixteenths), so subtract the tops only: 19 − 7 = 12.',
        wrong: 'Subtract the tops and the bottoms: 19 − 7 over 16 − 16.',
        rule: 'Same denominator: subtract the top numbers only.',
        math: ['19 − 7 = 12', '12/16'],
        spotlight: '19 − 7 = 12',
      },
      {
        id: 'why-reduce',
        question: 'Why reduce 12/16 to 3/4, and why never reverse?',
        answer:
          'Divide top and bottom by 4: 12 ÷ 4 = 3 and 16 ÷ 4 = 4. Reversing 7 − 3 = 4 gives a wrong cut mark and a scrap or rework error. Check in 32nds: 166 − 78 = 88 ticks = 2 3/4".',
        wrong: 'Reverse 7 − 3 = 4 and cut there.',
        rule: 'Reduce the answer. Measure twice from the datum, never pull from the cut edge.',
        math: ['12/16 ÷ 4 = 3/4', '166 − 78 = 88 ticks = 2 3/4"'],
        spotlight: 'REDUCE → 3/4"',
      },
    ],
    how: [
      { label: 'Check the tops', work: '3/16 < 7/16 → borrow', result: 'borrow 1 in' },
      { label: 'Borrow 1 inch', work: '5 3/16" → 4 19/16"', result: 'value stays 166 ticks' },
      { label: 'Subtract wholes', work: '4 − 2', result: '2' },
      { label: 'Subtract sixteenths', work: '19 − 7', result: '12/16' },
      { label: 'Reduce and mark', work: '12/16 ÷ 4', result: '2 3/4" = 88 ticks' },
    ],
    howAnswer: '2 3/4" (88 ticks from the datum)',
    twin: {
      question: 'Worked Twin: 7 1/8" − 3 5/8". Borrow first, then subtract.',
      byHand: [
        { label: 'Check the tops', work: '1/8 < 5/8 → borrow', result: 'borrow 1 in' },
        { label: 'Borrow 1 inch', work: '7 1/8" → 6 9/8"', result: 'value stays 228 ticks' },
        { label: 'Subtract', work: '6 − 3 = 3 · 9 − 5 = 4', result: '3 4/8"' },
        { label: 'Reduce', work: '4/8 ÷ 4', result: '3 1/2" = 112 ticks' },
      ],
      answer: '3 1/2" (112 ticks)',
    },
    tapeRule: [
      'Denominators must match before subtracting.',
      'If the top is smaller, borrow 1 inch (16/16).',
      'Reduce the answer and measure from the datum.',
    ],
    cheat: [
      { label: 'Check tops', work: '3/16 < 7/16', result: 'borrow' },
      { label: 'Borrow 1"', work: '5 3/16" → 4 19/16"', result: '166 ticks' },
      { label: 'Subtract wholes', work: '4 − 2', result: '2' },
      { label: 'Subtract tops', work: '19 − 7', result: '12/16' },
      { label: 'Reduce & mark', work: '12/16 ÷ 4', result: '2 3/4"' },
    ],
    shopRule:
      'Measure twice from the moulded line datum, never pull from the cut edge. Real steel: paint pen. Classroom wood: masking tape.',
    blueprint: [
      'Datum: moulded line at the cut mark',
      'Piece: #STIFF-BKT-42 · 1/2" AH36 steel (training values)',
      'Cut mark: 5 3/16" minus 2 7/16"',
      'Borrow 1": 5 3/16 = 4 19/16',
      'Result: 2 3/4" (88 ticks)',
    ],
    check: {
      step: 'Borrow 1 inch, then subtract',
      prompt: 'What is 5 3/16" − 2 7/16"?',
      options: ['2 3/4"', '2 1/4"', '3 1/4"'],
      correctIndex: 0,
      wrongWhy: {
        1: 'You got 4/16 from reversing 7 − 3. That skips the borrow. Borrow 1 inch: 19/16 − 7/16 = 12/16 = 3/4.',
        2: 'You did 5 − 2 = 3 and reversed 7 − 3 = 4/16. That skips the borrow. 5 3/16 = 4 19/16; 4 − 2 = 2 and 19/16 − 7/16 = 12/16 = 3/4.',
      },
      method: 'Borrow 1 in: 5 3/16 = 4 19/16. 19 − 7 = 12/16 = 3/4. 4 − 2 = 2. Result 2 3/4" (166 − 78 = 88 ticks).',
    },
    shape: 'cut',
    handMath: {
      lineA: '5 3/16" − 2 7/16" = ?',
      lineB: '4 19/16" − 2 7/16" = 2 12/16" = 2 3/4"',
      result: '2 3/4" (88 ticks)',
    },
  },
  {
    id: 'reading-tape-marks',
    title: 'Reading Tape Marks',
    subtitle: '32nds on the tape: 15 ticks = 15/32"',
    tag: 'Tape',
    status: 'training',
    scored: true,
    source: '1 in = 32 ticks. Made-up training readings.',
    linkedDrill: { kind: 'decimal', id: '.46875', label: 'Drill: .46875 in → 15/32" (tape)' },
    keywords: ['tape', 'tape marks', 'reading', 'ticks', '32nds', 'ruler', '15/32', 'tick'],
    chips: { datum: 'Tape 1" mark', piece: 'Tick 15', material: 'Tape measure · classroom wood' },
    leadFitter: {
      problem: 'Read the tape. Count 15 small ticks after the 1" mark.',
      answer: 'Each small tick is 1/32". 16 ticks = 1/2". Tick 15 is one tick less: 15/32".',
      spotlight: 'TICK 15 = 15/32"',
    },
    why: [
      {
        id: 'why-tick',
        question: 'Why is each small tick 1/32"?',
        answer: 'One inch is split into 32 equal parts. 1 ÷ 32 is 1/32 in (0.03125 in).',
        wrong: 'Each small tick is 1/16".',
        rule: '1 in = 32 ticks. One tick = 1/32 in.',
        math: ['1 in = 32 ticks', '1 tick = 1/32" = 0.03125"'],
        spotlight: '1 TICK = 1/32"',
      },
      {
        id: 'why-half',
        question: 'Why is tick 16 the half-inch mark?',
        answer: '16 ticks × 1/32 = 16/32 = 1/2". The long mark is 1/2".',
        wrong: 'Tick 8 is the half-inch mark.',
        rule: 'Half an inch = 16 ticks.',
        math: ['16 × 1/32 = 16/32 = 1/2"'],
        spotlight: '16 TICKS = 1/2"',
      },
      {
        id: 'why-15',
        question: 'Why is tick 15 = 15/32"?',
        answer: 'Count ticks from the inch mark: 15 ticks = 15/32". Or take 1/2" minus one tick: 16/32 − 1/32 = 15/32".',
        wrong: '15 ticks = 15/16".',
        rule: 'Ticks over 32. 15 and 32 share no factor except 1, so 15/32" does not reduce.',
        math: ['15 × 1/32 = 15/32"', '16/32 − 1/32 = 15/32"'],
        spotlight: 'TICK 15',
      },
      {
        id: 'why-split',
        question: 'Why split 15 into 8 + 4 + 2 + 1?',
        answer:
          'Long marks show 1/4" (8 ticks), 1/8" (4 ticks), 1/16" (2 ticks) and 1/32" (1 tick). 8 + 4 + 2 + 1 = 15 ticks = 1/4 + 1/8 + 1/16 + 1/32 = 15/32".',
        wrong: 'Only the smallest tick counts.',
        rule: 'Read from the largest mark that fits, then add the small ticks.',
        math: ['8 + 4 + 2 + 1 = 15', '1/4 + 1/8 + 1/16 + 1/32 = 15/32"'],
        spotlight: '8 + 4 + 2 + 1',
      },
      {
        id: 'why-inchmark',
        question: 'Why read from the 1" mark and not the blade end?',
        answer: 'The first inch of a tape can be worn or hooked. Read from a clear inch mark and count ticks after it: 1" + 15/32" = 1 15/32".',
        wrong: 'Start at the hook for every measurement.',
        rule: 'Measure twice; read from a clear tape mark.',
        math: ['1" + 15/32" = 1 15/32"'],
        spotlight: 'READ FROM 1"',
      },
    ],
    how: [
      { label: 'Find the whole inch', work: 'start at the 1" mark', result: '1"' },
      { label: 'Count the ticks', work: '15 ticks past 1"', result: '15/32"' },
      { label: 'Reduce if you can', work: '15 and 32: no common factor', result: '15/32"' },
      { label: 'Write the reading', work: '1" + 15/32"', result: '1 15/32"' },
    ],
    howAnswer: '1 15/32" (tick 15 past the 1" mark)',
    twin: {
      question: 'Worked Twin: read tick 22 past the 1" mark.',
      byHand: [
        { label: 'Count the ticks', work: '22 ticks', result: '22/32"' },
        { label: 'Reduce', work: '22 ÷ 2 and 32 ÷ 2', result: '11/16"' },
        { label: 'Add the inch mark', work: '1" + 11/16"', result: '1 11/16"' },
      ],
      answer: '1 11/16" (tick 22)',
    },
    tapeRule: [
      'Each small tick is 1/32".',
      '16 ticks = 1/2", 8 = 1/4", 4 = 1/8", 2 = 1/16".',
      'Read from a clear inch mark. Measure twice.',
    ],
    cheat: [
      { label: 'One tick', work: '1/32"', result: '0.03125"' },
      { label: 'Half inch', work: '16 ticks', result: '1/2"' },
      { label: 'Quarter inch', work: '8 ticks', result: '1/4"' },
      { label: 'Tick 15', work: '15/32"', result: '15/32"' },
      { label: 'Tick 22', work: '22/32 ÷ 2', result: '11/16"' },
    ],
    shopRule: 'Measure twice from a clear tape mark. Classroom wood: masking tape. Real steel: paint pen.',
    blueprint: [
      'Window: 1" to 2" on the tape',
      'Tick 15 past the 1" mark',
      'Tick 15 = 15/32"',
      'Reading: 1 15/32"',
    ],
    check: {
      step: 'Count and reduce the ticks',
      prompt: 'Tick 22 past the 1" mark is which reading?',
      options: ['1 11/16"', '1 22/16"', '1 7/8"'],
      correctIndex: 0,
      wrongWhy: {
        1: '22/32 is not 22/16. Divide top and bottom by 2: 22/32 = 11/16, so 1 11/16".',
        2: '1 7/8" = 1 28/32. That is 6 ticks too far. 22/32 ÷ 2 = 11/16."',
      },
      method: '22 ticks = 22/32". 22 ÷ 2 = 11 and 32 ÷ 2 = 16, so 11/16". Reading: 1 11/16".',
    },
    shape: 'tape',
    handMath: {
      lineA: '22 ticks past 1"',
      lineB: '22/32 ÷ 2 = 11/16"',
      result: '1 11/16"',
    },
  },
  {
    id: 'centerline-offsets',
    title: 'Centerline Offsets',
    subtitle: 'Half the span between two lines, in 32nds',
    tag: 'Layout',
    status: 'training',
    scored: true,
    source: 'Made-up training numbers. Integer 32nds method. Classroom wood: masking tape.',
    linkedDrill: { kind: 'preset', id: 'compartment-aft', label: 'Drill: offset AFT in the 3D compartment (FR 52 → 47)' },
    keywords: ['centerline', 'centreline', 'center', 'offset', 'offsets', 'middle', 'half', 'midpoint', 'datum'],
    chips: { datum: 'Line A 24"', piece: 'Centerline C', material: 'Classroom wood · masking tape' },
    leadFitter: {
      problem: 'Line A is 24" from the datum. Line B is 36" from the datum. Where is the centerline?',
      answer: 'Span = 36 − 24 = 12". Half = 12 ÷ 2 = 6". Centerline = 24 + 6 = 30" = 2\' 6" from the datum.',
      spotlight: 'HALF THE SPAN',
    },
    why: [
      {
        id: 'why-span',
        question: 'Why subtract 36 − 24 first?',
        answer: 'The span between the lines is 36 − 24 = 12". The centerline sits halfway across that span.',
        wrong: 'Add them: 36 + 24 = 60.',
        rule: 'Span = far line − near line.',
        math: ['36 − 24 = 12" = 384 ticks'],
        spotlight: 'SPAN = 12"',
      },
      {
        id: 'why-half',
        question: 'Why divide by 2?',
        answer: 'Half of 12" is 6". Add 6" to the near line: 24 + 6 = 30".',
        wrong: 'Take half of 36 and half of 24.',
        rule: 'Centerline = near line + span ÷ 2.',
        math: ['12 ÷ 2 = 6"', '24 + 6 = 30" = 2\' 6"'],
        spotlight: 'HALF = 6"',
      },
      {
        id: 'why-ticks',
        question: 'Why work in 32nds?',
        answer: '24" = 768 ticks and 36" = 1152 ticks. 768 + 1152 = 1920; 1920 ÷ 2 = 960 ticks = 30" exactly. There is no decimal step.',
        wrong: 'Average decimals on a calculator.',
        rule: 'All fraction work uses integer 32nds.',
        math: ['768 + 1152 = 1920', '1920 ÷ 2 = 960 ticks = 2\' 6"'],
        spotlight: '1920 ÷ 2 = 960',
      },
      {
        id: 'why-odd',
        question: 'Why stop if the tick sum is odd?',
        answer:
          'If the tick sum is odd, the middle is half a tick (1/64"). That is not an exact 32nd. The app does not round it; stop and ask the instructor.',
        wrong: 'Round to the nearest tick.',
        rule: 'A centerline that is not an exact 32nd is UNVERIFIED for scoring. Ask.',
        math: ['256 + 257 = 513 ticks', '513 ÷ 2 = 256.5 → not an exact tick'],
        spotlight: 'EXACT TICKS ONLY',
      },
      {
        id: 'why-datum',
        question: 'Why measure both lines from the datum?',
        answer: 'Use one datum for every mark. Never pull from a cut edge: two pulls from different edges give two different lines.',
        wrong: 'Measure from the cut edge of the plate.',
        rule: 'Measure twice from the datum, never pull from cut edge.',
        math: ['A = 24" from datum', 'B = 36" from datum', 'C = 30" from datum'],
        spotlight: 'ONE DATUM',
      },
    ],
    how: [
      { label: 'Measure both lines from the datum', work: 'A = 24", B = 36"', result: '768 and 1152 ticks' },
      { label: 'Add the two ticks', work: '768 + 1152', result: '1920 ticks' },
      { label: 'Divide by 2', work: '1920 ÷ 2', result: '960 ticks' },
      { label: 'Write the offset', work: '960 ticks from the datum', result: '2\' 6" (30")' },
    ],
    howAnswer: '2\' 6" (30") from the datum',
    twin: {
      question: 'Worked Twin: Line A is 12" from the datum and Line B is 28" from the datum. Where is the centerline?',
      byHand: [
        { label: 'Span', work: '28 − 12 = 16"', result: '16" = 512 ticks' },
        { label: 'Half', work: '16 ÷ 2 = 8"', result: '8" = 256 ticks' },
        { label: 'Add to the near line', work: '12 + 8', result: '20" = 1\' 8"' },
      ],
      answer: '1\' 8" (20") from the datum',
    },
    tapeRule: [
      'Use one datum for both lines.',
      'Span = far − near; half it; add to the near line.',
      'If the tick sum is odd, stop and ask.',
    ],
    cheat: [
      { label: 'Span', work: '36 − 24 = 12"', result: '384 ticks' },
      { label: 'Half', work: '12 ÷ 2 = 6"', result: '192 ticks' },
      { label: 'Centerline', work: '768 + 192', result: '960 ticks' },
      { label: 'Answer', work: '960 ÷ 32 = 30"', result: '2\' 6" from datum' },
    ],
    shopRule: 'Measure twice from the datum, never pull from cut edge. Classroom wood: masking tape.',
    blueprint: [
      'Line A: 24" from datum (768 ticks)',
      'Line B: 36" from datum (1152 ticks)',
      'Centerline C: 960 ticks = 2\' 6" (30")',
      'Made-up training numbers only.',
    ],
    check: {
      step: 'Span, half, add to the near line',
      prompt: 'Lines at 16" and 30" from the datum. What is the centerline offset from the datum?',
      options: ['23"', '22"', '46"'],
      correctIndex: 0,
      wrongWhy: {
        1: 'You got 22". Span = 30 − 16 = 14"; half = 7"; 16 + 7 = 23".',
        2: '46" is the sum 16 + 30. Divide by 2 to get 23".',
      },
      method: 'Span = 30 − 16 = 14". Half = 7". Centerline = 16 + 7 = 23" = 1\' 11". Ticks: (512 + 960) ÷ 2 = 736 = 23".',
    },
    shape: 'center',
    handMath: {
      lineA: 'A 16" — 14" span — C 23" — B 30"',
      lineB: '30 − 16 = 14 · 14 ÷ 2 = 7 · 16 + 7 = 23"',
      result: '23" (1\' 11") from datum',
    },
  },
  {
    id: 'blueprint-dimensions',
    title: 'Blueprint Dimensions',
    subtitle: 'Read chart spacing 46 1/2" and span 23\' 3"',
    tag: 'Blueprint',
    status: 'training',
    scored: true,
    source: 'Made-up training numbers from the existing FR 40 → 46 fractional drill. Higher FR = FWD on the classroom drawing.',
    linkedDrill: { kind: 'preset', id: 'blueprint-fraction', label: 'Drill: FR 40 → FR 46, 46 1/2" chart spacing' },
    keywords: ['blueprint', 'dimension', 'dimensions', 'chart', 'spacing', '46 1/2', 'span', 'convert', 'inches', 'feet'],
    chips: { datum: 'FR 40', piece: 'Frame line FR 46', material: 'Blueprint · classroom wood' },
    leadFitter: {
      problem: 'Datum FR 40 to FR 46. The chart lists one spacing as 46 1/2" in inches. What is the span?',
      answer: 'Spaces = 46 − 40 = 6. 46 1/2" = 3\' 10 1/2". 6 × 46 1/2" = 279" = 23\' 3".',
      spotlight: '46 1/2" = 3\' 10 1/2"',
    },
    why: [
      {
        id: 'why-spaces',
        question: 'Why 6 spaces, not 7?',
        answer: 'FR 40 to FR 46 has 6 gaps: 46 − 40 = 6. Count the gaps, not the frame lines.',
        wrong: 'There are 6 lines, so 7 spaces.',
        rule: 'Spaces = larger FR − smaller FR.',
        math: ['46 − 40 = 6 spaces'],
        spotlight: '6 GAPS',
      },
      {
        id: 'why-ftin',
        question: 'Why change 46 1/2" to feet and inches?',
        answer: '46 = 3 × 12 + 10, so 46 1/2" = 3\' 10 1/2". The tape reads feet and inches.',
        wrong: '46 1/2" = 4\' 6 1/2".',
        rule: '1 ft = 12 in.',
        math: ['46 = 3 × 12 + 10', '46 1/2" = 3\' 10 1/2"'],
        spotlight: '46 1/2" = 3\' 10 1/2"',
      },
      {
        id: 'why-ticks',
        question: 'Why is 46 1/2" = 1488 ticks?',
        answer: '46 × 32 = 1472 and 1/2" = 16 ticks. 1472 + 16 = 1488 ticks.',
        wrong: '46 × 12 = 552 ticks.',
        rule: '1 in = 32 ticks: multiply inches by 32.',
        math: ['46 × 32 = 1472', '1/2" = 16 ticks', '1472 + 16 = 1488'],
        spotlight: '1488 TICKS',
      },
      {
        id: 'why-span',
        question: 'Why is 6 × 46 1/2" = 23\' 3"?',
        answer: '6 × 1488 = 8928 ticks. 8928 = 23 × 384 + 96, and 96 ticks = 3". So the span is 23\' 3" = 279".',
        wrong: '6 × 46 = 276" and drop the half.',
        rule: 'Span = spaces × spacing. 1 ft = 12 in = 384 ticks.',
        math: ['6 × 1488 = 8928 ticks', '8928 = 23 × 384 + 96', '23\' 3" = 279"'],
        spotlight: 'SPAN = 23\' 3"',
      },
      {
        id: 'why-fwd',
        question: 'Why is FR 46 FWD of FR 40?',
        answer: 'On the classroom blueprint, higher frame numbers are FWD. 46 > 40, so FR 46 is FWD of datum FR 40.',
        wrong: 'FR 46 is AFT because the spacing is in inches.',
        rule: 'Classroom drawing: higher FR = FWD.',
        math: ['46 > 40 → FWD'],
        spotlight: 'HIGHER FR = FWD',
      },
    ],
    how: [
      { label: 'Count the spaces', work: '46 − 40', result: '6' },
      { label: 'Convert the chart spacing', work: '46 1/2"', result: '3\' 10 1/2" = 1488 ticks' },
      { label: 'Multiply', work: '6 × 46 1/2"', result: '279" = 23\' 3"' },
      { label: 'Set the direction', work: '46 > 40', result: 'FWD of FR 40' },
    ],
    howAnswer: '23\' 3" FWD of datum FR 40',
    twin: {
      question: 'Worked Twin: datum FR 20, target FR 24, chart spacing 2\' 6". What is the span?',
      byHand: [
        { label: 'Count the spaces', work: '24 − 20', result: '4 spaces' },
        { label: 'One spacing', work: '2\' 6" = 30"', result: '960 ticks' },
        { label: 'Multiply', work: '4 × 2\' 6"', result: '10\' 0"' },
        { label: 'Direction', work: '24 > 20', result: 'FWD of FR 20' },
      ],
      answer: '10\' 0" FWD of datum FR 20',
    },
    tapeRule: [
      'Read the chart spacing first: inches or feet.',
      'Spaces = target FR − datum FR.',
      'Span = spaces × spacing. Keep feet and inches.',
    ],
    cheat: [
      { label: 'Spaces', work: '46 − 40', result: '6' },
      { label: 'Chart spacing', work: '46 1/2"', result: '3\' 10 1/2" = 1488 ticks' },
      { label: 'Span', work: '6 × 1488', result: '8928 ticks = 23\' 3"' },
      { label: 'Direction', work: '46 > 40', result: 'FWD' },
    ],
    shopRule: 'Read every dimension from the datum. Manufacturing before installation.',
    blueprint: [
      'Datum: FR 40',
      'Target: FR 46 (FWD)',
      'Chart spacing: 46 1/2" (inches)',
      'Span: 23\' 3"',
      'Made-up training numbers only.',
    ],
    check: {
      step: 'Spaces × spacing',
      prompt: 'Datum FR 10 to FR 15. One chart spacing is 3\' 0". What is the span?',
      options: ['15\' 0"', '12\' 0"', '18\' 0"'],
      correctIndex: 0,
      wrongWhy: {
        1: 'You used 4 spaces (4 × 3\' = 12\'). 15 − 10 = 5 spaces.',
        2: 'You used 6 spaces (6 × 3\' = 18\'). 15 − 10 = 5 spaces.',
      },
      method: 'Spaces = 15 − 10 = 5. Span = 5 × 3\' 0" = 15\' 0". Ticks: 5 × 1152 = 5760 = 15 × 384.',
    },
    shape: 'dimension',
    handMath: {
      lineA: 'FR 40 ── 6 × 46 1/2" ──▶ FR 46',
      lineB: '6 × 1488 = 8928 ticks',
      result: '23\' 3" FWD of FR 40',
    },
  },
];

/** Six scored training lessons. Copied so callers cannot mutate the registry. */
export const LESSONS: readonly LessonDef[] = LESSONS_LIST;

export function getLesson(id: string | null | undefined): LessonDef | null {
  if (!id) return null;
  return LESSONS.find((l) => l.id === id) ?? null;
}

/** Help fades across modes. The twin never shows the scored check answer. */
export function lessonTwinVisibility(mode: PracticeMode): 'open' | 'faded' | 'folded' | 'hidden' {
  switch (mode) {
    case 'learn':
      return 'open';
    case 'guided':
    case 'review':
      return 'faded';
    case 'practice':
      return 'folded';
    case 'challenge':
      return 'hidden';
    default:
      return 'faded';
  }
}

/** Find a lesson by plain words (title words or keywords). Used by own-words search. */
export function searchLessons(query: string): LessonDef[] {
  const q = query.trim().toLowerCase();
  const words = q.split(/[\s,]+/).filter(Boolean);
  if (!q) return [...LESSONS];
  const hits: LessonDef[] = [];
  for (const lesson of LESSONS) {
    const title = lesson.title.toLowerCase();
    const keys = [title, ...lesson.keywords];
    const exact = keys.some((k) => k.includes(q));
    const wordHit = words.some((w) => w.length >= 2 && keys.some((k) => k.startsWith(w) || w.startsWith(k)));
    if (exact || wordHit) hits.push(lesson);
  }
  return hits;
}
