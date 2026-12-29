/**
 * THE registry. One list drives Home, Search, doors, steps, twins, blanks,
 * coaching, scenes, gates, Test and the one-page sheet.
 *
 * Truth lock: only Decimals to Fractions and Adding Decimals are VERIFIED and
 * scored. Everything else is UNVERIFIED and unscored. Nothing book-dependent
 * is invented here.
 */
import type { DoorEntry, StepTemplate } from './types';

export const GENERIC_NOTE = 'generic practice — Adding Fractions book method UNVERIFIED (not checked against the book)';
const WAITS_NOTE = 'placeholder: waits on the book, blueprint, or instructor; not taught';
const JOB_NOTE = 'shell: sample scene and placeholder steps only, not EB procedure';
const BOOK_JOB_NOTE = 'book-traced checklist: sample values only; EB procedure, tolerances and page ranges UNVERIFIED';

/** A single honest placeholder step for doors whose method is not in hand. */
function placeholderStep(door: string, what: string): StepTemplate {
  return {
    id: 'placeholder',
    title: 'Waits on the book',
    before_state: 'No paper yet: the method for this skill is not confirmed.',
    instruction: `CANNOT DETERMINE: ${what} is not confirmed from the book, blueprint, or instructor yet.`,
    procedure_order: [
      'First: find the rule in the book or ask the instructor.',
      'Second: bring the page to Hark so this door can be built.',
      'Third: until then, nothing here is taught or scored.',
    ],
    why: 'Practising a guessed rule would teach it wrong.',
    blank_fields: [{ id: 'ack', label: 'I understand this door waits on the book', kind: 'mark' }],
    check: 'The acknowledge mark is set. Nothing else is checked.',
    after_state: 'Still a placeholder. No answer key exists.',
    highlight_target: 'unv-box',
    coach_broken_step: 'Tap the acknowledge box first.',
    common_trap: 'Treating a placeholder as the real rule.',
    mistake_ledger_key: `${door}.placeholder`,
  };
}

/* ---------------- Decimals to Fractions (VERIFIED, scored) ---------------- */

const DEC_TO_FRAC_STEPS: StepTemplate[] = [
  {
    id: 'numerator',
    title: 'Write the numerator',
    before_state: 'The decimal is written sideways. The fraction stack is empty.',
    instruction: 'Write the decimal digits in the top box. Drop the point.',
    procedure_order: ['First: look only at the digits after the point.', 'Second: write them in the top box.', 'Third: do not write the point.'],
    why: 'The digits after the point become the top number of the fraction.',
    blank_fields: [{ id: 'num', label: 'Top box', kind: 'num' }],
    check: 'Top box equals the decimal digits as a whole number.',
    after_state: 'The top box holds the digits. The bottom box is still empty.',
    highlight_target: 'decimal digits',
    coach_broken_step: 'Step 1, numerator: the top must be the decimal digits with the point dropped.',
    common_trap: 'Writing the point, or leaving out a zero that sits between digits.',
    mistake_ledger_key: 'dec-to-frac.numerator',
  },
  {
    id: 'denominator',
    title: 'Write the denominator',
    before_state: 'The top box is filled. The bottom box under the slash is empty.',
    instruction: 'Write the place value in the bottom box: 1 with one zero for each decimal place.',
    procedure_order: ['First: count the decimal places.', 'Second: write 1.', 'Third: add one zero for each place.'],
    why: 'The place value says what the digits are counted in: tenths, hundredths, or thousandths.',
    blank_fields: [{ id: 'den', label: 'Bottom box', kind: 'num' }],
    check: 'Bottom box equals 10 to the power of the number of decimal places.',
    after_state: 'The fraction is written: digits over place value.',
    highlight_target: 'decimal places',
    coach_broken_step: 'Step 2, denominator: the bottom is 1 with one zero per decimal place.',
    common_trap: 'Counting the digits before the point, or one zero too many.',
    mistake_ledger_key: 'dec-to-frac.denominator',
  },
  {
    id: 'divisor',
    title: 'Write the common divisor',
    before_state: 'The fraction is written but not reduced.',
    instruction: 'Write the largest number that divides the top and the bottom with nothing left over.',
    procedure_order: ['First: try a number that goes into the top.', 'Second: check it also goes into the bottom.', 'Third: keep the largest one that works for both.'],
    why: 'One divisor that fits both lets you reduce in one move.',
    blank_fields: [{ id: 'div', label: 'Divisor box', kind: 'num' }],
    check: 'Divisor box equals the greatest common divisor of top and bottom (integer gcd).',
    after_state: 'The divisor is written beside the fraction.',
    highlight_target: 'top and bottom',
    coach_broken_step: 'Step 3, common divisor: it must divide both numbers, and be the largest that does.',
    common_trap: 'Picking a divisor that fits only the top, or a smaller one that leaves more reducing.',
    mistake_ledger_key: 'dec-to-frac.divisor',
  },
  {
    id: 'cross',
    title: 'Cross out the old numbers',
    before_state: 'Old top and old bottom are still standing.',
    instruction: 'Cross out the old top and the old bottom.',
    procedure_order: ['First: cross out the old top.', 'Second: cross out the old bottom.', 'Third: leave room for the new stack.'],
    why: 'Crossing out shows these numbers are being replaced, so you do not copy the wrong ones.',
    blank_fields: [
      { id: 'xNum', label: 'Cross out top', kind: 'mark' },
      { id: 'xDen', label: 'Cross out bottom', kind: 'mark' },
    ],
    check: 'Both cross-out marks are set.',
    after_state: 'Old top and bottom are crossed out.',
    highlight_target: 'old top and bottom',
    coach_broken_step: 'Step 4, cross-out: both the old top and the old bottom get crossed out.',
    common_trap: 'Crossing out only one of them.',
    mistake_ledger_key: 'dec-to-frac.cross',
  },
  {
    id: 'reduced-top',
    title: 'Write the reduced top',
    before_state: 'Old numbers crossed out. Reduced stack is empty.',
    instruction: 'Divide the old top by the divisor. Write the result in the new top box.',
    procedure_order: ['First: take the old top.', 'Second: divide it by your divisor.', 'Third: write the result on top.'],
    why: 'Dividing top and bottom by the same number keeps the value the same.',
    blank_fields: [{ id: 'rt', label: 'New top box', kind: 'num' }],
    check: 'New top equals old top divided by the divisor (integer).',
    after_state: 'The new top is written.',
    highlight_target: 'old top',
    coach_broken_step: 'Step 5, reduced top: old top ÷ divisor.',
    common_trap: 'Dividing the bottom instead of the top.',
    mistake_ledger_key: 'dec-to-frac.reduced-top',
  },
  {
    id: 'reduced-bottom',
    title: 'Write the reduced bottom',
    before_state: 'New top written. New bottom is empty.',
    instruction: 'Divide the old bottom by the same divisor. Write the result in the new bottom box.',
    procedure_order: ['First: take the old bottom.', 'Second: divide it by the same divisor.', 'Third: write the result under the slash.'],
    why: 'The same divisor on top and bottom keeps the fraction equal.',
    blank_fields: [{ id: 'rb', label: 'New bottom box', kind: 'num' }],
    check: 'New bottom equals old bottom divided by the divisor (integer).',
    after_state: 'The reduced fraction is written.',
    highlight_target: 'old bottom',
    coach_broken_step: 'Step 6, reduced bottom: old bottom ÷ the same divisor.',
    common_trap: 'Using a different divisor for the bottom.',
    mistake_ledger_key: 'dec-to-frac.reduced-bottom',
  },
  {
    id: 'calc',
    title: 'Verify on the calculator',
    before_state: 'Reduced fraction written. Not checked yet.',
    instruction: 'On the basic calculator press: new top ÷ new bottom =. The screen must show the decimal you started with.',
    procedure_order: ['First: press the new top.', 'Second: press ÷ then the new bottom.', 'Third: press = and compare with the decimal.'],
    why: 'Top ÷ bottom turns the fraction back into the decimal, so a match proves the work.',
    blank_fields: [{ id: 'calc', label: 'Calculator check', kind: 'calc' }],
    check: 'Keys pressed are new top ÷ new bottom = and the exact result equals the starting decimal.',
    after_state: 'Verified: by hand and calculator agree.',
    highlight_target: 'reduced fraction',
    coach_broken_step: 'Step 7, verify: press new top ÷ new bottom = and compare.',
    common_trap: 'Pressing the old numbers, or bottom ÷ top.',
    mistake_ledger_key: 'dec-to-frac.calc',
  },
];

