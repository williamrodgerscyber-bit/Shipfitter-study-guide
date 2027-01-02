# Shipfitter Trainer — What “Complete and Finished” Must Mean

> **Update 2027-01-02 (F-AUTO-01, Will's authority in AGENTS.md "Owner authority"):** builders merge their own green, verified PRs with a merge commit (never squash) and verify Pages; build tasks finish on the automated done record in `docs/agent/APPROVAL.md` (checker = separate session, or automated evidence after 24 h); P15/P59/P63 are **end gates** — pending Will's judgment of the finished phone demo, no exact words needed, never blocking building (approval order: `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/chatgpt-autonomous-playbook-2027-01-02.md`). Lines below that say "never merge by automation", "Will's merge word", "verbatim approval" or that Will gates block work are superseded. Privacy, truth-lock and no-money/no-secrets rules are unchanged.


Read date for all sources: 2026-12-28. Flags: `verified live` = read in research browser; `index` = search-index extract, not live-verified.

## Current gate (2026-12-28)

- Target repository: `williamrodgerscyber-bit/Shipfitter-study-guide` (public app/demo repo). The separate private `shipfitting-study-system` repository is the book/blueprint source only. Do not edit or claim app tasks in repo1; never copy private book, blueprint, handwritten or secret material into repo2.
- `main`: `166b962cc077c35dac714dd09c6129b999080d65`.
- PR #12 `fix/hark2-main`: `6c906051e438fed7590e8ae25077eae0c55bb7de`. Five GitHub check-runs on this exact head are green: CodeQL, Analyze JavaScript/TypeScript, Analyze Actions, and two `check` runs. No Hark review, PR review, or review comments are recorded.
- The committed `docs/proof-cockpit-v4.md` and `proof/evidence.json` identify `sourceCommit=bf29774e6b9e6f52423af6d959ec8b028309a015`, not PR #12 head `6c90605`. The recorded asset hashes may match the local build trees, but the source-commit label is stale and must be regenerated from the exact commit before it is called current.
- The last recorded status says the preview was redeployed and its asset hashes matched. This status check could not independently fetch the GitHub Pages preview URLs; a fresh remote hash result must be recorded separately. The GitHub demo remains on the old build until PR #12 merges.
- **Current next lock: Lock 12 — Independent Hark audit.** Hark must audit the exact PR #12 commit/build independently of the builder and record findings/pass evidence. **Then Lock 13 — Will phone judgment/UAT** is next. No merge until both are recorded and Will gives the explicit merge word. No Phase A work starts before this gate passes.

## 7-phase execution plan (after the PR #12 gate)

Each phase follows the app-repository task router: read `AGENTS.md` and the required agent control files, run `node scripts/agent-next.mjs`, and do only the computed task or an unexpired claim. Create the task branch and draft `CLAIM Pxx` PR before substantive work; record the 48-hour claim in `TASKS.json`, progress in `docs/agent/progress/Pxx.md`, and typed evidence in the same PR. Keep phase PRs small. Never edit acceptance text/hashes. CI must be green on the exact head. No merge without the applicable independent audit, Will judgment and merge word.

| Phase | Name | Locks | Existing task links | Exit evidence |
|---|---|---|---|---|
| A | CI, build/proof correctness and preview identity | 10, 11 | P01 workflow foundation; Will branch-protection setting | Exact build-copy-proof sequence; agent-check CI; proof check-only path; local artifact manifest; live check only after an explicitly requested preview deploy |
| B | Component/CSS architecture inventory and safe boundaries | supports 1, 3, 4 | P03/P04 baseline | Correct file inventory; no speculative moves/renames; ownership and screenshot proof before any style consolidation |
| C | Job-door coverage and Safety/Torch correctness | 2, 4 | P16 engine/checker foundation; P55 accessibility checks for changed job screens | Door/objective coverage matrix; safety/Torch content visibly unverified until human sign-off; no duplicated existing engine tests |
| D | Math cockpit mastery and phone-first accessibility | 5, 8 | P16 generator/checker tests; P55 WCAG 2.2 AA | Watch Twin → Guided → Solo → delayed retrieval; Time-Freeze leak tests; axe + manual keyboard/screen-reader record |
| E | Offline PWA update consent and performance | 7 | P56 | Existing precache/network-first behavior retained; explain-before-reload update prompt; cache-upgrade proof; cold-load performance report |
| F | Source verification, Test Readiness validity and data integrity | 1, 3, 6, 9 | P02 repo1 corrections first; P04 coverage ledger; P15/P58/P59 readiness gates | Named human source approval and exact trace; full coverage gaps retained; open-book test constraints correct; export/import/migration/recovery evidence |
| G | Independent audit, Will UAT, parity, freeze, download and handoff | 10–14 | P58, P59, P60, P61, P62, P63, P64 | Hark audit; Will phone/laptop approvals; exact-artifact parity; archived release bundle and user handoff |

### Task crosswalk and dependency gates

The phase plan coordinates existing tasks; it does not replace their prompts or acceptance criteria.

- **P14A → P14 → P15:** privacy allowlist/leak/canary gate first; only then the demo deploy task; only after P14 may Will approve the exact early demo build at P15.
- **P58 → P59:** P58 deploys and verifies the finished demo after its dependencies; P59 is Will's final demo approval.
- **P60 → P61 → P62 → P63 → P64:** freeze/tag first; then app/download work; P62 builds the download from the approved commit; P63 is Will's laptop acceptance; P64 is the final handoff.
- **P16** owns the existing generator/checker/parser/unit work. Do not duplicate it in a phase. **P55** owns WCAG 2.2 AA accessibility; use it for affected job/math screens rather than inventing a parallel accessibility task. **P56** owns offline/PWA work. **P58** owns live demo deployment; **P64** owns end-user handoff.
- For P15, P59 and P63, Will supplies the exact approval words. Record `{who, when, version, commit, words}` in the matching task's `evidence.approval`, its progress file, and the applicable `STATE.json` approval fields. Rejection creates `F-Pxx-NN` fix tasks; the gate remains pending. No agent may self-approve.
- The current PR #12 Lock 12/13 approvals are separate from task completion: Hark's independent report and Will's phone judgment must identify the exact PR #12 commit and build hash. Do not treat a green CI run or a P01 task claim as either approval.

### Phase A — exact build/proof workflow

The current scripts have a strict relationship:

1. `npm run build` writes `dist/` only.
2. Synchronize the complete contents of `dist/` into `demo/`.
3. Synchronize the same complete contents of `dist/` into `preview-slice2/`.
4. Run `npm run proof`. It serves/tests `demo/`, checks the corresponding build files and hashes across `demo/`, `preview-slice2/` and `dist/`, and exits non-zero on mismatch.
5. `npm run proof` does not build or copy those directories. It overwrites proof screenshots, proof indexes, `proof/evidence.json` and `docs/proof-cockpit-v4.md`; review and commit those generated artifacts only when they were produced from the intended exact commit.
6. `preview-slice1/` is an older build and is not rebuilt by this sequence.

All three build trees must match. Do not copy only one destination conditionally. The proof script compares local files; it does not verify a remote GitHub Pages deployment. It has no saved screenshot baseline or behavior-check hash comparison. A proof run regenerates screenshots/evidence; it is not a screenshot-diff test.

Current CI (`.github/workflows/ci.yml`) runs Node 22, `npm ci`, typecheck, `npm test` and `npm run build`. It does not currently run the proof browser suite or agent checks. To add proof behavior to CI:
- Install the pinned Playwright Chromium browser (and OS dependencies) in CI.
- Add a non-mutating `npm run proof:check` mode. It must run the same behavior assertions and local hash comparison without deleting/overwriting tracked `proof/` files or `docs/proof-cockpit-v4.md`. Do not compare against an invented screenshot baseline.
- Keep `npm run proof` as the explicit evidence-generation command; review and commit regenerated screenshots/evidence with the corresponding source commit.
- Add the separate live-preview verifier described in Phase G; do not make CI pretend a remote deploy happened when preview deployment was not requested.

The GitHub `main` branch is currently unprotected (required status checks are off). “Make CI required” is an owner-side GitHub ruleset/branch-protection setting, not a source-code edit. Will must configure the required status contexts in GitHub's branch-protection/ruleset settings after the first successful runs expose their exact labels (the existing job is `CI / check`; the new workflow's job/check is `agent-check`). Do not guess a context label.

