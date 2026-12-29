# Cockpit v4 phone proof (2026-12-28, unmerged)

Proof index (browsable after merge on GitHub Pages): https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/
All 26 doors: https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/doors/

Source: `fix/hark2-main` merged with `main` (including the Math topics screen) and rebuilt 2026-12-29. `demo/`, `preview-slice2/` and `dist/` are the same `npm run build` output (SHA-256 below).

## SHA-256 — demo/ = preview-slice2/ = dist/

| File | SHA-256 |
|---|---|
| `assets/index-Bbxgt2UI.css` | `e6861399853ca25dbfa0ce1ced9e24097b117e712d2576f3a6d67f10f7537995` |
| `assets/index-CA9a2_cb.js` | `ab173c30261508daeaa7711e5fefb27b5bcd67d489a5bac933c6a89b7f2f399f` |
| `icons/apple-touch-icon.png` | `0c9425c83290c3746a9cf6b39330e558042101c4c688ae17f3ee0212859f6422` |
| `icons/icon-192.png` | `21ba08e435a8032c31fc6039f0a5a73d23cb32649a6b1fb50b030e002d217df5` |
| `icons/icon-512.png` | `394ec02df050d60df634511ccb5479fd64c328598895e9a7df5aa6fea1c3c424` |
| `icons/icon-maskable-512.png` | `94249a6b9024579e86b9065c5e937d0405de3a77e2ee74732d7f78e43a0b9ccb` |
| `index.html` | `77e427c1e4a9f0555405e8df461ced929552d3701dd4181b8e06f5f7e1f9901e` |
| `manifest.webmanifest` | `1c1ca5548babb652df62ffbd3419a9eda66a235b4d11bd213ab70dff03525fc4` |
| `src/assets/fonts/caveat-latin.woff2` | `891951df5e8b5b0f0bc760d31375405e795c666b5add70437de12d4a6482b33f` |
| `sw.js` | `4733a2db0ba306342a3ac88474ca1700a8fc7dda55c7839aba00294465d03002` |

## Observed phone proof (390×844, this run)

- Checks failed in this run: 0.
- Home: 26 door rows, no horizontal scroll, 0 visible buttons under 44 px; search “borrow 12” first result `feet-inches`.
- Adding Decimals 04: handwritten paper (SF Hand loaded), blank answer boxes before Check, spotlight, tabs Teach/Cheat/Calculator/Blueprint, nav Back/Skip/Check/Forward visible in one 390×844 screen.
- Blueprint drawer: EPL, JSI, Manufacturing and Installation SAMPLE tables + chain + flags on all 26 doors; Close returns to the previous tab and exact step (26 / 26 passed deep link + refresh + flip/close).
- Calculator collapsed by default; expanded keys are exactly `7 8 9 ÷ 4 5 6 × 1 2 3 − 0 . ⌫ + C =`.
- Math jump from Manufacturing step 2: `/?door=dec-to-frac&stage=guided&step=1&jump=1` (keeps `jump=1`); refresh and Resume stay in the jump; finishing returns to Manufacturing step 2 with “Your math answer: 3/8. Now write it here.”.
- Job Resume keeps the stage and step: `RESUME CHALKBOARD Blueprint · Watch Twin · Step 2 of 6 ▶` → stage `twin`, step `find-mark` (and Solo Blank stays Solo Blank).
- Installation opens only after the Manufacturing checklist (gate seed); fit/weld tolerances stay UNVERIFIED.
- Offline reload at `?door=dec-add&stage=guided&step=3`: build `cockpit-v4-2026-12-28-3`, step `carry-0`, handwritten font loaded, console errors: 0.
- 05 proof captures both Solo Blank and Time-Freeze (first miss: broken step, method, different-numbers example, Retry).
- Test Readiness: Cheat → Blueprint tab → flip JSI → Close returns to Cheat (exact previous tab).
- Job math jump after a second miss + Fresh rep: the fresh rep gates back to the job numbers before returning; the job step shows the original job answer only after the job numbers are solved.
- Cache upgrade with an owned old cache present: page loads the requested dec-add guided step (no deadlock); old own-scope cache deleted; `sf-paper-shell-v4`, other-folder `sf-trainer` and other-scope `sf-cockpit-v2` caches preserved.
- Content hold: Safety / PPE and Tools / Torch doors are withheld from the public demo; their deep links open no lesson and show no held wording.
- Local checks run before screenshots: `npm run typecheck`, `npm test` (passed), `npm run build` — all exit 0. CI on the exact head is recorded on the pull request.

## All 26 doors

