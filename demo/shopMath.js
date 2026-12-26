// shopMath.js — deterministic shop math for the Shipfitter Trainer demo.
// Every length is stored as an exact integer number of 32nds of an inch:
//   1" = 32 units, 1' = 384 units (12 x 32).
// No floating-point equality is used to check an answer. Generic trade math only.

export const PER_INCH = 32;
export const PER_FOOT = 384;

function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) { const t = b; b = a % b; a = t; }
  return a || 1;
}

// ---------- exact rationals (plain integers, values stay small here) ----------
function rat(n, d = 1) {
  if (d === 0) throw new Error('divide by zero');
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d);
  return { n: n / g, d: d / g };
}
const radd = (a, b) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
const rsub = (a, b) => rat(a.n * b.d - b.n * a.d, a.d * b.d);
const rmul = (a, b) => rat(a.n * b.n, a.d * b.d);
const rdiv = (a, b) => { if (b.n === 0) throw new Error('divide by zero'); return rat(a.n * b.d, a.d * b.n); };

function decToRat(s) {
  if (!/^\d*\.?\d+$|^\d+\.$/.test(s)) throw new Error('bad number');
  const [w, f = ''] = s.split('.');
  const d = 10 ** f.length;
  return rat(parseInt(w || '0', 10) * d + parseInt(f || '0', 10), d);
}

