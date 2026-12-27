import { evaluateDetailed, formatFrom32nds, formatDecimalInches, diagnoseMistake, PER_INCH, PER_FOOT } from './shopMath.js';
import { GENERATORS, TOPICS } from './problems.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fin = (x) => formatFrom32nds(x, { feet: false });

const S = {
  topic: 'frames', problem: null, i: 0, phase: 'think', misses: 0,
  hint: false, showHow: false, fb: null, done: false, view: 'tape', mode: 'ftin',
  tape: [], solved: [],
};

// ---------------------------------------------------------------- topic + problem
function newProblem(topic = S.topic) {
  S.topic = topic;
  S.problem = GENERATORS[topic]();
  Object.assign(S, { i: 0, phase: 'think', misses: 0, hint: false, showHow: false, fb: null, done: false, solved: [] });
  S.view = topic === 'frames' ? 'plan' : 'tape';
  S.tape = []; renderTape();
  $('expr').value = '';
  $('out').textContent = '';
  $('out').className = 'out';
  render();
}
const step = () => S.problem.steps[S.i];

// ---------------------------------------------------------------- tutor
function keysHTML(row, solved) {
  if (row.note) return `<p class="note">${esc(row.note)}</p>`;
  const k = row.keys.map((x) => `<kbd>${esc(x)}</kbd>`).join('');
  const show = solved || S.showHow;
  return `<div class="keys">${k}<span class="ar">→</span><span class="res ${show ? '' : 'hidden'}">${show ? esc(row.shows) : '?'}</span></div>`;
}

function renderTutor() {
  const p = S.problem;
  $('prob').innerHTML = `<span class="tag">${esc(p.title)}</span><div>${esc(p.prompt)}</div>`;
  const n = p.steps.length;
  const cur = S.done ? n : S.i + 1;
  $('prog').innerHTML = `<span>${S.done ? 'All steps done' : `Step ${cur} of ${n}`}</span><span class="bar">${p.steps.map((_, k) => `<i class="${k < S.i || S.done ? 'done' : k === S.i ? 'now' : ''}"></i>`).join('')}</span>`;

  if (S.done) {
    $('tutor').innerHTML = `
      <div class="card done"><h3>Worked through</h3>
        <p>You worked every step of this problem. Here is the full chain, top to bottom:</p>
        <ol class="worked">${p.steps.map((s) => `<li><b>${esc(s.title)}</b><br><span class="mono">${esc(s.worked)}</span></li>`).join('')}</ol>
        <div class="row"><button class="btn primary" type="button" data-act="again">Same topic, new numbers</button></div>
        <p class="note" style="margin-top:8px">Want a different kind? Pick a topic at the top.</p>
      </div>`;
    return;
  }

  const s = step();
  const ph = S.phase;
  const cls = (name) => {
    const order = ['think', 'write', 'do'];
    const a = order.indexOf(name), b = order.indexOf(ph);
    return a < b ? 'done' : a === b ? 'active' : 'wait';
  };
  const solved = ph === 'do';
  const unit = s.kind === 'count' ? 'a count (plain number, no marks)' : s.format === 'inches' ? 'inches only (no \' mark)' : s.format === 'ftin' ? 'feet and inches (use the \' key)' : 'a length';
  let fb = '';
  if (S.fb) {
    fb = `<div class="fb ${S.fb.ok ? 'ok' : 'no'}" role="status">${esc(S.fb.msg)}
      ${!S.fb.ok ? `<div class="row"><button class="btn ghost" type="button" data-act="hint" ${S.hint ? 'disabled' : ''}>One-step hint</button>${S.misses >= 2 ? `<button class="btn ghost" type="button" data-act="how">Show the pencil work</button>` : ''}</div>` : ''}
      ${S.hint && !S.fb.ok ? `<p style="margin-top:8px"><b>Hint:</b> ${esc(s.hint)}</p>` : ''}</div>`;
  }
  $('tutor').innerHTML = `
    <p class="steptitle">${esc(s.title)}</p>
    <div class="card think ${cls('think')}" style="margin-top:10px">
      <h3><span class="k">1</span>Think</h3>
      <p>${esc(s.think)}</p>
      ${ph === 'think' ? `<div class="row"><button class="btn primary" type="button" data-act="ready">I have the rule — open the calculator</button></div>` : ''}
    </div>
    <div class="card write ${cls('write')}" style="margin-top:10px">
      <h3><span class="k">2</span>Write</h3>
      <div class="formula">${esc(s.formula)}</div>
      <div class="sub">By hand — do this</div>
      <p>${esc(s.doThis)}</p>
      <details ${ph !== 'think' ? 'open' : ''}><summary>Why? (the 5 whys)</summary><ol class="whys">${s.whys.map((w) => `<li>${esc(w)}</li>`).join('')}</ol></details>
      <details ${S.showHow || solved ? 'open' : ''}><summary>How (the pencil marks)</summary><div><p class="mono" style="margin:0">${S.showHow || solved ? esc(s.how) : 'Try it first. This opens after you check your answer, or after two tries.'}</p></div></details>
      ${s.calc && s.calc.length ? `<div class="sub">Regular calculator — same step</div>${s.calc.map((r) => keysHTML(r, solved)).join('')}` : `<p class="note" style="margin-top:8px">No calculator needed for this step — it is quicker by eye and pencil. Type your answer in the shop calculator to check it.</p>`}
      <p class="note" style="margin-top:8px">Enter your answer as ${unit}, then press <b>=</b> on the shop calculator.</p>
      ${ph === 'write' ? `<div class="row only-narrow"><button class="btn" type="button" data-act="tocalc">Go to calculator ↓</button></div>` : ''}
    </div>
    ${fb ? `<div style="margin-top:10px">${fb}</div>` : ''}
    <div class="card do ${cls('do')}" style="margin-top:10px">
      <h3><span class="k">3</span>Do</h3>
      <p>${esc(s.doAction)}</p>
      ${ph === 'do' ? `<p class="note">The highlighted spot on the visual is tappable.</p><div class="row"><button class="btn primary" type="button" data-act="next">${S.i + 1 < S.problem.steps.length ? 'Done — next step' : 'Done — finish problem'}</button></div>` : ''}
    </div>`;
}