/* ---------------- Adding Fractions (UNVERIFIED generic practice) ---------------- */

const FRAC_ADD_STEPS: StepTemplate[] = [
  {
    id: 'common-bottom',
    title: 'Pick a common bottom',
    before_state: 'Two fractions with bottoms that may differ.',
    instruction: 'Write a bottom number that both bottoms divide into evenly.',
    procedure_order: ['First: look at both bottoms.', 'Second: find a number both go into (any one works; the smallest keeps numbers small).', 'Third: write it in the common-bottom box.'],
    why: 'Tops can only be added when they count the same size pieces.',
    blank_fields: [{ id: 'L', label: 'Common bottom box', kind: 'num' }],
    check: 'Box is a whole number that both bottoms divide with no remainder.',
    after_state: 'A common bottom is written.',
    highlight_target: 'both bottoms',
    coach_broken_step: 'Step 1, common bottom: both bottoms must divide it evenly.',
    common_trap: 'Adding the bottoms together.',
    mistake_ledger_key: 'frac-add.common-bottom',
  },
  {
    id: 'rename-first',
    title: 'Rename the first top',
    before_state: 'Common bottom written. First fraction not renamed yet.',
    instruction: 'Multiply the first top by (common bottom ÷ first bottom). Write it over the common bottom.',
    procedure_order: ['First: common bottom ÷ first bottom.', 'Second: multiply the first top by that.', 'Third: write the new top.'],
    why: 'Top and bottom grow by the same amount, so the size stays the same.',
    blank_fields: [{ id: 'ra', label: 'First new top', kind: 'num' }],
    check: 'First new top equals first top × (common bottom ÷ first bottom).',
    after_state: 'First fraction renamed over the common bottom.',
    highlight_target: 'first fraction',
    coach_broken_step: 'Step 2, rename first: top × (common bottom ÷ its bottom).',
    common_trap: 'Changing the bottom but leaving the top the same.',
    mistake_ledger_key: 'frac-add.rename',
    repeats: true,
  },
  {
    id: 'rename-second',
    title: 'Rename the second top',
    before_state: 'First fraction renamed. Second not yet.',
    instruction: 'Multiply the second top by (common bottom ÷ second bottom). Write it over the common bottom.',
    procedure_order: ['First: common bottom ÷ second bottom.', 'Second: multiply the second top by that.', 'Third: write the new top.'],
    why: 'Same move as the first fraction, so both count the same pieces.',
    blank_fields: [{ id: 'rc', label: 'Second new top', kind: 'num' }],
    check: 'Second new top equals second top × (common bottom ÷ second bottom).',
    after_state: 'Both fractions sit over the common bottom.',
    highlight_target: 'second fraction',
    coach_broken_step: 'Step 3, rename second: top × (common bottom ÷ its bottom).',
    common_trap: 'Using the first fraction’s multiplier on the second.',
    mistake_ledger_key: 'frac-add.rename',
  },
  {
    id: 'add-tops',
    title: 'Add the tops',
    before_state: 'Both fractions over the common bottom.',
    instruction: 'Add the two new tops. Keep the common bottom.',
    procedure_order: ['First: add the new tops.', 'Second: write the sum on top.', 'Third: copy the common bottom under it.'],
    why: 'Same-size pieces add by counting the pieces; the piece size does not change.',
    blank_fields: [{ id: 'S', label: 'Sum top box', kind: 'num' }],
    check: 'Sum top equals first new top + second new top.',
    after_state: 'Sum written over the common bottom.',
    highlight_target: 'new tops',
    coach_broken_step: 'Step 4, add tops: add only the tops; the bottom stays.',
    common_trap: 'Adding the bottoms too.',
    mistake_ledger_key: 'frac-add.add-tops',
  },
  {
    id: 'divisor',
    title: 'Write the common divisor',
    before_state: 'Sum fraction not reduced yet.',
    instruction: 'Write the largest number that divides the sum top and the bottom evenly.',
    procedure_order: ['First: try a number that goes into the top.', 'Second: check it goes into the bottom.', 'Third: keep the largest that fits both.'],
    why: 'Reducing gives the simplest fraction to read on a tape.',
    blank_fields: [{ id: 'g', label: 'Divisor box', kind: 'num' }],
    check: 'Divisor equals the greatest common divisor of sum top and bottom (integer gcd).',
    after_state: 'Divisor written.',
    highlight_target: 'sum fraction',
    coach_broken_step: 'Step 5, common divisor: largest number dividing both.',
    common_trap: 'A divisor that fits only one number.',
    mistake_ledger_key: 'frac-add.divisor',
  },
  {
    id: 'cross',
    title: 'Cross out the old numbers',
    before_state: 'Sum top and bottom still standing.',
    instruction: 'Cross out the sum top and its bottom.',
    procedure_order: ['First: cross out the sum top.', 'Second: cross out its bottom.', 'Third: leave room for the reduced stack.'],
    why: 'So you copy only the reduced numbers.',
    blank_fields: [
      { id: 'xS', label: 'Cross out top', kind: 'mark' },
      { id: 'xL', label: 'Cross out bottom', kind: 'mark' },
    ],
    check: 'Both cross-out marks are set.',
    after_state: 'Old sum crossed out.',
    highlight_target: 'sum fraction',
    coach_broken_step: 'Step 6, cross-out: cross out both the top and bottom.',
    common_trap: 'Crossing out only one.',
    mistake_ledger_key: 'frac-add.cross',
  },
  {
    id: 'reduced-top',
    title: 'Write the reduced top',
    before_state: 'Reduced stack empty.',
    instruction: 'Divide the sum top by the divisor. Write it on top.',
    procedure_order: ['First: sum top.', 'Second: ÷ divisor.', 'Third: write it on top.'],
    why: 'Same divisor top and bottom keeps the value.',
    blank_fields: [{ id: 'rt', label: 'Reduced top box', kind: 'num' }],
    check: 'Reduced top equals sum top ÷ divisor.',
    after_state: 'Reduced top written.',
    highlight_target: 'sum top',
    coach_broken_step: 'Step 7, reduced top: sum top ÷ divisor.',
    common_trap: 'Dividing by a different number.',
    mistake_ledger_key: 'frac-add.reduced',
  },
  {
    id: 'reduced-bottom',
    title: 'Write the reduced bottom',
    before_state: 'Reduced top written.',
    instruction: 'Divide the bottom by the same divisor. Write it under the slash.',
    procedure_order: ['First: the bottom.', 'Second: ÷ the same divisor.', 'Third: write it under the slash.'],
    why: 'Same divisor top and bottom keeps the value.',
    blank_fields: [{ id: 'rb', label: 'Reduced bottom box', kind: 'num' }],
    check: 'Reduced bottom equals bottom ÷ divisor.',
    after_state: 'Answer written in lowest terms.',
    highlight_target: 'sum bottom',
    coach_broken_step: 'Step 8, reduced bottom: bottom ÷ the same divisor.',
    common_trap: 'Leaving the bottom unreduced.',
    mistake_ledger_key: 'frac-add.reduced',
  },
  {
    id: 'calc',
    title: 'Check on the calculator',
    before_state: 'Answer written, not checked.',
    instruction: 'Press reduced top ÷ reduced bottom =. The app compares it with the exact sum of the two fractions.',
    procedure_order: ['First: press the reduced top.', 'Second: ÷ and the reduced bottom.', 'Third: = and read the decimal.'],
    why: 'Top ÷ bottom is the decimal value; it must equal the exact sum.',
    blank_fields: [{ id: 'calc', label: 'Calculator check', kind: 'calc' }],
    check: 'Keys are reduced top ÷ reduced bottom = and the exact result equals the exact sum.',
    after_state: 'By hand and calculator agree.',
    highlight_target: 'answer',
    coach_broken_step: 'Step 9, check: reduced top ÷ reduced bottom =.',
    common_trap: 'Pressing bottom ÷ top.',
    mistake_ledger_key: 'frac-add.calc',
  },
];

