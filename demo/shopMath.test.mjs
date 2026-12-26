// Run: node --test demo/   (no dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseTo32nds, formatFrom32nds, evaluateShopExpression, evaluateDetailed, diagnoseMistake, reduce32,
} from './shopMath.js';
import { GENERATORS } from './problems.js';

test('parseTo32nds reads shop notation', () => {
  assert.equal(parseTo32nds(`14' 6 3/8\"`), 14 * 384 + 6 * 32 + 12);
  assert.equal(parseTo32nds(`14'-6 3/8\"`), 14 * 384 + 6 * 32 + 12);
  assert.equal(parseTo32nds(`14' 6-3/8`), 14 * 384 + 6 * 32 + 12);
  assert.equal(parseTo32nds(`14’ 6 3/8”`), 14 * 384 + 6 * 32 + 12);
  assert.equal(parseTo32nds(`6 3/8\"`), 204);
  assert.equal(parseTo32nds(`15/32\"`), 15);
  assert.equal(parseTo32nds('24'), 768);
  assert.equal(parseTo32nds(`-3 1/4\"`), -104);
  assert.equal(parseTo32nds(`3'`), 1152);
  assert.equal(parseTo32nds('6.5'), 208);
});

test('parseTo32nds rejects junk and non-32nds', () => {
  assert.equal(parseTo32nds(''), null);
  assert.equal(parseTo32nds('abc'), null);
  assert.equal(parseTo32nds('1/3\"'), null);
  assert.equal(parseTo32nds('3 + 4'), null);
  assert.equal(parseTo32nds(null), null);
});

test('formatFrom32nds gives reduced shop notation', () => {
  assert.equal(formatFrom32nds(14 * 384 + 6 * 32 + 12), `14' 6 3/8\"`);
  assert.equal(formatFrom32nds(14 * 384 + 6 * 32 + 12, { feet: false }), `174 3/8\"`);
  assert.equal(formatFrom32nds(24), `3/4\"`);
  assert.equal(formatFrom32nds(0), `0\"`);
  assert.equal(formatFrom32nds(384), `1' 0\"`);
  assert.equal(formatFrom32nds(-104), `-3 1/4\"`);
  assert.equal(formatFrom32nds(15), `15/32\"`);
  assert.equal(reduce32(12), '3/8');
});

test('round trip for every 32nd up to 10 feet', () => {
  for (let v = -400; v <= 3840; v++) {
    assert.equal(parseTo32nds(formatFrom32nds(v)), v);
    assert.equal(parseTo32nds(formatFrom32nds(v, { feet: false })), v);
  }
});

test('evaluateShopExpression handles multi-term shop math', () => {
  assert.equal(evaluateShopExpression(`14' 6\" + (5 - 1) * 24\"`), 14 * 384 + 6 * 32 + 4 * 24 * 32);
  assert.equal(evaluateShopExpression(`5 3/16\" - 2 7/16\"`), 88); // 2 3/4\"
  assert.equal(evaluateShopExpression(`5 3/16 − 2 7/16`), 88);
  assert.equal(evaluateShopExpression(`7 × 22 1/2\"`), 7 * 720);
  assert.equal(evaluateShopExpression(`48\" ÷ 2`), 768);
  assert.equal(evaluateShopExpression(`48 / 2`), 768);
  assert.equal(evaluateShopExpression(`14'-6 3/8\" + 1/32\"`), 14 * 384 + 6 * 32 + 13);
  assert.equal(evaluateShopExpression(`-(3' + 2\")`), -(1152 + 64));
  assert.equal(evaluateShopExpression(`2' × 3'`), null);
  assert.equal(evaluateShopExpression(`5 ÷ 0`), null);
  assert.equal(evaluateShopExpression('(1 + 2'), null);
  const d = evaluateDetailed('19 - 12');
  assert.equal(d.kind, 'number');
  assert.equal(d.number, 7);
  assert.equal(evaluateDetailed(`10\" ÷ 3`).exact, false);
});