Use `.github/PULL_REQUEST_TEMPLATE.md` for each PR's evidence/change record: Summary; task/lock scope; exact base and head commit; files/screens changed; commands and exact results; proof artifacts; open UNVERIFIED/blockers; Hark findings; Will approval status. Do not create an undefined “CHANGELOG-style” section.

### Phase B — actual architecture baseline (no speculative refactor)

- Door and step registry data already lives in `src/engine/registry.ts`, `src/engine/mathDoors.ts` and `src/engine/jobDoors.ts`.
- Shared math presentation is in `src/components/MathCockpitShell.tsx`; math orchestration is in `MathCockpit.tsx`.
- Remaining sample/presentation data is in `src/components/CockpitParts.tsx`, `src/components/JobCockpit.tsx` and `src/components/Scenes.tsx`.
- `src/components/TestScreen.tsx` contains `TestScreen`, `MixedRunner` and `PrintScreen`. There is no separate Print file and do not list Test under two competing folders.
- The five CSS files are `src/styles.css`, `src/styles-paper.css`, `src/cockpit.css`, `src/adding-decimals.css` and `src/cockpit-v4.css`. Each already has an ownership comment; do not describe them as unowned duplicate layers.
- Do not rename files or move data just to make names look uniform. Any proposed extraction must name the source file, destination file, data shape and consumer, and show no behavior change. Any CSS consolidation requires before/after screenshots at 390×844 and 1280×800 plus regression checks; otherwise leave the five owned layers alone.

### Phase C — existing tests and missing validation

- `src/engine/engine.test.ts` already includes seeded generator loops, export/import round-trip with backup, bad-version/draft rejection and migration-garbage tests. `npm test` runs the tests and registry validation. Do not add duplicate tests or invent an optional `npm run validate` step.
- `src/engine/validate.ts` already checks required fields, unknown statuses, UNVERIFIED items being scored, and non-empty `source`. The missing rule is that a `VERIFIED` door must have a real, well-formed source trace; a non-empty generic word such as “book” is not sufficient.
- Add tests only for uncovered acceptance behavior. If coverage measurement is adopted, install `@vitest/coverage-v8` matching the repository's Vitest major, add `npm run test:coverage`, and record the first measured baseline in `docs/qa/coverage-baseline.md`. No baseline number or percentage threshold is currently established; generate the report before selecting a threshold.

### Phase D — math mastery and accessibility

