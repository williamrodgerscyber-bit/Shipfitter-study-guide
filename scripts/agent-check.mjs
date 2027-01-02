#!/usr/bin/env node
// Validates task state. F-AUTO-01 (2027-01-02): build tasks finish on automated done records
// (docs/agent/APPROVAL.md); P15/P59/P63 are Will END gates that never block building.
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { B, J, autonomyErrors, doneRecordErrors, endGateErrors, END_GATE, END_GATE_PENDING } from './agent-lib.mjs';
let errs = [];
let tasks, state;
try { tasks = J('docs/agent/TASKS.json'); state = J('docs/agent/STATE.json'); } catch (e) { console.error('FAIL parse', e.message); process.exit(1); }
const ids = new Set();
const STAT = ['todo', 'in_progress', 'verify', 'done', 'blocked', 'waiting_owner'];
for (const t of tasks) {
  if (ids.has(t.id)) errs.push('dup ' + t.id);
  ids.add(t.id);
  if (!Array.isArray(t.depends)) errs.push(t.id + ' depends not array');
  if (!STAT.includes(t.status)) errs.push(t.id + ' bad status ' + t.status);
  if (t.status === 'ready') errs.push(t.id + ' stored ready forbidden');
  const h = createHash('sha256').update(t.acceptance).digest('hex').slice(0, 16);
  if (h !== t.acceptance_sha256) errs.push(t.id + ' acceptance hash mismatch');
  if (!existsSync(B + 'docs/agent/' + t.prompt)) errs.push(t.id + ' missing prompt ' + t.prompt);
  if (['done', 'verify'].includes(t.status) && !t.evidence) errs.push(t.id + ' ' + t.status + ' without evidence');
  if (t.status === 'in_progress' && !(t.claim && t.claim.branch && t.claim.expires_at)) errs.push(t.id + ' in_progress without claim {branch,expires_at}');
  // End gates: done only with Will's recorded judgment of the finished phone demo.
  if (t.gate === END_GATE && t.status === 'done') errs.push(...endGateErrors(t));
  if (t.gate === END_GATE && ['in_progress', 'verify'].includes(t.status)) errs.push(t.id + ' end gate cannot be claimed or self-verified; it stays todo until Will judges the finished phone demo');
  // Build tasks under the automated rule: done only with a complete automated done record.
  if (t.evidence_rule === 'docs/agent/APPROVAL.md' && t.status === 'done') errs.push(...doneRecordErrors(t.evidence && t.evidence.done_record, t.id, t.id, t.ui !== false));
}
for (const t of tasks) for (const d of t.depends) if (!ids.has(d)) errs.push(t.id + ' unknown dep ' + d);
for (const t of tasks) for (const f of t.evidence?.check_blocked_by || []) if (!ids.has(f)) errs.push(t.id + ' check_blocked_by unknown task ' + f);
const by = Object.fromEntries(tasks.map((t) => [t.id, t]));
if (by.P11?.status === 'waiting_owner' && by.P14A?.depends.includes('P11')) errs.push('P14A must not depend on title-only waiting_owner P11');
// cycle check
const seen = {}, stack = [];
function dfs(id) { if (seen[id] === 1) errs.push('cycle ' + [...stack, id].join('>')); if (seen[id]) return; seen[id] = 1; stack.push(id); for (const d of by[id].depends) if (by[d]) dfs(d); stack.pop(); seen[id] = 2; }
tasks.forEach((t) => dfs(t.id));
// Autonomy: no human gate anywhere, nothing blocked on a human wait.
errs.push(...autonomyErrors(tasks, state));
if (!['demo', 'app'].includes(state.phase)) errs.push('bad phase');
if (state.phase === 'app' && by.P60.status !== 'done') errs.push('phase app before P60 done');
if (by.P61.depends.join() !== 'P60') errs.push('P61 must depend only P60');
if (state.done_record_mode !== 'automated') errs.push('STATE.done_record_mode must be "automated"');
if ('will_gates' in state || 'auto_gates' in state) errs.push('STATE.will_gates/auto_gates retired; use end_gates');
const endsDone = (state.end_gates || []).every((g) => by[g]?.status === 'done');
if (state.approval_record) {
  const a = state.approval_record;
  if (a.mode !== 'will' || a.status !== 'approved' || !/^[0-9a-f]{40}$/.test(a.commit || '')) errs.push('STATE.approval_record must be Will\'s {mode:"will", status:"approved", commit, version, who, when, how}');
  if (by.P59?.status !== 'done') errs.push('STATE.approval_record set before end gate P59 done');
  if (state.demo_approved_commit !== a.commit || state.demo_approved_version !== a.version) errs.push('STATE.demo_approved_* must equal approval_record');
} else {
  if (state.demo_approved_commit || state.demo_approved_version) errs.push('STATE demo_approved_* set without approval_record');
  if (state.end_gate_status !== END_GATE_PENDING && !endsDone) errs.push(`STATE.end_gate_status must read "${END_GATE_PENDING}" until Will approves`);
}
for (const f of ['AGENTS.md', 'docs/agent/LOCKS.md', 'docs/agent/COVERAGE.md', 'docs/agent/DEFAULTS.md', 'docs/agent/NEXT_STEP.md', 'docs/agent/APPROVAL.md']) if (!existsSync(B + f)) errs.push('missing ' + f);
if (errs.length) { console.error('FAIL\n' + [...new Set(errs)].join('\n')); process.exit(1); }
console.log(`OK tasks=${tasks.length} demo=${tasks.filter((t) => t.phase === 'demo').length} app=${tasks.filter((t) => t.phase === 'app').length} cycles=no end_gates=${(state.end_gates||[]).join('/')} build_path_human_waits=0 phase=${state.phase}`);
