import { mulberry32 } from './mathDoors';
import { lengthText, problem } from './notebook';
import { solveLength } from './mixedLength';
import { checkNotebookAnswer, parsePracticeNumber } from './topicDrills';
import { decimalColumns } from './mathCheckpoints';

export const groups = [
  ['Tenths', 'Add decimals', 'Subtract decimals'],
  [
    'Fractions',
    'Add fractions',
    'Subtract fractions',
    'Add mixed numbers',
    'Subtract · borrow a whole',
    'Fraction → decimal',
    'Decimal → fraction',
  ],
  [
    'Lengths',
    'Add · carry 12',
    'Subtract · borrow 12',
    'Double borrow · feet and fractions',
    'Feet and inches → inches',
    'Inches → feet and inches',
  ],
  [
    'Reference lines',
    'Same side',
    'Opposite sides',
    'Centerline to port buttock',
    'Frame · forward and aft',
    'Web · zero or far face',
  ],
  [
    'Spots and Dots · spacing',
    'Frame spacing',
    'Axis spacing',
    'Buttock spacing',
    'Across centerline',
  ],
];
export const titles = groups.flatMap((g) => g.slice(1));
type Lesson = {
  trade?: boolean;
  ask: string;
  diagram: string;
  why: string;
  hints: string[];
  actions: string[];
  keys: string[];
  answer: string;
  check: string;
  unit: string;
  checkpoint?: { prompt: string; expected: string; correction: string };
  trap?: [string, string];
};
const fmt = (n: number) => Math.floor(n / 10) + '.' + (n % 10);
export function lesson(id: number, seed: number, contrast = true): Lesson {
  const rnd = mulberry32(seed),
    pick = (n: number) => Math.floor(rnd() * n);
  const add = id % 2 === 0,
    op = add ? '+' : '−',
    undo = add ? '−' : '+';
  const base = { unit: 'in', diagram: '' };
  if (id < 2) {
    const a = 11 + pick(9),
      b = 1 + pick(8),
      trade = !contrast || pick(2) === 1,
      x = trade ? (add ? 5 + pick(5) : pick(5)) : pick(10),
      y = trade ? 5 + pick(5) : pick(add ? 10 - x : x + 1);
    const A = fmt(a * 10 + x),
      B = fmt(b * 10 + y),
      answer = fmt(a * 10 + x + (add ? 1 : -1) * (b * 10 + y));
    return {
      ...base,
      trade,
      ask: A + ' ' + op + ' ' + B + ' inches',
      diagram: '  ' + A + '\n' + op + '  ' + B + '\n──────',
      why: 'The point separates whole inches from tenths. Ten tenths make one inch.',
      hints: [
        'Stack the points. Draw a vertical line through them.',
        add
          ? 'Carry each ten tenths into ones.'
          : 'If the top tenth is smaller, trade one whole for ten tenths.',
        'Work left. Drop the point straight down.',
      ],
      actions: !trade
        ? [
            'Copy the rows. Circle both points.',
            add
              ? x +
                ' + ' +
                y +
                ' = ' +
                (x + y) +
                '. Under ten, so carry nothing.'
              : x + ' is at least ' + y + '. No borrowing needed.',
            'Write ' + (add ? x + y : x - y) + ' in the tenths column.',
            'Whole inches: ' +
              a +
              ' ' +
              op +
              ' ' +
              b +
              ' = ' +
              (add ? a + b : a - b) +
              '. Drop the point.',
          ]
        : [
            'Copy the two rows. Circle both points.',
            add
              ? 'Tenths: ' +
                x +
                ' + ' +
                y +
                ' = ' +
                (x + y) +
                '. Write ' +
                (x + y - 10) +
                ' and carry 1.'
              : 'Cross out ' +
                a +
                '. Write ' +
                (a - 1) +
                ' | ' +
                (x + 10) +
                ' tenths instead.',
            add
              ? 'Whole inches: ' + a + ' + ' + b + ' + 1 = ' + (a + b + 1)
              : 'Tenths: ' + (x + 10) + ' − ' + y + ' = ' + (x + 10 - y),
            add
              ? 'Drop the point under the other two.'
              : 'Whole inches: ' +
                (a - 1) +
                ' − ' +
                b +
                ' = ' +
                (a - 1 - b) +
                '. Drop the point.',
          ],
      checkpoint: decimalColumns(A, B, add)[0],
      keys: [A + ' ' + op + ' ' + B + ' ='],
      answer,
      check: answer + ' ' + undo + ' ' + B + ' = ' + A,
      trap: [
        fmt(Number(answer.replace('.', '')) + (add === trade ? -10 : 10)),
        trade
          ? 'One whole inch off. Check the trade above the ones column.'
          : 'One whole inch off. Check whether you needed to trade.',
      ],
    };
  }
  if (id < 6) {
    const mixed = id >= 4,
      a = mixed ? 4 + pick(6) : 0,
      b = mixed ? 1 + pick(3) : 0;
    const x = add ? 1 + pick(3) : mixed ? 1 : 3,
      y = add
        ? x === 1
          ? 7
          : 5 + 2 * pick(2)
        : mixed
          ? 5 + 2 * pick(2)
          : 1 + 2 * pick(3);
    const A = (a ? a + ' ' : '') + x + '/4',
      B = (b ? b + ' ' : '') + y + '/8';
    const sign = add ? 1 : -1,
      n = 8 * a + 2 * x + sign * (8 * b + y),
      whole = Math.floor(n / 8);
    const answer = (whole ? whole + ' ' : '') + (n % 8) + '/8',
      borrow = !add && mixed;
    return {
      ...base,
      ask: A + ' ' + op + ' ' + B + ' inches',
      diagram: '  ' + A.padStart(6) + '\n' + op + ' ' + B.padStart(6),
      why: 'One quarter covers two eighths. Multiplying both parts by two keeps the length.',
      hints: [
        'Stack wholes and fractions separately.',
        'Rename quarters as eighths. Keep the bottom number.',
        add
          ? 'Carry every 8/8 as one whole.'
          : 'Trade a whole for 8/8 if the top fraction is small.',
        'Combine the tops. Adjust the wholes.',
      ],
      actions: [
        x + '/4 × 2/2 = ' + 2 * x + '/8',
        ...(borrow
          ? [a + ' | ' + 2 * x + '/8 → ' + (a - 1) + ' | ' + (2 * x + 8) + '/8']
          : []),
        2 * x +
          (borrow ? 8 : 0) +
          '/8 ' +
          op +
          ' ' +
          y +
          '/8 = ' +
          (2 * x + (borrow ? 8 : 0) + sign * y) +
          '/8',
        ...(add ? ['Move 8/8 left as 1. Keep ' + (n % 8) + '/8.'] : []),
        mixed
          ? 'Wholes: ' +
            (a - Number(borrow)) +
            ' ' +
            op +
            ' ' +
            b +
            (add ? ' + 1' : '') +
            ' = ' +
            whole
          : 'Write the result in lowest terms.',
      ],
      checkpoint: {
        prompt: 'Top numerator in eighths before any trade?',
        expected: String(2 * x),
        correction:
          'Multiply the numerator by the same factor as the denominator.',
      },
      keys: [
        x + ' ÷ 4 = + ' + a + ' = ' + (x / 4 + a),
        'C  ' + y + ' ÷ 8 = + ' + b + ' = ' + (y / 8 + b),
        'C  ' + (x / 4 + a) + ' ' + op + ' ' + (y / 8 + b) + ' = ' + n / 8,
      ],
      answer,
      check: answer + ' ' + undo + ' ' + B + ' = ' + A,
    };
  }
  if (id < 8) {
    const p = problem(id === 6 ? 5 : 4, seed);
    const answer = p.answer.replace(' in', '');
    const [n, d] = (id === 6 ? p.ask.split(' ')[1] : answer).split('/');
    const decimal = String(+n / +d),
      places = decimal.length - 2,
      scale = 10 ** places;
    return {
      ...base,
      ask: p.ask,
      why: p.why,
      answer,
      check: id === 6 ? p.check : n + ' ÷ ' + d + ' = ' + decimal,
      hints:
        id === 6
          ? [
              'Write the top number first.',
              'Divide by the bottom number. Bring down zeros until the remainder is zero.',
            ]
          : [
              'Count digits after the point.',
              'Write the digits over 1 followed by that many zeros.',
              'Divide both by their greatest common factor.',
            ],
      actions:
        id === 6
          ? [
              'Write 0. on paper. Bring down the first zero.',
              ...p.hand.split('. ').filter(Boolean),
            ]
          : [
              'Count ' + places + ' places after the point.',
              decimal + ' = ' + decimal.slice(2) + '/' + scale,
              'Divide both by ' + scale / +d + '.',
            ],
      keys:
        id === 6
          ? [p.keys]
          : [
              decimal + ' × ' + scale + ' = ' + +decimal * scale,
              'C  ' + +decimal * scale + ' ÷ ' + scale / +d + ' = ' + n,
              'C  ' + scale + ' ÷ ' + scale / +d + ' = ' + d,
            ],
    };
  }
  if (id < 11) {
    const double = id === 10;
    const p = double
      ? solveLength(
          7,
          7 + pick(8),
          0,
          2,
          1 + pick(5),
          4 + pick(7),
          5 + 2 * pick(2),
          8,
        )
      : problem(id === 8 ? 1 : 2, seed);
    return {
      ask: p.ask,
      why: p.why,
      answer: p.answer,
      unit: 'ft + in',
      check: p.check,
      diagram: double
        ? '   ft | in | parts\n' +
          p
            .work!.rows.slice(0, 2)
            .map(
              (r, i) =>
                (i ? '−' : ' ') +
                '  ' +
                r[1].padStart(2) +
                ' | ' +
                r[2].padStart(2) +
                ' | ' +
                r[3],
            )
            .join('\n')
        : p.ask
            .match(/\d+ ft \d+ in/g)!
            .map(
              (v, i) =>
                (i ? (id === 8 ? '+' : '−') : ' ') + ' ' + v.padStart(11),
            )
            .join('\n'),
      hints: [
        p.recognize,
        ...(double
          ? [
              'Rename both fractions as eighths.',
              'Trade one foot for 12 inches. Trade one inch for 8/8.',
            ]
          : [p.why]),
        'Work from right to left. Keep inches below 12.',
      ],
      actions: p.work?.hand ?? p.hand.split('. ').filter(Boolean),
      keys: p.work?.keys ?? p.keys.split('. ').filter(Boolean),
      checkpoint: p.checkpoints?.[0],
    };
  }
  if (id < 13) {
    const f = 1 + pick(15),
      i = pick(12),
      N = f * 12 + i,
      L = lengthText(N),
      toIn = id === 11;
    const forward = f + ' × 12 = + ' + i + ' = ' + N + ' in',
      reverse = N + ' − ' + f * 12 + ' = ' + i + ' in';
    return {
      ...base,
      ask: toIn
        ? 'How many inches in ' + L + '?'
        : N + ' in as feet and inches?',
      why: 'One foot holds twelve inches. The remainder counts loose inches.',
      hints: toIn
        ? ['Multiply feet by 12.', 'Add the loose inches once.']
        : [
            'Divide by 12. Keep only whole feet.',
            'Multiply whole feet by 12. Subtract that from the original inches.',
          ],
      actions: toIn
        ? [f + ' × 12 = ' + f * 12 + ' inches', f * 12 + ' + ' + i + ' = ' + N]
        : [
            'Circle ' + f + ' full groups of twelve.',
            f + ' × 12 = ' + f * 12,
            reverse,
          ],
      keys: toIn
        ? [forward]
        : [
            N + ' ÷ 12 = (keep ' + f + ' whole feet)',
            'C  ' + f + ' × 12 = ' + f * 12,
            'C  ' + reverse,
          ],
      answer: toIn ? String(N) : L,
      unit: toIn ? 'in' : 'ft + in',
      check: toIn ? N + ' ÷ 12 gives ' + f + ' ft. ' + reverse : forward,
    };
  }
  return spacing(id, pick);
}