// ---------------------------------------------------------------- visuals
function tapeSVG(s) {
  const W = 600;
  const p = S.problem;
  const showMark = S.done || (s && (s.visual.tickMode || S.phase === 'do'));
  const mark = S.done || !s ? p.answer : s.visual.mark32;
  const hl = s && !S.done ? s.highlight : null;
  const totalFt = Math.max(3, Math.ceil(Math.abs(p.answer) / PER_FOOT) + 1, ...p.steps.map((x) => x.kind === 'length' && x.visual.mode === 'tape' ? Math.ceil(x.visual.mark32 / PER_FOOT) + 1 : 0));
  const ft = Math.min(totalFt, 40);
  // mini strip (whole tape in feet)
  const mx0 = 20, mx1 = W - 20, my = 30;
  const fx = (v32) => mx0 + (mx1 - mx0) * Math.min(v32, ft * PER_FOOT) / (ft * PER_FOOT);
  let mini = `<g class="${hl === 'foot' ? 'hl' : ''}" ${hl === 'foot' && S.phase === 'do' ? 'data-target="foot"' : ''}>`;
  mini += `<rect x="${mx0}" y="${my - 10}" width="${mx1 - mx0}" height="20" rx="4" fill="#1a2240" stroke="${hl === 'foot' ? '#c084fc' : '#334155'}"/>`;
  const every = ft > 20 ? 4 : ft > 10 ? 2 : 1;
  for (let f = 0; f <= ft; f++) {
    const x = fx(f * PER_FOOT);
    mini += `<line x1="${x}" y1="${my - 10}" x2="${x}" y2="${my + 10}" stroke="#f87171" stroke-width="1.5"/>`;
    if (f % every === 0) mini += `<text x="${x}" y="${my - 14}" fill="#fca5a5" font-size="15" text-anchor="middle" font-family="ui-monospace,monospace">${f}'</text>`;
  }
  if (hl === 'foot') mini += `<text x="${(mx0 + mx1) / 2}" y="${my + 26}" fill="#e9d5ff" font-size="15" text-anchor="middle">every red line = 1 foot = 12"</text>`;
  mini += `</g>`;
  if (showMark && mark >= 0) mini += `<path d="M${fx(mark)} ${my + 11} l-6 9 h12 z" fill="#a855f7"/>`;

  // zoom strip: 3 inches with 1/32 ticks
  const w = showMark && mark >= 0 ? Math.floor(mark / PER_INCH) : 1;
  const start = Math.max(0, w - 1);
  const zx0 = 20, zx1 = W - 20, zy = 76, zh = 110;
  const px = (zx1 - zx0) / (3 * PER_INCH);
  const zxOf = (v32) => zx0 + (v32 - start * PER_INCH) * px;
  let z = '';
  if (showMark && mark >= 0) {
    z += `<line x1="${fx(Math.max(0, start * PER_INCH))}" y1="${my + 10}" x2="${zx0}" y2="${zy}" stroke="#475569" stroke-dasharray="3 3"/><line x1="${fx((start + 3) * PER_INCH)}" y1="${my + 10}" x2="${zx1}" y2="${zy}" stroke="#475569" stroke-dasharray="3 3"/>`;
  }
  z += `<rect x="${zx0}" y="${zy}" width="${zx1 - zx0}" height="${zh}" rx="6" fill="#0f172a" stroke="#334155"/>`;
  // ticks region highlight
  if (showMark && (hl === 'ticks') && mark >= 0) {
    const a = zxOf(w * PER_INCH), b = zxOf(mark);
    z += `<rect class="hl ${S.phase === 'do' ? 'tgt' : ''}" ${S.phase === 'do' ? 'data-target="ticks"' : ''} x="${a}" y="${zy + 1}" width="${Math.max(2, b - a)}" height="${zh - 2}" fill="rgba(168,85,247,.28)" stroke="#c084fc"/>`;
  }
  for (let t = 0; t <= 3 * PER_INCH; t++) {
    const v = start * PER_INCH + t;
    const x = zx0 + t * px;
    let h = 16, col = '#64748b', sw = 1;
    if (v % 32 === 0) { h = 74; col = '#e2e8f0'; sw = 2; }
    else if (v % 16 === 0) { h = 54; col = '#cbd5e1'; sw = 1.5; }
    else if (v % 8 === 0) { h = 42; col = '#94a3b8'; sw = 1.3; }
    else if (v % 4 === 0) { h = 32; col = '#94a3b8'; }
    else if (v % 2 === 0) { h = 24; col = '#7c8aa0'; }
    const isWhole = v % 32 === 0;
    const wholeHL = isWhole && hl === 'whole' && showMark && v === w * PER_INCH;
    z += `<line x1="${x}" y1="${zy}" x2="${x}" y2="${zy + h}" stroke="${wholeHL ? '#c084fc' : col}" stroke-width="${wholeHL ? 4 : sw}" ${wholeHL ? 'class="hl"' : ''}/>`;
    if (isWhole) {
      if (t < 3 * PER_INCH) z += `<text x="${x + 4}" y="${zy + 98}" fill="${wholeHL ? '#e9d5ff' : '#38bdf8'}" font-size="22" font-weight="700" font-family="ui-monospace,monospace">${v / 32}</text>`;
      if (wholeHL && S.phase === 'do') z += `<rect class="tgt" data-target="whole" x="${x - 12}" y="${zy}" width="24" height="${zh}" fill="transparent"/>`;
    }
  }
  if (showMark && mark >= 0) {
    const x = zxOf(mark);
    const isT = hl === 'mark';
    z += `<g class="${isT ? 'hl' : ''} ${isT && S.phase === 'do' ? 'tgt pulse' : ''}" ${isT && S.phase === 'do' ? 'data-target="mark"' : ''}>
      <line x1="${x}" y1="${zy - 6}" x2="${x}" y2="${zy + zh}" stroke="#a855f7" stroke-width="3"/>
      <path d="M${x} ${zy - 2} l-8 -12 h16 z" fill="#a855f7"/>
      <rect x="${x - 14}" y="${zy - 6}" width="28" height="${zh + 6}" fill="transparent"/></g>`;
  } else {
    z += `<text x="${W / 2}" y="${zy + zh + 22}" fill="#94a3b8" font-size="16" text-anchor="middle">Your answer is marked on the tape after you check it.</text>`;
  }
  const legend = `<text x="${zx0}" y="${zy + zh + 46}" fill="#64748b" font-size="14">tick sizes: 1" · 1/2 · 1/4 · 1/8 · 1/16 · 1/32 (shortest)</text>`;
  return `<svg viewBox="0 0 ${W} 250" role="img" aria-label="Tape measure, zoomed to 1/32 inch ticks">${mini}${z}${legend}</svg>`;
}