/* ---------------- Adding Decimals (VERIFIED method direction, checked by Scout) ---------------- */

const DEC_ADD_STEPS: StepTemplate[] = [
  {
    id: 'lineup',
    title: 'Line up the decimal points',
    before_state: 'Two decimals in reading form; the column paper is empty.',
    instruction: 'Copy both numbers onto the column paper so the two decimal points sit in the one point column. Ones under ones, tenths under tenths.',
    procedure_order: ['First: find the point in each number.', 'Second: put both points in the point column.', 'Third: write every digit in its own place column.'],
    why: 'Only digits in the same place can be added together. Lined-up points line up every place.',
    blank_fields: [{ id: 'x*', label: 'Number digit box', kind: 'num' }],
    check: 'Every digit sits in its own place column (whole and decimal) with both points in the point column.',
    after_state: 'Both numbers stacked with the points lined up.',
    highlight_target: 'points',
    coach_broken_step: 'Line up the points: a digit is in the wrong place column.',
    common_trap: 'Lining up the right-hand edges instead of the points.',
    mistake_ledger_key: 'dec-add.lineup',
  },
  {
    id: 'pad',
    title: 'Fill zeros where needed',
    before_state: 'Points lined up; the shorter number has an empty decimal place.',
    instruction: 'Fill each empty decimal place on the shorter number with 0.',
    procedure_order: ['First: look right of the points.', 'Second: find the empty decimal place.', 'Third: write 0 in it.'],
    why: 'Every column then has a digit, so nothing gets skipped. A 0 there does not change the number.',
    blank_fields: [{ id: 'x*', label: 'Empty place box', kind: 'num' }],
    check: 'Each empty decimal place holds 0.',
    after_state: 'Both numbers have the same number of decimal places.',
    highlight_target: 'shorter number',
    coach_broken_step: 'Fill zeros: the empty decimal place gets a 0.',
    common_trap: 'Leaving the place empty and adding the column as if a digit were there.',
    mistake_ledger_key: 'dec-add.pad',
    optional: true,
  },
  {
    id: 'add-col',
    title: 'Add one column',
    before_state: 'Columns to the right are done.',
    instruction: 'Work column by column from the right. Add the digits in this column plus any carry above it. Write only the ones digit of that total under the line.',
    procedure_order: ['First: add the two digits in the column.', 'Second: add the carry above it, if any.', 'Third: write the ones digit of the total.'],
    why: 'Columns go right to left so each carry lands before you add the next column.',
    blank_fields: [{ id: 'd*', label: 'Answer digit box', kind: 'num' }],
    check: 'Digit equals (top digit + bottom digit + carry in) mod 10.',
    after_state: 'This column has its answer digit.',
    highlight_target: 'column',
    coach_broken_step: 'Add column: digits plus the carry, write only the ones digit.',
    common_trap: 'Forgetting the carry, or writing both digits of a two-digit total.',
    mistake_ledger_key: 'dec-add.add-col',
    repeats: true,
  },
  {
    id: 'carry',
    title: 'Carry (or no carry)',
    before_state: 'Column digit written.',
    instruction: 'Column total 10 or more? Write 1 above the next column to the left (or in front if it is the last column). Under 10? Leave it empty and tap Check.',
    procedure_order: ['First: look at the column total.', 'Second: 10 or more means carry 1.', 'Third: write it above the next column, or leave it empty.'],
    why: 'The tens part of a column total belongs to the next column left.',
    blank_fields: [{ id: 'c*', label: 'Carry box', kind: 'num' }],
    check: 'Carry box is 1 when the column total is 10 or more; empty or 0 when not.',
    after_state: 'The carry (if any) sits over the next column.',
    highlight_target: 'carry',
    coach_broken_step: 'Carry: total 10 or more carries 1 to the next column left.',
    common_trap: 'Carrying when the total is under 10.',
    mistake_ledger_key: 'dec-add.carry',
    repeats: true,
  },
  {
    id: 'point',
    title: 'Drop the point into the answer',
    before_state: 'All answer digits written, no point yet.',
    instruction: 'Drop the decimal point straight down from the lined-up points into the answer. Tap the column under the points.',
    procedure_order: ['First: find the column where the points are lined up.', 'Second: go straight down to the answer line.', 'Third: put the point there.'],
    why: 'The point stays in the same column on every line, so the answer point sits right under the others.',
    blank_fields: [{ id: 'pt', label: 'Point column in the answer', kind: 'col' }],
    check: 'The answer point is in the same column as the lined-up points.',
    after_state: 'Finished answer with the point.',
    highlight_target: 'points',
    coach_broken_step: 'Drop the point: it goes straight under the lined-up points.',
    common_trap: 'Counting places from the left, or putting the point where it was in only one number.',
    mistake_ledger_key: 'dec-add.point',
  },
  {
    id: 'calc',
    title: 'Reverse-check',
    before_state: 'Answer written, not checked.',
    instruction: 'Reverse-check on the calculator: press your answer − the second number =. The screen must show the first number.',
    procedure_order: ['First: press your answer with its point.', 'Second: press − and the second number.', 'Third: press = and compare with the first number.'],
    why: 'Undoing the addition must give back what you started with. That catches a slip.',
    blank_fields: [{ id: 'calc', label: 'Reverse-check', kind: 'calc' }],
    check: 'Keys are answer − second = and the exact result equals the first number.',
    after_state: 'The reverse-check gives back the first number.',
    highlight_target: 'answer',
    coach_broken_step: 'Reverse-check: answer − second number = must show the first number.',
    common_trap: 'Missing the point key, or subtracting the first number instead of the second.',
    mistake_ledger_key: 'dec-add.calc',
  },
];

