# Slice 2 audit — by-hand interactive learning cockpit

Base: `main` at bbef99b (PR #9 merged; look pictures 01–07, 09–11 uploaded). Branch: `workbench/cockpit-slice2`. Scope: brief build-order steps 1–4, plus the approved look slice and Home 01 (step 5, copying the engine across all doors, is not started).

## 1. What already matched (kept, re-verified)
- One topic registry drove Home, Search, Test, Resume (now replaced by a fuller registry, same idea).
- Decimals to Fractions was the only VERIFIED + scored topic; the other 16 were UNVERIFIED + unscored. Kept.
- Integer / BigInt rational checking, no float equality. Kept and extended.
- PR #6 fixes on main: Solo did not leak cross-out values; Verify hidden in Solo until Check; `.env.example` / `metadata.json` had no Gemini; CI (`.github/workflows/ci.yml`: typecheck, vitest, demo tests, build) runs on every PR.
- Vite `base: './'` and a service worker that resolves paths from its own folder (works in a subfolder).
- Classroom Cell and Boat Scale were separate 2D SVG schematics (not WebGL).

## 2. What conflicted with the brief (deleted, not layered)
- `PaperEngine.tsx`: decimal-to-fraction-only screen, Guided always used the fixed number 0.375 (brief: Guided = fresh random problem), 4 coarse steps (brief: atomic steps, cross-out and reduce as separate actions). Replaced by the registry-driven `MathCockpit`.
- `OrientScreen.tsx`: a private 3-tick "manufacturing gate" that lived only on the orient page. Replaced by the Manufacturing job door, whose in-order checklist is the one gate for Installation. Boat and Classroom became their own doors. (Draft PR #9's FORWARD/AFT label fix is replicated in the new Classroom scene.)
- Dead workbench UI never rendered by the app: `LessonCard`, `ShopCalculator` (fraction/unit keys = the "magic shop calculator" the brief forbids), `VisualStage`, `BlueprintView`, `BlueprintDrawer`, `TapeMeasureView`, `CompartmentView`, `BoatScaleView`, `WorkedTwinPanel`, `WorkbenchLayout`, `utils/problems.ts` + `workbench.ts` + `lessons.ts` (frame-spacing presets, XP/stars), `utils/shopMath.ts` + `fractionMath.ts` (frame-spacing trap code), `types/tutor.ts`, `styles-extras.css`, `styles-lessons.css`, and the old workbench part of `styles.css`.
- Calculator used ×÷-before-+− precedence; a basic desk calculator runs left to right. Now left to right.
- Test screen listed its own rules with "PASS" badges (a self-claim). Removed.
- README still described a Gemini tutor and `GEMINI_API_KEY`. Removed.

## 3. Still UNVERIFIED (labelled in the app, never scored)
- Adding Fractions: playable generic practice, "method not yet verified against the book". No page cited. (Adding Decimals is VERIFIED since the PR #10 fixes; see section 5.)
- Every other math door, every job door (Blueprint, Manufacturing, Installation, Spots and Dots, Boat, Classroom, Safety/PPE, Tools/Torch) and the Test format.
- Job doors use SAMPLE scenes and SAMPLE numbers only. EB reading order, the exact manufacturing markings, fit/weld detail, spot/dot/tolerance rules: CANNOT DETERMINE, placeholder steps only.

## 4. Brief vs repo-doc conflicts (resolved as noted)
- `docs/agent/DEFAULTS.md` says vanilla JS, IndexedDB, `data/packs/*.json`, Playwright in CI. The merged app is React + localStorage. Kept the merged stack (smallest change); flagged for Will.
- `docs/agent/LOCKS.md` says no score/streak/lock. The cockpit brief asks for `scored` flags, a mastery record, and a manufacturing-before-installation gate. Kept `scored` as data (only VERIFIED), showed "clean reps" without a streak, kept the gate because the brief requires it.
- Chapter 1 page range was disputed (Slice 1 brief vs `COVERAGE.md`). Resolved in the PR #10 fixes: the label is removed from the app and marked UNVERIFIED in `COVERAGE.md` until Scout reconciles the source trace.

## 5. PR #10 small fixes (2026-12-27)
- **Time-Freeze never gives the answer on a first miss.** `src/engine/freeze.ts`: first miss names the broken step, gives the method in words, and works it on different numbers (example numbers are chosen so none equals this box's value; carry shows one carry and one no-carry example and never this column's total). Only the red box is cleared on Retry. A second miss on the same box reveals the value, locks Retry/Back, and requires a fresh random rep of the same skill (focused on that step). In a job "Do the math" jump, the fresh rep comes first, then the job numbers again. Tests in `engine.test.ts` check every box of 40 fresh problems per math door.
- **Adding Decimals is VERIFIED + scored** (method direction verified by Scout; no page cited). The door teaches and checks, in order: line up the decimal points (he copies both numbers into place columns; right-edge alignment freezes), fill zeros where needed (own step), column by column right to left, each carry its own step, drop the point straight down into the answer (tap the column under the points), reverse-check (answer − second number = first number on the basic calculator).
- **Offline cache isolation.** `public/sw.js`: cache `sf-trainer:<app folder>:<version>`; activate deletes only this folder's older caches (and, in `/demo/`, the old game's `sft-v7-atomic-workbench`). The old `demo/sw.js` that deleted every other cache is gone with the old demo. If another app's worker empties Cache Storage, the next online visit re-fills it. Saved progress is one localStorage key per folder. Residual: the frozen `/preview-slice1/sw.js` still deletes every other cache on its first activate (one-line fix there, not made).
- **Demo replaced** by the Slice 2 build (Will: "Hark can replace old demo anytime"). `demo/shopMath.test.mjs` retired with the old game it tested; CI step removed.
- **Docs:** DEFAULTS.md (Slice 2 overrides line), LOCKS.md (`scored` flag and manufacturing gate clarified), COVERAGE.md (Ch1 page range UNVERIFIED).

## 6. Look slice + Home 01 (2026-12-27)
- **Rebased on `main` (bbef99b).** Conflicts resolved: deleted `src/components/OrientScreen.tsx` stays deleted (the new UI does not use it); `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/README.md` now lists uploaded pictures 01–07 and 09–11, and marks 08 (Classroom Cell) missing. `preview-slice1/` is untouched from main.
- **All math doors share one cockpit shell** (`MathCockpitShell`): Decimals to Fractions, Adding Decimals (VERIFIED · scored) and Adding Fractions (UNVERIFIED · unscored generic practice). The shell shows the door status and the Lead Fitter, the handwritten stacked paper, the checklist, the collapsible basic calculator, the Blueprint drawer (Close returns to the exact previous tab and step) and Back / Skip / Check / Forward.
- **Adding Decimals (04 proof):** handwritten stacked paper, spotlight on the zero-fill box, blank answer boxes, checklist, Lead Fitter, Back / Skip / Check / Forward on one 390×844 screen. Extra chips and the old PROBLEM side label are removed.
- **Home 01 map console:** app starts at Home. Dark console with Current Target, Last Freeze, Resume Chalkboard, own-words Search, Core Arithmetic & Conversions, Applied Book & Blueprint Math, Job door shells, Test & Quick Labs and saved data (Export / Import / Reset). `?door=dec-add` still deep-links Adding Decimals for proof.
- **Honest labels:** every job door opens in the same shell and says SHELL + UNVERIFIED with sample-only steps. Safety / PPE and Tools / Torch say WAITS ON THE BOOK. Placeholder math doors open in the shell and say WAITS ON THE BOOK, not built, not scored. No placeholder is called built.
- **Preview = merge artifact:** `preview-slice2/`, `demo/` and the public preview site are the same `npm run build` output from the PR head. Merging the PR publishes `/preview-slice2/` and replaces `/demo/` with this exact build.
- **Still missing:** Tools / Torch real content; Installation fit / weld detail; Boat Scale and Classroom Cell real dimensions (sample shells only); Classroom Cell picture 08; all placeholder math doors wait on the book; real Test format; Adding Fractions book method; all job door EB procedure.
