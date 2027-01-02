// Shared, zero-dependency helpers for agent-check / agent-next / check-autonomy.
// F-AUTO-01 (2027-01-02): automated done records for build tasks; P15/P59/P63 are Will END gates
// (approval order: THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/chatgpt-autonomous-playbook-2027-01-02.md).
import { readFileSync, existsSync } from 'node:fs';

export const B = new URL('..', import.meta.url).pathname;
export const J = (p) => JSON.parse(readFileSync(B + p, 'utf8'));
export const CLAIM_HOURS = 48;
export const CHECKER_TIMEOUT_HOURS = 24;
export const END_GATE = 'will_end'; // Will judges the finished phone demo; never blocks building
export const END_GATE_PENDING = "pending Will's judgment of finished phone demo";
export const GREEN = ['success', 'skipped', 'neutral'];

// Claim/verify times are stored either as ISO or as "Sat 2027-01-02 10:05 AM EST (UTC-05:00)".
export function parseWhen(s) {
  if (!s || typeof s !== 'string') return NaN;
  const m = s.match(/(\d{4}-\d{2}-\d{2})\s+(\d{1,2}):(\d{2})\s*(AM|PM)?.*?UTC([+-]\d{2}):?(\d{2})/i);
  if (m) {
    let h = Number(m[2]);
    if (m[4]) { const pm = m[4].toUpperCase() === 'PM'; if (h === 12) h = pm ? 12 : 0; else if (pm) h += 12; }
    return Date.parse(`${m[1]}T${String(h).padStart(2, '0')}:${m[3]}:00${m[5]}:${m[6]}`);
  }
  return Date.parse(s);
}

export const byId = (tasks) => Object.fromEntries(tasks.map((t) => [t.id, t]));

// All transitive dependencies of a task.
export function ancestors(id, by, acc = new Set()) {
  for (const d of by[id]?.depends || []) if (!acc.has(d)) { acc.add(d); ancestors(d, by, acc); }
  return acc;
}

// When a verify task started waiting for a checker.
export function verifySince(t) {
  return parseWhen(t.evidence?.verify_started_at) || parseWhen(t.claim?.claimed_at) || NaN;
}

// Autonomy assertions: the only human gates are Will's END gates, and nothing that builds the demo
// waits on them or on any other human wait.
export function autonomyErrors(tasks, state) {
  const by = byId(tasks);
  const errs = [];
  const ends = new Set(state?.end_gates || []);
  for (const t of tasks) {
    if (t.gate !== undefined && t.gate !== END_GATE) errs.push(`${t.id} has gate "${t.gate}" (only "${END_GATE}" end gates exist)`);
    if (t.gate === END_GATE && !ends.has(t.id)) errs.push(`${t.id} is an end gate but not in STATE.end_gates`);
    if (['waiting_owner', 'blocked'].includes(t.status) && !(typeof t.safe_default === 'string' && t.safe_default.length > 10))
      errs.push(`${t.id} is ${t.status} without a safe_default (what ships meanwhile)`);
  }
  for (const g of ends) if (by[g]?.gate !== END_GATE) errs.push(`STATE.end_gates lists ${g} but its TASKS gate is not "${END_GATE}"`);
  for (const t of tasks) {
    for (const a of ancestors(t.id, by)) {
      const d = by[a];
      if (!d) continue;
      if (d.gate === END_GATE && t.gate !== END_GATE && t.ships_after_judgment !== true)
        errs.push(`${t.id} depends on end gate ${a} but is not marked ships_after_judgment (building must not wait on Will)`);
      if (d.status === 'waiting_owner') errs.push(`${t.id} depends transitively on waiting_owner ${a} (human wait must not block)`);
    }
    if (t.ships_after_judgment === true && ![...ancestors(t.id, by)].some((a) => by[a]?.gate === END_GATE))
      errs.push(`${t.id} marked ships_after_judgment but depends on no end gate`);
  }
  return errs;
}

// End gate approval: Will's judgment of the finished phone demo. No exact words are required.
export function endGateErrors(t) {
  const a = t.evidence && t.evidence.approval;
  const e = [];
  if (!a) return [`${t.id}: end gate done without evidence.approval`];
  if (a.mode !== 'will' || a.status !== 'approved') e.push(`${t.id}: end gate approval must be {mode:"will", status:"approved"} — only Will approves, after judging the finished phone demo`);
  if (!a.who || !a.when || !a.version || !/^[0-9a-f]{40}$/.test(a.commit || '')) e.push(`${t.id}: end gate approval needs who, when, version and the 40-char commit Will judged`);
  if (!a.how) e.push(`${t.id}: end gate approval needs how (the gist of what Will said or did; exact words not required)`);
  return e;
}