/* ---------------- Job door step helper ---------------- */

function jobStep(
  door: string,
  id: string,
  title: string,
  instruction: string,
  order: string[],
  why: string,
  kind: 'choice' | 'mark' | 'num',
  trap: string,
  extra: Partial<StepTemplate> = {},
): StepTemplate {
  return {
    id,
    title,
    before_state: extra.before_state ?? 'Sample scene before this step.',
    instruction,
    procedure_order: order,
    why,
    blank_fields: extra.blank_fields ?? [{ id, label: title, kind }],
    check: extra.check ?? (kind === 'mark' ? 'Mark is set (unscored acknowledgement).' : 'Answer matches the SAMPLE scene (unscored).'),
    after_state: extra.after_state ?? 'Step marked done in this sample scene.',
    highlight_target: extra.highlight_target ?? id,
    coach_broken_step: extra.coach_broken_step ?? `${title}: look at the highlighted part of the sample scene again.`,
    common_trap: trap,
    mistake_ledger_key: `${door}.${id}`,
  };
}

const ORIENT_ORDER = [
  'First: find the frame lines.',
  'Second: low numbers = forward (bow), high numbers = aft (stern).',
  'Third: then port / starboard, then your piece.',
];

/* ---------------- The registry ---------------- */

function mathPlaceholder(
  id: string,
  title: string,
  desc: string,
  aliases: string[],
  section: 'math' | 'book-math' = 'math',
  what = 'the method',
): DoorEntry {
  return {
    id,
    title,
    desc,
    aliases,
    door_type: 'math',
    section,
    engine: 'placeholder',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: WAITS_NOTE,
    steps: [placeholderStep(id, what)],
    twin_id: null,
    calculator_key_sequence: null,
    scene_mode: 'paper',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: id,
    source: 'UNVERIFIED: no confirmed book page in this repo.',
  };
}

