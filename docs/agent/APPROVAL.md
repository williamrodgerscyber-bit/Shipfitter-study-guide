# APPROVAL — how work finishes (F-AUTO-01, 2027-01-02)

Authority (Will, owner): 2026-12-30 12:22 EST "No need to ask for my word to merge, deploy, or anything. You have authority to do whatever is needed"; 2027-01-02 10:33 EST "Not need my exact words to approve. Make it so it can work autonomously, flawlessly."; approval order 2027-01-02 (source: `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/shipfitter-chatgpt-base-2027-01-02.md` and `chatgpt-autonomous-playbook-2027-01-02.md`, section "Approval order — Will 2027-01-02"): "P15/P59/P63 do not block building. Nothing needs Will's exact words until phone demo completely done and judged. No approval before complete demo. Desktop/laptop only if he likes finished demo."

There are two kinds of finish. `node scripts/agent-check.mjs` enforces both.

## 1. Build tasks — automated done record (no human needed)

Every task with `"evidence_rule": "docs/agent/APPROVAL.md"` (all build and fix tasks; add it to every new task) moves `todo → in_progress → verify → done`:

1. **Build** on your claim branch. When every check run on the exact PR head is green, set `verify`, put `verify_started_at` (ISO) in `evidence`, mark the PR ready (GraphQL `markPullRequestReadyForReview`) and **merge it yourself with a merge commit (never squash)**. Then verify the live Pages deploy (docs/AI-HANDOFF.md 3.4).
2. **Check** (checker ≠ builder, non-blocking). `agent-next` returns `CHECK <id>`:
   - a **separate session** (a fresh ChatGPT/Codex session or Hark; set `AGENT_NAME` to your name) may check at once — `checker.kind: "separate-session"`, `who` ≠ `builder`;
   - if no checker picked it up within **24 h** of `verify_started_at`, any session, the builder included, may record it — `checker.kind: "timeout-24h"`.
   A verify task younger than 24 h never blocks other work: `agent-next` moves on.
3. **Record** on current `main` (the merge commit or later) in a small PR `CHECK <id>`:
   - run: `npm ci`, `node scripts/agent-check.mjs`, `npm run typecheck`, `npm test`, `npm run validate:coverage`, `npm run validate:packs`, `npm run build`, `npm run check:p14a`, the task's acceptance checks;
   - learner play-check: `node scripts/play-check.mjs --task <id> --out docs/agent/evidence/<id>/play-check.json --shots /tmp/shots-<id>` and **look at the screenshots** (412×915 and 360×800: instructions ≥16px, labels ≥14px, badges ≥12px, taps ≥44×44, no horizontal scroll, no page errors). Docs/state-only tasks (`"ui": false`) may write `"play_check": {"na": "docs only"}`;
   - the check runs on that commit: `apicall github check_runs_list ... ref=<sha>` (or `gh api repos/OWNER/REPO/commits/<sha>/check-runs`), all `success`/`skipped`/`neutral`;
   - write `docs/agent/evidence/<id>/done.json` and the task's `evidence.done_record`, set `status: done`.
   If anything fails: leave it `verify`, add fix task `F-<id>-NN` (or point at an existing fix task) with the failure as acceptance, put its id in the task's `evidence.check_blocked_by` and `check_failed_at` (ISO), and move on. `agent-next` skips that CHECK until the fix task is `done`, so a failed check never stalls the queue.

`docs/agent/evidence/<id>/done.json`:
```json
{
  "schema": "auto-done/v1",
  "task": "F-P16-01",
  "commit": "<40-char main sha checked>",
  "version": "<APP_VERSION>",
  "ci": { "head_sha": "<sha the check runs belong to>", "runs": [{ "name": "build", "id": 123, "conclusion": "success" }] },
  "checks": { "agent_check": "pass", "typecheck": "pass", "tests": "pass", "validators": "pass", "build": "pass", "privacy": "pass" },
  "acceptance_checks": [{ "check": "20 random ft-in plays reach complete (src/...test.ts)", "result": "pass" }],
  "play_check": "docs/agent/evidence/F-P16-01/play-check.json",
  "reviewed": "Looked at Home, ft-in Guided, Solo, calculator at both sizes",
  "checker": { "kind": "separate-session", "who": "ChatGPT session 2027-01-03b", "builder": "ChatGPT session 2027-01-03a", "verify_started_at": "2027-01-03T15:00:00Z", "checked_at": "2027-01-03T18:00:00Z" }
}
```
Task `evidence.done_record`: `{ "mode": "automated", "task", "version", "commit", "pr", "recorded_at" (ISO), "recorded_by", "evidence_path": "docs/agent/evidence/<id>/done.json" }`.

## 2. End gates — P15, P59, P63 (Will only, at the very end)

`gate: "will_end"`, `approval_status: "pending Will's judgment of finished phone demo"`.

- They are **not** deleted and **not** auto-approved. No agent claims, verifies or marks them done.
- They **never block building**: nothing that builds the demo depends on them (`agent-check` fails if a task depends on one without `ships_after_judgment: true`). Only P60 freeze, P61–P62 download and P64–P65 handoff ship after judgment.
- Order: finish the whole phone demo (P58 deployed live) → `agent-next` prints `WAIT_WILL P15` → present the live URL, version, commit and checklist to Will → Will plays it on his phone and judges. Exact words are not required. If he does not like it, record fix tasks `F-P15-NN` and keep building. If he likes it: P15 and P59 `done` with `evidence.approval {mode:"will", status:"approved", who, when, version, commit, how}` and `STATE.approval_record` the same; then P60–P62. Desktop/laptop (P63) only if he likes the finished demo.

## Never (unchanged)
Spend money; commit secrets; publish private textbook/blueprint images or page text beyond short cited facts; publish handwriting or Will's answers; teach anything not book-verified (VERIFIED / UNVERIFIED / CONFLICT; truth-lock tests); skip the P14A privacy gate; take over another agent's live claim (claims older than 48 h may be taken over after a comment on its PR); edit a task's `acceptance` (hash-checked).