function spacing(id: number, pick: (n: number) => number): Lesson {
  const a = 12 + pick(20),
    b = 2 + pick(7),
    unit = 'in';
  if (id === 17) {
    const far = !!pick(2),
      answer = far ? a - b : a;
    return {
      unit,
      ask:
        'From the marked zero face to dot D is ' +
        a +
        ' in. Web thickness is ' +
        b +
        ' in. Find the gap from the ' +
        (far ? 'far' : 'zero') +
        ' face to D.',
      diagram:
        'zero   far           D\n  │═════│────────────●\n  0     ' +
        b +
        '            ' +
        a,
      why: 'Here the web extends toward D. Only the far face starts inside the measured span.',
      hints: [
        'Locate the face marked 0.',
        'Trace the requested gap toward D.',
        'Subtract thickness only if the gap starts at the far face in this sketch.',
      ],
      actions: [
        'Mark D at ' + a + ' in.',
        'Label the requested start ' + (far ? b : 0) + ' in.',
        a + ' − ' + (far ? b : 0) + ' = ' + answer,
      ],
      keys: [a + ' − ' + (far ? b : 0) + ' ='],
      answer: String(answer),
      check: answer + ' + ' + (far ? b : 0) + ' = ' + a,
      trap: [
        String(far ? a : a - b),
        'That matches the other face. Circle the requested start.',
      ],
    };
  }
  const frame = id === 16 || id === 18,
    axis = id === 19,
    lateral = id === 15 || id >= 20;
  const zero = frame
    ? 'reference frame'
    : axis
      ? 'main axis'
      : lateral
        ? 'centerline'
        : 'reference line';
  const left = frame ? 'aft' : axis ? 'below' : lateral ? 'port' : 'left',
    right = frame
      ? 'forward'
      : axis
        ? 'above'
        : lateral
          ? 'starboard'
          : 'right';
  const across =
    id === 14 ||
    id === 16 ||
    id === 21 ||
    ([18, 19, 20].includes(id) && !!pick(2));
  const A = lateral ? 'Port buttock A' : 'Dot A',
    B =
      id === 15
        ? 'Centerline'
        : lateral
          ? (across ? 'Starboard' : 'Port') + ' buttock B'
          : 'Dot B';
  const second = id === 15 ? 0 : across ? b : -b,
    answer = a + second;
  const calc = a + (across ? ' + ' : ' − ') + Math.abs(second);
  return {
    unit,
    ask:
      A +
      ' is ' +
      a +
      ' in ' +
      left +
      (axis ? ' ' : ' of ') +
      zero +
      '. ' +
      (id === 15
        ? 'B is on centerline.'
        : B +
          ' is ' +
          b +
          ' in ' +
          (across ? right : left) +
          (axis ? ' the same zero.' : ' of the same zero.')) +
      ' Find A to B.',
    diagram:
      left +
      ' (−)     (+) ' +
      right +
      '\n' +
      (across
        ? 'A ●──────│0────● B'
        : second
          ? 'A ●──● B──│0'
          : 'A ●──────│0 B'),
    why: 'Distance counts the span between marks. On one side the smaller span overlaps. Across zero the two spans meet end to end.',
    hints: [
      'Circle the shared zero and confirm one axis.',
      'Write both signed offsets. Read the signs from this sketch.',
      'Same side: far minus near. Opposite: add magnitudes. On zero: use the other magnitude.',
    ],
    actions: [
      'Circle ' + zero + '.',
      'Write A = −' + a + ' in.',
      'Write B = ' + second + ' in.',
      across
        ? 'Cross zero. Add both legs.'
        : second
          ? 'Stay on one side. Remove the shared part.'
          : 'B is zero. Use the length to A.',
      calc + ' = ' + answer + ' in',
    ],
    keys: [calc + ' ='],
    answer: String(answer),
    check:
      answer + (across ? ' − ' : ' + ') + Math.abs(second) + ' = ' + a + ' in',
    checkpoint: {
      prompt: 'Signed offset of B in inches?',
      expected: String(second),
      correction: 'Find B relative to 0. Follow the − and + labels.',
    },
    trap: second
      ? [
          String(a - second),
          'That matches the other operation. Trace A to B. Do you cross zero?',
        ]
      : undefined,
  };
}

