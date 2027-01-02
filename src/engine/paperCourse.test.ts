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
