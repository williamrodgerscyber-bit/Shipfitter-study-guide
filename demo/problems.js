// problems.js — random practice problems for the Atomic Workbench.
// Every problem is generated with fresh random numbers (no fixed answer keys).
// The app teaches the procedure; shopMath.js checks the learner's own calculation.
import { PER_INCH, PER_FOOT, formatFrom32nds, split32nds, reduce32 } from './shopMath.js';

const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmt = (x) => formatFrom32nds(x);
const fin = (x) => formatFrom32nds(x, { feet: false });
const dec = (x32) => {
  const s = (Math.abs(x32) / PER_INCH).toFixed(5).replace(/\.?0+$/, '');
  return (x32 < 0 ? '-' : '') + s;
};
// "14 × 12 =" -> ['1','4','×','1','2','=']
function keys(expr) {
  const out = [];
  for (const part of expr.split(' ')) {
    if (/^[\d.]+$/.test(part)) out.push(...part.split(''));
    else if (part) out.push(part);
  }
  return out;
}
const calc = (expr, shows) => ({ keys: keys(expr), shows });

// fraction part (in 32nds) -> regular-calculator decimal steps
function fracCalc(frac32, wholeIn) {
  if (!frac32) return [];
  const g = reduce32(frac32).split('/');
  const d = (frac32 / PER_INCH).toFixed(5).replace(/0+$/, '');
  const rows = [calc(`${g[0]} ÷ ${g[1]} =`, d.replace(/^0/, ''))];
  if (wholeIn !== undefined) rows.push(calc(`+ ${wholeIn} =`, dec(wholeIn * PER_INCH + frac32)));
  return rows;
}

function randMeasure(minFt, maxFt) {
  const ft = ri(minFt, maxFt);
  const inch = ri(0, 11);
  const f16 = ri(1, 15);
  return ft * PER_FOOT + inch * PER_INCH + f16 * 2;
}

// ---------------------------------------------------------------- feet-inches -> inches step
function toInchesStep(label, v, n) {
  const p = split32nds(v);
  const feetIn = p.feet * 12;
  const rest = p.inches * PER_INCH + p.frac32;
  return {
    title: `Change ${label} (${fmt(v)}) to inches`,
    kind: 'length', expected: v, format: 'inches',
    ctx: { feet: p.feet, inches32nds: rest, unitMode: 'ft-in-32' },
    think: 'Rule: 1 foot = 12 inches. Inches and feet cannot be added or subtracted until they are the same unit. Trap: multiplying by 10 instead of 12.',
    formula: `Inches = (feet × 12) + leftover inches`,
    doThis: `Multiply the ${p.feet} feet by 12, then add the ${fin(rest)} that was already in inches. The fraction rides along unchanged.`,
    whys: [
      'Why change to inches? So both measurements use one unit and the columns line up.',
      'Why multiply by 12? Because every foot on the tape holds exactly 12 inches.',
      'Why not 10? Shop feet are not metric — 10 would lose 2" for every foot.',
      'Why add the leftover inches after? They were never part of the feet, so they are added on once the feet are in inches.',
      'Why leave the fraction alone? It is already part of an inch; changing feet to inches does not touch it.',
    ],
    how: `Write ${p.feet} × 12 = ${feetIn}. Then write ${feetIn} + ${fin(rest)} = ${fin(v)}.`,
    calc: [calc(`${p.feet} × 12 =`, `${feetIn}`), calc(`+ ${p.inches} =`, `${feetIn + p.inches}`), ...(p.frac32 ? [{ note: `Keep the ${reduce32(p.frac32)}" fraction written beside it: ${fin(v)}` }] : [])],
    doAction: `Tap the marked inch on the tape: ${fin(v)} from the end of the tape.`,
    highlight: 'mark', visual: { mode: 'tape', mark32: v },
    hint: `Do ${p.feet} × 12 first, then add the leftover ${fin(rest)}. Type the answer in inches only (no ' mark), in the form 100 1/4".`,
    worked: `${p.feet} × 12 = ${feetIn}"; ${feetIn}" + ${fin(rest)} = ${fin(v)}`,
    n,
  };
}