test('diagnoseMistake: n frames vs n-1 spaces', () => {
  const S = 24 * 32;
  const msg = diagnoseMistake(6 * S, 5 * S, { frameCount: 6, frameSpacing32nds: S });
  assert.match(msg, /frame/i);
  assert.match(diagnoseMistake(6, 5, { unitMode: 'count', frameCount: 6 }), /one less/);
});

test('diagnoseMistake: 1/16 vs 1/32 tick misread', () => {
  const exp = 7 * 32 + 5; // 7 5/32
  assert.match(diagnoseMistake(7 * 32 + 10, exp, { tick: true }), /32nd/);
  assert.match(diagnoseMistake(5, 10, { unitMode: 'count', tickCount: true }), /1\/16/);
  assert.match(diagnoseMistake(5, 11, { unitMode: 'count', tickCount: true }), /1\/16/);
  assert.match(diagnoseMistake(6, 11, { unitMode: 'count', tickCount: true }), /1\/16/);
  assert.match(diagnoseMistake(exp + 1, exp, {}), /1\/32/);
});

test('diagnoseMistake: x10 vs x12 feet-to-inches slip', () => {
  const exp = 15 * 384 + 7 * 32;
  assert.match(diagnoseMistake(150 * 32 + 7 * 32, exp, { feet: 15, inches32nds: 7 * 32 }), /12/);
  assert.match(diagnoseMistake(15 * 32 + 7 * 32, exp, { feet: 15, inches32nds: 7 * 32 }), /counted as/);
});

test('diagnoseMistake: FWD vs AFT direction', () => {
  const d = 100 * 32;
  assert.match(diagnoseMistake(d, -d, { distance32nds: d, direction: 'AFT', datum32nds: 0 }), /wrong direction/);
  assert.match(diagnoseMistake(-d, d, { distance32nds: d, direction: 'FWD', datum32nds: 0 }), /wrong direction/);
});

test('diagnoseMistake: right answer and unreadable entry', () => {
  assert.equal(diagnoseMistake(100, 100, {}), null);
  assert.match(diagnoseMistake(null, 100, {}), /could not read/);
});

test('generators: random numbers, every step self-consistent', () => {
  for (const [name, gen] of Object.entries(GENERATORS)) {
    const seen = new Set();
    for (let i = 0; i < 300; i++) {
      const p = gen();
      seen.add(`${p.prompt}|${p.answer}`);
      assert.ok(p.steps.length >= 2, name);
      for (const s of p.steps) {
        assert.ok(Number.isInteger(s.expected), `${name}: ${s.title}`);
        assert.ok(s.whys.length === 5, `${name}: 5 whys`);
        assert.ok(s.think && s.how && s.doThis && s.doAction && s.highlight, `${name}: cards`);
        if (s.kind === 'length') {
          // the worked answer, written in shop notation, parses back to the expected value
          assert.equal(parseTo32nds(formatFrom32nds(s.expected)), s.expected);
        }
      }
      // the last step's answer is the problem's answer
      assert.equal(p.steps[p.steps.length - 1].expected, p.answer, name);
    }
    assert.ok(seen.size > 50, `${name} should vary (${seen.size} distinct)`);
  }
});

test('add/subtract steps chain correctly', () => {
  for (let i = 0; i < 300; i++) {
    const p = GENERATORS.addsub();
    const [a, b, r] = p.steps.map((s) => s.expected);
    assert.ok(r === a + b || r === a - b);
    assert.ok(r > 0);
  }
});

test('frame steps follow (frames - 1) x spacing + offset', () => {
  for (let i = 0; i < 300; i++) {
    const p = GENERATORS.frames();
    const [n, spaces, span, dist, signed] = p.steps.map((s) => s.expected);
    assert.equal(spaces, n - 1);
    assert.equal(span, spaces * p.plan.spacing);
    assert.equal(dist, span + p.plan.offset);
    assert.equal(Math.abs(signed), dist);
    assert.equal(signed < 0, p.plan.dir === 'AFT');
  }
});