function planSVG(s) {
  const W = 600, H = 262;
  const p = S.problem;
  const pl = p.plan;
  const hl = s && !S.done ? s.highlight : null;
  const doPh = S.phase === 'do' && !S.done;
  const solvedIdx = (k) => S.done || k < S.i || (k === S.i && S.phase === 'do');
  if (!pl) {
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Plan view"><text x="${W / 2}" y="${H / 2}" fill="#94a3b8" font-size="15" text-anchor="middle">The plan view is used by the Frame span topic.</text></svg>`;
  }
  const lo = Math.max(0, Math.min(pl.D, pl.T) - 1), hi = Math.max(pl.D, pl.T) + 1;
  const count = hi - lo;
  const x0 = 70, x1 = W - 40;
  const gx = (x1 - x0) / count;
  const X = (fr) => x0 + (fr - lo) * gx;
  const top = 66, bot = 176;
  let g = '';
  // hull outline: bow (FWD) on the left
  g += `<path d="M${x0 - 50} ${(top + bot) / 2} Q ${x0 - 20} ${top} ${x0} ${top} L ${x1 + 20} ${top} L ${x1 + 20} ${bot} L ${x0} ${bot} Q ${x0 - 20} ${bot} ${x0 - 50} ${(top + bot) / 2} Z" fill="#0f172a" stroke="#334155"/>`;
  g += `<line x1="${x0 - 50}" y1="${(top + bot) / 2}" x2="${x1 + 20}" y2="${(top + bot) / 2}" stroke="#475569" stroke-dasharray="8 6"/><text x="${x1 + 14}" y="${(top + bot) / 2 - 4}" fill="#64748b" font-size="10" text-anchor="end">CL</text>`;
  const a = Math.min(pl.D, pl.T), b = Math.max(pl.D, pl.T);
  for (let fr = lo; fr <= hi; fr++) {
    const x = X(fr);
    const inRange = fr >= a && fr <= b;
    const isD = fr === pl.D, isT = fr === pl.T;
    const lit = hl === 'frames' && inRange;
    let col = '#475569', sw = 1.5;
    if (isD) { col = '#38bdf8'; sw = 3.5; }
    if (isT) { col = '#c084fc'; sw = 3; }
    if (lit) { col = isD ? '#38bdf8' : '#e9d5ff'; sw = isD ? 4 : 3; }
    g += `<line x1="${x}" y1="${top}" x2="${x}" y2="${bot}" stroke="${col}" stroke-width="${sw}" ${lit ? 'class="hl"' : ''}/>`;
    g += `<text x="${x}" y="${top - 8}" fill="${isD ? '#38bdf8' : isT ? '#d8b4fe' : '#94a3b8'}" font-size="16" font-weight="${isD || isT ? 700 : 400}" text-anchor="middle" font-family="ui-monospace,monospace">${fr}</text>`;
    if (lit && doPh) g += `<rect class="tgt" data-target="frames" x="${x - 10}" y="${top}" width="20" height="${bot - top}" fill="transparent"/>`;
  }
  g += `<text x="${X(pl.D)}" y="${top - 28}" fill="#38bdf8" font-size="14" font-weight="700" text-anchor="middle">DATUM</text>`;
  g += `<text x="${X(pl.T)}" y="${top - 28}" fill="#d8b4fe" font-size="14" font-weight="700" text-anchor="middle">TARGET</text>`;
  // spaces
  const sgn = pl.T > pl.D ? 1 : -1;
  if (hl === 'spaces' || hl === 'span' || solvedIdx(1)) {
    for (let k = 0; k < Math.abs(pl.T - pl.D); k++) {
      const xa = X(a + k), xb = X(a + k + 1);
      const lit = hl === 'spaces';
      g += `<path d="M${xa + 3} ${bot - 18} Q ${(xa + xb) / 2} ${bot - 34} ${xb - 3} ${bot - 18}" fill="none" stroke="${lit ? '#c084fc' : '#64748b'}" stroke-width="${lit ? 2.5 : 1.2}" ${lit ? 'class="hl"' : ''}/>`;
      if (lit) g += `<text x="${(xa + xb) / 2}" y="${bot - 36}" fill="#e9d5ff" font-size="14" text-anchor="middle">${k + 1}</text>`;
      if (lit && doPh) g += `<rect class="tgt" data-target="spaces" x="${xa}" y="${bot - 44}" width="${xb - xa}" height="30" fill="transparent"/>`;
    }
  }
  // span bracket
  const yb = bot + 18;
  if (hl === 'span' || solvedIdx(2)) {
    const lit = hl === 'span';
    g += `<g class="${lit ? 'hl' : ''} ${lit && doPh ? 'tgt' : ''}" ${lit && doPh ? 'data-target="span"' : ''}><path d="M${X(a)} ${yb - 6} v6 H${X(b)} v-6" fill="none" stroke="${lit ? '#c084fc' : '#64748b'}" stroke-width="2"/>
      <text x="${(X(a) + X(b)) / 2}" y="${yb + 16}" fill="${lit ? '#e9d5ff' : '#94a3b8'}" font-size="15" text-anchor="middle" font-family="ui-monospace,monospace">span ${solvedIdx(2) ? esc(fin(p.steps[2].expected)) : '= ?'}</text>
      <rect x="${X(a)}" y="${yb - 8}" width="${X(b) - X(a)}" height="30" fill="transparent"/></g>`;
  }
  // offset + point
  const offPx = Math.min(gx * 0.9, gx * (pl.offset / pl.spacing));
  const xp = X(pl.T) + sgn * offPx;
  const litO = hl === 'offset';
  g += `<g class="${litO ? 'hl' : ''} ${litO && doPh ? 'tgt' : ''}" ${litO && doPh ? 'data-target="offset"' : ''}>
    <line x1="${X(pl.T)}" y1="${(top + bot) / 2 + 22}" x2="${xp}" y2="${(top + bot) / 2 + 22}" stroke="${litO ? '#f0abfc' : '#a78bfa'}" stroke-width="2" marker-end="url(#ah)"/>
    <text x="${(X(pl.T) + xp) / 2}" y="${(top + bot) / 2 + 44}" fill="${litO ? '#f5d0fe' : '#a78bfa'}" font-size="14" text-anchor="middle" font-family="ui-monospace,monospace">${esc(fin(pl.offset))}</text>
    <rect x="${Math.min(X(pl.T), xp) - 4}" y="${(top + bot) / 2 + 10}" width="${Math.abs(xp - X(pl.T)) + 8}" height="34" fill="transparent"/></g>`;
  g += `<path d="M${xp - 7} ${(top + bot) / 2 - 7} l14 14 M${xp + 7} ${(top + bot) / 2 - 7} l-14 14" stroke="#f472b6" stroke-width="3"/>`;
  // direction
  const litD = hl === 'dir';
  const fwdT = litD && doPh && pl.dir === 'FWD', aftT = litD && doPh && pl.dir === 'AFT';
  g += `<g class="${litD && pl.dir === 'FWD' ? 'hl' : ''} ${fwdT ? 'tgt pulse' : ''}" ${fwdT ? 'data-target="dir"' : ''}><rect x="4" y="${H - 36}" width="110" height="32" rx="8" fill="${litD && pl.dir === 'FWD' ? 'rgba(168,85,247,.3)' : 'rgba(15,23,42,.9)'}" stroke="#334155"/><text x="59" y="${H - 15}" fill="#e2e8f0" font-size="15" font-weight="700" text-anchor="middle">◀ FWD (+)</text></g>`;
  g += `<g class="${litD && pl.dir === 'AFT' ? 'hl' : ''} ${aftT ? 'tgt pulse' : ''}" ${aftT ? 'data-target="dir"' : ''}><rect x="${W - 114}" y="${H - 36}" width="110" height="32" rx="8" fill="${litD && pl.dir === 'AFT' ? 'rgba(168,85,247,.3)' : 'rgba(15,23,42,.9)'}" stroke="#334155"/><text x="${W - 59}" y="${H - 15}" fill="#e2e8f0" font-size="15" font-weight="700" text-anchor="middle">AFT (−) ▶</text></g>`;
  g += `<text x="${W / 2}" y="${H - 15}" fill="#64748b" font-size="13" text-anchor="middle">practice plan: frame numbers rise going AFT</text>`;
  const defs = `<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#c4b5fd"/></marker></defs>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Plan view with frame lines, datum and target">${defs}${g}</svg>`;
}

