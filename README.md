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
- **Engine:** `src/engine/mathDoors.ts` builds random problems for the proved doors (Decimals to Fractions and Adding Decimals — VERIFIED, scored; Adding Fractions — UNVERIFIED generic practice). `src/engine/freeze.ts` writes Time-Freeze text: first miss = method + different-numbers example, never this box's value; second miss on the same box = value revealed, then a fresh random rep. `src/engine/jobDoors.ts` builds the job-door shells (sample scenes, placeholder steps). Safety / PPE and Tools / Torch doors are withheld from the public demo pending public-release review.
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
- [`proof/`](proof/) – phone proof at 390×844 (proof index `proof/index.html`, all 26 doors `proof/doors/index.html`, checks in `proof/evidence.json`). After merge browsable at `https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/`. Unmerged proof — not book truth.
- `scripts/make-proof.mjs` – serves `demo/`, checks deep links, refresh, Resume, math jump, Blueprint flip/close and offline, and regenerates `proof/` + `docs/proof-cockpit-v4.md`.
- `src/engine/` – registry, generators, calculator, storage, validation (+ `engine.test.ts`)
- `src/components/` – `MathCockpit`, `JobCockpit`, `Paper`, `Calculator`, `Scenes`, `CockpitParts`, `HomeScreen`, `TestScreen`
- `docs/slice2-audit.md` – Slice 2 audit against the cockpit brief
- `docs/proof-cockpit-v4.md` – fingerprinted phone proof: build hashes, observed checks, all 26 doors, still-missing list

## One source truth (P03)

- The app source truth is `src/` on `main` in this repo. Make changes on a task branch, then merge to `main` with a merge commit once every required check is green and the work is play-verified (Will's authority 2026-12-30 and 2027-01-02, see AGENTS.md; Will judges only the finished demo).
- `demo/` and `preview-slice2/` are matching build outputs. `npm run build` writes `dist/`; copy `dist/` to both. Never edit them by hand.
- `preview-slice1/` is frozen history. `proof/` and `docs/proof-cockpit-v4.md` are generated evidence. `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/` is layout reference only.
- AI Studio is retired as a source. No AI Studio project is in this repo. The app has no AI, no API key and no network call.
- The private repo1 `shipfitting-study-system` is the book/blueprint source only. It is not the app source.
- Full baseline audit: [`docs/agent/BASELINE-AUDIT-P03.md`](docs/agent/BASELINE-AUDIT-P03.md).