// ---------------------------------------------------------------- inches -> feet-inches step
function toFeetStep(v) {
  const p = split32nds(v);
  const inTot = Math.floor(v / PER_INCH);
  const used = p.feet * 12;
  return {
    title: `Write ${fin(v)} as feet and inches`,
    kind: 'length', expected: v, format: 'ftin',
    ctx: { unitMode: 'ft-in-32' },
    think: 'Rule: every 12 inches makes 1 foot. The whole feet come from dividing by 12; what is left over stays in inches.',
    formula: `Feet = whole part of (inches ÷ 12);  Leftover = inches − (feet × 12)`,
    doThis: `Divide the whole inches (${inTot}) by 12 and keep only the whole number. Multiply that back by 12, subtract it from ${inTot} to get the leftover inches, and bring the fraction along.`,
    whys: [
      'Why go back to feet and inches? Long layout lengths are called out and pulled on the tape in feet and inches.',
      'Why divide by 12? Twelve inches fill one foot, so ÷ 12 counts how many full feet fit.',
      'Why keep only the whole number? A part-foot is not written in feet — it stays as inches.',
      'Why multiply back and subtract? That finds the exact inches left over without decimal rounding.',
      'Why check the leftover is under 12? If it is 12 or more, another whole foot still fits.',
    ],
    how: `Write ${inTot} ÷ 12 = ${p.feet} r ${p.inches}. Then write ${p.feet}' ${p.inches}${p.frac32 ? ' ' + reduce32(p.frac32) : ''}".`,
    calc: [calc(`${dec(v)} ÷ 12 =`, (v / PER_INCH / 12).toFixed(6).replace(/0+$/, '')), { note: `Whole feet = ${p.feet}` }, calc(`${p.feet} × 12 =`, `${used}`), calc(`${dec(v)} − ${used} =`, dec(v - used * PER_INCH)), ...(p.frac32 ? [calc(`${(p.frac32 / PER_INCH).toFixed(5).replace(/0+$/, '').replace(/^0/, '')} × ${p.frac32 % 2 ? 32 : 16} =`, `${p.frac32 % 2 ? p.frac32 : p.frac32 / 2}`), { note: `${p.frac32 % 2 ? p.frac32 + '/32' : p.frac32 / 2 + '/16'} reduces to ${reduce32(p.frac32)}` }] : [])],
    doAction: `Tap the marked spot: ${fmt(v)}.`,
    highlight: 'mark', visual: { mode: 'tape', mark32: v },
    hint: `Whole feet first (÷ 12, drop the decimal), then the leftover inches. Type it with the feet mark, in the form 6' 3 1/2".`,
    worked: `${inTot} ÷ 12 = ${p.feet} remainder ${p.inches} → ${fmt(v)}`,
  };
}