- Keep the math sequence Watch Twin → Guided → Solo → delayed retrieval; preserve fresh random numbers, blank answers before Check, unit handling, error diagnosis and Time-Freeze no-answer-leak behavior.
- P55 is the accessibility task. Add and pin `@axe-core/playwright` in the lockfile; run WCAG 2.2 AA scans at 390×844 and 1280×800 for Home, all 28 door routes, math Twin/Guided/Solo/Time-Freeze, Blueprint drawer tabs, job-door steps, Safety/Torch and Test Readiness. Exercise open drawers, dialogs and navigation states, not only initial pages.
- Automated pass: zero critical or serious axe violations. Every moderate/minor finding must be fixed or have a written, reviewed non-applicable rationale; no unresolved WCAG 2.2 AA blocker. Automated pass alone is not conformance.
- Record a manual keyboard pass in `docs/qa/keyboard-manual.md`: Tab/Shift+Tab order, visible focus, Enter/Space activation, Escape/close behavior, no keyboard trap, error/status announcements, and return focus after drawers. Record tester, date, exact commit, browser/device, each screen/state, result and defect IDs.
- Will can perform the Android Chrome owner-device pass on his actual phone; record exact model, Android version and Chrome version at test time. iPhone Safari is unassigned until a named tester and physical iPhone are supplied; do not report it as tested. Include TalkBack/VoiceOver only when the named tester/device is available.

### Phase E — offline PWA update and performance

- Existing behavior already precaches the app shell, built assets, manifest and icons; navigation is network-first; manifest, theme color, start URL and 192/512/maskable icons already exist. Do not schedule those as missing work.
- The missing update behavior is an explain-before-reload prompt. Today `src/main.tsx` asks the waiting worker to skip waiting and reloads on `controllerchange`; `public/sw.js` also activates and navigates controlled clients. The prompt change must update **both** files: tell the user an update is ready, explain that applying it reloads the app, allow “Later” and “Update now”, and reload only after the user chooses to apply.
- Update proof must start with an existing saved progress record and an owned old cache. Assert: prompt appears; no automatic reload before consent; “Later” keeps the current app usable; “Update now” activates the new worker and reloads once; progress survives; only this app folder's old cache is removed; other app/folder caches remain.
- Measure cold-load performance with Lighthouse CLI on the deployed preview's Home route (`/preview-slice2/`) and a representative math route. Use the mobile simulated-throttling profile, cold cache, three runs per route; record LCP, FCP, CLS, TBT, transfer bytes, Lighthouse version and commit. Save raw JSON under `proof/performance/<commit>-<route>-mobile-runN.json` and the median/results in `docs/qa/performance-baseline.md`. Do not invent a starting number or pass threshold; establish the first measured baseline before setting a target.
- Add `VITE_COMMIT_SHA` at build time from `GITHUB_SHA` (local fallback: `git rev-parse HEAD`). Display the short commit in the Home footer/About area and print footer. `proof/evidence.json` must carry the same full source commit. A build label is not evidence unless it is injected by the build, not hand-typed.

### Phase F — source verification, Test Readiness and data integrity

- A door may move to `source_status: VERIFIED` only after a named human verifier (Will or the named instructor) inspects the exact book page or blueprint revision and confirms the lesson, procedure and answer derivation. The builder cannot self-approve source truth; Hark's app audit is not a substitute for the book/instructor check.
- The registry `source` field must identify the actual source, not just say “book” or “blueprint”. Use a stable trace string such as `BOOK: Shipfitting Fundamentals, 9th ed., p. <page>, §<section>, fig/table <id>` or `BLUEPRINT: <sanitized package ID>, Rev <revision>, sheet <sheet/zone>, view <view>, item <mark/joint>`. Keep verifier, date, unreadable areas and conflicts in the trace/decision record. If the exact page/sheet/revision is unavailable or ambiguous, keep `UNVERIFIED` and unscored.
- Source corrections happen in private repo1 first. Only after the source correction/decision is recorded there may a sanitized, public-safe correction be ported to repo2. Never copy raw private scans, drawing sheets, handwritten notes or identifiers into the public app repository.
- Update the corresponding row in `docs/agent/COVERAGE.md` only when the evidence and decision record exist. Preserve the entire open-gate register; close a gate with its source, verifier, date and decision reference, not by deleting it.
- Test Readiness already displays open-book, open-notes and regular-calculator allowances. Those are settled constraints, not missing requirements. Still unknown: actual GAP format/syllabus, date, domains/weights, item count/time, grading and cut/pass standard. Do not invent a pass score or label the learner pass/fail-ready while those remain unknown.
- Data integrity work must prove export/import round-trip, backup-before-import, migration from supported prior schema, corrupt-record recovery, clock/timezone behavior and reset confirmation. Existing tests already cover some round-trip/migration cases; add only the missing cases and report the exact test names.

### Phase G — independent audit, live parity and release

- Lock 12 audit is performed by Hark or another auditor who did not build the reviewed change. Save `docs/audits/hark-lock12-<full-commit>.md` with exact commit, build hash, environment, sample, findings/severity, reproduction steps and retest evidence; Hark also records the verdict on the corresponding PR. No self-audit.
- Lock 13 is Will's phone UAT on the exact artifact. Save `docs/qa/will-phone-uat-<full-commit>.md` with phone model, browser/OS, commit, content version, scripted tasks, failures and Will's explicit judgment; Will records the judgment on the corresponding PR. No builder assistance during the unaided tasks.
- Create `scripts/check-live-preview.mjs` to fetch the exact live preview base URL, hash the served `index.html` and referenced assets/service worker/manifest, and compare them to the local expected build manifest for the stated commit. Save the machine result to `proof/live-preview-check.json` and the human summary to `docs/qa/live-preview-check.md`.
- Run that live check only after Will explicitly asks for a preview deployment or as part of an approved release step. If no preview deploy was requested, report “live preview not checked”; do not make a remote hash check a mandatory pass for every local PR.
- P58 owns demo deployment after P55/P56/P57. P59 is Will's final demo gate. P60 freezes/tags the approved demo. P62 builds the download from the approved commit after P61; P63 is Will's laptop acceptance; P64 completes the handoff. Do not publish a public demo before P14A privacy approval, and do not publish the app/download before P59 + P60.
- The PR template must record Summary, task/lock scope, exact base/head, changed screens/files, test commands/results, proof links, blockers/UNVERIFIED count, Hark audit status and Will gate status. A deploy is not a release; a branch push is not a live demo.

