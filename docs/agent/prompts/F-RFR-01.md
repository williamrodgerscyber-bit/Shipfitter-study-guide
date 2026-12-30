# F-RFR-01 — RFR conflict out of the learner UI
Phase: demo. Depends: P14A. Fix task from Will's 2026-12-30 direction ("put a place holder or take it completely out of the game the best way possible"). No Will gate. Acceptance: see TASKS.json (hash-checked; never edit).
## Inputs
AGENTS.md, docs/agent/LOCKS.md, COVERAGE.md, this prompt.
## Scope
Learners never see the two reference numbers or the page argument. Remove the mentions from scenes, job-door flags, cockpit warnings and drawers; where a line is needed, use the neutral placeholder "Frame-web exception — waiting on instructor" with no numbers. Keep the topic in the data, title-only, locked, unscored, not drilled, not in Test. Leave instructor/agent docs (INSTRUCTOR-QUESTION-PACK.md, COVERAGE.md, LOCKS.md, audits, chapter packs used only by validators) as they are. No other wording, math, scoring or VERIFIED/UNVERIFIED change. Bump the app-shell version in src/version.ts, index.html and public/sw.js. P22 still owns the real lesson once the instructor answers.
## Checks
typecheck, tests, validators, build, check:p06–p14a; grep dist for "RFR 77", "RFR 65", "77/65" (zero); play the affected screens at 412px and 360px.
## Finish
Status `verify` with typed evidence once CI is green on the exact head.
