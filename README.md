# Shipfitter demo+Study Guide

## ▶ Play the Shipfitter Trainer

**https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/demo/**

A free phone game for practicing shipfitter shop math and layout. All numbers are made up for practice.

### Put it on your phone
- **iPhone (Safari):** open the link, tap **Share**, then **Add to Home Screen**.
- **Android (Chrome):** open the link, tap **⋮**, then **Add to Home screen** / **Install app**.

After the first load it works offline.

### What's inside
| World | Topic |
|---|---|
| 1 | Shop Math: decimals ↔ fractions, tape reading, feet & inches, tolerance |
| 2 | Where Is It? FWD/AFT, port/starboard, frame lines (tap simulator) |
| 3 | Welds & Straps |
| 4 | Heat |
| 5 | Frames & Charts |
| 6 | Layout Geometry |
| 7 | Blueprint & Spot Layout |
| 8 | Final Exam |

Pass a level with 8 of 10 to unlock the next. Stars, XP and streaks are saved on your device only. No accounts, no tracking.

## Workbench app (React, in `src/`)

The app in `src/` is the JIT Atomic Tutor workbench. It teaches one atomic step at a time in a 3-column layout: visual view (Blueprint, tape measure, 3D compartment), THINK → WRITE → DO tutor cards with the Master Shipfitter chat, and a shop calculator with a Memory Tape. All numbers are made up for practice.

- **Shop math:** all values are stored as integer 32nds of an inch. `src/utils/shopMath.ts` parses, formats, and checks the WRITE step, then names common traps (off-by-one spaces, ±1/32 and ±1/16 misreads, ×10 vs ×12 feet slips, wrong direction).
- **Tutor steps:** THINK, WRITE, and DO stay locked in order. The calculator is locked during THINK and during a remedial drill.
- **Gemini tutor (optional):** `src/services/jitTutor.ts` calls Google Gemini for step wording, remedial micro-drills, and chat. The key stays on the server. The browser calls `/api/gemini`, and `vite.config.ts` adds `GEMINI_API_KEY` before it calls Google. Without a key the app shows "AI offline" and uses the local coach.

### Run and check
```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm test           # 19 shop-math tests (vitest)
npm run build      # vite build -> dist/
```

To turn AI on, set `GEMINI_API_KEY` (and optionally `GEMINI_MODEL`, default `gemini-3.8-flash`) before `npm run dev` or `npm run build`. See `.env.example`.

### Files
- [`demo/`](demo/) – the published phone game (`index.html`, offline files, icons). Not changed by the workbench.
- [`demo/README.md`](demo/README.md) – game notes
- `index.html` – Vite entry for the workbench app
- `src/utils/shopMath.ts` – 32nds math, expression evaluator, trap diagnosis (+ `shopMath.test.ts`)
- `src/utils/problems.ts`, `src/utils/targets.ts` – pilot drills, custom drill builder, highlight/DO target parsing
- `src/types/tutor.ts` – `AtomicStep` schema and shared types
- `src/components/` – `WorkbenchLayout`, `VisualStage` (+ `BlueprintView`, `TapeMeasureView`, `CompartmentView`), `AtomicTutor`, `InstructorChat`, `ShopCalculator`
- `src/services/jitTutor.ts` – Gemini calls, response checks, local Coach fallbacks
- `src/styles.css` – workbench styles
- The previous single-file trainer (the old root `index.html`) stays in git history before this branch.

> Note: this workbench is prepared for review on a feature branch. It does not change `demo/`, the agent task state, or the P59/P60 gates.