| Door | Title | Status shown | Deep link + refresh | No h-scroll | Blueprint Close returns |
|---|---|---|---|---|---|
| dec-to-frac | Decimals to Fractions | VERIFIED · scored | pass | pass | pass |
| frac-to-dec | Fractions to Decimals | WAITS ON THE BOOK · not built | pass | pass | pass |
| frac-add | Adding Fractions | Playable · UNVERIFIED (generic practice) | pass | pass | pass |
| frac-sub | Subtracting Fractions | WAITS ON THE BOOK · not built | pass | pass | pass |
| frac-mult | Multiplying Fractions | WAITS ON THE BOOK · not built | pass | pass | pass |
| frac-div | Dividing Fractions | WAITS ON THE BOOK · not built | pass | pass | pass |
| dec-add | Adding Decimals | VERIFIED · scored | pass | pass | pass |
| dec-sub | Subtracting Decimals | WAITS ON THE BOOK · not built | pass | pass | pass |
| dec-mult | Multiplying Decimals | WAITS ON THE BOOK · not built | pass | pass | pass |
| dec-div | Dividing Decimals | WAITS ON THE BOOK · not built | pass | pass | pass |
| inches-32nds | Inches / Tape / 32nds | WAITS ON THE BOOK · not built | pass | pass | pass |
| feet-inches | Feet and Inches | WAITS ON THE BOOK · not built | pass | pass | pass |
| tenths | Tenths of an Inch | WAITS ON THE BOOK · not built | pass | pass | pass |
| ruler | Engineering Ruler | WAITS ON THE BOOK · not built | pass | pass | pass |
| welds | Welds & Backing Straps | WAITS ON THE BOOK · not built | pass | pass | pass |
| preheat | Preheat & Heat Input | WAITS ON THE BOOK · not built | pass | pass | pass |
| frames | Frame Lines & Offsets | WAITS ON THE BOOK · not built | pass | pass | pass |
| geometry | Layout Geometry | WAITS ON THE BOOK · not built | pass | pass | pass |
| chains | Blueprint Math & Chains | WAITS ON THE BOOK · not built | pass | pass | pass |
| blueprint | Blueprint | Shell · UNVERIFIED (SAMPLE package) | pass | pass | pass |
| manufacturing | Manufacturing | Book-traced checklist · UNVERIFIED | pass | pass | pass |
| installation | Installation | Book-traced checklist · UNVERIFIED (after gate) | pass | pass | pass |
| spots-dots | Spots and Dots | Sample shell · UNVERIFIED | pass | pass | pass |
| boat | Boat Scale | Shell · UNVERIFIED · 2D schematic | pass | pass | pass |
| classroom | Classroom Cell | Shell · UNVERIFIED · picture 08 missing | pass | pass | pass |
| test | Test Readiness | Open-book · GAP unknown · no pass score | pass | pass | pass |

## Still missing / UNVERIFIED (never invented)

- EB job procedures, tolerances, spacing and page ranges.
- BAJ / datum meaning, format and placement; six-marking EB detail; arrow place and direction.
- RFR 77 vs RFR 65; J0039 J/E vs K/F; bevel 6-3; C1V.2 root/angle.
- Safety / PPE and Tools / Torch lessons are withheld from the public demo pending public-release review.
- Real GAP test format, syllabus, date and grading; no pass score.
- Adding Fractions book method.
- Classroom Cell picture 08; real Boat Scale / Classroom Cell dimensions and spacing.
- The 16 placeholder math doors listed on Home.

## Look fidelity — reference vs current shell (honest limits)

- **07 Manufacturing:** reference is a 3D bench with perspective, floating callouts and a vertical checklist overlay; current is a flat 2D bench schematic in the shared cockpit shell with a checklist tab. Same station/step concept, not a 3D render.
- **09 Spots & Dots:** reference is a 3D compartment with lit panel, callouts, bottom freeze banner and tool dock; current is a flat 2D plate schematic with a choice card and checklist tab. No 3D, lighting, tool dock or bottom 5-tab nav.
- **11 Test Readiness:** reference is a dashboard with resume bar, scoring breakdown, weak-step review and calculator/one-page buttons; current is the shared cockpit shell with search, mixed-drill start, GAP-unknown warning and a tabbed breakdown. No weak-step review, score history or bottom 5-tab nav.
- **05 Solo + Time-Freeze:** both states are now captured; reference shows the Time-Freeze state over Solo paper. Current proof has separate Solo and Time-Freeze screenshots.
- **08 Classroom Cell:** reference picture is absent from the folder; current is a 2D schematic shell with no invented dimensions.

No merge until Will judges the exact artifact on his phone.