// ---------------------------------------------------------------- 1. add / subtract
export function genAddSub() {
  const op = Math.random() < 0.55 ? '−' : '+';
  let A = randMeasure(6, 22), B = randMeasure(2, 12);
  if (op === '−') {
    if (B >= A) [A, B] = [B, A];
    // most of the time force a borrow so the borrow step is taught
    const pa = split32nds(A), pb = split32nds(B);
    if (Math.random() < 0.65 && pa.frac32 >= pb.frac32 && pa.frac32 < 30) {
      const nb = Math.min(30, pa.frac32 + 2 * ri(1, 4));
      B = B - pb.frac32 + nb;
      if (B >= A) B -= PER_FOOT;
    }
  }
  const R = op === '+' ? A + B : A - B;
  const pa = split32nds(A), pb = split32nds(B);
  const ai = Math.floor(A / PER_INCH), bi = Math.floor(B / PER_INCH);
  const borrow = op === '−' && pa.frac32 < pb.frac32;
  const carry = op === '+' && pa.frac32 + pb.frac32 >= PER_INCH;
  const f16a = pa.frac32 / 2, f16b = pb.frac32 / 2;
  let how;
  if (op === '−' && borrow) {
    how = `Fractions in 16ths: ${f16a}/16 − ${f16b}/16 will not go, so borrow: ${ai} ${f16a}/16 becomes ${ai - 1} ${f16a + 16}/16. Ticks: ${f16a + 16} − ${f16b} = ${f16a + 16 - f16b}. Inches: ${ai - 1} − ${bi} = ${ai - 1 - bi}. Answer ${ai - 1 - bi} ${f16a + 16 - f16b}/16 → reduce → ${fin(R)}.`;
  } else if (op === '−') {
    how = `Fractions in 16ths: ${f16a} − ${f16b} = ${f16a - f16b} → ${f16a - f16b}/16. Inches: ${ai} − ${bi} = ${ai - bi}. Reduce → ${fin(R)}.`;
  } else if (carry) {
    const fsum = f16a + f16b;
    how = `Fractions in 16ths: ${f16a} + ${f16b} = ${fsum} → ${fsum === 16 ? `16/16 = 1", so carry 1" and write 0/16` : `${fsum}/16 is more than 16/16, so carry 1": ${fsum - 16}/16`}. Inches: ${ai} + ${bi} + 1 = ${ai + bi + 1}. Reduce → ${fin(R)}.`;
  } else {
    how = `Fractions in 16ths: ${f16a} + ${f16b} = ${f16a + f16b} → ${f16a + f16b}/16. Inches: ${ai} + ${bi} = ${ai + bi}. Reduce → ${fin(R)}.`;
  }
  const word = op === '+' ? 'add' : 'subtract';
  const steps = [
    toInchesStep('the first length', A),
    toInchesStep('the second length', B),
    {
      title: `${op === '+' ? 'Add' : 'Subtract'} the inches`,
      kind: 'length', expected: R, format: 'any',
      ctx: { unitMode: 'ft-in-32' },
      think: op === '+'
        ? 'Rule: add ticks to ticks and inches to inches. Same-size ticks only (16ths with 16ths). If the ticks reach 16/16, carry 1 inch.'
        : 'Rule: subtract ticks from ticks and inches from inches. If the top fraction is smaller, borrow 1" and turn it into 16/16. Trap: flipping the subtraction around.',
      formula: `${fin(A)} ${op} ${fin(B)} = ?`,
      doThis: `Stack ${fin(A)} over ${fin(B)} (whole inches left, fractions right), ${word} the fractions first, then the whole inches, then reduce.`,
      whys: op === '+' ? [
        'Why stack them? So inches line up with inches and ticks with ticks.',
        'Why change both fractions to 16ths? You can only add pieces that are the same size.',
        'Why add the fractions first? If they make a whole inch, the carry has to go into the inches column.',
        'Why carry at 16/16? Sixteen 1/16" ticks make exactly one inch.',
        'Why reduce at the end? Prints and tapes call out the simplest mark (3/4", not 12/16").',
      ] : [
        'Why stack them? So inches line up with inches and ticks with ticks.',
        'Why change both fractions to 16ths? You can only subtract pieces that are the same size.',
        'Why borrow when the top fraction is smaller? You cannot take more ticks than you have.',
        'Why does 1" become 16/16? One inch on the tape holds sixteen 1/16" ticks — no steel is added or lost.',
        'Why reduce at the end? Prints and tapes call out the simplest mark (3/4", not 12/16").',
      ],
      how,
      calc: [...fracCalc(pa.frac32, ai), { note: `Write ${dec(A)}` }, ...fracCalc(pb.frac32, bi), { note: `Write ${dec(B)}` },
        calc(`${dec(A)} ${op} ${dec(B)} =`, dec(R)),
        ...(split32nds(R).frac32 ? [{ note: `Decimal part × 16 → ${split32nds(R).frac32 / 2}/16 → ${reduce32(split32nds(R).frac32)}"` }] : [])],
      doAction: 'Tap the marked spot on the tape where the answer lands.',
      highlight: 'mark', visual: { mode: 'tape', mark32: R },
      hint: `Tip: tap both earlier answers on the memory tape and put ${op === '+' ? '+' : '−'} between them. Bigger length first when subtracting.`,
      worked: how,
    },
    toFeetStep(R),
  ];
  return {
    type: 'addsub', title: `${op === '+' ? 'Add' : 'Subtract'} two lengths`,
    prompt: op === '+'
      ? `Two plates are laid end to end: ${fmt(A)} and ${fmt(B)}. What is the total length?`
      : `A plate is ${fmt(A)} long. You cut off ${fmt(B)}. How much is left?`,
    givens: [['First', fmt(A)], ['Second', fmt(B)], ['Do', op === '+' ? 'Add' : 'Subtract']],
    answer: R, steps,
  };
}