## Summary

**Complete is not “all screens exist.” Complete = every lock below passes, on the exact build the owner will use, with evidence bound to that build (version + commit/hash + content-pack version), and zero unowned exceptions.** Any later change to scored content, math logic, safety text, offline cache, or progress storage reopens the affected locks.

Enterprise practice supports this framing: Google’s launch checklist spans reliability/failover, backup/restore, security review, repeatable builds, canaries/staged rollout, dependencies and rollout planning — not feature presence alone (verified live, https://sre.google/sre-book/launch-checklist/). NIST SSDF expects defined release criteria, evidence for the shipped artifact, integrity verification and archiving each release (index, https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf). ISTQB-style exit criteria separate measures of thoroughness (coverage, unresolved defects, failed tests) from binary completion checks (planned tests executed, defects reported, regression automated) (index, https://www.qualityops.cloud/blog/test-exit-criteria).

Thresholds marked **Proposed** are recommended acceptance bars for this app, not values mandated by the cited standards. Standards mostly mandate that criteria be defined, testable and evidenced; the owner/instructor must set the numeric bar before the audit, not after seeing results.

## Findings

### 1. Ranked complete locks (the gate list)

| Rank | Lock | Pass condition (all must hold) | Primary blocker if failing | Phase |
|---|---|---|---|---|
| 1 | **Truth / traceability** | 100% of scored content traces to book/blueprint source; 0 orphan/invented scored items | Book / instructor | F |
| 2 | **Safety & Torch correctness** | 100% safety/hot-work items instructor-reviewed against current authority; hazard/stop-work framing present | Instructor / book | C |
| 3 | **UNVERIFIED quarantine** | UNVERIFIED = visibly labelled, unscored, excluded from mastery/readiness/unlocks/denominators; generic practice may remain answer-checked but unscored | Code (+ instructor to clear) | F |
| 4 | **Job-door coverage** | Manufacturing, Blueprint EPL-JSI, Installation, Spots, Safety, Torch, Test Readiness each meet predeclared depth matrix; no empty/thin door passed off as complete | Book/instructor for scope; code for delivery | C |
| 5 | **Math cockpit mastery** | Watch Twin → Guided (faded) → Solo (fresh, unaided) → delayed retrieval; Time-Freeze cannot leak/cheat; units/tolerance/step logic verified | Code + instructor (cut/tolerance) | D |
| 6 | **Test Readiness validity** | Readiness score interpretation is defensible: test blueprint, fresh items, stated cut rationale, uncertainty shown; no “guaranteed pass” claim | Instructor / owner | F |
| 7 | **Offline PWA** | Airplane-mode cold start after install; every door/asset works; consent-based update + rollback + storage-loss recovery proven on owner-class phones | Code | E |
| 8 | **Phone-first accessibility/UX** | WCAG 2.2 AA over complete processes; 44–48px targets; reflow, contrast, screen-reader, reduced-motion, one-hand/glare usability | Code | D |
| 9 | **Progress/data integrity** | Migration, backup/export/restore, corruption/clock/reset handling proven; no silent progress loss | Code | F |
| 10 | **QA / release exit gate** | Predeclared exit criteria met on final build; 0 Sev-1/Sev-2 open; regression + content-lint + device matrix green | Code | A, G |
| 11 | **Preview/demo merge parity** | Preview/demo promoted = same artifact/config/content as production; demo data cannot pollute real progress; flags cleaned or owned | Code / owner (promote decision) | A, G |
| 12 | **Independent audit** | Auditor ≠ builder reproduces from clean install, samples traceability/math/safety, adversarially tests UNVERIFIED/offline; findings closed or owner-accepted in writing | Owner to commission; code/instructor to fix | G |
| 13 | **Owner phone judgment (UAT)** | Owner passes predeclared scripted tasks on own phone, offline, unaided; sign-off recorded against build hash | Owner | G (PR #12 gate now) |
| 14 | **Freeze, archive & change control** | Release notes, known issues, rollback path, archived source+content snapshot; post-freeze change reopens locks | Owner / code | G |

Locks 1–3 are **non-waivable for “complete.”** A waiver there means the honest label is “preview / study aid with unverified content,” not finished. Locks 4–14 may have owner-accepted exceptions only if named, dated, risk-stated and expiry-dated — and then the label is “complete with accepted exceptions,” listing them.

### 2. Lock 1 — Book/blueprint truth & content traceability

NASA requirements management requires bidirectional traceability between stakeholder expectations, requirements, design documents and test plans/procedures, with traces evaluated independently if possible, and changes under review/approval to maintain traceability (index, https://www.nasa.gov/reference/6-2-requirements-management/). ISO/IEC 25010 frames functional completeness, correctness and appropriateness as distinct quality sub-characteristics — covering all tasks is not the same as being correct (index, https://www.iso.org/standard/35733.html; note index shows 2011 edition withdrawn, 2023 successor).

**Acceptance tests**
- Every scored item/lesson step has: stable ID, objective, source document + edition/revision, page/figure/table or blueprint sheet/revision, verbatim-derived vs paraphrase flag, answer derivation, units, tolerance, verifier name/date.
- Forward trace: every in-scope book/blueprint objective → ≥1 taught item + ≥1 assessed item, or explicit out-of-scope ruling signed by instructor/owner.
- Backward trace: random audit sample (Proposed: 100% safety/math-answer items; ≥30 or 10% whichever larger, other items) re-derived from source by someone other than author; 0 material discrepancies.
- Blueprint items cite drawing revision; superseded-revision items are quarantined like UNVERIFIED until re-verified.
- Content pack is versioned and hashed; app displays content version. Any source errata triggers impact list via trace matrix.

**Blocker split:** missing/ambiguous book pages, blueprint revisions, EPL-JSI definitions = book/instructor blocker, cannot be coded around. Missing IDs/links/lint = code.

### 3. Lock 2 — Safety / Torch (highest consequence content)

OSHA shipyard hot-work guidance: hot work only in areas free of fire hazards or controlled by isolation/fire watch/other positive means; visual inspection including adjacent spaces in non-designated areas unless Marine Chemist certificate / Shipyard Competent Person log authorizes; fuel-gas/oxygen lines and torches maintained, no unattended lines/torches in confined spaces (index, https://obis.osha.gov/SLTC/etools/shipyard/fire_protection/precautions_hotwork.html).

**Acceptance tests**
- Safety/Torch content reviewed against current OSHA 29 CFR 1915 + site/employer procedure + book; where they differ, app teaches the stricter/site rule and flags the difference — never silently picks the book.
- Every Torch sequence includes pre-checks, PPE, fire watch/adjacent-space, leak test, shutdown/disconnect, and stop-work triggers; no scored item rewards skipping a safety step for speed.
- Time pressure (timers, streaks) is disabled or explicitly decoupled in Safety/Torch assessment.
- Disclaimer/limits visible: trainer ≠ authorization to perform hot work; competent-person/marine-chemist authorization still required where applicable.

**Blocker:** instructor/competent-person sign-off. Code cannot self-certify safety truth.

### 4. Lock 3 — UNVERIFIED unscored quarantine

Assessment validity is about evidence supporting score interpretation for a proposed use (AERA/APA/NCME Standards, summarized index, https://www.edgepedia.org/standards-for-educational-and-psychological-testing). Unverified items in a score destroy that interpretation.

**Acceptance tests (all automated where possible)**
- Inject UNVERIFIED items into every door/mode; assert: excluded from score, mastery, readiness, unlocks, streaks, denominators, “% complete,” and spaced-repetition scheduling credit.
- UNVERIFIED is labelled before answering (not only in review), visually distinct without relying on colour alone, and cannot be the sole content satisfying a door-coverage cell. Generic practice may remain playable and answer-checked, but it stays unscored and cannot teach unconfirmed book facts.
- Promotion UNVERIFIED → verified requires verifier + source trace (Lock 1) and is logged; demotion path exists when a source is superseded.
- Export/report lists UNVERIFIED count separately; headline completion % never includes them as done.

### 5. Lock 4 — Job-door coverage completeness

Doors: Manufacturing; Blueprint EPL-JSI; Installation; Spots; Safety; Torch; Test Readiness.

**Acceptance tests**
- Predeclared matrix: door × objective × (Watch/Teach, Guided, Solo/Assess, delayed retrieval) with minimum counts/depth set by instructor/owner before build freeze. Proposed floor: no objective counted complete on recognition-only items; each door has fresh Solo items not seen in Watch/Guided.
- Blueprint EPL-JSI specifically: items require reading the drawing (locate, interpret symbol/note, extract dimension) rather than recalling text about drawings; zoom/pan legibility on phone tested with real sheet density.
- Spots/Installation/Manufacturing: sequence, tolerance, tooling, inspection/accept-reject criteria covered, not only definitions.
- Coverage report generated from content IDs (not hand-written), showing gaps = 0 against matrix or signed out-of-scope list.
- **End-to-end job workflow:** demonstrate at least one generic, source-traced path that connects assignment/packet intake → drawing-reference triangulation → required material/part identification and readiness checks → manufacturing/marking → applicable math and dimensional checks → installation/fit-up → final verification. The exact order, checks and handoffs must come from the verified book, drawing package or instructor; do not present a generic sequence as an Electric Boat procedure. If a required source or handoff is missing, show a named UNVERIFIED gap and precise question instead of inventing it.
- **Drawing ↔ 3D relationship:** where a source-traced drawing mark/view/component has a verified generic 3D counterpart, selecting either side highlights the matching item on the other side. Show the component alone and in assembly context, its orientation, and relevant relationships. Every visual step has a 2D/SVG or text alternative with the same learning objective; label schematic/not-to-scale views and never imply that a generic model is an approved production drawing.
- **Manufacturing and installation remain distinct but connected:** students can understand what is prepared/manufactured, then where and how the corresponding generic assembly is installed. The app must not collapse these into one vague “assembly” lesson or assume that a visual match proves fit, tolerance or work authorization.

### 6. Lock 5 — Math cockpit: Watch Twin / Guided / Solo / Time-Freeze

Evidence: Dunlosky et al. (2013) rated practice testing and distributed practice high-utility across ages/abilities/tasks; elaborative interrogation, self-explanation and interleaved practice moderate (index, https://pubmed.ncbi.nlm.nih.gov/26173288/). Worked examples help novices, then guidance should fade as expertise grows — continued full guidance can become redundant (index, https://c4lr.com/patterns/worked-examples/). Retrieval-practice meta-analysis (Rowland 2014, via secondary summary) found testing > restudy, larger with feedback (index, https://teachingdb.com/source/rowland-2014-testing-vs-restudy-meta).

**Acceptance tests**
- **Watch Twin:** fully worked twin problem (different numbers, same method), every step shown with rule/why, units carried, final check (reasonableness/tolerance). No step hidden behind tap that a screen reader misses.
- **Recognition-to-check procedure:** before calculation, the learner identifies the problem type and required inputs; selects the operation(s) and order; follows the displayed procedure; enters the same order on a regular calculator; then checks units, direction/sign and magnitude. By-hand practice may reinforce the same procedure but mental arithmetic or formula memorization is not a completion requirement where open-book/calculator use is allowed.
- **Diagnostic specificity:** classify and respond separately to recognition, input-selection, operation/order, calculator-entry, arithmetic, blueprint-interpretation and unit/direction errors. A generic “incorrect” response is not sufficient; the next twin/drill targets the actual failed step.
- **Guided:** fading — steps progressively blanked; hints escalate (nudge → rule → partial step) and hint use is recorded and reduces mastery credit; wrong-step feedback names the misconception, not only “wrong.”
- **Solo:** fresh numbers/context, unaided, no twin visible; answer checked with stated tolerance + unit requirement; equivalent forms accepted (fractions/decimals/feet-inches) per instructor rules; property tests over generated ranges (edge, zero, negative where valid, rounding boundaries).
- **Time-Freeze:** define in writing what freezes (timer only? hints? animation?). Tests: freezing cannot reveal answer, extend a timed assessment unfairly, or desync step state on resume/background/kill; elapsed vs frozen time logged honestly.
- **Mastery rule (Proposed, instructor to ratify):** objective mastered only after ≥2 fresh Solo successes in separate sessions + 1 delayed retrieval (≥48h, ideally 7d) + interleaved mixed set; a single session streak never = mastered.
- Calculator/tool policy mirrors the real test/job rule and is stated in-app.

### 7. Lock 6 — Test Readiness validity

**Acceptance tests**
- Published (in-app or audit doc) test blueprint: domains/weights mirroring real test/job doors, item counts, time limit, cut score and who set it/why.
- Readiness based on fresh, unseen, verified items under test-like conditions; seen-item performance reported separately as practice, not readiness.
- Score shown with uncertainty/band and weakest-door breakdown; no single % presented as pass guarantee. Retake uses parallel form, not identical items.
- Item review: ambiguous/multiple-correct items removed from scoring retroactively with recomputation; item difficulty/discrimination reviewed once response volume allows (do not fabricate stats from tiny N).

**Blocker:** cut score, real-test blueprint, pass standard = instructor/owner. Code supplies measurement machinery only.

### 8. Lock 7 — Offline PWA reliability

MDN: service workers cache assets and make them available offline, intercepting fetch requests (index, https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Tutorials/js13kGames/Offline_Service_workers). web.dev: precache assets needed for offline before they are needed; IndexedDB for structured data, Cache Storage for request/response assets; “letting users continue using your whole PWA… is the gold standard” (index, https://web.dev/learn/pwa/assets-and-data). Updates are a distinct risk: new service worker waits until old clients close unless handled (index, https://web.dev/learn/pwa/service-workers; https://web.dev/learn/pwa/update). Safari script-writable storage (localStorage/IndexedDB/service-worker cache) can be purged after 7 days of Safari use without interaction; home-screen web apps have their own counter and are not expected to lose first-party data (index, secondary summary of WebKit policy, https://www.openpwa.net/reference/storage/safari-seven-day-cap/).

**Acceptance tests**
- Fresh install → online first load → airplane mode → kill app → cold start: every door, math mode, images/blueprints, search, progress entry works; 0 network-dependent dead ends; offline state communicated.
- Existing precache, network-first navigation, manifest, theme color, start URL and 192/512/maskable icons are already present. Do not list them as missing work.
- Update test: vN → vN+1 with existing progress; an explain-before-reload prompt appears; no automatic reload occurs before consent; “Later” keeps the old app usable; “Update now” activates the new worker and reloads once without progress loss; failed/partial update recovers without a white screen. This requires coordinated changes to both `src/main.tsx` and `public/sw.js`, plus a changed cache-upgrade proof.
- Storage-loss test: clear site data / simulate eviction; app detects, explains, restores from export/backup if available, and does not fabricate progress.
- Install guidance for iOS home-screen + Android install; test on owner phone class + one low-end Android + Safari iOS. Cache size/storage quota displayed or bounded.

### 9. Lock 8 — Phone-first accessibility & usability

WCAG 2.2 success criteria are testable statements; conformance levels A/AA/AAA, with AA the usual organizational target; conformance applies to full pages and complete processes, not cherry-picked screens (index, https://www.w3.org/TR/2023/PR-WCAG22-20230720/ plus secondary AA summaries). Practical phone bars from index sources: 24×24 CSS px WCAG AA target minimum, 44×44 AAA/Apple default, 48dp Android; 4.5:1 body-text contrast; reflow at 320 CSS px.

**Acceptance tests**
- WCAG 2.2 AA audit over complete processes: install→learn→Guided→Solo→readiness→export. Use pinned `@axe-core/playwright` scans plus manual keyboard and screen-reader testing; automated-only ≠ pass. Run scans on Home, all 28 door routes, math stages, Blueprint drawer tabs, job steps, Safety/Torch and Test Readiness at 390×844 and 1280×800. Pass = zero critical/serious axe violations, all other findings fixed or documented, and no manual keyboard/screen-reader blockers. Record the manual sequence and named tester/device in `docs/qa/keyboard-manual.md`.
- Targets ≥44px (Proposed; 48 where layout allows), spacing prevents mis-taps; primary actions reachable one-handed; works portrait, 200% text resize, reduced motion, dark/light, bright-glare contrast check.
- Blueprint/math diagrams have text alternatives that convey the needed values/relationships, not “image of blueprint.”
- Error messages identify field + fix; no colour-only correct/wrong/UNVERIFIED signalling; timers adjustable/pausable except where test simulation explicitly requires otherwise (with warning).

### 10. Locks 9–10 — Data integrity & QA exit gate

**Data acceptance:** export/import round-trip; migration from every prior shipped schema; corrupt-record quarantine with user-visible recovery; device clock change/timezone travel does not corrupt spacing/mastery; reset requires confirmation and does not delete export; demo/preview progress segregated (Lock 11).

**QA exit gate (predeclared, on final build):** unit + integration + E2E (offline, update, UNVERIFIED injection, math property tests, content-trace lint) green in CI on the release commit; device/browser matrix executed; 0 open Sev-1/Sev-2; Sev-3 list owner-accepted with workarounds; test completion report states what was not tested. This mirrors ISTQB exit-criteria structure (index, https://www.qualityops.cloud/blog/test-exit-criteria) and Google’s repeatable-build/staged-rollout/backup-restore checklist items (verified live, https://sre.google/sre-book/launch-checklist/).

### 11. Lock 11 — Preview/demo merge parity

Trunk/flag practice (DORA/Fowler via secondary summaries): unfinished work merged behind flags must be tested in meaningful flag states, flags need owner + removal date, and deploy ≠ release (index, https://sokurenko.dev/practices/trunk-based-development/).

**Acceptance tests**
- Diff report preview vs production: code commit, content pack hash, config/flags, service-worker cache version — identical, or every difference listed and owner-approved.
- No preview-only fix: bug fixed in preview is merged and re-verified in production artifact; production is promoted artifact, not rebuilt differently.
- Demo mode: seeded/demo progress watermarked, cannot merge into real mastery/readiness, resettable, excluded from exports unless labelled demo.
- Feature flags inventory: each flag owner, purpose, expiry; expired/release flags removed before “finished” or explicitly accepted as debt.

### 12. Lock 12 — Independent audit

**Acceptance:** auditor independent of builder; audit plan + sampling predeclared; clean-device reproduction; traceability sample re-derived from book/blueprint; math answers independently computed; safety sample checked against authority; adversarial UNVERIFIED/offline/update/storage tests; report lists findings by severity with evidence (build hash, screenshots/logs), unresolved items, and retest of fixes on new build hash. Self-audit by the building agent/team does not satisfy this lock.

### 13. Lock 13 — Owner phone judgment

NN/g: 5 users for qualitative usability problem-finding, ≥20 for quantitative claims (index, https://www.nngroup.com/articles/how-many-test-users/). Therefore owner-only judgment is **acceptance (UAT)**, not usability proof — valuable because owner knows the job/test, insufficient alone to claim general usability.

**Acceptance script (Proposed):** on owner’s actual phone, installed, airplane mode, unaided, timed loosely: (1) find and complete one Manufacturing objective; (2) Blueprint EPL-JSI locate/extract task; (3) math Watch Twin→Guided→Solo incl. Time-Freeze; (4) Safety/Torch scenario incl. stop-work; (5) Test Readiness run + interpret result; (6) kill/reopen + progress intact; (7) export backup. Pass = tasks completed without builder help, no material truth/safety objection, owner signs build hash + content version + known-issues list. Any “I’d never use it like this” on a core door = fail, even if tests are green.

### 14. Lock 14 — Freeze, archive, change control

Release bundle archived: source commit, build artifact/hash, content pack + trace matrix, test/audit/UAT reports, release notes, known issues, rollback instructions, flag inventory. Post-freeze change classification: scored-content/safety/math/storage/cache change → rerun affected locks + independent spot-audit; cosmetic-only → regression + owner visual check. Version shown in-app matches bundle.

## Whole-system delivery architecture and privacy boundaries

These environments are separate products/stages and must not be treated as interchangeable:

1. **Development branch:** unfinished work is isolated in the required task branch and draft PR. No branch push is a release.
2. **Per-PR preview:** used to test an individual change. Treat it as public-facing unless access controls are independently proven; publish only sanitized, public-safe code and content.
3. **Public Test Lab:** a separate, intentionally public staging site. It may contain only public-safe app code, generic/redrawn visuals and sanitized learning content. It must identify its commit/version, keep test/demo progress separate from production progress, support comparison with the production candidate, and never auto-promote changes.
4. **Public production demo:** a separately promoted, owner-approved release. Promotion occurs only after the applicable privacy, QA, independent-audit and Will approval gates. Promote the exact tested artifact/commit; do not silently rebuild a different version for production.
5. **Private desktop ZIP:** a privately distributed, offline personal-use package, not a public download or installer for the first release. It is produced only after P59 final demo approval and P60 freeze/tag, following P61/P62 and Will's P63 laptop acceptance. It must be self-contained and tested offline on the approved target environment.

**Repository and content boundary**
- `shipfitting-study-system` remains the private textbook/blueprint source repository. It is the authority for source truth, not the app delivery repository.
- `Shipfitter-study-guide` remains the public app/demo repository. It may contain only code and learning assets approved for public viewing; never place raw textbook pages, blueprint scans, handwritten notes, personal data or secrets there.
- A “private” ZIP describes controlled distribution, not encryption or a secrecy guarantee: anyone who receives the ZIP may inspect or copy its contents. Therefore the ZIP must also contain only assets safe to disclose.
- The P14A privacy gate applies before **any public deployment**, including a public Test Lab or per-PR preview. Test Lab success does not approve production; production approval does not make private source content safe to include.

**Promotion and rollback**
- Keep the last known-good production release available for rollback.
- Record source commit, build artifact hash, content-pack hash, configuration/feature flags and service-worker version for each candidate.
- Compare the Test Lab candidate with production and record all differences. Promote the already-tested artifact, not a separately rebuilt approximation.
- Public Test Lab changes never change production automatically. Public production promotion and private ZIP handoff remain separate, explicitly gated actions.

## Outcome-based definition of complete

Feature count, number of screens, lesson count and successful navigation are not proof of learning. Each in-scope objective must have a traceable teach/practice/assessment path and an observable learner outcome. Completion evidence should show that the learner can find the relevant source, identify the task and inputs, follow the correct procedure, perform a fresh independent attempt, explain or apply the required check, and transfer the skill to a changed or mixed example. For math, use fresh randomized numbers; for blueprint and job-flow objectives, use fresh generic scenarios tied to verified source rules. Report gaps and unverified objectives explicitly rather than inflating a completion percentage.

## Blocker map: book/instructor/owner vs code

| Blocker type | Examples | Can code work around it? |
|---|---|---|
| **Book** | Missing pages/figures, illegible blueprint revision, errata, EPL-JSI source definition absent | No — quarantine as UNVERIFIED/unscored |
| **Instructor** | Answer tolerance, cut score, safety/site procedure, objective scope/depth, mastery bar | No — code can present options, cannot ratify |
| **Owner** | Scope/out-of-scope rulings, accepted exceptions, UAT sign-off, promote preview→production, commission audit | No — decision rights, not engineering |
| **Code** | Trace IDs/lint, UNVERIFIED exclusion, offline/update/storage, accessibility, math engine, merge parity, tests/CI | Yes — fully ownable |
| **Shared** | Coverage matrix (instructor sets depth, code reports), readiness display (instructor cut, code uncertainty), audit fixes | Split explicitly per item |

Rule: if a blocker is book/instructor/owner, the correct engineering output is a **visible quarantine + precise question**, never invented content, guessed tolerance, or silent scope cut.

## Evidence bundle required to declare “complete”

1. Build identity: app version, commit/hash, content-pack version/hash, service-worker cache version.
2. Trace matrix + coverage report (generated, dated).
3. UNVERIFIED register (count, location, reason, owner to clear) proving exclusion tests.
4. Safety/Torch + math sign-offs (named instructor, date, source editions).
5. QA exit report: criteria vs actual, device matrix, open defects by severity, not-tested list.
6. Offline/update/storage test logs on real phones.
7. Accessibility audit (AA, complete processes, manual + automated).
8. Preview→production parity diff + flag inventory.
9. Independent audit report + retest closure.
10. Owner UAT script results + signed acceptance (or accepted-exceptions list with expiries).
11. Release notes, known issues, rollback + archive location.

## Could not verify / current evidence limits

- The app source was inspected at PR #12 head `6c90605` for the current component, engine, service-worker, build, proof and CI state. This plan is an acceptance specification, not certification that all 14 locks pass.
- Chapter 1's page range is no longer an open gap: private repo1 source trace `quality-control/SOURCE-TRACE-CHAPTER-1-2026-12-25.md` reconciles pp. 44–61, with p. 62 as the Chapter 2 title page. The public coverage register was corrected with that sanitized result. Other book/blueprint gaps remain open unless their own source trace and human decision are recorded.
- The actual GAP test format/syllabus/date/grading/cut score, the owner phone's exact OS/browser, an iPhone Safari tester/device, and the laptop OS/browser remain unverified. Do not claim those checks passed.
- The last recorded preview status says asset hashes matched, but this P01 run could not independently fetch GitHub Pages. A fresh live hash report is still required after an explicitly requested preview deployment.
- WCAG final Recommendation text was reached via index PR snapshot + secondary AA summaries, not live-read in full; ISTQB, AERA/APA/NCME, DORA/Fowler and Safari-storage points rely on secondary summaries of the primary documents (flagged `index` above).
- No standard mandates the Proposed numeric floors (sample sizes, mastery repetitions, 44px target); they are defensible defaults for owner/instructor ratification, not compliance claims.

## Sources

- Google SRE Launch Coordination Checklist — verified live 2026-12-28 — https://sre.google/sre-book/launch-checklist/
- NASA Requirements Management (bidirectional traceability) — index — https://www.nasa.gov/reference/6-2-requirements-management/
- NIST SP 800-218 SSDF — index — https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf
- ISO/IEC 25010 (ISO page; 2011 withdrawn) — index — https://www.iso.org/standard/35733.html
- W3C WCAG 2.2 — index — https://www.w3.org/TR/2023/PR-WCAG22-20230720/
- MDN PWA offline service workers — index — https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Tutorials/js13kGames/Offline_Service_workers
- web.dev PWA assets/data, service workers, update — index — https://web.dev/learn/pwa/assets-and-data ; https://web.dev/learn/pwa/service-workers ; https://web.dev/learn/pwa/update
- Safari 7-day script-writable storage cap (WebKit policy summary) — index — https://www.openpwa.net/reference/storage/safari-seven-day-cap/
- OSHA shipyard hot-work precautions — index — https://obis.osha.gov/SLTC/etools/shipyard/fire_protection/precautions_hotwork.html
- Dunlosky et al. 2013 (PubMed abstract) — index — https://pubmed.ncbi.nlm.nih.gov/26173288/
- Worked examples then fade (evidence summary) — index — https://c4lr.com/patterns/worked-examples/
- Rowland 2014 retrieval practice (secondary summary) — index — https://teachingdb.com/source/rowland-2014-testing-vs-restudy-meta
- ISTQB exit criteria (secondary summary) — index — https://www.qualityops.cloud/blog/test-exit-criteria
- AERA/APA/NCME Testing Standards (secondary summary) — index — https://www.edgepedia.org/standards-for-educational-and-psychological-testing
- Trunk-based development / feature flags / DORA (secondary summary) — index — https://sokurenko.dev/practices/trunk-based-development/
- Nielsen Norman Group, how many test users — index — https://www.nngroup.com/articles/how-many-test-users/


### Public-release content decision — Torch/PPE

- **Not approved for public release pending review.** The current Torch and PPE recognition wording paraphrases private textbook content (including the backfire/flashback recognition order). Keep these lessons and source-derived wording in the private source/study environment. Before any public Test Lab, PR preview, or production deployment, either obtain documented release permission for the exact wording or replace it with independently authored public-safe instruction and verify that no protected source expression or sequence is disclosed.
- This is a content-classification hold, not a finding that the private lessons must be deleted. P14A remains `todo`; no public deployment is authorized by this decision.
