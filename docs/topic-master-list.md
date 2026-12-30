# Topic master list (`src/data/topics.json`)

## Purpose
A door order map for Step 5: every Shipfitter math and blueprint topic, in 8 groups, in the order they may later become doors. It is **data, not a UI**. No screen reads it yet, and adding it changes nothing in the app.
A map of every Shipfitter math and blueprint topic, in 8 groups, in the order they may later become doors. The demo's **Math topics** screen (`src/components/TopicList.tsx`, open at `?view=topics` or the Home button **MATH & BLUEPRINT TOPICS — FULL LIST**) reads this file and lists every topic with its status. Every topic has an OPEN button: a VERIFIED topic opens its full lesson, and every other topic opens a **title-only** page (`src/components/TopicPlaceholder.tsx`, deep link `?view=topics&topic=<id>`). The title-only page shows the topic title and group, and states that no lesson, method, values or answers are there yet and nothing is scored. The data stays a map, not the book: reading it changes nothing about scoring, and only VERIFIED topics open a lesson.

## Source of truth
Will's Shipfitting Fundamentals textbook and his blueprints are the source of truth.

## Scoring rule
A topic is scored only after its method is verified against the book or blueprint.

- Scoring is per topic. There is no group-level `scored` flag.
- Scoring is per topic. The screen shows a tag per topic (`VERIFIED · scored`, `TITLE ONLY · not scored`, or `LOCKED · reference only`). There is no group-level `scored` flag.
- Every topic is `UNVERIFIED` / `scored: false` except the doors already VERIFIED and scored in `src/engine/registry.ts` (today: Decimals to Fractions → `dec-to-frac`, Adding Decimals → `dec-add`). Those carry `registry_id`, and a test keeps the two lists equal.
- The registry stays the source of what the app scores. Changing a topic here never scores anything by itself.
- Truth-lock topics carry the note `LOCKED: do not teach as fact until verified against book/blueprint`: the whole Preheat, Steel & Heat Input group, the heat input formula, technique sheet, backing strap S = 1/2 T, frame spacing (Virginia / Columbia), tolerance check, landing / bevel / root, RFR 77 vs 65, J0039, and conversion / frame chart values (plus the related preheat, heat-input and tolerance limit items in the unverified group). A locked topic can never be scored.
- No values (temperatures, spacings, tolerances, chart numbers, formulas) are stored here. They come only from the book or blueprint when a door is built.

## Method note (not drill content)
The pasted pack had a "default four steps" list (units → datum/direction → formula → verify against tolerance/chart/WPS). It is kept here only as a reminder of habits, **not** as a template every door must follow: it implied universal formulas and WPS checks that are not verified. Each door's steps come from the book's own method.

## Layout-stability rules (for any future screen that uses this list)
- Reserve fixed heights / min-heights for drill cards, step panels and status badges.
- Do not animate layout properties (`width`, `height`, `top`, `left`, `margin`) on mode transitions; use `opacity` only, and drop motion under reduced-motion.
- Render skeleton / placeholder slots with exact dimensions before data mounts.

## Not adopted (from the pasted pack)
- **Sidebar / accordion navigation.** Home, Search and doors stay as built.
- **A single universal 4-step drill card.** The atomic cockpit (one box per step, per-door steps) stays.
- **"No mini-games in v1."** The job doors (Blueprint, Manufacturing, Installation, Spots and Dots, Boat, Classroom) stay.
- **Build-only definition of done.** CI runs typecheck + unit tests + build, and all three must pass.
- **`AGENT_SPEC.md` and `PROMPT_FOR_AGENT.md` at the repo root.** Not added: they would steer coding agents into the conflicts above.