// ---------------------------------------------------------------- 2. convert
export function genConvert() {
  if (Math.random() < 0.5) {
    const v = randMeasure(3, 25);
    const p = split32nds(v);
    const s1 = {
      ...toInchesStep('the feet', p.feet * PER_FOOT),
      title: `Change ${p.feet}' to inches`,
      expected: p.feet * PER_FOOT,
      ctx: { feet: p.feet, inches32nds: 0, unitMode: 'ft-in-32' },
      formula: 'Inches from feet = feet × 12',
      doThis: `Multiply ${p.feet} × 12.`,
      how: `Write ${p.feet} × 12 = ${p.feet * 12}".`,
      calc: [calc(`${p.feet} × 12 =`, `${p.feet * 12}`)],
      hint: `${p.feet} × 12. A foot is 12", not 10".`,
      worked: `${p.feet} × 12 = ${p.feet * 12}"`,
      visual: { mode: 'tape', mark32: p.feet * PER_FOOT },
    };
    const s2 = { ...toInchesStep('the whole length', v), title: `Add the leftover ${fin(v - p.feet * PER_FOOT)}`,
      formula: `Total inches = ${p.feet * 12}" + ${fin(v - p.feet * PER_FOOT)}` };
    return {
      type: 'convert', title: 'Feet-inches → inches',
      prompt: `A layout callout reads ${fmt(v)}. Write it in inches only.`,
      givens: [['Callout', fmt(v)], ['Want', 'inches'], ['1 foot', '12"']],
      answer: v, steps: [s1, s2],
    };
  }
  const v = randMeasure(2, 20);
  const p = split32nds(v);
  const inTot = Math.floor(v / PER_INCH);
  const steps = [
    {
      title: `How many whole feet fit in ${fin(v)}?`,
      kind: 'count', expected: p.feet, format: 'any', ctx: { unitMode: 'count' },
      think: 'Rule: 12 inches = 1 foot. Divide by 12 and keep only the whole number. This answer is a count of feet, so type it with no marks.',
      formula: `Whole feet = whole part of (${inTot} ÷ 12)`,
      doThis: `Divide ${inTot} by 12. Keep the whole number only.`,
      whys: [
        'Why divide by 12? It counts how many 12-inch blocks fit.',
        'Why only the whole number? Part of a foot is written as inches, not feet.',
        'Why ignore the fraction for now? It is far smaller than a foot and cannot change the count.',
        'Why is this a count? It tells how many feet — the unit goes on in the last step.',
        'Why check it? 12 × your answer must not be bigger than the total inches.',
      ],
      how: `Write ${inTot} ÷ 12 = ${p.feet} r ${p.inches}. Keep ${p.feet}.`,
      calc: [calc(`${inTot} ÷ 12 =`, (inTot / 12).toFixed(5).replace(/\.?0+$/, '')), { note: `Whole number = ${p.feet}` }],
      doAction: 'Tap the foot marker on the tape.', highlight: 'foot', visual: { mode: 'tape', mark32: v },
      hint: `Divide ${inTot} by 12 and drop the decimal. Type just the number, like 7.`,
      worked: `${inTot} ÷ 12 = ${p.feet} remainder ${p.inches}`,
    },
    {
      title: `Inches used by ${p.feet} feet`,
      kind: 'length', expected: p.feet * PER_FOOT, format: 'inches',
      ctx: { feet: p.feet, inches32nds: 0, unitMode: 'ft-in-32' },
      think: 'Rule: multiply the whole feet back by 12 to see how many inches they use up.',
      formula: `Used = ${p.feet} × 12`,
      doThis: `Multiply ${p.feet} × 12.`,
      whys: [
        'Why multiply back? To find exactly how many inches the whole feet take.',
        'Why 12 again? The same 12 inches per foot that we divided by.',
        'Why not use the decimal from the calculator? Decimals of a foot are not tape marks.',
        'Why write it down? The next step subtracts it.',
        'Why check it is less than the total? The used inches can never be more than you started with.',
      ],
      how: `Write ${p.feet} × 12 = ${p.feet * 12}".`,
      calc: [calc(`${p.feet} × 12 =`, `${p.feet * 12}`)],
      doAction: 'Tap the foot marker on the tape.', highlight: 'foot', visual: { mode: 'tape', mark32: v },
      hint: `${p.feet} × 12. Type it as inches, with a " mark.`, worked: `${p.feet} × 12 = ${p.feet * 12}"`,
    },
    {
      title: 'Leftover inches',
      kind: 'length', expected: v - p.feet * PER_FOOT, format: 'inches', ctx: { unitMode: 'ft-in-32' },
      think: 'Rule: leftover = total inches − inches used by the feet. Bring the fraction along unchanged.',
      formula: `Leftover = ${fin(v)} − ${p.feet * 12}"`,
      doThis: `Subtract ${p.feet * 12}" (the used inches) from the total ${fin(v)}; keep the fraction.`,
      whys: [
        'Why subtract? What is not used by whole feet is the leftover.',
        'Why keep the fraction? It was never part of the feet.',
        'Why must it be under 12"? If not, another foot still fits.',
        'Why do this by subtraction? It is exact; the decimal of a foot is not.',
        'Why check it? Feet × 12 + leftover must give back the total.',
      ],
      how: p.frac32
        ? `Write ${inTot} − ${p.feet * 12} = ${p.inches}, keep the ${reduce32(p.frac32)}" fraction → ${fin(v - p.feet * PER_FOOT)}.`
        : `Write ${inTot} − ${p.feet * 12} = ${p.inches}.`,
      calc: [calc(`${inTot} − ${p.feet * 12} =`, `${p.inches}`), ...(p.frac32 ? [{ note: `Keep the ${reduce32(p.frac32)}" fraction: ${fin(v - p.feet * PER_FOOT)}` }] : [])],
      doAction: 'Tap the marked spot on the tape.', highlight: 'mark', visual: { mode: 'tape', mark32: v },
      hint: `Type the total ${fin(v)}, tap −, then tap the step 2 answer (${p.feet * 12}") on the memory tape, then =.`,
      worked: `${fin(v)} − ${p.feet * 12}" = ${fin(v - p.feet * PER_FOOT)}`,
    },
    toFeetStep(v),
  ];
  return {
    type: 'convert', title: 'Inches → feet-inches',
    prompt: `A cut list says ${fin(v)}. Write it as feet and inches.`,
    givens: [['Cut list', fin(v)], ['Want', "ft-in"], ['1 foot', '12"']],
    answer: v, steps,
  };
}