const CAPS = {
  mark: 'Spotlight: <b>the mark</b> — where this length lands on the tape.',
  whole: 'Spotlight: <b>the inch line left of the mark</b>.',
  ticks: 'Spotlight: <b>the ticks past the inch line</b> — count each 1/32".',
  foot: 'Spotlight: <b>the feet</b> — each red line is 12".',
  frames: 'Spotlight: <b>the frame lines</b> from the datum to the target, both ends included.',
  spaces: 'Spotlight: <b>the spaces</b> between frame lines (always one less than the lines).',
  span: 'Spotlight: <b>the span</b> — spaces × frame spacing.',
  offset: 'Spotlight: <b>the offset</b> past the target frame, same direction.',
  dir: 'Spotlight: <b>direction</b> — which end of the ship the point is toward.',
};

function renderVisual() {
  const s = S.done ? null : step();
  document.querySelectorAll('#visTabs button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === S.view)));
  $('vis').innerHTML = S.view === 'plan' ? planSVG(s) : tapeSVG(s);
  const hlOnThisView = s && ((S.view === 'plan') === (s.visual.mode === 'plan'));
  $('visCap').innerHTML = S.done ? 'Problem worked through.' : hlOnThisView ? (CAPS[s.highlight] || '') + (S.phase === 'do' ? ' Tap it to finish this step.' : '') : `This step's spotlight is on the ${s.visual.mode === 'plan' ? 'Plan view' : 'Tape'} tab.`;
  $('cheat').innerHTML = s ? `<h3>Cheat sheet — this step</h3><dl>
    <dt>Look for</dt><dd>${(CAPS[s.highlight] || '').replace(/^Spotlight: /, '')}</dd>
    <dt>Formula</dt><dd class="mono">${esc(s.formula)}</dd>
    <dt>Enter as</dt><dd>${s.kind === 'count' ? 'a plain number (a count)' : s.format === 'inches' ? 'inches only' : s.format === 'ftin' ? 'feet and inches' : 'a length (any shop form)'}</dd>
    <dt>Remember</dt><dd>${esc(s.whys[4].replace(/^Why[^?]*\? /, ''))}</dd></dl>` : `<h3>Cheat sheet</h3><p class="note" style="margin:0">The full worked chain is in the step tutor. Pick New numbers for another problem.</p>`;
  $('pills').innerHTML = S.problem.givens.map(([k, v]) => `<div class="pill"><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('');
}

// ---------------------------------------------------------------- calculator
const KEYS = [
  ['C', 'fn', 'clear'], ['⌫', 'fn', 'back'], ['(', 'op', '('], [')', 'op', ')'], ['÷', 'op', ' ÷ '],
  ['7', '', '7'], ['8', '', '8'], ['9', '', '9'], ["ft '", 'unit', "' "], ['×', 'op', ' × '],
  ['4', '', '4'], ['5', '', '5'], ['6', '', '6'], ['in "', 'unit', '"'], ['−', 'op', ' − '],
  ['1', '', '1'], ['2', '', '2'], ['3', '', '3'], ['space', 'fn', ' '], ['+', 'op', ' + '],
  ['/2', 'fr', '/2'], ['/4', 'fr', '/4'], ['/8', 'fr', '/8'], ['/16', 'fr', '/16'], ['/32', 'fr', '/32'],
  ['0', '', '0'], ['.', '', '.'], ['=', 'eq', 'eq'],
];
function buildKeypad() {
  $('keypad').innerHTML = KEYS.map(([label, cls, v]) => `<button type="button" class="${cls}" data-k="${esc(v)}" aria-label="${esc(label === 'space' ? 'space between whole number and fraction' : label)}">${esc(label)}</button>`).join('');
}
function insert(txt) {
  const el = $('expr');
  const st = el.selectionStart ?? el.value.length, en = el.selectionEnd ?? el.value.length;
  const usingFocus = document.activeElement === el;
  const a = usingFocus ? st : el.value.length, b = usingFocus ? en : el.value.length;
  el.value = el.value.slice(0, a) + txt + el.value.slice(b);
  const pos = a + txt.length;
  if (usingFocus) el.setSelectionRange(pos, pos);
  livePreview();
}
function show(res) {
  if (!res.ok) return '';
  if (res.kind === 'number') return String(+res.number.toFixed(5));
  if (S.mode === 'dec') return (res.exact ? '' : '≈ ') + formatDecimalInches(res.value32nds);
  const t = S.mode === 'in' ? fin(res.value32nds) : formatFrom32nds(res.value32nds);
  return (res.exact ? '' : '≈ ') + t;
}
function livePreview() {
  const v = $('expr').value;
  const out = $('out');
  if (!v.trim()) { out.textContent = ''; out.className = 'out'; return; }
  const r = evaluateDetailed(v);
  out.className = 'out';
  out.textContent = r.ok ? '= ' + show(r) : '';
}
function pressEquals() {
  const raw = $('expr').value.trim();
  if (!raw) return;
  if (S.phase === 'think' && !S.done) { setStatus('', 'Read the THINK rule first. The calculator opens when you tap "I have the rule".'); return; }
  const r = evaluateDetailed(raw);
  const out = $('out');
  if (!r.ok) {
    out.className = 'out err';
    out.textContent = 'Could not read that. Feet use \', inches use ", fractions like 3/8.';
    if (S.phase === 'write' && !S.done) feedback(false, diagnoseMistake(null, 0));
    return;
  }
  out.className = 'out';
  out.textContent = '= ' + show(r);
  const entry = { raw, kind: r.kind, v: r.kind === 'number' ? r.number : r.value32nds, exact: r.exact, label: '' };
  if (S.phase === 'write' && !S.done) checkStep(raw, r, entry);
  S.tape.unshift(entry);
  if (S.tape.length > 40) S.tape.pop();
  renderTape();
}

function checkStep(raw, r, entry) {
  const s = step();
  const marks = String(raw).replace(/[’′‘`]/g, "'").replace(/[”″“]|''/g, '"');
  let ok = false, msg = null;
  if (s.kind === 'count') {
    if (r.kind === 'length') msg = 'This step wants a count — type a plain number with no \' or " marks.';
    else if (!Number.isInteger(r.number)) msg = 'A count is a whole number. Check the step again.';
    else if (r.number === s.expected) ok = true;
    else msg = diagnoseMistake(r.number, s.expected, s.ctx);
  } else {
    const val = r.value32nds;
    if (s.format === 'inches' && marks.includes("'")) msg = 'Right idea, but this step wants inches only. Do the feet × 12 and type the result without the \' mark.';
    else if (s.format === 'ftin' && !marks.includes("'")) msg = r.exact && val === s.expected ? 'That is the right length, but this step wants it written as feet and inches. Use the ft \' key.' : 'This step wants feet and inches. Find the whole feet first, then the leftover inches, and use the ft \' key.';
    else if (!r.exact) msg = 'That lands between 32nds of an inch. Shop lengths on this tape are whole 32nds — check the step.';
    else if (val === s.expected) ok = true;
    else msg = diagnoseMistake(val, s.expected, s.ctx);
  }
  if (ok) {
    entry.label = `Step ${S.i + 1}`;
    S.solved[S.i] = entry;
    S.phase = 'do';
    S.fb = { ok: true, msg: `Matches. ${s.worked}` };
    const hlMode = s.visual.mode;
    S.view = hlMode;
    setStatus('ok', `✓ Step ${S.i + 1} checks out. Now the DO card: tap the highlighted spot on the visual, or press Done.`);
  } else {
    S.misses++;
    S.fb = { ok: false, msg: msg || 'Not matching yet. Go back over this one step: the rule in THINK, then the pencil steps in WRITE.' };
    setStatus('no', S.fb.msg);
  }
  render();
}
function feedback(ok, msg) { S.misses++; S.fb = { ok, msg }; setStatus(ok ? 'ok' : 'no', msg); render(); }
function setStatus(kind, msg) { const el = $('status'); el.className = 'status ' + (kind || ''); el.textContent = msg; }
function idleStatus() {
  if (S.done) setStatus('', 'Problem done. Pick New numbers or another topic.');
  else if (S.phase === 'think') setStatus('', `Step ${S.i + 1}: read the THINK rule first. The calculator opens when you tap "I have the rule".`);
  else if (S.phase === 'write') setStatus('', `Step ${S.i + 1}: work it out, type your answer, press =.`);
}