// ---------- normalising what people type ----------
function normalise(input) {
  return String(input)
    .replace(/[’′‘`]/g, "'")
    .replace(/[”″“]|''/g, '"')
    .replace(/[−–—]/g, '-')
    .replace(/[×xX*]/g, '*')
    .replace(/÷/g, ' ÷ ')
    .replace(/\u2044/g, '/')
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------- tokenizer ----------
// Atoms: N (whole/decimal number), F (fraction a/b with no spaces), FT ('), IN (")
// Operators: + - * ÷ ( ).  "/" with spaces around it, or "÷", means divide.
// Shop dashes are joined, not subtracted: 14'-6 and 6-3/8 are one measurement.
function tokenize(src) {
  const s = normalise(src);
  const toks = [];
  let i = 0;
  const isD = (c) => c >= '0' && c <= '9';
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    if (isD(c) || (c === '.' && isD(s[i + 1]))) {
      let j = i;
      while (j < s.length && (isD(s[j]) || s[j] === '.')) j++;
      const num = s.slice(i, j);
      if (s[j] === '/' && isD(s[j + 1])) {           // fraction, no spaces
        let k = j + 1;
        while (k < s.length && isD(s[k])) k++;
        if (num.includes('.')) throw new Error('bad fraction');
        toks.push({ t: 'F', v: rat(parseInt(num, 10), parseInt(s.slice(j + 1, k), 10)), raw: s.slice(i, k) });
        i = k;
      } else {
        toks.push({ t: 'N', v: decToRat(num), raw: num });
        i = j;
      }
      continue;
    }
    if (c === "'") { toks.push({ t: 'FT' }); i++; continue; }
    if (c === '"') { toks.push({ t: 'IN' }); i++; continue; }
    if (c === '-') {
      const prev = toks[toks.length - 1];
      const rest = s.slice(i + 1);
      // 14'-6  (feet dash, no space after the dash)
      if (prev && prev.t === 'FT' && /^\d/.test(rest)) { i++; continue; }
      // 6-3/8  (mixed-number dash, no spaces at all)
      if (prev && prev.t === 'N' && s[i - 1] !== ' ' && /^\d+\/\d/.test(rest)) { i++; continue; }
      toks.push({ t: 'OP', v: '-' }); i++; continue;
    }
    if (c === '+' || c === '*' || c === '(' || c === ')' || c === '÷') { toks.push({ t: 'OP', v: c }); i++; continue; }
    if (c === '/') { toks.push({ t: 'OP', v: '÷' }); i++; continue; }
    throw new Error('unexpected ' + c);
  }
  return toks;
}

// Group consecutive atoms (no operator between them) into one measurement/number.
function readMeasurement(toks, pos) {
  const atoms = [];
  while (pos < toks.length && toks[pos].t !== 'OP') atoms.push(toks[pos++]);
  if (!atoms.length) throw new Error('missing number');
  let k = 0, value = rat(0), isLength = false, used = false;
  if (atoms[1] && atoms[1].t === 'FT') {
    if (atoms[0].t !== 'N') throw new Error('bad feet');
    value = rmul(atoms[0].v, rat(12)); isLength = true; k = 2; used = true;
  }
  if (atoms[k] && atoms[k].t === 'N') { value = radd(value, atoms[k].v); k++; used = true; }
  if (atoms[k] && atoms[k].t === 'F') { value = radd(value, atoms[k].v); k++; used = true; }
  if (atoms[k] && atoms[k].t === 'IN') { isLength = true; k++; }
  if (k !== atoms.length || !used) throw new Error('could not read measurement');
  return { node: { r: value, len: isLength }, pos };
}

function parseExpr(toks) {
  let pos = 0;
  const peek = () => toks[pos];
  function expr() {
    let a = term();
    while (peek() && peek().t === 'OP' && (peek().v === '+' || peek().v === '-')) {
      const op = toks[pos++].v; const b = term();
      const len = a.len || b.len;
      a = { r: op === '+' ? radd(a.r, b.r) : rsub(a.r, b.r), len };
    }
    return a;
  }
  function term() {
    let a = factor();
    while (peek() && peek().t === 'OP' && (peek().v === '*' || peek().v === '÷')) {
      const op = toks[pos++].v; const b = factor();
      if (op === '*') {
        if (a.len && b.len) throw new Error('length × length is an area, not a tape length');
        a = { r: rmul(a.r, b.r), len: a.len || b.len };
      } else {
        if (!a.len && b.len) throw new Error('number ÷ length has no shop meaning');
        a = { r: rdiv(a.r, b.r), len: a.len && !b.len };
      }
    }
    return a;
  }
  function factor() {
    const t = peek();
    if (!t) throw new Error('unfinished');
    if (t.t === 'OP' && t.v === '-') { pos++; const f = factor(); return { r: rsub(rat(0), f.r), len: f.len }; }
    if (t.t === 'OP' && t.v === '+') { pos++; return factor(); }
    if (t.t === 'OP' && t.v === '(') {
      pos++; const e = expr();
      if (!peek() || peek().v !== ')') throw new Error('missing )');
      pos++; return e;
    }
    if (t.t === 'OP') throw new Error('unexpected ' + t.v);
    const m = readMeasurement(toks, pos); pos = m.pos; return m.node;
  }
  const out = expr();
  if (pos !== toks.length) throw new Error('extra input');
  return out;
}

/**
 * Detailed evaluation.
 * @returns {{ok:true, kind:'length'|'number', value32nds:number, exact:boolean, inches:number, number:number}
 *         | {ok:false, error:string}}
 * A bare number with no ' or " is a plain number (a count). When the whole result is a
 * plain number and it is used as a length, it is read as inches.
 */
export function evaluateDetailed(expr) {
  try {
    if (!expr || !String(expr).trim()) return { ok: false, error: 'empty' };
    const toks = tokenize(expr);
    if (!toks.length) return { ok: false, error: 'empty' };
    const v = parseExpr(toks);
    const in32 = rmul(v.r, rat(PER_INCH));
    const value32nds = Math.round(in32.n / in32.d);
    return {
      ok: true,
      kind: v.len ? 'length' : 'number',
      value32nds,
      exact: in32.d === 1,
      inches: v.r.n / v.r.d,
      number: v.r.n / v.r.d,
      rational: v.r,
    };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/** Evaluate a multi-term shop expression to integer 32nds (nearest 32nd), or null. */
export function evaluateShopExpression(expr) {
  const r = evaluateDetailed(expr);
  return r.ok ? r.value32nds : null;
}

/**
 * Parse one shop measurement ("14' 6 3/8\"", "14'-6 3/8", "6-3/8", "15/32\"", "24", "-3 1/4\"")
 * into exact integer 32nds. Returns null when it is not one measurement, or not a whole
 * number of 32nds (for example 1/3").
 */
export function parseTo32nds(input) {
  if (input === null || input === undefined) return null;
  let s = normalise(input);
  if (!s) return null;
  let sign = 1;
  if (s.startsWith('-')) { sign = -1; s = s.slice(1).trim(); }
  try {
    const toks = tokenize(s);
    if (!toks.length || toks.some((t) => t.t === 'OP')) return null;
    const m = readMeasurement(toks, 0);
    const in32 = rmul(m.node.r, rat(PER_INCH));
    if (in32.d !== 1) return null;
    return sign * in32.n;
  } catch {
    return null;
  }
}

/**
 * Integer 32nds -> reduced shop notation.
 * opts.feet (default true): 14' 6 3/8"   |  feet:false -> 174 3/8"
 */
export function formatFrom32nds(total32nds, opts = {}) {
  if (total32nds === null || total32nds === undefined || !Number.isFinite(total32nds)) return '';
  const useFeet = opts.feet !== false;
  const t = Math.round(total32nds);
  const sign = t < 0 ? '-' : '';
  let rem = Math.abs(t);
  let feet = 0;
  if (useFeet) { feet = Math.floor(rem / PER_FOOT); rem -= feet * PER_FOOT; }
  const inches = Math.floor(rem / PER_INCH);
  const frac = rem - inches * PER_INCH;
  let fracStr = '';
  if (frac) { const g = gcd(frac, PER_INCH); fracStr = `${frac / g}/${PER_INCH / g}`; }
  let inStr;
  if (inches && fracStr) inStr = `${inches} ${fracStr}"`;
  else if (fracStr) inStr = `${fracStr}"`;
  else inStr = `${inches}"`;
  if (feet) return `${sign}${feet}' ${inStr}`;
  return `${sign}${inStr}`;
}

/** Decimal inches with up to 5 places, for the calculator's decimal view. */
export function formatDecimalInches(total32nds) {
  return `${(total32nds / PER_INCH).toFixed(5).replace(/\.?0+$/, '')}"`;
}

/** Split 32nds into {feet, inches, frac32} for teaching steps. */
export function split32nds(total32nds) {
  const a = Math.abs(total32nds);
  const feet = Math.floor(a / PER_FOOT);
  const inches = Math.floor((a - feet * PER_FOOT) / PER_INCH);
  return { sign: total32nds < 0 ? -1 : 1, feet, inches, frac32: a - feet * PER_FOOT - inches * PER_INCH };
}

/** Reduce a fraction of an inch given in 32nds, e.g. 12 -> "3/8". */
export function reduce32(n32) {
  if (!n32) return '0';
  const g = gcd(n32, PER_INCH);
  return `${n32 / g}/${PER_INCH / g}`;
}

/**
 * Instant feedback for classic shop traps. Returns a sentence, or null when the answer is
 * right or the mistake is not one it recognises.
 * context (all optional):
 *   frameCount, frameSpacing32nds  — n frame lines and the spacing (off-by-one check)
 *   datum32nds, distance32nds, direction ('FWD'|'AFT') — signed position check
 *   tick: true, tickDen (16|32)    — tape reading check
 *   feet, inches32nds              — the feet and leftover inches of a feet-inches value
 *   unitMode: 'ft-in-32' | 'count'
 */
export function diagnoseMistake(user32nds, expected32nds, context = {}) {
  if (user32nds === null || user32nds === undefined || !Number.isFinite(user32nds)) {
    return 'The calculator could not read that entry. Check the marks: feet use \', inches use ", fractions look like 3/8.';
  }
  if (user32nds === expected32nds) return null;
  const c = context;

  // Tick counting (count of smallest ticks)
  if (c.unitMode === 'count' && c.tickCount) {
    if (expected32nds >= 2 && Math.abs(user32nds * 2 - expected32nds) <= 1) return 'You counted only the 1/16" ticks. Count every smallest tick — on this tape each one is 1/32".';
    if (user32nds === expected32nds * 2) return 'That is twice the ticks. Start counting at the inch line (it is zero), and count each smallest tick once.';
    if (Math.abs(user32nds - expected32nds) === 1) return 'Off by one tick. The inch line itself is zero — the first tick after it is 1.';
  }

  // Off-by-one frame spaces
  if (c.unitMode === 'count' && c.frameCount !== undefined) {
    if (user32nds === c.frameCount && expected32nds === c.frameCount - 1) {
      return `You counted frame lines (${c.frameCount}), not the spaces between them. Spaces are always one less than frame lines: n − 1.`;
    }
    if (user32nds === expected32nds - 1 && c.countingLines) {
      return 'Count both end frames. Frame lines from one frame to another include the frame you start on and the frame you end on.';
    }
    if (Math.abs(user32nds - expected32nds) === 1) {
      return 'Off by one. Check whether this step asks for frame LINES (count both ends) or SPACES (lines − 1).';
    }
  }
  if (c.frameCount !== undefined && c.frameSpacing32nds) {
    const s = c.frameSpacing32nds;
    if (user32nds === c.frameCount * s || user32nds === expected32nds + s) {
      return `That is one frame space too long. You multiplied by ${c.frameCount} frame lines. Multiply the spacing by the spaces: ${c.frameCount} − 1 = ${c.frameCount - 1}.`;
    }
    if (user32nds === expected32nds - s) {
      return 'That is one frame space short. Recount the spaces between the two frame lines.';
    }
  }

  // Wrong direction from datum
  if (c.distance32nds !== undefined && c.direction) {
    const base = c.datum32nds || 0;
    const sign = c.direction === 'FWD' ? 1 : -1;
    if (user32nds === base - sign * c.distance32nds && expected32nds === base + sign * c.distance32nds) {
      return `Right distance, wrong direction. ${c.direction} of the datum is written ${sign > 0 ? '+ (positive)' : '− (negative)'} on this sheet.`;
    }
  }
  if (user32nds === -expected32nds) {
    return 'Right size, wrong sign. Check which direction you are measuring from the datum (FWD vs AFT), or which number comes first in the subtraction.';
  }

  // Feet-to-inches slips (x10 vs x12, or feet left as inches)
  if (c.feet !== undefined) {
    const rest = c.inches32nds || 0;
    if (user32nds === c.feet * 10 * PER_INCH + rest) {
      return `You used 10 inches per foot. A foot is 12 inches: ${c.feet} × 12 = ${c.feet * 12}".`;
    }
    if (user32nds === c.feet * PER_INCH + rest && c.feet !== 0) {
      return `The ${c.feet} feet were counted as ${c.feet} inches. Change feet to inches first: ${c.feet} × 12.`;
    }
  }
  const diff = user32nds - expected32nds;

  // Tape tick misreads (1/16 vs 1/32)
  if (c.tick) {
    const whole = Math.floor(expected32nds / PER_INCH) * PER_INCH;
    const fe = expected32nds - whole;
    const fu = user32nds - whole;
    if (fe && fu === 2 * fe) return 'You counted 32nd ticks as if they were 16ths. On this tape the smallest ticks are 1/32", so each one is half as big.';
    if (fe && 2 * fu === fe) return 'You counted 16th ticks as if they were 32nds. Look at the tick heights: the shortest tick on this part of the tape is a 1/16" or 1/32" mark — count with that size.';
    if (Math.abs(diff) === PER_INCH) return 'Off by a whole inch. Use the inch number to the LEFT of the mark, not the next one.';
  }
  if (Math.abs(diff) === 1) return 'Off by 1/32" — one small tick. Recount the ticks, or check the 1/16 vs 1/32 size.';
  if (Math.abs(diff) === 2) return 'Off by 1/16" (2/32"). Recount the ticks, or check the borrow when the fractions were subtracted.';
  if (Math.abs(diff) === PER_INCH && c.unitMode !== 'count') return 'Off by exactly 1". Check the borrow: when you borrow 1" it becomes 16/16 (or 32/32) in the fraction column.';
  return null;
}
