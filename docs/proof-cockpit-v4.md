# P14 demo phone proof (2026-12-30, unmerged)

Proof index (browsable after merge on GitHub Pages): https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/
All registry doors: https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/doors/

Source commit built: `2eb1ca7107dd4a6f285b9e24f1b2d6d446fc7a37`. `demo/`, `preview-slice2/` and `dist/` are the same `npm run build` output (SHA-256 below).

## SHA-256 — demo/ = preview-slice2/ = dist/

| File | SHA-256 |
|---|---|
| `THIRD-PARTY-NOTICES.txt` | `2b5d90b6574eba33373a3155cc94857e5064ec02676398bfd96a66cd74dc4647` |
| `assets/index-CFTqAMb_.css` | `7cf7e6d72ed19aad98f4c49fe5e0a29c8fcac0967b1eba2f39d98e9da9bef135` |
| `assets/index-Ul8t2q1Z.js` | `957af4be1958765a7fdef29c75a42614937f786b88001ae37f43efe956a1cf51` |
| `assets/three.module-s28zI2MQ.js` | `392c9e7f8ef63080f5452f7b7a483fb9acb7f9caf727d16d1ae7867bf9dab5a6` |
| `icons/apple-touch-icon.png` | `0c9425c83290c3746a9cf6b39330e558042101c4c688ae17f3ee0212859f6422` |
| `icons/icon-192.png` | `21ba08e435a8032c31fc6039f0a5a73d23cb32649a6b1fb50b030e002d217df5` |
| `icons/icon-512.png` | `394ec02df050d60df634511ccb5479fd64c328598895e9a7df5aa6fea1c3c424` |
| `icons/icon-maskable-512.png` | `94249a6b9024579e86b9065c5e937d0405de3a77e2ee74732d7f78e43a0b9ccb` |
| `index.html` | `24ffc463865dc74d22c301e073c949d20f0070508be6b02c40030c340457a9e6` |
| `manifest.webmanifest` | `1c1ca5548babb652df62ffbd3419a9eda66a235b4d11bd213ab70dff03525fc4` |
| `src/assets/fonts/caveat-latin.woff2` | `891951df5e8b5b0f0bc760d31375405e795c666b5add70437de12d4a6482b33f` |
| `sw.js` | `c808176a8c1d31a3899e8868fc2fe05a96e9a5aceaf8668e3be7bcae79c727f8` |

## Observed phone proof (390×844, this run)

- Checks failed in this run: 0.
- Home: 17 track cards, built-lesson count present, no horizontal scroll, 0 visible buttons under 44 px; search “Adding Decimals” result `search-result-door-dec-add`.
- Adding Decimals 04: handwritten paper (SF Hand loaded), blank answer boxes before Check, spotlight, tabs Teach/Cheat/Calculator, separate Blueprint drawer, nav Back/Skip/Check/Forward visible in one 390×844 screen.
- Blueprint drawer: EPL, JSI, Manufacturing and Installation SAMPLE tables + chain + flags; Close returns to the previous tab and exact step on representative Blueprint and Test Readiness flows.
- Calculator collapsed by default; expanded keys are exactly `7 8 9 ÷ 4 5 6 × 1 2 3 − 0 . ⌫ + C =`.
- Math jump from Manufacturing step 2: `/?door=dec-to-frac&stage=guided&step=1&jump=1` (keeps `jump=1`); refresh and Resume stay in the jump; finishing returns to Manufacturing step 2 with “Your math answer: 3/8. Now write it here.”.
- Job Resume keeps the stage and step: `Continue lesson` → stage `twin`, step `find-mark` (and Solo Blank stays Solo Blank).
- Installation opens only after the Manufacturing checklist (gate seed); fit/weld tolerances stay UNVERIFIED.
- Offline reload at `?door=dec-add&stage=guided&step=3`: build `app-shell-p14-2026-12-30-1`, step `carry-0`, handwritten font loaded, console errors: 0.
- 05 proof captures both Solo Blank and Time-Freeze (first miss: broken step, method, different-numbers example, Retry).
- Test Readiness: Cheat → Blueprint tab → flip JSI → Close returns to Cheat (exact previous tab).
- Job math jump after a second miss + Fresh rep: the fresh rep gates back to the job numbers before returning; the job step shows the original job answer only after the job numbers are solved.
- Cache upgrade with an owned old cache present: page loads the requested dec-add guided step (no deadlock); old own-scope cache deleted; `sf-paper-shell-v4`, other-folder `sf-trainer` and other-scope `sf-cockpit-v2` caches preserved.
- Content hold: Safety / PPE and Tools / Torch doors are withheld from the public demo; their deep links open no lesson and show no held wording.
- Local checks run before screenshots: `npm run typecheck`, `npm test` (passed), `npm run build:demo`, `npm run proof` — all exit 0. CI on the exact head is recorded on the pull request.