export const DOORS: readonly DoorEntry[] = [
  {
    ...mathPlaceholder(
      'dec-to-frac',
      'Decimals to Fractions (Dissect the Decimal)',
      'Source procedure identified; interactive lesson is locked until its steps are implemented and checked.',
      ['decimals into fractions', 'decimals to fractions', 'decimal to fraction', 'turn decimals into fractions', 'convert decimals'],
      'math',
      'the Dissect the Decimal procedure',
    ),
    source: 'Source method checked in Chapter 1, pp. 60–61. App lesson locked: current implementation does not teach this method.',
  },
  mathPlaceholder('frac-to-dec', 'Fractions to Decimals', 'Turn a fraction into a decimal.', ['fractions into decimals', 'fractions to decimals', 'convert fractions', 'turn fractions into decimals'], 'math', 'the fraction-to-decimal method and order'),
  {
    id: 'frac-add',
    title: 'Adding Fractions',
    desc: 'Common bottom, rename, add tops, reduce, check.',
    aliases: ['adding fractions', 'add fractions', 'fraction addition', 'plus fractions', 'fractions add'],
    door_type: 'math',
    section: 'math',
    engine: 'math',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: GENERIC_NOTE,
    steps: FRAC_ADD_STEPS,
    twin_id: 'frac-add-twin',
    calculator_key_sequence: 'reduced top ÷ reduced bottom =',
    scene_mode: 'paper',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: 'frac-add',
    source: 'UNVERIFIED: generic arithmetic practice. Not checked against the book; no page cited.',
  },
  mathPlaceholder('frac-sub', 'Subtracting Fractions', 'Waits on the book — method not confirmed.', ['subtracting fractions', 'subtract fractions', 'borrow fractions', 'fraction subtraction']),
  mathPlaceholder('frac-mult', 'Multiplying Fractions', 'Waits on the book — method not confirmed.', ['multiplying fractions', 'multiply fractions', 'times fractions', 'fraction multiplication']),
  mathPlaceholder('frac-div', 'Dividing Fractions', 'Divide one fraction by another.', ['dividing fractions', 'divide fractions', 'fraction division']),
  {
    id: 'dec-add',
    title: 'Adding Decimals',
    desc: 'Line up points, fill zeros, add column by column, carry, drop the point, reverse-check.',
    aliases: ['adding decimals', 'add decimals', 'decimal addition', 'plus decimals', 'decimals add'],
    door_type: 'math',
    section: 'math',
    engine: 'math',
    source_status: 'VERIFIED',
    scored: true,
    status_note: 'VERIFIED method · scored',
    steps: DEC_ADD_STEPS,
    twin_id: 'dec-add-twin',
    calculator_key_sequence: 'answer − second number = (reverse-check)',
    scene_mode: 'paper',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: 'dec-add',
    source: 'Method direction verified by Scout (no page cited here). Integer math only.',
  },
  mathPlaceholder('dec-sub', 'Subtracting Decimals', 'Waits on the book — method not confirmed.', ['subtracting decimals', 'subtract decimals', 'minus decimals', 'take away decimals']),
  mathPlaceholder('dec-mult', 'Multiplying Decimals', 'Waits on the book — method not confirmed.', ['multiplying decimals', 'multiply decimals', 'times decimals', 'decimal multiplication']),
  mathPlaceholder('dec-div', 'Dividing Decimals', 'Waits on the book — method not confirmed.', ['dividing decimals', 'divide decimals', 'decimal division']),
  mathPlaceholder('inches-32nds', 'Inches / Tape / 32nds', 'Read and write inches in 32nds.', ['inches', 'tape', '32nds', 'tape measure', 'read a tape', 'sixteenths'], 'math', 'tape reading and 32nds'),
  mathPlaceholder('feet-inches', 'Feet and Inches', 'Add and subtract feet-inches.', ['feet and inches', 'feet inches', 'borrow 12', 'carry 12'], 'math', 'feet-inches carry and borrow'),
  mathPlaceholder('tenths', 'Tenths of an Inch', 'Tenths of an inch and conversions.', ['tenths', 'tenths of an inch', 'decimal inches'], 'math', 'tenths-of-an-inch work'),
  mathPlaceholder('ruler', 'Engineering Ruler', 'Read the ruler the way the book teaches it.', ['ruler', 'engineering ruler', 'measuring', 'read a ruler', 'scale'], 'book-math', 'ruler reading'),
  mathPlaceholder('welds', 'Welds & Backing Straps', 'Weld size, length, pitch, count, backing.', ['weld', 'welds', 'backing strap', 'backing', 'pitch'], 'book-math', 'weld and backing rules'),
  mathPlaceholder('preheat', 'Preheat & Heat Input', 'Preheat and heat-input math.', ['preheat', 'heat input', 'amps', 'volts', 'travel speed'], 'book-math', 'preheat and heat input'),
  mathPlaceholder('frames', 'Frame Lines & Offsets', 'Counting frame spaces, offsets.', ['frames', 'frame lines', 'offsets', 'frame spacing', 'counting spaces'], 'book-math', 'frame spacing and offsets'),
  mathPlaceholder('geometry', 'Layout Geometry', 'Square, radius, equal divisions, angles.', ['geometry', 'layout', '3-4-5', 'square', 'radius', 'equal divisions'], 'book-math', 'layout geometry'),
  mathPlaceholder('chains', 'Blueprint Math & Chains', 'Missing lengths, gaps, EPL / JSI quantities.', ['dimension chains', 'missing length', 'gaps', 'epl', 'jsi', 'tolerances', 'jacking'], 'book-math', 'blueprint chain rules and tolerances'),

  /* ---------------- Job doors ---------------- */
  {
    id: 'blueprint',
    title: 'Blueprint',
    desc: 'Follow a SAMPLE package chain: title → piece mark → EPL row → JSI row → check.',
    aliases: ['blueprint', 'read a blueprint', 'drawing', 'title block', 'piece mark', 'epl', 'jsi'],
    door_type: 'blueprint',
    section: 'job',
    engine: 'job',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: BOOK_JOB_NOTE,
    steps: [
      jobStep('blueprint', 'find-title', 'Find the title block', 'On the SAMPLE sheet, tap the part that is the title block.', ['First: look at the whole sample sheet.', 'Second: find the boxed area with the sheet name.', 'Third: choose it.'], 'You know which drawing you are on before reading anything else (generic habit; EB reading order UNVERIFIED).', 'choice', 'Starting on a view before knowing the sheet.'),
      jobStep('blueprint', 'find-mark', 'Find the sample piece mark', 'Read the piece mark printed on the SAMPLE part.', ['First: find the sample part.', 'Second: read the label on it.', 'Third: choose that label.'], 'Every piece has a label that ties it to the list (sample only).', 'choice', 'Reading the sheet number as the piece mark.'),
      jobStep('blueprint', 'epl-row', 'Follow the piece mark to the EPL row', 'In the SAMPLE package the piece mark is P-1. Which EPL row belongs to P-1?', ['First: open the Blueprint drawer and choose EPL.', 'Second: match every character of the piece mark.', 'Third: choose that one row only.'], 'The EPL is the authority for parts: assembly, sheet, zone, material, thickness (sample values only).', 'choice', 'Reading the EPL row above or below the piece mark.'),
      jobStep('blueprint', 'jsi-row', 'Match the EPL row to the JSI row', 'The SAMPLE EPL row says Sheet 19, zone 2C, sample steel. Which JSI row is for the same joint?', ['First: open the Blueprint drawer and choose JSI.', 'Second: find the joint row for the same sheet and zone.', 'Third: choose that row.'], 'The JSI is the authority for joints and material; EPL and JSI sheet and zone must agree (sample only).', 'choice', 'Guessing material or joint from the weld symbol alone.'),
      jobStep('blueprint', 'chain-check', 'Check the chain agrees', 'Check the SAMPLE chain: piece mark → EPL row → JSI row → sheet / zone / view. Never scale the drawing.', ['First: check EPL and JSI sheet and zone agree.', 'Second: go to the named view and zone.', 'Third: tap the check box.'], 'Triangulate EPL, JSI, manufacturing sheet and installation sheet; stop on any mismatch (puzzle lock).', 'mark', 'Accepting the first matching row without checking sheet and zone.'),
      jobStep('blueprint', 'flags', 'Known conflicts — flagged unscored', 'Known book and blueprint conflicts are listed in the Blueprint drawer and flagged unscored. Nothing is chosen or drilled here.', ['First: open the Blueprint drawer.', 'Second: read the flagged unscored list.', 'Third: tap the check box.'], 'A known conflict must stop and ask; it is never guessed or drilled.', 'mark', 'Picking one side of a known book or blueprint conflict.', {
        coach_broken_step: 'Flags: acknowledge the conflicts. Conflicting items stay unscored until the book, blueprint, or instructor decides.',
      }),
    ],
    twin_id: null,
    calculator_key_sequence: null,
    scene_mode: 'blueprint',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: 'blueprint',
    source: 'UNVERIFIED: sample package chain built from the book blueprint-format sections and the training packet structure; not an EB drawing. EB reading order, procedures, tolerances and page ranges await the book, blueprint, or instructor.',
  },
  {
    id: 'manufacturing',
    title: 'Manufacturing',
    desc: 'Marking checklist in order: verify piece, measure, identity, reference, weld, arrow, teacher check.',
    aliases: ['manufacturing', 'manufacture', 'make the piece', 'cut list', 'fabrication', 'marking'],
    door_type: 'manufacturing',
    section: 'job',
    engine: 'job',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: BOOK_JOB_NOTE,
    steps: [
      jobStep('manufacturing', 'match-piece', 'Verify the piece mark', 'Which SAMPLE list line matches the piece on the bench?', ['First: read the mark on the piece.', 'Second: find that mark on the sample list.', 'Third: choose the matching line.'], 'Make sure it is the right piece before any marking (sample only).', 'choice', 'Picking a line by size alone.'),
      jobStep('manufacturing', 'size-fraction', 'Write the size as a tape fraction', 'The SAMPLE list gives the size as a decimal. Do the math, then write the fraction here.', ['First: tap “Do the math”.', 'Second: finish Decimals to Fractions.', 'Third: come back and write top and bottom.'], 'The sample asks for the size as a fraction (generic practice).', 'num', 'Writing the unreduced fraction.', {
        blank_fields: [
          { id: 'top', label: 'Fraction top', kind: 'num' },
          { id: 'bot', label: 'Fraction bottom', kind: 'num' },
        ],
        check: 'Top/bottom equals the sample decimal in lowest terms (integer check).',
      }),
      jobStep('manufacturing', 'measure-piece', 'Measure length and width', 'Measure the SAMPLE piece length and width. Real EB dimensions, tolerances, and spacing are UNVERIFIED and never guessed here.', ['First: read the SAMPLE drawing or list.', 'Second: measure the sample length and width.', 'Third: tap the mark when both are recorded.'], 'Measure before you mark so the piece matches the SAMPLE list.', 'mark', 'Using a remembered tolerance or scaling the drawing.'),
      jobStep('manufacturing', 'mark-piece', 'Mark the piece identity', 'Mark the sample piece with its piece mark so the next person knows what it is. Exact EB marking detail is UNVERIFIED.', ['First: confirm the piece is right.', 'Second: mark the sample piece identity.', 'Third: tap the mark box.'], 'Identity comes first: the mark ties the piece to the EPL row.', 'mark', 'Guessing which EB marking detail applies.'),
      jobStep('manufacturing', 'mark-reference', 'Mark the reference / datum', 'Mark the SAMPLE reference line or datum point. The BAJ / datum term, format, and placement are UNVERIFIED until the blueprint or instructor confirms them.', ['First: find the reference on the SAMPLE drawing.', 'Second: mark the sample reference or datum.', 'Third: tap the mark box.'], 'The reference fixes where every other mark is measured from.', 'mark', 'Inventing a BAJ or datum format.'),
      jobStep('manufacturing', 'mark-weld', 'Mark the weld joint', 'Mark the SAMPLE joint number, WS letter, and weld symbol. Exact EB marking detail is UNVERIFIED.', ['First: read the SAMPLE joint row.', 'Second: mark the joint and weld symbol.', 'Third: tap the mark box.'], 'The joint number and weld symbol tell the next station what weld is called out.', 'mark', 'Mixing up joint number, WS letter, and piece mark.'),
      jobStep('manufacturing', 'mark-arrow', 'Mark the arrow place and direction', 'Mark the SAMPLE arrow place and direction on the piece. Exact EB arrow place and direction are UNVERIFIED.', ['First: look at the SAMPLE joint.', 'Second: place the sample arrow.', 'Third: tap the mark box.'], 'The arrow must point to the joint the callout belongs to.', 'mark', 'Putting the arrow on the wrong edge or pointing away.'),
      jobStep('manufacturing', 'check-marks', 'Teacher check the marks', 'Check the marks against the SAMPLE drawing and get the teacher check before release.', ['First: open the Blueprint drawer.', 'Second: compare the sample marks.', 'Third: tap the check box.'], 'A wrong mark caught here never reaches installation.', 'mark', 'Skipping the check because the piece looks right.'),
    ],
    twin_id: null,
    calculator_key_sequence: null,
    scene_mode: 'manufacturing',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: 'manufacturing',
    source: 'UNVERIFIED: book Ch. 2 blueprint format, Ch. 12 fabrication/assembly/installation, and the classroom marking sequence; sample scenes only. EB marking procedure, tolerances, and page ranges await the book, blueprint, or instructor.',
  },
  {
    id: 'installation',
    title: 'Installation',
    desc: 'Opens after Manufacturing. Orient, sample offset math, fit to centerline, check tolerance, weld points, teacher check.',
    aliases: ['installation', 'install', 'work', 'fit up', 'install the piece', 'fit weld'],
    door_type: 'installation',
    section: 'job',
    engine: 'job',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: BOOK_JOB_NOTE,
    steps: [
      jobStep('installation', 'orient', 'Orient first', 'Which way is forward in this sample space?', ORIENT_ORDER, 'You place the piece by frame lines, so direction comes first (direction rule from Will’s brief).', 'choice', 'Assuming the door you came in is forward.'),
      jobStep('installation', 'offset-total', 'Add the two sample offsets', 'The SAMPLE layout gives two offsets as fractions. Do the math, then write the total.', ['First: tap “Do the math”.', 'Second: finish Adding Fractions (generic practice only).', 'Third: come back and write the total.'], 'The sample needs one total distance (generic practice numbers; Adding Fractions book method UNVERIFIED).', 'num', 'Adding tops and bottoms straight across.', {
        blank_fields: [
          { id: 'top', label: 'Total top', kind: 'num' },
          { id: 'bot', label: 'Total bottom', kind: 'num' },
        ],
        check: 'Top/bottom equals the exact sum in lowest terms (integer check).',
      }),
      jobStep('installation', 'fit-centerline', 'Fit to the centerline / main axis', 'Which reference do you use to set the SAMPLE piece?', ['First: look at the SAMPLE drawing.', 'Second: find the marked centerline or main axis.', 'Third: choose it.'], 'Install uses the marked centerline or main axis; spacing comes from the real drawing or instructor (sample only).', 'choice', 'Setting the piece from the bench edge or the door.'),
      jobStep('installation', 'fit-tolerance', 'Check fit-up to the drawing', 'Check the SAMPLE fit-up. Do not use a remembered tolerance: real tolerances are UNVERIFIED until the drawing or instructor gives them.', ['First: open the real drawing or ask the instructor.', 'Second: compare the SAMPLE fit-up.', 'Third: tap the mark only when checked.'], 'Tolerances, spacing, and fit-up rules must come from the real drawing or instructor.', 'mark', 'Using a remembered tolerance.'),
      jobStep('installation', 'weld-points', 'Check the weld points', 'Where do you confirm the joint and weld for the SAMPLE piece?', ['First: find the piece in the SAMPLE EPL.', 'Second: find the joint row in the JSI and its weld symbol.', 'Third: choose the source.'], 'The JSI row and weld symbol are the joint callout (sample only); weld size and procedure stay UNVERIFIED.', 'choice', 'Using a remembered weld rule or the bench edge.'),
      jobStep('installation', 'weld-check', 'Teacher check fit and weld points', 'Get the teacher or instructor check after fit and weld points. This door never authorizes live work.', ['First: show the fit-up.', 'Second: show the weld points and callouts.', 'Third: tap the mark after the check.'], 'A teacher check catches a wrong fit or callout before any live work.', 'mark', 'Skipping the teacher check.'),
      jobStep('installation', 'fit-weld', 'Flagged: exact fit / weld detail', 'CANNOT DETERMINE: exact fit-up, tolerance, weld size, and weld procedure are not confirmed. The steps above are sample recognition only; nothing here authorizes live work.', ['First: follow the instructor and the real drawing.', 'Second: follow the real JSI / welding callout.', 'Third: tap the mark to acknowledge the flag.'], 'Tolerances and weld rules must come from the real source.', 'mark', 'Treating the sample steps as a real work procedure.', {
        coach_broken_step: 'Flagged: acknowledge that exact fit and weld detail awaits the book, blueprint, or instructor.',
      }),
    ],
    twin_id: null,
    calculator_key_sequence: null,
    scene_mode: 'installation',
    install_gate: true,
    prerequisite: 'manufacturing',
    mistake_ledger_key: 'installation',
    source: 'UNVERIFIED: book Ch. 12 fabrication/assembly/installation and the classroom sequence (packet + EPL + blueprint, teacher checks, centerline / main axis, tolerance, weld points); gate order from Will’s brief. Exact tolerances, spacing, procedure, and page ranges await the book, blueprint, or instructor.',
  },
  {
    id: 'spots-dots',
    title: 'Spots and Dots',
    desc: 'Sample layout marks. Placeholder steps.',
    aliases: ['spots and dots', 'spots', 'dots', 'centerline', 'layout marks'],
    door_type: 'spots-dots',
    section: 'job',
    engine: 'job',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: JOB_NOTE,
    steps: [
      jobStep('spots-dots', 'find-centerline', 'Find the sample centerline', 'Which line in the SAMPLE is marked as the centerline?', ['First: look for the labelled line.', 'Second: read its label.', 'Third: choose it.'], 'Marks are placed from a reference line (sample only).', 'choice', 'Measuring from the edge of the plate.'),
      jobStep('spots-dots', 'rules', 'Spot / dot rules', 'CANNOT DETERMINE: spot, dot, cross, and tolerance rules are not confirmed. Placeholder only.', ['First: ask the instructor.', 'Second: bring the book page.', 'Third: this step stays unscored.'], 'Guessed tolerances would be dangerous habits.', 'mark', 'Assuming a tolerance.'),
    ],
    twin_id: null,
    calculator_key_sequence: null,
    scene_mode: 'spots-dots',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: 'spots-dots',
    source: 'UNVERIFIED: sample scene; rules not in hand.',
  },
  {
    id: 'boat',
    title: 'Boat Scale',
    desc: 'Huge curved compartment. Local bulkhead in view.',
    aliases: ['boat', 'boat scale', 'compartment', 'bulkhead', 'orient boat'],
    door_type: 'boat',
    section: 'job',
    engine: 'job',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: 'shell: drawn 2D schematic (no WebGL), not to scale, no real dimensions',
    steps: [
      jobStep('boat', 'find-bulkhead', 'Find your local bulkhead', 'Which part of the picture is your local bulkhead?', ['First: look near your piece.', 'Second: find the wall that crosses the boat.', 'Third: choose it.'], 'On the boat you only see the part near you.', 'choice', 'Looking for the whole boat at once.'),
      jobStep('boat', 'forward', 'Which way is forward?', 'Frame numbers: which way is forward?', ORIENT_ORDER, 'Direction comes from the frame numbers, not from where you stand.', 'choice', 'Thinking high numbers are forward.'),
      jobStep('boat', 'next', 'What comes next', 'After the frame lines, what do you find next?', ORIENT_ORDER, 'Order keeps you from placing a piece on the wrong side.', 'choice', 'Going straight to the piece.'),
    ],
    twin_id: null,
    calculator_key_sequence: null,
    scene_mode: 'boat',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: 'boat',
    source: 'Direction rule from Will’s brief (low forward, high aft, then port/starboard). Picture is a schematic; real dimensions UNVERIFIED.',
  },
  {
    id: 'classroom',
    title: 'Classroom Cell',
    desc: 'Small four-wall cell, whole thing visible.',
    aliases: ['classroom', 'classroom cell', 'cell', 'orient classroom', 'four walls'],
    door_type: 'classroom',
    section: 'job',
    engine: 'job',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: 'shell: drawn 2D schematic (no WebGL), not to scale',
    steps: [
      jobStep('classroom', 'walls', 'See the whole cell', 'How many walls does the classroom cell have?', ['First: look at the whole cell.', 'Second: count the walls.', 'Third: choose the number.'], 'The cell is small enough to see all at once.', 'choice', 'Treating the cell like the full boat.'),
      jobStep('classroom', 'forward', 'Which way is forward?', 'Frame numbers: which way is forward in the cell?', ORIENT_ORDER, 'Same direction rule as the boat.', 'choice', 'Thinking high numbers are forward.'),
    ],
    twin_id: null,
    calculator_key_sequence: null,
    scene_mode: 'classroom',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: 'classroom',
    source: 'Direction rule from Will’s brief. Cell size and layout UNVERIFIED.',
  },
  {
    id: 'test',
    title: 'Test Readiness',
    desc: 'Open-book mixed reps. VERIFIED scored topics only; real GAP format, syllabus and date UNKNOWN.',
    aliases: ['test', 'test readiness', 'mixed', 'practice test', 'quiz', 'exam'],
    door_type: 'test',
    section: 'test',
    engine: 'test',
    source_status: 'UNVERIFIED',
    scored: false,
    status_note: 'real GAP test format, syllabus and date UNKNOWN; no pass score is set here; only VERIFIED doors count clean reps',
    steps: [
      {
        ...placeholderStep('test', 'the real test format'),
        id: 'mixed',
        title: 'Mixed reps',
        instruction: 'Name the skill, then work it Solo, then check it.',
        procedure_order: ['First: recognise which skill it is.', 'Second: work the procedure on blank paper.', 'Third: verify.'],
        why: 'Open-book tests reward finding the right method fast.',
      },
    ],
    twin_id: null,
    calculator_key_sequence: null,
    scene_mode: 'test',
    install_gate: false,
    prerequisite: null,
    mistake_ledger_key: 'test',
    source: 'Open book + notes + regular calculator allowed (Will 2026-12-23). GAP test format, syllabus, coverage, date, grading and pass score are UNVERIFIED / unknown — confirm with the instructor.'
  },
];

