# Shipfitter Trainer — What “Complete and Finished” Must Mean

Read date for all sources: 2026-12-28. Flags: `verified live` = read in research browser; `index` = search-index extract, not live-verified.

## Current gate (2026-12-28)

- PR #12 `fix/hark2-main`, head `6c90605`, base `main` `166b962`. CI green on that head (CodeQL, Analyze js/ts, Analyze actions, check).
- Preview must be redeployed from that exact head and its hashes must match the PR build.
- Before merge: Hark verify (second auditor, not the builder) + Will phone judgment + Will's merge word.
- The GitHub demo stays on the old build until PR #12 merges. Push branch ≠ merge ≠ demo live.
- No Phase A work starts until this gate passes.

## 7-phase execution plan (A–G, after the gate)

Each phase: branch from current `main`, small PR, CI green on exact head, screenshot proof phone (390×844) + desktop, Hark audit, Will phone judgment, merge commit (never squash), verify live demo. One phase at a time.

| Phase | Name | Locks | Exit evidence |
|---|---|---|---|
| A | CI tighten + pin preview to exact commit | 10, 11 | CI runs registry validate, UNVERIFIED injection, Playwright E2E 390×844, offline/update, axe, proof screenshots, and `dist` = `demo` = `preview-slice2` hash compare; `docs/preview-pin.json` + drift check fails CI on mismatch |
| B | Truth / traceability + UNVERIFIED register | 1, 3 | Every scored item has source ID + page; generated UNVERIFIED register; injection tests prove exclusion from score/mastery/readiness |
| C | Job doors + Safety/Torch sign-off | 2, 4 | Door × objective coverage matrix with gaps = 0 or signed out-of-scope; Safety/Torch content flagged for instructor sign-off (never self-certified) |
| D | Math doors + mastery rule | 5 | Watch Twin → Guided → Solo → delayed retrieval; Time-Freeze cannot leak; math property tests; mastery rule written for instructor ratification |
| E | Test Readiness + data integrity | 6, 9 | Blueprint/cut rationale shown (owner/instructor blocker named if missing); export/import round-trip, migration, corruption recovery tests |
| F | Offline PWA + accessibility + device matrix | 7, 8 | Airplane-mode cold start, update without progress loss, storage-loss recovery; WCAG 2.2 AA manual + automated; device matrix logged |
| G | Audit, UAT, parity, freeze/release | 10–14 | Independent audit report, Will UAT script signed against build hash, preview→production parity diff, release bundle archived and tagged |

### Phase A detail

1. Add CI jobs: registry validate; UNVERIFIED injection test; Playwright E2E at 390×844; offline + service-worker update test; axe accessibility scan; proof screenshots uploaded as artifacts.
2. Add a hash compare step: built `dist` must equal committed `demo/` and `preview-slice2/`.
3. Add `docs/preview-pin.json` (commit SHA + asset hashes for the preview) and a drift check that fails CI when the preview no longer matches the pin.
4. No app behavior changes in Phase A.

## Summary

**Complete is not “all screens exist.” Complete = every lock below passes, on the exact build the owner will use, with evidence bound to that build (version + commit/hash + content-pack version), and zero unowned exceptions.** Any later change to scored content, math logic, safety text, offline cache, or progress storage reopens the affected locks.

