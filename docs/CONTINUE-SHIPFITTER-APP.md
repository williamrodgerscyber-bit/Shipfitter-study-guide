# CONTINUE SHIPFITTER APP

> **Update 2027-01-02 (F-AUTO-01, Will's authority in AGENTS.md "Owner authority"):** builders merge their own green, verified PRs with a merge commit (never squash) and verify Pages; build tasks finish on the automated done record in `docs/agent/APPROVAL.md` (checker = separate session, or automated evidence after 24 h); P15/P59/P63 are **end gates** — pending Will's judgment of the finished phone demo, no exact words needed, never blocking building (approval order: `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/chatgpt-autonomous-playbook-2027-01-02.md`). Lines below that say "never merge by automation", "Will's merge word", "verbatim approval" or that Will gates block work are superseded. Privacy, truth-lock and no-money/no-secrets rules are unchanged.


When Will says "continue shipfitter app", any AI must:

1. Read this file, `docs/shipfitter-complete-locks.md`, `AGENTS.md`, `docs/agent/STATE.json`, `docs/agent/TASKS.json`, `docs/agent/LOCKS.md`, `docs/agent/COVERAGE.md`, `docs/agent/DEFAULTS.md`, and the computed task prompt. Inspect `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/` as look/layout reference only, plus the current PR, local proof, preview and demo state.
2. State exact `main` head, active PR head, CI results, local build identity, recorded preview identity, independently checked live-preview identity (or say not checked), demo identity, and all open PRs. A pushed branch is not a merge; a merge is not proof that GitHub Pages has deployed it.
3. Follow `node scripts/agent-next.mjs`. Work only the computed next task or an unexpired claim. Do not choose a convenient phase/task. Read only the selected task prompt after the required control files.
4. Keep book/blueprint/instructor truth authoritative. UNVERIFIED content is visibly labelled and unscored. Generic practice may remain playable and answer-checked, but it cannot be represented as a confirmed book fact or count toward mastery/readiness. Never invent EB wording, tolerance, spacing, dimensions or answers.
5. Freebuff may prepare the look/content; Hark is the independent final auditor; Will judges the finished phone demo at the end (end gates P15/P59/P63). Builder claim is not verification. ~~Never merge by automation.~~ Superseded 2026-12-30/2027-01-02: builders merge their own green, verified PRs (merge commit) — see banner.
6. Work one task/screen at a time. Record exact-head tests, screenshot evidence, typed task evidence and blockers. Keep preview/demo artifact identity explicit.
7. Report pass/fail/blocker for each affected lock and name the next exact task/approval. Book, instructor and Will blockers must be recorded as questions, not coded around.

## Current gate — 2026-12-28

- Repository: [williamrodgerscyber-bit/Shipfitter-study-guide](https://github.com/williamrodgerscyber-bit/Shipfitter-study-guide). This is the public app/demo repository. The separate private `shipfitting-study-system` repository is the book/blueprint source only; do not edit it, claim tasks in it, or copy private source material into this repository.
- `main`: `166b962cc077c35dac714dd09c6129b999080d65`.
- PR #12 `fix/hark2-main`: `6c906051e438fed7590e8ae25077eae0c55bb7de`. Five GitHub check-runs on that exact head report success. No Hark review or review comments are recorded.
- PR #13 is an older draft continuation plan and is marked **SUPERSEDED — do not merge**. The corrected P01 plan is in draft PR #14, branch `agent/P01-reconcile-app-plan`; P01 is marked `done` with evidence in `TASKS.json` and `docs/agent/progress/P01.md`. The 48-hour claim is retained as the audit record. PR #14 is not merged.
- The current recorded proof manifest says `sourceCommit=bf29774e6b9e6f52423af6d959ec8b028309a015`, which is stale relative to PR #12 head. The asset hashes in the proof record are the recorded local `demo/`, `preview-slice2/` and `dist/` build hashes; regenerate the proof identity on the exact commit before treating the commit label as current.
- Last recorded status says the preview was redeployed and its asset hashes matched. A live remote hash check must be separately recorded; do not describe it as freshly verified unless the live URLs were fetched and compared during this run.
- The GitHub demo remains on the old build until PR #12 merges. Do not tell Will the demo is updated merely because the PR branch or preview changed.
- **Next lock: Lock 12 — independent Hark audit.** After Hark records a pass/findings report against the exact PR #12 build hash, **Lock 13 — Will phone judgment/UAT** is next. Both approvals and Will's merge word are required before merge. No Phase A work begins before this gate passes.

## Required build and proof sequence

`npm run build` writes `dist/` only. It does not update `demo/` or `preview-slice2/`.

1. Run `npm run build`.
2. Synchronize the complete build output from `dist/` into `demo/`.
3. Synchronize the same complete build output from `dist/` into `preview-slice2/`.
4. Run `npm run proof`. It serves/tests `demo/`, checks that the corresponding build files and hashes match in `demo/`, `preview-slice2/` and `dist/`, and exits non-zero on mismatch.
5. Remember that `npm run proof` does **not** copy or rebuild those three directories. It overwrites proof screenshots, proof indexes, `proof/evidence.json`, and `docs/proof-cockpit-v4.md`. Review and commit regenerated evidence only when it was produced from the intended exact commit.
6. `preview-slice1/` is an older build and is not rebuilt by this sequence.

Never copy only one destination "if the change should appear": all three build trees must match for the proof command to pass. The proof script compares local files; it does not fetch GitHub Pages or prove remote deployment parity. There is no screenshot-baseline comparison or behavior-check hash comparison today.

## Task claim protocol — app repository only

`AGENTS.md` is authoritative. `agent-next` computes the next task from `STATE.json`, `TASKS.json`, dependencies and claim expiry. Do only that prompt (or resume your unexpired claim).

Before substantive task work:

- Create branch `agent/Pxx-slug` from the current app-repo `main`.
- Open a draft PR titled exactly `CLAIM Pxx`.
- Record `{agent, branch, claimed_at, expires_at, pr}` in that task's `TASKS.json` claim, with a 48-hour expiry. `waiting_owner` claims do not expire.
- Create/update `docs/agent/progress/Pxx.md` in the same PR.
- Update `STATE.json` and `TASKS.json` in the same PR when their state changes; do not fabricate an approval or phase flip.
- Preserve the prompt's acceptance text/hash. Never edit acceptance criteria to make a task pass.
- Evidence is typed: commands, results, commit, PR/URL, version, screenshots, UNVERIFIED count and checker. A task is not done without the required evidence and either green required CI or a checker other than the builder.
- Set `verify`/ `done` only when evidence supports it; otherwise record the exact blocker and stop that task. Then rerun `agent-next`.

P01 was claimed and completed in this app repository on `agent/P01-reconcile-app-plan`, draft PR #14; its `TASKS.json` status is `done` with CI/Agent Check evidence. The PR is not merged. No P01 task was claimed in the private book/blueprint repository.
P01 was task-control/reconciliation preparation only. Its Agent Check and manually gated Pages workflows do not start Phase A product/proof implementation, do not change app behavior, and do not deploy. Phase A remains blocked until Locks 12 and 13 pass.

## 7-phase plan — only after the PR #12 gate

The detailed phase definitions, acceptance evidence, task crosswalk and full open-gate register are in `docs/shipfitter-complete-locks.md`. The complete topic/source gap list remains `docs/agent/COVERAGE.md`; this continuation page does not replace or shorten it.
The complete-locks specification is also the authority for end-to-end job workflow, drawing-to-3D learning, outcome-based completion, and the separate public Test Lab / public production demo / private offline desktop ZIP boundaries. Do not create competing copies of those requirements here.

| Phase | Scope | Locks | Existing task links |
|---|---|---|---|
| A | CI, build/proof correctness, preview identity and PR evidence | 10, 11 | P01 workflow foundation; Will's branch-protection setting |
| B | Actual component/CSS architecture inventory; no speculative refactor | supports 1, 3, 4 | P03/P04 baseline |
| C | Job-door coverage and Safety/Torch review | 2, 4 | P16 engine/checker dependencies; P55 accessibility checks where screens change |
| D | Math cockpit mastery and phone-first accessibility | 5, 8 | P16 existing generator/checker foundation; P55 WCAG 2.2 AA |
| E | Offline PWA update consent and measured performance | 7 | P56 |
| F | Source verification, Test Readiness validity and progress/data integrity | 1, 3, 6, 9 | P02 source corrections first; P04 coverage ledger; P16 engine; P58/P59 readiness release gates |
| G | Independent audit, Will UAT, preview/demo parity, freeze, download and handoff | 10–14 | P58, P59, P60, P61, P62, P63, P64 |

Existing task prompts remain authoritative and are not replaced by this phase plan. Dependencies stay intact: P14A → P14 → P15; P58 → P59; P62 → P63 → P64. P15, P59 and P63 are Will gates. Their verbatim approvals must be recorded in the matching task evidence and the applicable state/progress record.

## Exact phrase

Will's exact phrase: "continue shipfitter app for GitHub demo so I can play it on my phone and download to any pc or laptop"

Meaning: continue the approved task/lock sequence until the GitHub demo is live and playable on phone, the app can be downloaded/installed on a PC or laptop and used offline, and the evidence bundle is complete. Give the exact demo URL and download instructions only when those artifacts are actually available and approved.
