# Cockpit v4 phone proof (2026-12-27, unmerged)

Proof index (browsable after merge on GitHub Pages): https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/
All 28 doors: https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/proof/doors/

Source commit before this rebuild: `deca1063dd89e865655566a16d3daa3ac267d318`. `demo/`, `preview-slice2/` and `dist/` are the same `npm run build` output (SHA-256 below).

## SHA-256 — demo/ = preview-slice2/ = dist/

| File | SHA-256 |
|---|---|
| `assets/index-CL75ZI9I.css` | `4ddc6d39221342867f8636e70a4fb53bf1d483558a4d2b9ee7321e5b3218e7bb` |
| `assets/index-D8ChVUJi.js` | `ab5118a665d8ae3ecc5114821d10f332fb113867284cf12ee2c024c25016753c` |
| `icons/apple-touch-icon.png` | `0c9425c83290c3746a9cf6b39330e558042101c4c688ae17f3ee0212859f6422` |
| `icons/icon-192.png` | `21ba08e435a8032c31fc6039f0a5a73d23cb32649a6b1fb50b030e002d217df5` |
| `icons/icon-512.png` | `394ec02df050d60df634511ccb5479fd64c328598895e9a7df5aa6fea1c3c424` |
| `icons/icon-maskable-512.png` | `94249a6b9024579e86b9065c5e937d0405de3a77e2ee74732d7f78e43a0b9ccb` |
| `index.html` | `e647f41d2691d8756a89b3f06ce4acbe6e300124cd30abdcff7ced72ec8bd22c` |
| `manifest.webmanifest` | `1c1ca5548babb652df62ffbd3419a9eda66a235b4d11bd213ab70dff03525fc4` |
| `sw.js` | `b970757ed471f914467242010d6f272b11ab54d2e385cd472e2167608f1786cf` |

## Observed phone proof (390×844, this run)

- Checks failed in this run: 0.
- Home: 28 door rows, no horizontal scroll, 0 visible buttons under 44 px; search “borrow 12” first result `feet-inches`.
- Adding Decimals 04: handwritten paper (SF Hand loaded), blank answer boxes before Check, spotlight, tabs Teach/Cheat/Calculator/Blueprint, nav Back/Skip/Check/Forward visible in one 390×844 screen.
- Blueprint drawer: EPL, JSI, Manufacturing and Installation SAMPLE tables + chain + flags on all 28 doors; Close returns to the previous tab and exact step (28 / 28 passed deep link + refresh + flip/close).
- Calculator collapsed by default; expanded keys are exactly `7 8 9 ÷ 4 5 6 × 1 2 3 − 0 . ⌫ + C =`.
- Math jump from Manufacturing step 2: `/?door=dec-to-frac&stage=guided&step=1&jump=1` (keeps `jump=1`); refresh and Resume stay in the jump; finishing returns to Manufacturing step 2 with “Your math answer: 3/8. Now write it here.”.
- Job Resume keeps the stage and step: `RESUME CHALKBOARD Blueprint · Watch Twin · Step 2 of 6 ▶` → stage `twin`, step `find-mark` (and Solo Blank stays Solo Blank).
- Installation opens only after the Manufacturing checklist (gate seed); fit/weld tolerances stay UNVERIFIED.
- Offline reload at `?door=dec-add&stage=guided&step=3`: build `cockpit-v4-2026-12-27`, step `carry-0`, handwritten font loaded, console errors: 0.
- Local checks run before screenshots: `npm run typecheck`, `npm test` (46 / 46), `npm run build` — all exit 0. CI on the exact head is recorded on PR #10.

## All 28 doors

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
| safety | Safety / PPE | Book-traced checklist · UNVERIFIED | pass | pass | pass |
| tools | Tools / Torch | Book-traced checklist · UNVERIFIED | pass | pass | pass |
| test | Test Readiness | Open-book · GAP unknown · no pass score | pass | pass | pass |

## Still missing / UNVERIFIED (never invented)

- EB job procedures, tolerances, spacing and page ranges.
- BAJ / datum meaning, format and placement; six-marking EB detail; arrow place and direction.
- RFR 77 vs RFR 65; J0039 J/E vs K/F; bevel 6-3; C1V.2 root/angle.
- PPE Matrix printed-book verification; Safety / Torch book-trace confirmation by instructor / Will.
- Real GAP test format, syllabus, date and grading; no pass score.
- Adding Fractions book method.
- Classroom Cell picture 08; real Boat Scale / Classroom Cell dimensions and spacing.
- The 16 placeholder math doors listed on Home.

No merge until Will judges the exact artifact on his phone.