// Validates an automated done record (evidence.done_record) for a build task, per docs/agent/APPROVAL.md.
// ui:false tasks (docs/state only) may give play_check {na:"reason"}.
export function doneRecordErrors(rec, where, taskId, ui = true) {
  const e = [];
  const sha = /^[0-9a-f]{40}$/;
  if (!rec || typeof rec !== 'object') return [`${where}: done_record missing`];
  if (rec.mode !== 'automated') e.push(`${where}: done_record.mode must be "automated"`);
  if (taskId && rec.task !== taskId) e.push(`${where}: done_record.task must be ${taskId}`);
  if (!sha.test(rec.commit || '')) e.push(`${where}: done_record.commit must be the full 40-char main commit sha`);
  if (!rec.version) e.push(`${where}: done_record.version missing`);
  if (!rec.recorded_at || Number.isNaN(Date.parse(rec.recorded_at))) e.push(`${where}: done_record.recorded_at must be ISO time`);
  if (!rec.evidence_path || !existsSync(B + rec.evidence_path)) { e.push(`${where}: done_record.evidence_path missing or file not found`); return e; }
  let ev;
  try { ev = J(rec.evidence_path); } catch (x) { return [...e, `${where}: evidence file not JSON: ${x.message}`]; }
  if (ev.schema !== 'auto-done/v1') e.push(`${where}: evidence schema must be auto-done/v1`);
  if (ev.commit !== rec.commit) e.push(`${where}: evidence.commit != done_record.commit`);
  const ci = ev.ci || {};
  if (!Array.isArray(ci.runs) || !ci.runs.length) e.push(`${where}: evidence.ci.runs empty (record every check run on the commit)`);
  else for (const r of ci.runs) if (!GREEN.includes(r.conclusion)) e.push(`${where}: CI run ${r.name} is ${r.conclusion}, not green`);
  if (ci.head_sha && !sha.test(ci.head_sha)) e.push(`${where}: evidence.ci.head_sha malformed`);
  for (const k of ['agent_check', 'typecheck', 'tests', 'validators', 'build', 'privacy'])
    if (ev.checks?.[k] !== 'pass') e.push(`${where}: evidence.checks.${k} must be "pass"`);
  if (!Array.isArray(ev.acceptance_checks) || !ev.acceptance_checks.length) e.push(`${where}: evidence.acceptance_checks empty`);
  else for (const a of ev.acceptance_checks) if (a.result !== 'pass' || !a.check) e.push(`${where}: acceptance check "${a.check}" not pass`);
  // learner play-check
  const pp = ev.play_check;
  if (pp && typeof pp === 'object' && pp.na) { if (ui) e.push(`${where}: play_check n/a only for ui:false tasks`); }
  else if (!pp || !existsSync(B + pp)) e.push(`${where}: evidence.play_check file missing`);
  else {
    let pc; try { pc = J(pp); } catch { pc = null; }
    if (!pc || pc.schema !== 'play-check/v1') e.push(`${where}: play-check schema must be play-check/v1`);
    else {
      if (!pc.pass || pc.partial) e.push(`${where}: play-check did not pass (or was a partial --only run)`);
      if (![rec.commit, ci.head_sha].includes(pc.commit)) e.push(`${where}: play-check commit ${pc.commit} is not the recorded commit or CI head`);
      const T = pc.thresholds || {};
      if (!(T.instruction_px >= 16 && T.label_px >= 14 && T.badge_px >= 12 && T.tap_px >= 44)) e.push(`${where}: play-check thresholds below 16/14/12/44`);
      for (const vp of ['412x915', '360x800']) {
        const v = (pc.viewports || []).find((x) => x.id === vp);
        if (!v) e.push(`${where}: play-check missing viewport ${vp}`);
        else if (!v.pass || v.totals?.hscroll || v.totals?.errors || v.totals?.text || v.totals?.taps) e.push(`${where}: play-check ${vp} not clean`);
      }
    }
  }
  // checker != builder, non-blocking after 24h
  const ck = ev.checker || {};
  if (ck.kind === 'separate-session') {
    if (!ck.who || !ck.builder || ck.who === ck.builder) e.push(`${where}: separate-session checker must name who and builder, and differ`);
  } else if (ck.kind === 'timeout-24h') {
    const a = parseWhen(ck.verify_started_at), b = parseWhen(ck.checked_at);
    if (!(b - a >= CHECKER_TIMEOUT_HOURS * 3600e3)) e.push(`${where}: timeout-24h checker needs checked_at >= verify_started_at + 24h`);
  } else e.push(`${where}: evidence.checker.kind must be separate-session or timeout-24h`);
  return e;
}
