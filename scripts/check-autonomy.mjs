#!/usr/bin/env node
// Asserts the queue can run with no human: no task on the build path depends (transitively) on a
// human gate or a human wait, and agent-next returns real work. F-AUTO-01, 2027-01-02.
// Usage: node scripts/check-autonomy.mjs
import { execFileSync } from 'node:child_process';
import { J, byId, ancestors, autonomyErrors, END_GATE } from './agent-lib.mjs';
const tasks = J('docs/agent/TASKS.json');
const state = J('docs/agent/STATE.json');
const by = byId(tasks);
const errs = autonomyErrors(tasks, state);
const humanGateIds = tasks.filter((t) => t.gate !== undefined).map((t) => t.id);
const onEndGate = tasks.filter((t) => [...ancestors(t.id, by)].some((a) => by[a]?.gate === END_GATE)).map((t) => t.id);
const buildPath = tasks.filter((t) => t.gate === undefined && !t.ships_after_judgment && t.status !== 'done');
for (const t of buildPath) for (const a of ancestors(t.id, by)) {
  if (by[a]?.gate !== undefined) errs.push(`build task ${t.id} waits on gate ${a}`);
  if (['waiting_owner'].includes(by[a]?.status)) errs.push(`build task ${t.id} waits on human wait ${a}`);
}
const next = execFileSync(process.execPath, [new URL('./agent-next.mjs', import.meta.url).pathname, '--json']).toString().trim().split('\n').pop();
const n = JSON.parse(next);
if (!['NEXT', 'CHECK', 'TAKEOVER', 'RESUME'].includes(n.action)) errs.push(`agent-next returned ${n.action}, not real work`);
if (by[n.id]?.gate !== undefined) errs.push(`agent-next returned gate ${n.id}`);
console.log(`gates (end only): ${humanGateIds.join(', ') || 'none'}`);
console.log(`tasks after an end gate (ships_after_judgment): ${onEndGate.join(', ') || 'none'}`);
console.log(`open build-path tasks checked: ${buildPath.length}`);
console.log(`agent-next: ${n.action} ${n.id}`);
if (errs.length) { console.error('FAIL\n' + [...new Set(errs)].join('\n')); process.exit(1); }
console.log('OK no build task depends on a human gate or wait');