export function feedback(p: Lesson, input: string, id: number) {
  const raw = input.trim().toLowerCase();
  const length = p.unit === 'ft + in';
  if (length) {
    const m = raw.match(/^(\d+)\s*ft\s+(.+?)\s*in$/);
    const v = m && parsePracticeNumber(m[2]);
    if (!v || /[−+-]/.test(raw))
      return 'Use whole feet and inches, like 2 ft 3 1/2 in.';
    if (v.n >= 12n * v.d)
      return 'Trade every 12 inches for one foot. Keep fewer than 12 inches.';
  }
  const value = raw.replace(/\s*in$/, '');
  if (!length && /^[−-]/.test(value))
    return 'Use a positive length or zero. Signs show direction on the sketch.';
  if (!length && !parsePracticeNumber(value))
    return 'Enter one value in inches. Check the units and fraction.';
  const result = checkNotebookAnswer(length ? raw : value, p.answer);
  if (result === 'format')
    return 'Check the units and digits. Use inches only. A fraction needs a nonzero bottom.';
  if (result === 'match') {
    if (id === 6 && value.includes('/'))
      return 'The value matches. Divide to write it as a decimal.';
    if (id === 7 && !value.includes('/'))
      return 'The value matches. Write it as a fraction.';
    return 'Correct';
  }
  if (p.trap && checkNotebookAnswer(value, p.trap[0]) === 'match')
    return p.trap[1];
  if (length) {
    const [f, i] = raw.split(/\s*ft\s+/);
    const [ef, ei] = p.answer.split(' ft ');
    if (+f === +ef)
      return 'Feet match. Check the inch column and any fractional trade.';
    if (checkNotebookAnswer(i, ei) === 'match')
      return 'Inches match. Recheck the foot column after the trade.';
  }
  return 'Try this step again. ' + p.hints[1];
}