Enterprise practice supports this framing: Google’s launch checklist spans reliability/failover, backup/restore, security review, repeatable builds, canaries/staged rollout, dependencies and rollout planning — not feature presence alone (verified live, https://sre.google/sre-book/launch-checklist/). NIST SSDF expects defined release criteria, evidence for the shipped artifact, integrity verification and archiving each release (index, https://nvlpubs.nist.gov/nistpubs/SpecialPublications/NIST.SP.800-218.pdf). ISTQB-style exit criteria separate measures of thoroughness (coverage, unresolved defects, failed tests) from binary completion checks (planned tests executed, defects reported, regression automated) (index, https://www.qualityops.cloud/blog/test-exit-criteria).

Thresholds marked **Proposed** are recommended acceptance bars for this app, not values mandated by the cited standards. Standards mostly mandate that criteria be defined, testable and evidenced; the owner/instructor must set the numeric bar before the audit, not after seeing results.

## Findings

### 1. Ranked complete locks (the gate list)

| Rank | Lock | Pass condition (all must hold) | Primary blocker if failing | Phase |
|---|---|---|---|---|
| 1 | **Truth / traceability** | 100% of scored content traces to book/blueprint source; 0 orphan/invented scored items | Book / instructor | B |
| 2 | **Safety & Torch correctness** | 100% safety/hot-work items instructor-reviewed against current authority; hazard/stop-work framing present | Instructor / book | C |
| 3 | **UNVERIFIED quarantine** | UNVERIFIED = visibly labelled, unscored, excluded from mastery/readiness/unlocks/denominators | Code (+ instructor to clear) | B |
| 4 | **Job-door coverage** | Manufacturing, Blueprint EPL-JSI, Installation, Spots, Safety, Torch, Test Readiness each meet predeclared depth matrix; no empty/thin door passed off as complete | Book/instructor for scope; code for delivery | C |
| 5 | **Math cockpit mastery** | Watch Twin → Guided (faded) → Solo (fresh, unaided) → delayed retrieval; Time-Freeze cannot leak/cheat; units/tolerance/step logic verified | Code + instructor (cut/tolerance) | D |
| 6 | **Test Readiness validity** | Readiness score interpretation is defensible: test blueprint, fresh items, stated cut rationale, uncertainty shown; no “guaranteed pass” claim | Instructor / owner | E |
| 7 | **Offline PWA** | Airplane-mode cold start after install; every door/asset works; update + rollback + storage-loss recovery proven on owner-class phones | Code | F |
| 8 | **Phone-first accessibility/UX** | WCAG 2.2 AA over complete processes; 44–48px targets; reflow, contrast, screen-reader, reduced-motion, one-hand/glare usability | Code | F |
| 9 | **Progress/data integrity** | Migration, backup/export/restore, corruption/clock/reset handling proven; no silent progress loss | Code | E |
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
- UNVERIFIED is labelled before answering (not only in review), visually distinct without relying on colour alone, and cannot be the sole content satisfying a door-coverage cell.
- Promotion UNVERIFIED → verified requires verifier + source trace (Lock 1) and is logged; demotion path exists when a source is superseded.
- Export/report lists UNVERIFIED count separately; headline completion % never includes them as done.

### 5. Lock 4 — Job-door coverage completeness

Doors: Manufacturing; Blueprint EPL-JSI; Installation; Spots; Safety; Torch; Test Readiness.

**Acceptance tests**
- Predeclared matrix: door × objective × (Watch/Teach, Guided, Solo/Assess, delayed retrieval) with minimum counts/depth set by instructor/owner before build freeze. Proposed floor: no objective counted complete on recognition-only items; each door has fresh Solo items not seen in Watch/Guided.
- Blueprint EPL-JSI specifically: items require reading the drawing (locate, interpret symbol/note, extract dimension) rather than recalling text about drawings; zoom/pan legibility on phone tested with real sheet density.
- Spots/Installation/Manufacturing: sequence, tolerance, tooling, inspection/accept-reject criteria covered, not only definitions.
- Coverage report generated from content IDs (not hand-written), showing gaps = 0 against matrix or signed out-of-scope list.

### 6. Lock 5 — Math cockpit: Watch Twin / Guided / Solo / Time-Freeze

Evidence: Dunlosky et al. (2013) rated practice testing and distributed practice high-utility across ages/abilities/tasks; elaborative interrogation, self-explanation and interleaved practice moderate (index, https://pubmed.ncbi.nlm.nih.gov/26173288/). Worked examples help novices, then guidance should fade as expertise grows — continued full guidance can become redundant (index, https://c4lr.com/patterns/worked-examples/). Retrieval-practice meta-analysis (Rowland 2014, via secondary summary) found testing > restudy, larger with feedback (index, https://teachingdb.com/source/rowland-2014-testing-vs-restudy-meta).

**Acceptance tests**
- **Watch Twin:** fully worked twin problem (different numbers, same method), every step shown with rule/why, units carried, final check (reasonableness/tolerance). No step hidden behind tap that a screen reader misses.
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
- Update test: vN → vN+1 with existing progress; user is told update is ready, applies without progress loss, version shown matches; failed/partial update rolls back or recovers, never white-screen.
- Storage-loss test: clear site data / simulate eviction; app detects, explains, restores from export/backup if available, and does not fabricate progress.
- Install guidance for iOS home-screen + Android install; test on owner phone class + one low-end Android + Safari iOS. Cache size/storage quota displayed or bounded.

### 9. Lock 8 — Phone-first accessibility & usability

WCAG 2.2 success criteria are testable statements; conformance levels A/AA/AAA, with AA the usual organizational target; conformance applies to full pages and complete processes, not cherry-picked screens (index, https://www.w3.org/TR/2023/PR-WCAG22-20230720/ plus secondary AA summaries). Practical phone bars from index sources: 24×24 CSS px WCAG AA target minimum, 44×44 AAA/Apple default, 48dp Android; 4.5:1 body-text contrast; reflow at 320 CSS px.

**Acceptance tests**
- WCAG 2.2 AA audit over complete processes: install→learn→Guided→Solo→readiness→export. Automated scan + manual keyboard/screen-reader (VoiceOver/TalkBack) pass; automated-only ≠ pass.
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

## Could not verify

- The actual app, book, blueprint set, EPL-JSI definition, real test blueprint/cut score, owner phone/OS, and current preview/production state were not in the mission materials; this report defines the gates, it does not certify the current build against them.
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
