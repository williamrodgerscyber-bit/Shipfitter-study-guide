# Shipfitter Trainer: Atomic Workbench (public demo)

A free, offline practice workbench for generic shipfitter shop math. It teaches one atomic step at a time — what to **THINK**, what to **WRITE**, and what to **DO** — next to a visual and a shop calculator.

**Open:** https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/demo/ — then use your browser's *Add to Home Screen* / *Install app*. After the first load it works offline.

## The workbench (3 columns, stacks on phones)

| Left: visual reference | Center: atomic step tutor | Right: shop calculator |
|---|---|---|
| SVG tape measure (1/16 and 1/32 ticks, foot strip) and a frame-line plan view (datum, target, FWD/AFT). The active step's spot is spotlighted, and in the DO phase you tap it. | Step X of Y. Each step has a **THINK** card (the rule and the trap), a **WRITE** card (formula, *By hand — do this*, *Why? (the 5 whys)*, *How (the pencil marks)*, and the regular-calculator key presses for the same step), and a **DO** card. | Keypad with ft `'`, in `"`, `space`, fractions `/2 /4 /8 /16 /32`, `+ − × ÷ ( )` and `=`. Ft-In / In / Decimal view. A memory tape of results: tap one to put it back in. Type too, e.g. `14' 6 3/8" + 2 1/4"`. |

## Topics (random numbers every time)

- **Add / subtract** feet-inches-fractions (borrow and carry taught)
- **Convert** feet-inches → inches, and inches → feet-inches
- **Read a tape** at a mark (whole inch, count 1/32 ticks, reduce)
- **Frame span**: frame lines → spaces (n − 1) → spaces × spacing → add an offset → FWD (+) / AFT (−) from a datum

The app never uses a fixed answer key: each problem is generated with fresh numbers, and your own calculation is checked with exact math.

## How checking works

- `shopMath.js` stores every length as an exact whole number of 32nds of an inch (1" = 32, 1' = 384): `parseTo32nds`, `formatFrom32nds`, `evaluateShopExpression`, `diagnoseMistake`.
- When an answer does not match, `diagnoseMistake` names the common trap when it can see it — frame lines vs spaces (n vs n − 1), 1/16 vs 1/32 tick misread, × 10 vs × 12 feet-to-inches slip, FWD vs AFT direction — and a **One-step hint** is there if you want it (closed until you tap it). After two tries, the pencil work can be opened.
- No XP, scores, streaks, levels or pass/fail. Hints stay closed until you ask.

## Not in this demo

- **The AI tutor is deferred.** The handoff's "Ask the Master Shipfitter" Gemini chat and AI-generated steps would need an API key, which cannot ship in a public static page. All feedback here is deterministic code. No network calls, no accounts, nothing leaves your phone.

## Files

- `index.html` — the workbench shell and styles (no build step)
- `app.js` — the workbench UI module (step tutor, visuals, calculator)
- `shopMath.js` — exact 32nds math and trap diagnosis (ES module)
- `problems.js` — random problem generators and the step text
- `shopMath.test.mjs` — tests: `node --test demo/shopMath.test.mjs` (no dependencies)
- `manifest.webmanifest`, `sw.js` (offline cache), icons

Practice numbers are random. Your instructor and the blueprint override this app.