function renderTape() {
  const ul = $('tape');
  if (!S.tape.length) { ul.innerHTML = '<li class="empty">Results land here when you press =. Tap one to put it back into the calculator.</li>'; return; }
  ul.innerHTML = S.tape.map((t, k) => {
    const val = t.kind === 'number' ? String(+t.v.toFixed(5)) : formatFrom32nds(t.v);
    return `<li><button type="button" class="${t.label ? 'v' : ''}" data-tape="${k}" aria-label="Insert ${esc(val)}"><span class="ex">${t.label ? `<small>${esc(t.label)} ✓</small>` : ''}${esc(t.raw)}</span><span class="val">${esc(val)}</span></button></li>`;
  }).join('');
}

function render() {
  renderTutor();
  renderVisual();
  $('colCalc').classList.toggle('locked', S.phase === 'think' && !S.done);
  $('expr').disabled = S.phase === 'think' && !S.done;
  document.querySelectorAll('#modes button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === S.mode)));
  document.querySelectorAll('#topics button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === S.topic)));
  if (!S.fb) idleStatus();
}

function nextStep() {
  if (S.phase !== 'do') return;
  if (S.i + 1 < S.problem.steps.length) {
    Object.assign(S, { i: S.i + 1, phase: 'think', misses: 0, hint: false, showHow: false, fb: null });
    S.view = step().visual.mode;
  } else {
    S.done = true; S.fb = null;
  }
  $('expr').value = ''; $('out').textContent = '';
  render();
  if (window.matchMedia('(max-width:1023px)').matches) $('colTutor').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ---------------------------------------------------------------- events
$('topics').innerHTML = TOPICS.map(([id, label]) => `<button type="button" data-t="${id}">${esc(label)}</button>`).join('');
$('topics').addEventListener('click', (e) => { const b = e.target.closest('button[data-t]'); if (b) newProblem(b.dataset.t); });
$('newBtn').addEventListener('click', () => newProblem());
$('visTabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b) { S.view = b.dataset.v; renderVisual(); } });
$('modes').addEventListener('click', (e) => { const b = e.target.closest('button[data-m]'); if (b) { S.mode = b.dataset.m; render(); livePreview(); renderTape(); } });
$('vis').addEventListener('click', (e) => { const t = e.target.closest('[data-target]'); if (t && S.phase === 'do' && !S.done) nextStep(); });
$('tutor').addEventListener('click', (e) => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a === 'ready') { S.phase = 'write'; S.fb = null; render(); }
  else if (a === 'hint') { S.hint = true; render(); }
  else if (a === 'how') { S.showHow = true; render(); }
  else if (a === 'next') nextStep();
  else if (a === 'again') newProblem();
  else if (a === 'tocalc') $('colCalc').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
$('keypad').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-k]'); if (!b) return;
  const k = b.dataset.k;
  if (k === 'clear') { $('expr').value = ''; livePreview(); }
  else if (k === 'back') { const el = $('expr'); el.value = el.value.replace(/\s+$/, '').slice(0, -1); livePreview(); }
  else if (k === 'eq') pressEquals();
  else insert(k);
});
$('expr').addEventListener('input', livePreview);
$('expr').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); pressEquals(); } });
$('tape').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tape]'); if (!b) return;
  const t = S.tape[+b.dataset.tape];
  insert(t.kind === 'number' ? String(+t.v.toFixed(5)) : fin(t.v));
});
$('clearTape').addEventListener('click', () => { S.tape = []; renderTape(); });

if (new URLSearchParams(location.search).has('test')) window.__sft = S; // used only by the screenshot/flow check
buildKeypad();
renderTape();
newProblem('frames');

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
