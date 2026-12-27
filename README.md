# Shipfitter demo+Study Guide

## ▶ Play the Shipfitter Trainer

**https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/demo/**

The by-hand Shipfitter Trainer cockpit (Slice 2): pick a skill, watch a worked twin, fill the paper step by step, check each step exactly. Practice numbers are random; worked Twin and sample scenes use fixed sample numbers.

### Put it on your phone
- **iPhone (Safari):** open the link, tap **Share**, then **Add to Home Screen**.
- **Android (Chrome):** open the link, tap **⋮**, then **Add to Home screen** / **Install app**.

After the first load it works offline. Progress is saved on your device only. No accounts, no tracking.

`demo/` is the static build of the app in `src/` (it replaced the old app.js / problems.js / shopMath.js phone game).

## Trainer app (React, in `src/`) — Slice 2 cockpit

The app in `src/` is the by-hand interactive learning cockpit. One engine and one registry drive every door. All checking is deterministic code (integer / exact-rational math). There is no AI, no API key, and no network call.

- **Registry:** `src/engine/registry.ts` lists every door (math and job) with its steps, aliases, status, twin, calculator sequence, scene, and gate. `src/engine/validate.ts` checks every required field; UNVERIFIED doors are always unscored.
- **Engine:** `src/engine/mathDoors.ts` builds random problems for the proved doors (Decimals to Fractions and Adding Decimals — VERIFIED, scored; Adding Fractions — UNVERIFIED generic practice). `src/engine/freeze.ts` writes Time-Freeze text: first miss = method + different-numbers example, never this box's value; second miss on the same box = value revealed, then a fresh random rep. `src/engine/jobDoors.ts` builds the job-door shells (sample scenes, placeholder steps). PPE Matrix safety shoes and exact Torch regulator PSI settings are flagged UNVERIFIED acknowledgements, not answer drills or scored questions.
- **Screens:** `MathCockpit` (Watch Twin → Guided → Solo → Time-Freeze → new numbers), `JobCockpit` (scene steps, math jump-and-return, Blueprint drawer, manufacturing-before-installation gate), `HomeScreen`, `TestScreen` (mixed reps + one-page sheet).
- **Calculator:** basic keys only (0–9 . + − × ÷ C ⌫ =), left-to-right like a desk calculator (`src/engine/basicCalc.ts`).
- **Saved data:** localStorage schema v2 (`src/engine/storage.ts`), one key per app folder, migrates Slice 1 data, with Export / Import / Reset on Home.
- **Offline:** `public/sw.js` caches under `sf-trainer:<app folder>:<version>`. Activation deletes only caches owned by that exact folder (`sf-trainer:<folder>:*`, exact-scope `sf-cockpit-v2:<scope>`, and `/demo/`'s old `sft-v7-atomic-workbench`). It never deletes another folder's caches or the shared legacy `sf-paper-shell-v4`; `preview-slice1/sw.js` now cleans only its own scoped cache too. Update reload is scheduled after activation resolves, so an old cache cannot deadlock the page.

### Run and check
```bash
npm ci
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm test           # vitest: engine, calculator, freeze, registry validation, storage
npm run build      # vite build -> dist/ (copy to demo/ and preview-slice2/)
npm run proof      # regenerate proof/ + docs/proof-cockpit-v4.md from demo/
```

`npm ci` installs Playwright as a dev dependency. `npm run proof` uses Playwright Chromium or falls back to a local system Chromium; if neither browser is present, run `npx playwright install chromium` once. The proof script exits non-zero if any check fails.

### Files
- [`demo/`](demo/) – the published build of the trainer app (same build as `preview-slice2/`).
- [`preview-slice1/`](preview-slice1/), [`preview-slice2/`](preview-slice2/) – static preview builds for Will's phone check.
- [`proof/`](proof/) – phone proof at 390×844 (proof index `proof/index.html`, all 28 doors `proof/doors/index.html`, checks in `proof/evidence.json`). After merge browsable at `https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/`. Unmerged proof — not book truth.
- `scripts/make-proof.mjs` – serves `demo/`, checks deep links, refresh, Resume, math jump, Blueprint flip/close (including the Test tab path), offline reload, cache-upgrade scope, PPE/Torch no-drill state, and regenerates `proof/` + `docs/proof-cockpit-v4.md`.
- `src/engine/` – registry, generators, calculator, storage, validation (+ `engine.test.ts`)
- `src/components/` – `MathCockpit`, `JobCockpit`, `Paper`, `Calculator`, `Scenes`, `CockpitParts`, `HomeScreen`, `TestScreen`
- `docs/slice2-audit.md` – Slice 2 audit against the cockpit brief
- `docs/proof-cockpit-v4.md` – fingerprinted phone proof: build hashes, observed checks, all 28 doors, still-missing list


## Content truth and look fidelity (honest limits)

- **PPE Matrix / Torch settings.** The PPE Matrix safety shoes row and exact oxygen/fuel regulator PSI settings are UNVERIFIED. Both steps are now flagged acknowledgements with no multiple-choice answer, no answer key and no score. Printed book / instructor values override this study reference. Never work authorization.
- **Look pictures are reference only.** 01, 04, 06 and 05 direction match closely; 05 proof now includes both Solo Blank and Time-Freeze. 08 is absent from the reference folder and is not invented.
- **07 Manufacturing (shell limit).** The reference is a 3D bench with perspective, floating callouts and a vertical checklist overlay. This build is a flat 2D bench schematic inside the shared cockpit shell with a checklist tab. Same station and step concept, not a 3D render.
- **09 Spots & Dots (shell limit).** The reference is a 3D compartment with lit panel, callouts, bottom freeze banner and tool dock. This build is a flat 2D plate schematic with a choice card and checklist tab. No 3D, lighting, tool dock or bottom 5-tab nav.
- **10 Safety / PPE (shell limit).** The reference is a full-height compartment-door landing with search, resume bar, warning banner, five icon cards and bottom nav. This build is the shared cockpit shell with a 2D safety checklist scene and checklist tab. No door photo/3D and no bottom 5-tab nav.
- **11 Test Readiness (shell limit).** The reference is a dashboard with resume bar, scoring breakdown, weak-step review and calculator/one-page buttons. This build is the shared cockpit shell with search, mixed-drill start, GAP-unknown warning and a tabbed breakdown. No weak-step review, score history or bottom 5-tab nav.
