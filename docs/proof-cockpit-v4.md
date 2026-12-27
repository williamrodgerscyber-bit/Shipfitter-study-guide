# Cockpit v4 phone proof (2026-12-27, unmerged)

Preview (same build as `demo/` and `preview-slice2/`): https://shipfitter-look-proof-2azqc8-preview.freebuff.site

## SHA-256 re-proof (live preview == `demo/` == `preview-slice2/`)

| File | SHA-256 |
|---|---|
| `index.html` | `458439f703581205e48b20335aac4af570c44f37c90565dbf365cc4e1925cdc2` |
| `sw.js` | `b970757ed471f914467242010d6f272b11ab54d2e385cd472e2167608f1786cf` |
| `manifest.webmanifest` | `1c1ca5548babb652df62ffbd3419a9eda66a235b4d11bd213ab70dff03525fc4` |
| `assets/index-B_4yjIku.css` | `0e56b7c0840e3d9ff1f94dab03cc40a3237dfcb4040f16a13025ea219f9b07a6` |
| `assets/index-H0YTlsck.js` | `88ae13537aac867436be486100281b5ca693090bac6a0b0d87ee50657c4309dc` |

## Observed phone proof (390x844, public preview)

- Home 01 console: no horizontal scroll, all visible buttons at least 44 px, OPEN label on the right of each compact row.
- All 28 door links: deep link + refresh kept exact door/stage/step and had no horizontal scroll; screenshots in `/proof/doors/`.
- Blueprint drawer: EPL, JSI, Manufacturing and Installation SAMPLE tables + chain + flagged conflicts; Close returned exact previous tab and step on dec-add, frac-add, dec-to-frac, blueprint, manufacturing, safety, tools, classroom, boat, spots-dots, installation (after gate seed) and Test.
- URL flow: Home door click -> `?door=frac-add&stage=twin&step=1`; Solo tab -> `?door=frac-add&stage=solo&step=1`; Back -> `/`.
- Offline: after online load, set offline and reload `?door=dec-add&stage=guided&step=3`: new `cockpit-v4` UI, exact step `add-0`, `SF Hand` font loaded, no horizontal scroll.
- Stale cache: old v3 page + planted `sf-paper-shell-v4`, `sft-v7-atomic-workbench`, `sf-trainer:/:v2` upgraded in one reload (2 navigations), showed `cockpit-v4`, and left only `sf-trainer:/:v4-cockpit-2026-12-27-2`.
- Local: `npm run typecheck` exit 0; `npm test` 46/46 passed; `npm run build` exit 0; CI on exact head recorded on PR #10.

## Still missing / UNVERIFIED (never invented)

- EB job procedures, tolerances, spacing and page ranges.
- BAJ / datum meaning, format and placement; six-marking EB detail; arrow place and direction.
- RFR 77 vs RFR 65; J0039 J/E vs K/F; bevel 6-3; C1V.2 root/angle.
- PPE Matrix printed-book verification.
- Real GAP test format, syllabus, date and grading; no pass score.
- Adding Fractions book method.
- Classroom Cell picture 08; real Boat Scale / Classroom Cell dimensions and spacing.
- 16 placeholder math doors listed on Home.

No merge until Will judges the exact artifact on his phone.