// ---------------------------------------------------------------- 3. read a tape tick
export function genTape() {
  const den = pick([8, 16, 16, 32, 32]);
  let k = ri(1, den - 1);
  if (den > 8 && k % 2 === 0) k = Math.min(den - 1, k + 1);
  const k32 = k * (PER_INCH / den);
  const whole = ri(1, 30);
  const mark = whole * PER_INCH + k32;
  const steps = [
    {
      title: 'Find the whole inch to the LEFT of the mark',
      kind: 'length', expected: whole * PER_INCH, format: 'any', ctx: { tick: true },
      think: 'Rule: read the last numbered inch line you passed, the one to the left of the mark. Trap: reading the next inch number.',
      formula: 'Reading = whole inch + ticks past it',
      doThis: 'Find the mark, then slide your eye left to the first numbered (tallest) line.',
      whys: [
        'Why the line to the left? The tape counts up from the hook; the mark is past that inch, not up to the next one.',
        'Why the tallest line? Inch lines are the longest ticks on the blade.',
        'Why start with the whole inch? It is the big part of the reading and the easiest to get wrong by one.',
        'Why not round to the nearer inch? A cut is read to the tick, not rounded.',
        'Why check the number above the line? Some tapes repeat small numbers each foot.',
      ],
      how: `Write ${whole}" on the paper.`, calc: null,
      doAction: 'Tap the inch line you used.', highlight: 'whole', visual: { mode: 'tape', mark32: mark, tickMode: true },
      hint: 'Type the inch number with a " mark, like 12".', worked: `Whole inch = ${whole}"`,
    },
    {
      title: 'Count the smallest ticks past that inch line',
      kind: 'count', expected: k32, format: 'any', ctx: { unitMode: 'count', tickCount: true },
      think: 'Rule: on this practice tape every smallest tick is 1/32". The inch line is zero. Trap: counting only the longer 1/16" ticks.',
      formula: 'Ticks = number of 1/32" ticks from the inch line to the mark',
      doThis: 'Starting at the inch line as 0, count every smallest tick up to the mark.',
      whys: [
        'Why count ticks? The fraction is just how many small pieces past the inch.',
        'Why know the tick size first? A 1/16" tick is twice as big as a 1/32" tick — counting with the wrong size doubles or halves the answer.',
        'Why start at 0? The inch line is the start of the inch, not a tick to count.',
        'Why count every smallest tick? The longer ticks (1/16, 1/8, 1/4, 1/2) are still made of 32nds.',
        'Why double-check with the long ticks? If the mark is on the 1/2" line, the count must be 16.',
      ],
      how: `Count and write ${k32} ticks.`, calc: null,
      doAction: 'Tap the mark on the tape.', highlight: 'ticks', visual: { mode: 'tape', mark32: mark, tickMode: true },
      hint: 'Type just the count, like 11. Use the longer 1/8" ticks as checkpoints: each one is 4 small ticks.', worked: `${k32} ticks of 1/32"`,
    },
    {
      title: 'Write the ticks as a fraction and reduce it',
      kind: 'length', expected: k32, format: 'any', ctx: { tick: true },
      think: 'Rule: ticks over 32 is the fraction. Reduce by dividing top and bottom by 2 until the top is odd.',
      formula: `Fraction = ${k32}/32 → reduce`,
      doThis: `Put ${k32} over 32, then halve top and bottom while the top is even.`,
      whys: [
        'Why over 32? Each tick is one 32nd of an inch.',
        'Why reduce? Prints and leads call the simplest mark.',
        'Why divide by 2? The tape is halved over and over: halves, quarters, eighths, 16ths, 32nds.',
        'Why stop when the top is odd? It cannot be halved evenly any more.',
        'Why does reducing not change the length? You do the same to top and bottom.',
      ],
      how: `Write ${k32}/32${k32 % 2 === 0 ? ` and reduce to ${reduce32(k32)}` : ' (top is odd — already reduced)'}.`,
      calc: [calc(`${k32} ÷ 32 =`, (k32 / 32).toFixed(5).replace(/0+$/, '').replace(/^0/, ''))],
      doAction: 'Tap the mark on the tape.', highlight: 'ticks', visual: { mode: 'tape', mark32: mark, tickMode: true },
      hint: `Type it with the fraction keys, like ${k32}/32 or the reduced form.`, worked: `${k32}/32 = ${reduce32(k32)}"`,
    },
    {
      title: 'Put the reading together',
      kind: 'length', expected: mark, format: 'any', ctx: { tick: true },
      think: 'Rule: reading = whole inch + fraction. Write the reduced fraction.',
      formula: `Reading = ${whole}" + ${reduce32(k32)}"`,
      doThis: 'Write the whole inch and the reduced fraction side by side.',
      whys: [
        'Why add them? The mark is the whole inch plus the extra ticks.',
        'Why write it as a mixed number? That is how a tape is read out loud.',
        'Why reduced? Fewer marks to count under poor light.',
        'Why check the picture? The mark should sit just past the inch line you wrote.',
        'Why read twice? A misread tick turns into a bad cut.',
      ],
      how: `Write ${fin(mark)}.`, calc: null,
      doAction: 'Tap the mark on the tape.', highlight: 'mark', visual: { mode: 'tape', mark32: mark, tickMode: true },
      hint: 'Tap the step 1 whole-inch answer and the step 3 fraction answer on the memory tape, with + between them, then =.', worked: `${whole}" + ${reduce32(k32)}" = ${fin(mark)}`,
    },
  ];
  return {
    type: 'tape', title: 'Read the tape',
    prompt: 'Read the tape at the violet mark. Smallest ticks are 1/32".',
    givens: [['Tick', '1/32"'], ['Start', 'inch line = 0'], ['Read', 'left inch + ticks']],
    answer: mark, steps,
  };
}

