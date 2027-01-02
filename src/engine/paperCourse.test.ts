import { it, expect } from 'vitest';
import { feedback, lesson, titles } from './paperCourse';

it('accepts complete exact work across every skill', () => {
  titles.forEach((_, i) => {
    for (let seed = 0; seed < 100; seed++) {
      const p = lesson(i, seed);
      expect(feedback(p, p.answer, i), p.ask).toBe('Correct');
      expect(feedback(p, '?', i)).not.toBe('Correct');
      expect(JSON.stringify(p)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });
});
it('handles zero and equivalent fractions and rejects ambiguous input', () => {
  const p = { ...lesson(2, 3), answer: '1 3/8' };
  expect(feedback(p, '11/8 in', 2)).toBe('Correct');
  expect(feedback({ ...p, answer: '0' }, '0.0', 2)).toBe('Correct');
  for (const x of ['11/0', '−11/8', '11/8 ft', '1.375?', '1 3/8 in in'])
    expect(feedback(p, x, 2)).not.toBe('Correct');
});
it('checks feet, regrouping and signs', () => {
  const p = { ...lesson(10, 5), answer: '1 ft 0 in' };
  for (const x of ['0 ft 12 in', '2 ft -12 in', '12', '1 ft'])
    expect(feedback(p, x, 10)).not.toBe('Correct');
  expect(feedback(p, '1 ft 0 in', 10)).toBe('Correct');
  expect(lesson(10, 7).answer).toBe('5 ft 1 3/8 in');
});
it('uses the marked datum, direction and face', () => {
  expect(lesson(13, 7).answer).toBe('10');
  expect(lesson(14, 7).answer).toBe('14');
  expect(lesson(17, 7).answer).toBe('10');
  for (let seed = 0; seed < 32; seed++) {
    const p = lesson(17, seed);
    const [a, b] = p.ask.match(/\d+/g)!.map(Number);
    expect(+p.answer).toBe(p.ask.includes('far face') ? a - b : a);
  }
});

it('mixes decisions without changing the original tenths generator', () => {
  for (const id of [0, 1]) {
    const trades = new Set<boolean>();
    for (let seed = 0; seed < 250; seed++) {
      const q = lesson(id, seed);
      const [a, b] = q.ask
        .match(/\d+\.\d/g)!
        .map((x) => Number(x.replace('.', '')));
      const trade = id ? a % 10 < b % 10 : (a % 10) + (b % 10) >= 10;
      trades.add(trade);
      expect(q.trade).toBe(trade);
      expect(Number(q.answer.replace('.', ''))).toBe(id ? a - b : a + b);
      expect(feedback(q, q.trap![0], id)).not.toBe('Correct');
      expect(lesson(id, seed, false).trade).toBe(true);
    }
    expect(trades.size).toBe(2);
  }
  expect(lesson(0, 7, false).ask).toBe('11.9 + 1.8 inches');
  expect(lesson(1, 7, false).ask).toBe('11.4 − 1.8 inches');
});