/** Old Slice 1 ids still resolve (for saved Resume data). */
const LEGACY_IDS: Record<string, string> = {
  inches: 'feet-inches',
};

export function getDoor(id: string | null | undefined): DoorEntry | null {
  if (!id) return null;
  const real = LEGACY_IDS[id] ?? id;
  return DOORS.find((d) => d.id === real) ?? null;
}

export function isScored(door: DoorEntry): boolean {
  return door.source_status === 'VERIFIED' && door.scored;
}

export function isPlayable(door: DoorEntry): boolean {
  return door.engine === 'math' || door.engine === 'job';
}

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9./ ]+/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Own-words search. Every word must appear (prefix ok). Ranked:
 * exact alias/title > alias/title starts with > title words > aliases > desc.
 */
export function searchDoors(query: string): DoorEntry[] {
  const q = norm(query);
  if (!q) return [...DOORS];
  const words = q.split(' ');
  const scored: { door: DoorEntry; score: number; i: number }[] = [];
  DOORS.forEach((door, i) => {
    const title = norm(door.title);
    const aliases = door.aliases.map(norm);
    const hay = `${title} ${aliases.join(' ')} ${norm(door.desc)}`;
    if (!words.every((w) => hay.includes(w))) return;
    let score = 0;
    if (title === q || aliases.includes(q)) score += 100;
    if (title.startsWith(q) || aliases.some((a) => a.startsWith(q))) score += 40;
    if (words.every((w) => title.includes(w))) score += 20;
    if (words.every((w) => aliases.some((a) => a.includes(w)))) score += 10;
    scored.push({ door, score, i });
  });
  return scored.sort((a, b) => b.score - a.score || a.i - b.i).map((s) => s.door);
}