// ---------------------------------------------------------------- 4. frame span + datum offset
export function genFrames() {
  const spacing = pick([18, 20, 21, 22, 24, 24, 26, 27, 30, 30, 32, 36]) * PER_INCH + pick([0, 0, 0, 16, 8, 24]);
  const D = ri(8, 70);
  const gap = ri(2, 8) * (Math.random() < 0.5 ? 1 : -1);
  const T = D + gap;
  const dir = T > D ? 'AFT' : 'FWD'; // practice plan: frame numbers increase going AFT
  const n = Math.abs(gap) + 1;
  const spaces = n - 1;
  const span = spaces * spacing;
  const offset = ri(2, Math.max(3, Math.floor(spacing / PER_INCH) - 2)) * PER_INCH + 2 * ri(0, 15);
  const dist = span + offset;
  const signed = dir === 'FWD' ? dist : -dist;
  const sp = split32nds(spacing);
  const spDec = dec(spacing);
  const steps = [
    {
      title: `Count the frame lines from Fr ${D} to Fr ${T}`,
      kind: 'count', expected: n, format: 'any', ctx: { unitMode: 'count', frameCount: n, countingLines: true },
      think: 'Rule: count both end frames — the one you start on and the one you end on.',
      formula: `Frame lines = |${T} − ${D}| + 1`,
      doThis: `Subtract the frame numbers, then add 1 for the starting frame.`,
      whys: [
        'Why count frame lines first? The spaces come from the lines, so the lines must be right.',
        'Why add 1? Subtracting frame numbers skips the frame you start on.',
        'Why count both ends? Both frame lines are real lines on the plan.',
        'Why not measure from the hull end? Measure from the datum so errors do not stack.',
        'Why check on the picture? Counting the drawn lines catches a slip.',
      ],
      how: `Write ${Math.max(T, D)} − ${Math.min(T, D)} = ${Math.abs(gap)}, then ${Math.abs(gap)} + 1 = ${n}.`, calc: null,
      doAction: 'Tap the highlighted frame lines.', highlight: 'frames',
      visual: { mode: 'plan' }, hint: 'Type a count, like 6. Both end frames count.', worked: `${Math.abs(gap)} + 1 = ${n} frame lines`,
    },
    {
      title: 'Turn frame lines into spaces',
      kind: 'count', expected: spaces, format: 'any', ctx: { unitMode: 'count', frameCount: n },
      think: 'Rule: spaces = frame lines − 1. This is the classic off-by-one trap.',
      formula: `Spaces = ${n} − 1`,
      doThis: `Subtract 1 from ${n}.`,
      whys: [
        'Why spaces? Frame spacing is the distance between two lines, so you multiply spaces, not lines.',
        'Why one less? Two fence posts have one gap between them.',
        'Why does it matter? Using lines adds a whole extra frame space to the layout.',
        'Why write it down? The next step multiplies it.',
        'Why check the picture? Count the gaps drawn between the highlighted lines.',
      ],
      how: `Write ${n} − 1 = ${spaces}.`, calc: null,
      doAction: 'Tap the highlighted spaces.', highlight: 'spaces',
      visual: { mode: 'plan' }, hint: 'Lines minus one. Type just the number.', worked: `${n} − 1 = ${spaces} spaces`,
    },
    {
      title: 'Multiply spaces × spacing',
      kind: 'length', expected: span, format: 'any', ctx: { frameCount: n, frameSpacing32nds: spacing, unitMode: 'ft-in-32' },
      think: `Rule: span = spaces × frame spacing (${fin(spacing)}). A count times a length gives a length.`,
      formula: `Span = ${spaces} × ${fin(spacing)}`,
      doThis: `Multiply ${spaces} by ${fin(spacing)}${sp.frac32 ? ' — multiply the whole inches and the fraction separately, then add' : ''}.`,
      whys: [
        'Why multiply? Each space is the same size, so repeated addition is multiplication.',
        `Why ${spaces} and not ${n}? Spaces, not lines.`,
        'Why keep it in inches? The offset you add next is in inches too.',
        'Why multiply the fraction too? Every space has that fraction in it.',
        'Why sanity-check? The span should be a bit less than the frames × spacing you might guess.',
      ],
      how: sp.frac32
        ? `Write ${spaces} × ${sp.feet * 12 + sp.inches} = ${spaces * (sp.feet * 12 + sp.inches)} and ${spaces} × ${reduce32(sp.frac32)} = ${fin(spaces * sp.frac32)}; add → ${fin(span)}.`
        : `Write ${spaces} × ${sp.feet * 12 + sp.inches} = ${fin(span)}.`,
      calc: [calc(`${spaces} × ${spDec} =`, dec(span))],
      doAction: 'Tap the span bracket on the plan.', highlight: 'span',
      visual: { mode: 'plan' }, hint: `Type it like ${spaces} × ${fin(spacing)} and press =.`, worked: `${spaces} × ${fin(spacing)} = ${fin(span)} (${fmt(span)})`,
    },
    {
      title: `Add the ${fin(offset)} offset past Fr ${T}`,
      kind: 'length', expected: dist, format: 'any', ctx: { unitMode: 'ft-in-32' },
      think: 'Rule: the offset is measured past the target frame, in the same direction, so it adds to the span.',
      formula: `Distance = ${fin(span)} + ${fin(offset)}`,
      doThis: 'Add the offset to the span: inches with inches, fractions with fractions.',
      whys: [
        'Why add? The point is past the frame line, farther from the datum.',
        'Why one total from the datum? Pulling one tape from the datum keeps errors from stacking.',
        'Why line up fractions? Same-size ticks only.',
        'Why check the direction now? The size is done; the next step is which way.',
        'Why sanity-check? The total should be a little more than the span.',
      ],
      how: `Write ${fin(span)} + ${fin(offset)} = ${fin(dist)} (${fmt(dist)}).`,
      calc: [...fracCalc(split32nds(offset).frac32, Math.floor(offset / PER_INCH)), calc(`${dec(span)} + ${dec(offset)} =`, dec(dist))],
      doAction: 'Tap the offset arrow on the plan.', highlight: 'offset',
      visual: { mode: 'plan' }, hint: `Tap the step 3 span on the memory tape, then type + ${fin(offset)} (the offset from the question) and press =.`, worked: `${fin(span)} + ${fin(offset)} = ${fin(dist)}`,
    },
    {
      title: 'Give it a direction from the datum',
      kind: 'length', expected: signed, format: 'any',
      ctx: { unitMode: 'ft-in-32', distance32nds: dist, direction: dir, datum32nds: 0 },
      think: 'Rule on this practice sheet: frame numbers go up going AFT. Write FWD distances as + and AFT distances as −. Your blueprint may number differently — check it.',
      formula: `Position = ${dir === 'FWD' ? '+' : '−'} ${fin(dist)} from Fr ${D}`,
      doThis: `Fr ${T} is ${dir === 'FWD' ? 'a lower' : 'a higher'} number than Fr ${D}, so it is ${dir}. Put the ${dir === 'FWD' ? '+' : '−'} sign on the distance.`,
      whys: [
        'Why does direction matter? The same distance the wrong way lands on the wrong frame bay.',
        'Why compare frame numbers? On this plan the numbers rise going AFT.',
        'Why a sign? It is a short way to write the direction next to the number.',
        'Why from the datum? Every mark is pulled from one reference line.',
        'Why check the picture? The arrow should point the same way as your sign.',
      ],
      how: `Write ${dir === 'FWD' ? '+' : '−'}${fin(dist)} (${dir}).`, calc: null,
      doAction: `Tap the ${dir} end of the plan.`, highlight: 'dir',
      visual: { mode: 'plan' }, hint: dir === 'AFT' ? 'AFT is negative here: start with the − key.' : 'FWD is positive here: no minus sign.',
      worked: `${dir} → ${dir === 'FWD' ? '+' : '−'}${fin(dist)}`,
    },
  ];
  return {
    type: 'frames', title: 'Frame span & datum offset',
    prompt: `The datum is Frame ${D}. Mark a point ${fin(offset)} past Frame ${T}. Frame spacing is ${fin(spacing)}. How far is it from the datum, and which way?`,
    givens: [['Datum', `Fr ${D}`], ['Target', `Fr ${T} + ${fin(offset)}`], ['Spacing', fin(spacing)]],
    plan: { D, T, spacing, offset, dir },
    answer: signed, steps,
  };
}

export const GENERATORS = { addsub: genAddSub, convert: genConvert, tape: genTape, frames: genFrames };
export const TOPICS = [
  ['addsub', 'Add / subtract'],
  ['convert', 'Convert ft-in'],
  ['tape', 'Read a tape'],
  ['frames', 'Frame span'],
];
