import { lesson } from './paperCourse';

export type Operation = 0 | 1;
export type Pair = [string, string];
export type Action = {
  name: string;
  focus: 'both' | 'point' | 'tenths' | 'whole' | 'result';
  what: string;
  where: string;
  why: string;
  when: string;
  how: string;
  watch: string;
  field: 'setup' | 'trade' | 'digit' | 'units' | 'reverse';
  expected: string;
  example: string;
};

export function randomPair(op: Operation, previous?: Pair): Pair {
  let seed = Math.floor(Math.random() * 2 ** 32);
  for (; ; seed += 104729) {
    const ask = lesson(op, seed, true).ask;
    const pair = ask.match(/\d+\.\d/g) as Pair;
    if (pair.join() !== previous?.join()) return pair;
  }
}
export function parsePair(op: Operation, values: Pair): Pair | null {
  if (values.some((v) => !/^\d{1,3}(?:\.\d)?$/.test(v.trim()))) return null;
  const pair = values.map((v) => Number(v).toFixed(1)) as Pair;
  return op === 1 && Number(pair[0]) < Number(pair[1]) ? null : pair;
}
export function tenthsSteps(op: Operation, pair: Pair): Action[] {
  const [[a, x], [b, y]] = pair.map((v) => v.split('.').map(Number));
  const add = op === 0,
    sign = add ? '+' : '−';
  const trade = Number(add ? x + y >= 10 : x < y);
  const digit = add ? x + y - trade * 10 : x + trade * 10 - y;
  const units = add ? a + b + trade : a - b - trade;
  const verb = add ? 'carry' : 'borrow';
  return [
    {
      name: 'Line up points',
      focus: 'point',
      field: 'setup',
      expected: pair.join('|'),
      what: 'Copy both rows.',
      where: 'Place each decimal point on the center line.',
      why: 'Each column must hold the same place value.',
      when: 'Before working with any digits.',
      how: 'Write the first number above the second. Keep the printed sign.',
      watch: 'A whole number needs a zero in the tenths box.',
      example: pair.join(' above '),
    },
    {
      name: 'Decide the trade',
      focus: 'tenths',
      field: 'trade',
      expected: String(trade),
      what: 'Decide whether to ' + verb + '.',
      where: 'Read the two digits to the right of the points.',
      why: 'One whole equals ten tenths.',
      when: add
        ? 'Carry if the two digits total ten or more.'
        : 'Borrow if the top digit is smaller.',
      how: add
        ? 'Add the tenths. Mark 1 for carry or 0 for none.'
        : 'Compare top to bottom. Mark 1 for borrow or 0 for none.',
      watch: add
        ? 'Exactly ten still carries.'
        : 'Equal tenths need no trade. Keep the rows in order.',
      example: trade
        ? add
          ? x + ' + ' + y + ' makes a carry of 1.'
          : a +
            ' becomes ' +
            (a - 1) +
            '. ' +
            x +
            ' becomes ' +
            (x + 10) +
            ' tenths.'
        : 'Mark 0. No trade needed.',
    },
    {
      name: 'Write tenths',
      focus: 'tenths',
      field: 'digit',
      expected: String(digit),
      what: 'Write one tenths digit.',
      where: 'Below the line, right of the fixed point.',
      why: 'Only the leftover tenths belong here.',
      when: 'After deciding whether to trade.',
      how: add
        ? 'Add the right digits. Remove ten if you carried.'
        : 'Add ten to the top digit only if you borrowed. Then subtract the lower digit.',
      watch: 'Write 0 when the column is empty.',
      example:
        (add
          ? x + ' + ' + y + (trade ? ' − 10' : '')
          : x + 10 * trade + ' − ' + y) +
        ' = ' +
        digit,
    },
    {
      name: 'Finish wholes',
      focus: 'whole',
      field: 'units',
      expected: String(units),
      what: 'Combine the whole numbers.',
      where: 'Write the result left of the point.',
      why: 'The trade changes the number of wholes.',
      when: 'After recording the tenths digit.',
      how: add
        ? 'Add both whole parts and the carry mark.'
        : 'Take the borrow mark off the first whole part. Subtract the second whole part.',
      watch: 'Count a trade only once.',
      example:
        a + ' ' + sign + ' ' + b + ' ' + sign + ' ' + trade + ' = ' + units,
    },
    {
      name: 'Check in reverse',
      focus: 'result',
      field: 'reverse',
      expected: pair[0],
      what: 'Undo the operation.',
      where: 'Use a fresh line under your result.',
      why: 'Reversing should recover the first number.',
      when: 'After both answer boxes are filled.',
      how:
        'Calculator keys · result ' +
        (add ? '−' : '+') +
        ' second number =. Write what comes back.',
      watch: 'Use the second number, including its tenths.',
      example:
        units + '.' + digit + (add ? ' − ' : ' + ') + pair[1] + ' = ' + pair[0],
    },
  ];
}
export function checkAction(action: Action, entered: string) {
  if (
    !entered ||
    (action.field === 'setup' &&
      entered.split('|').some((v) => !/^\d+\.\d$/.test(v)))
  )
    return 'Fill every box for this step.';
  if (action.field === 'reverse' && !/^\d{1,4}(\.\d)?$/.test(entered))
    return 'Enter whole units or tenths.';
  const ok =
    action.field === 'setup'
      ? entered.split('|').length === 2 &&
        entered
          .split('|')
          .every((v, i) => Number(v) === Number(action.expected.split('|')[i]))
      : /^\d+(\.\d)?$/.test(entered) &&
        Number(entered) === Number(action.expected);
  return ok ? 'Matches.' : action.how + ' ' + action.watch;
}
