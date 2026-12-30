# F-RFR-01 — RFR conflict out of the learner UI

Owner direction (Will, 2026-12-30): "put a place holder or take it completely out of the game the best way possible."

## What changed
- Learners no longer see the two reference numbers or the page argument anywhere in the app.
  - Manufacturing scene caption (`src/components/Scenes.tsx`): the mention is removed outright; caption now reads "Six sample markings · BAJ/datum, J0039 J/E vs K/F UNVERIFIED".
  - Job cockpit flags card (`src/components/JobCockpit.tsx`, Manufacturing/Blueprint/Installation): line is now "Frame-web exception — Waiting on instructor — not taught, not scored."
  - Blueprint drawer flags (`src/components/CockpitParts.tsx`): "Frame-web exception: waiting on instructor — not taught, not scored."
  - Job-door flags note (`src/engine/jobDoors.ts`): clause is now "frame-web exception — waiting on instructor, not taught".
- Topic kept in data (`src/data/topics.json`), still locked, title-only, unscored, not drilled, not in Test: title "Frame-web exception — waiting on instructor"; id renamed `uv-rfr-77-65` → `uv-frame-web-exception` so no numbers show in the topic URL (`src/data/topics.test.ts` truth-lock list updated to the new id; topic count unchanged at 93).
- App-shell version bumped to `app-shell-p15-2026-12-30-11` (src/version.ts, index.html, public/sw.js).
- Left as they are on purpose (instructor/agent/validator material, not shipped to learners): INSTRUCTOR-QUESTION-PACK.md Q01, COVERAGE.md, LOCKS.md, audit/proof docs, `data/packs/chapter-12.json` gap entry (read only by validators), `scripts/make-proof.mjs` proof notes. `src/engine/validate.ts` keeps its forbidden-as-fact regex guard.

## Evidence
See TASKS.json F-RFR-01 evidence. Built `dist/` has zero matches for "RFR 77", "RFR 65", "77/65", "RFR77", "rfr-77".

## Not changed
No other wording, math, checking, scoring, data or VERIFIED/UNVERIFIED status. P22 still owns the real lesson once the instructor answers Q01.

## Merge note
PR #39 also bumps the version line in the three version files; take the higher bump. Its JobCockpit.tsx/jobDoors.ts hunks are elsewhere in those files.
