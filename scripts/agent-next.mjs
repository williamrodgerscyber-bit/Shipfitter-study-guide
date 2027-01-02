#!/usr/bin/env node
// Computes the next task. F-AUTO-01 (2027-01-02) order:
//  1 RESUME   your unexpired in_progress claim (only the claim's owner resumes it; others skip it)
//  2 fix      lowest-ID ready F-* todo (or expired F-* claim = TAKEOVER, comment on its PR)
//  3 CHECK    oldest verify task that this session may check: a session other than its builder
//             (set AGENT_NAME) may check at once; after 24h with no checker anyone may, builder included.
//             A verify task younger than 24h never blocks NEXT.
//  4 NEXT     lowest-ID ready todo (or expired claim = TAKEOVER) in the current phase
// "ready" = every depends is done. End gates (P15/P59/P63, gate will_end) are never returned as work:
// they wait for Will's judgment of the finished phone demo and nothing that builds the demo depends on them.
// --json prints one machine-readable line.
import { J, parseWhen, verifySince, CHECKER_TIMEOUT_HOURS, END_GATE, END_GATE_PENDING } from './agent-lib.mjs';
const tasks = J('docs/agent/TASKS.json');
const state = J('docs/agent/STATE.json');
const by = Object.fromEntries(tasks.map((t) => [t.id, t]));
const now = Date.now();
const cmp = (a, b) => a.id.localeCompare(b.id, undefined, { numeric: true });
const out = (o) => {
  if (process.argv.includes('--json')) console.log(JSON.stringify(o));
  else console.log(`${o.action} ${o.id} ${o.title}${o.prompt ? ' prompt docs/agent/' + o.prompt : ''}${o.note ? ' — ' + o.note : ''}`);
  process.exit(0);
};
const live = (t) => t.status === 'in_progress' && t.claim && parseWhen(t.claim.expires_at) > now;
const expired = (t) => t.status === 'in_progress' && !live(t);
const parked = tasks.filter((t) => ['blocked', 'waiting_owner'].includes(t.status));
if (parked.length) console.log('PARKED (safe default ships meanwhile; blocks only its dependents):', parked.map((t) => t.id).join(', '));
const liveClaims = tasks.filter(live);
if (liveClaims.length) console.log('LIVE CLAIMS (never take over):', liveClaims.map((t) => `${t.id}@${t.claim.agent}`).join(', '));
const verifying = tasks.filter((t) => t.status === 'verify').sort((a, b) => (verifySince(a) || 0) - (verifySince(b) || 0));
if (verifying.length) console.log('AWAITING CHECKER:', verifying.map((t) => t.id).join(', '));
const me = process.env.AGENT_NAME;
if (me) { const mine = liveClaims.find((t) => t.claim.agent === me); if (mine) out({ action: 'RESUME', id: mine.id, title: mine.title, prompt: mine.prompt }); }
else if (liveClaims.length && process.argv.includes('--resume')) { const t = liveClaims[0]; out({ action: 'RESUME', id: t.id, title: t.title, prompt: t.prompt }); }
const depsDone = (t) => t.depends.every((d) => by[d] && by[d].status === 'done');
const isEnd = (t) => t.gate === END_GATE;
const ends = tasks.filter((t) => isEnd(t) && t.status !== 'done');
if (ends.length) console.log(`END GATES (${END_GATE_PENDING}; never block building):`, ends.map((t) => t.id + (depsDone(t) ? ' [ready for Will]' : '')).join(', '));
const ready = tasks.filter((t) => !isEnd(t) && t.phase === state.phase && (t.status === 'todo' || expired(t)) && depsDone(t)).sort(cmp);
const pick = (t) => out({ action: expired(t) ? 'TAKEOVER' : 'NEXT', id: t.id, title: t.title, prompt: t.prompt, note: expired(t) ? `claim by ${t.claim?.agent} expired ${t.claim?.expires_at}; comment on PR #${t.claim?.pr} before taking over` : undefined });
const fix = ready.find((t) => t.id.startsWith('F-'));
if (fix) pick(fix);
const checkable = verifying.filter((t) => {
  const waitFix = (t.evidence?.check_blocked_by || []).some((f) => by[f] && by[f].status !== 'done');
  if (waitFix) return false; // a failed check waits for its fix task, never stalls the queue
  const since = verifySince(t);
  if (!Number.isFinite(since) || now - since >= CHECKER_TIMEOUT_HOURS * 3600e3) return true; // 24h passed: anyone, builder included
  return !!me && !!t.claim?.agent && t.claim.agent !== me; // a named separate session may check at once
});
if (checkable.length) {
  const t = checkable[0];
  const since = verifySince(t);
  const selfOk = !Number.isFinite(since) || now - since >= CHECKER_TIMEOUT_HOURS * 3600e3;
  out({ action: 'CHECK', id: t.id, title: t.title, prompt: t.prompt, note: `${selfOk ? 'no checker within 24h: automated evidence suffices (checker.kind timeout-24h)' : 'separate session from builder ' + t.claim.agent + ' (checker.kind separate-session)'}; see docs/agent/APPROVAL.md` });
}
if (ready.length) pick(ready[0]);
const endReady = ends.filter(depsDone).sort(cmp)[0];
if (endReady) out({ action: 'WAIT_WILL', id: endReady.id, title: endReady.title, prompt: endReady.prompt, note: `${END_GATE_PENDING}: present the finished phone demo (URL, version, commit, checklist); never self-approve` });
out({ action: 'NONE', id: '-', title: `phase ${state.phase}: nothing ready; see PARKED / LIVE CLAIMS above`, prompt: null });