## All registry doors

| Door | Title | Status shown | Deep link | Refresh | No h-scroll |
|---|---|---|---|---|---|
| dec-to-frac | Decimals to Fractions | VERIFIED · scored | pass | pass | pass |
| frac-to-dec | Fractions to Decimals | VERIFIED · scored | pass | pass | pass |
| frac-add | Adding Fractions | UNVERIFIED · generic practice only | pass | pass | pass |
| dec-add | Adding Decimals | VERIFIED · scored | pass | pass | pass |
| add-ft-in | Adding Feet and Inches | VERIFIED · scored | pass | pass | pass |
| sub-ft-in | Subtracting Feet and Inches | VERIFIED · scored | pass | pass | pass |
| fab-location | Frame · Axis · Buttock (FAB) | VERIFIED · scored | pass | pass | pass |
| blueprint | Blueprint | UNVERIFIED · sample package | pass | pass | pass |
| j0039-test | J0039 reference conflict | UNVERIFIED · sample only | pass | pass | pass |
| manufacturing | Manufacturing | UNVERIFIED · book-traced checklist | pass | pass | pass |
| installation | Installation | UNVERIFIED · sample checklist | pass | pass | pass |
| spots-dots | Spots and Dots | UNVERIFIED · sample shell | pass | pass | pass |
| boat | Boat Scale | UNVERIFIED · 2D schematic | pass | pass | pass |
| classroom | Classroom Cell | UNVERIFIED · picture 08 missing | pass | pass | pass |
| test | Test Readiness | Open-book · GAP unknown · no pass score | pass | pass | pass |

## Still missing / UNVERIFIED (never invented)

- EB job procedures, tolerances, spacing and page ranges.
- BAJ / datum meaning, format and placement; six-marking EB detail; arrow place and direction.
- RFR 77 vs RFR 65; J0039 J/E vs K/F; bevel 6-3; C1V.2 root/angle.
- Safety / PPE and Tools / Torch lessons are withheld from the public demo pending public-release review.
- Real GAP test format, syllabus, date and grading; no pass score.
- Adding Fractions book method.
- Classroom Cell picture 08; real Boat Scale / Classroom Cell dimensions and spacing.
- Additional math topics remain placeholders until source evidence is available listed on Home.

## Look fidelity — reference vs current shell (honest limits)

- **07 Manufacturing:** reference is a 3D bench with perspective, floating callouts and a vertical checklist overlay; current is a flat 2D bench schematic in the shared cockpit shell with a checklist tab. Same station/step concept, not a 3D render.
- **09 Spots & Dots:** reference is a 3D compartment with lit panel, callouts, bottom freeze banner and tool dock; current is a flat 2D plate schematic with a choice card and checklist tab. No 3D, lighting, tool dock or bottom 5-tab nav.
- **11 Test Readiness:** reference is a dashboard with resume bar, scoring breakdown, weak-step review and calculator/one-page buttons; current is the shared cockpit shell with search, mixed-drill start, GAP-unknown warning and a tabbed breakdown. No weak-step review, score history or bottom 5-tab nav.
- **05 Solo + Time-Freeze:** both states are now captured; reference shows the Time-Freeze state over Solo paper. Current proof has separate Solo and Time-Freeze screenshots.
- **08 Classroom Cell:** reference picture is absent from the folder; current is a 2D schematic shell with no invented dimensions.

No merge until Will judges the exact artifact on his phone.
