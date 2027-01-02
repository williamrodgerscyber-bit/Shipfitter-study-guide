# Agent decision log

> **Update 2027-01-02 (F-AUTO-01, Will's authority in AGENTS.md "Owner authority"):** builders merge their own green, verified PRs with a merge commit (never squash) and verify Pages; build tasks finish on the automated done record in `docs/agent/APPROVAL.md` (checker = separate session, or automated evidence after 24 h); P15/P59/P63 are **end gates** — pending Will's judgment of the finished phone demo, no exact words needed, never blocking building (approval order: `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/chatgpt-autonomous-playbook-2027-01-02.md`). Lines below that say "never merge by automation", "Will's merge word", "verbatim approval" or that Will gates block work are superseded. Privacy, truth-lock and no-money/no-secrets rules are unchanged.


## 2026-12-28 — P01 app-repository reconciliation

Scope: public app repository `williamrodgerscyber-bit/Shipfitter-study-guide`. The private `shipfitting-study-system` repository remains the source for book/blueprint material only and is not edited or used for app-task claims.

1. **Task authority:** `AGENTS.md`, `STATE.json`, `TASKS.json`, `LOCKS.md`, `COVERAGE.md`, `DEFAULTS.md` and the computed prompt are authoritative. Work only the `agent-next` task or an unexpired claim. P01 is claimed in this repository on `agent/P01-reconcile-app-plan`, draft PR #14.
2. **Build/proof:** `npm run build` creates `dist/` only. Synchronize `dist/` to both `demo/` and `preview-slice2/` before `npm run proof`. Proof checks local three-tree parity and regenerates proof artifacts; it does not copy folders or verify live GitHub Pages. `preview-slice1/` remains an older build.
3. **Proof evidence:** the current evidence manifest's `sourceCommit` is `bf29774e6b9e6f52423af6d959ec8b028309a015`, stale relative to PR #12 head `6c906051e438fed7590e8ae25077eae0c55bb7de`. Do not rewrite that label by hand; regenerate proof on the exact commit.
4. **CI boundary:** current CI runs typecheck, tests and build. Adding proof to CI requires Playwright Chromium installation and a non-mutating proof-check path, or an explicit decision to regenerate and commit proof outputs. Main branch protection is a GitHub setting, not a source-code change.
5. **Existing tests:** seeded math generator tests, export/import with backup, bad-version/draft rejection and migration-garbage tests already exist; validation is exercised by `npm test`. The missing validator rule is a real source trace for every `VERIFIED` door.
6. **Architecture:** registry data is already in `registry.ts`, `mathDoors.ts` and `jobDoors.ts`; shared math shell is `MathCockpitShell.tsx`; `TestScreen.tsx` owns TestScreen, MixedRunner and PrintScreen; five CSS files already document ownership. No speculative rename, data move or CSS merge is authorized.
7. **PWA:** app-shell/assets/manifest/icons precache, network-first navigation, manifest/theme/start URL and icon variants already exist. The missing feature is an explain-before-reload update prompt requiring coordinated `src/main.tsx` + `public/sw.js` changes and cache-upgrade proof.
8. **UNVERIFIED:** no answer drill for unconfirmed book facts. Generic practice may remain playable and answer-checked, but it stays unscored and cannot be represented as verified content.
9. **Source verification:** a human verifier must inspect the exact book page or blueprint revision. Corrections go through private repo1 first; only sanitized public-safe results may be ported to repo2. Preserve all open items in `docs/agent/COVERAGE.md`.
10. **Human gates:** current PR #12 remains at Lock 12 Hark audit, followed by Lock 13 Will phone judgment. No merge until both are recorded and Will gives the merge word. P14A→P14→P15, P58→P59 and P62→P63→P64 dependencies remain unchanged.

No other book fact, blueprint fact, instructor clarification, safety value, tolerance or test pass standard was promoted by this documentation reconciliation.

11. **Resolved Chapter 1 page-range flag:** public `docs/agent/COVERAGE.md` previously marked the Chapter 1 range UNVERIFIED because two summaries conflicted. The private repo1 source trace `quality-control/SOURCE-TRACE-CHAPTER-1-2026-12-25.md` reconciles the range as pp. 44–61, with p. 62 identified as the Chapter 2 title page. The public coverage line now records only that sanitized result and its private trace path. No page content, exercise answers or source images were copied. All other open gates remain in `COVERAGE.md` until their own source/instructor evidence closes them.



## 2026-12-29 — Title-only rule for anything not sure

Will's decision: "Anything that he is not sure of just make a title. Not sure inside of the game do not let it stop the process. I will figure it out in the game as long as the game is made correctly. Use your best logic."

1. Every topic in `src/data/topics.json` now opens a screen. The two VERIFIED topics open their existing full lesson. Every UNVERIFIED or LOCKED topic opens a title-only page (`src/components/TopicPlaceholder.tsx`) with the topic title and group, and a plain note that no lesson, method, values or answers are there yet and nothing is scored.
2. A missing book or instructor answer is no longer a blocker for building the rest of the game. Record the open question in the instructor question pack, leave the topic as a title-only placeholder, and keep building other topics and screens.
3. Title-only pages never invent or drill facts, methods, values, tolerances or answers, and never count in scoring, mastery or readiness.
4. Deep link: `?view=topics&topic=<topic id>`. Back returns to the full topic list (`?view=topics`).

## 2026-12-29 — P03 baseline audit and one source truth

1. One source truth for the app is `src/` on `main`. `demo/` and `preview-slice2/` are build outputs; `preview-slice1/` is frozen history; `proof/` and `docs/proof-cockpit-v4.md` are generated evidence; the look pictures are layout reference only.
2. AI Studio is retired as a source. No AI Studio project is present in repo2; only `metadata.json` and a `vite.config.ts` comment remain. Do not merge or deploy from a separate AI Studio copy.
3. All old branches are not kept as active source. They stay as history; merge only open PR #19 and PR #20 with Will's word, and do not delete remote branches without separate cleanup approval.
4. The audit report is `docs/agent/BASELINE-AUDIT-P03.md`. P03 is claimed on `agent/P03-baseline-audit`, draft PR #21.
## 2026-12-29 — P02 repo1 corrections and instructor question pack

1. `docs/agent/INSTRUCTOR-QUESTION-PACK.md` is the single public list of open questions for Will, the instructor, or a clearer book/blueprint page. It contains only sanitized questions derived from `docs/agent/COVERAGE.md` and the public title-only rule; no private book, blueprint, handwritten, or source text was copied.
2. Corrections still happen in private repo1 only. No source value, tolerance, method, answer, or safety rule was changed or promoted in repo2 by P02.
3. Every open item keeps its topic title-only and unscored under Will's 2026-12-29 rule. An open answer does not block P02, P03, P04, or later build tasks.
4. P02 is claimed on branch `agent/P02-repo1-corrections`, draft PR #20.

## 2026-12-29 — P05 app shell

1. New app shell screens are Home, Today, Tracks, Mistakes, Progress, and Settings (`src/components/AppShellScreens.tsx`, `src/app-shell.css`). The app version and build label are `app-shell-p05-2026-12-29-1`.
2. Tracks use a new pack `data/packs/tracks.json` (17 open title-only tracks: 13 book chapters, 3 blueprint groups, 1 classroom routine) built from the P04 coverage ledger. Schema and validator: `data/schema/tracks.schema.json`, `npm run validate:packs` (CI step). All 447 rows remain unverified placeholders; nothing is invented or drilled as an answer.
3. New shell screens do not use or show points, levels, locks, scores, streaks, pass/fail, or grades. Every track is open; new-save counts are zero.
4. Old screens and routes stay reachable: old home at `?view=lessons`, tests, mixed practice, print, topics, and topic pages are linked from Home and Today.
5. `demo/` and `preview-slice2/` are not rebuilt by P05. P05 is claimed on `agent/P05-app-shell`, draft PR #23.


## 2026-12-30 — Owner-authorized P14A independence from held P11

Will explicitly authorized removing P11 from P14A's dependency list while retaining P11 as `waiting_owner`/held and title-only. Rationale: LOCKS.md already states that title-only topics and steps never block the build or other lessons. P14A is a repository privacy gate and does not require the unresolved P11 J0039J three-run extent lesson. P14A therefore depends only on completed P12 and P13. P11's acceptance text and acceptance hash remain unchanged; its three-run criterion is not marked satisfied, and no P11 lesson content is promoted. The owner authorization changes task eligibility only; it is not authorization to merge, deploy, publish, or release.


## 2026-12-30 — P14A clean-history pass and P14 deployment preparation

1. Will authorized a public-repository history rewrite using GitHub Actions and the Actions-provided `GITHUB_TOKEN`; the private `shipfitting-study-system` repository remained read-only and untouched.
2. GitHub Actions cleanup run 52740244583 created root commit `700a4ececfdcc8463a3891e460d5570aef0fb6a4` with no parents and exact tree `f85e07f399b1304864ec8fa33be299e8bfa524e4`, matching the sanitized PR #36 head tree. It force-updated `clean-main` and `main`, then removed all other public branch refs and all tags.
3. Final ref audit showed only `refs/heads/main` and `refs/heads/clean-main`, both on the clean history, and no tag refs. GitHub-managed `refs/pull/*` remain controlled by GitHub; they are not branch/tag refs and were not fetched by the Actions checkout heads/tags refspec used by P14A.
4. P14A Privacy Gate run 52740660100 passed on `656b73d7e90d8f03214533a746f43dc0e5666fc9` with zero findings. Both planted canaries were rejected; source-map and image-metadata checks passed.
5. Full CI run 52740660134 and Agent Check run 52740660118 passed on the same commit. P14A is marked done with the exact run evidence. P14 is claimed on `clean-main` for the public Pages build/deployment and live verification.
6. PR #36 was closed as superseded by clean history, not merged. Its sanitized tree was preserved exactly; the old commit ancestry is no longer reachable through public branch/tag refs.
7. P11 remains `waiting_owner` and title-only. Its acceptance wording/hash and three-run criterion remain unchanged and unsatisfied.


## 2026-12-30 — P14 Pages deployment and phone verification hold

1. P14A is done after the parentless clean-history rewrite and repeated zero-finding privacy scans. P11 remains `waiting_owner`/title-only with its acceptance text/hash unchanged.
2. P14 Pages run 52741391374 succeeded on main commit `4b616ca6a9e9470e1711d784397727b7b128106d`. It rebuilt the tracked `demo/` and `preview-slice2/` outputs from `src/`, reran P14A on the generated deployment tree, uploaded the `github-pages` artifact and completed deployment.
3. Artifact 18237121367 was inspected: `demo/index.html` title is Shipfitter Trainer, its build label is `app-shell-p10-2026-12-30-1`, and `demo/sw.js` uses the same service-worker cache version. The exact phone URL is `https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/demo/`.
4. P14 remains `verify`, not done. The Pages action and artifact are verified, but this execution environment could not directly GET the github.io endpoint or perform a hands-on phone/offline session. Will's phone-side live/offline confirmation remains the final P14 check.
5. Pages workflow now deploys only when app/build paths change; ledger-only evidence commits do not trigger redundant deployments.


## 2026-12-30 — Latest clean-main verification checkpoint

1. The aligned `main` and `clean-main` heads are `9f965f7862edc68c60bd9ce32142cdf3e0a42539`. Full CI run 52741791474, P14A run 52741791562 (zero findings), and Agent Check run 52741791642 all passed on that exact SHA.
2. The latest Pages deployment remains successful run 52741391374, which deployed SHA `4b616ca6a9e9470e1711d784397727b7b128106d`. The `demo/index.html` and `demo/sw.js` blob SHAs at that deployed commit are byte-identical to the same paths at latest main; the build label and service-worker version are both `app-shell-p10-2026-12-30-1`. The intervening 9f965 commit only changes the Pages path filter and task/decision evidence, not app source or demo assets.
3. GitHub's Pages deployment job and artifact are successful and verified. Direct GET of the public github.io URL and physical phone/offline use could not be verified in this execution environment. P14 therefore remains `verify`, not `done`, until the actual live phone/offline check is completed.
4. P11 remains `waiting_owner`/title-only; its acceptance wording/hash and unresolved three-run criterion remain unchanged.


## 2026-12-30 — Final P14 deployment and generated-demo verification

1. The final one-time clean-history workflow is absent. The only remaining workflows are `agent-check.yml`, `ci.yml`, `p14a-privacy.yml`, and `pages.yml`. The public repository has only `main` and `clean-main` branch refs, aligned to the generated-demo commit; no tag refs remain.
2. Pages workflow run 52742308166 completed successfully. It built the current source, regenerated `demo/` and `preview-slice2/`, ran P14A on the exact generated deployment tree, uploaded artifact 18238200478, and deployed it. The artifact SHA-256 is `5376e4f0628cccd45655b4f2524216f4150de5c16861e58c7d12cb6057eb0329`.
3. The artifact was downloaded and inspected. `demo/index.html` has title `Shipfitter Trainer` and build metadata `app-shell-p10-2026-12-30-2`; `demo/sw.js` has the same cache version. The app's generated JS/CSS assets are present.
4. The Pages workflow created generated-demo commit `3af3e8d0596578cc2d889cad2095e489101a08a3`; `main` and `clean-main` are aligned to it. P14A run 52742562462, full CI run 52742562449 (all 17 checks), and Agent Check run 52742562504 passed on this exact commit.
5. The phone demo URL is `https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/demo/`. Pages action success and artifact contents are confirmed. A direct live HTTPS GET could not be performed: web viewer marked the URL inaccessible and the execution container's HTTPS request failed DNS resolution with `Temporary failure in name resolution`. This is not evidence of a site failure; it means public-network/phone/offline verification remains open. P14 stays `verify`, not `done`.
6. P14A remains `done` with exact run evidence. P11 remains `waiting_owner`, claim null, and title-only; its acceptance wording/hash and unsatisfied three-run criterion are unchanged.
7. The private `shipfitting-study-system` repository remains untouched/read-only.


Owner authorization — 2026-12-30: Will authorized autonomous development, merge and deployment and directed that rough ideas be treated as design vision. P15 remains an exact-version personal acceptance gate; it no longer blocks parallel demo development. Former P15 development dependencies now require P14A instead. P59 still requires P15 and P58; no personal phone acceptance is inferred. P14 remains verify until actual HTTPS/offline evidence. All public deployment privacy controls and final release gates remain intact.


## Owner scope update — 2026-12-30 (supersedes conflicting earlier curriculum/UX wording)
Primary mission: independent performance of each shipfitter math type, especially blueprint distance recognition, common reference/axis, signed offsets, operations, units and direction. Teach recognition → ordered procedure and why → by-hand different-number worked twin → exact calculator keys and equals sequencing → guided follow-along → independent blank open-book drill → mixed practical drills. Repeat with fresh synthetic numbers. No mandatory quizzes, scores, levels, forced proficiency checklist or memorization. Mistakes reteach the exact broken instruction using different numbers and resume. Record demonstrated skills quietly, never infer mastery from opening a lesson. Optional open-book test stays separate. Procedure sheets and nine-skill evidence per verified topic; unverified book content title-only, explicitly generic exercises unscored. Preserve all existing source and privacy locks.
Secondary practical modes: Manufacturing (pre-made piece rotate/flip, identity and welder-ready markings); Installation (position and orient in classroom/boat, verify EPL/JSI/drawing, arrows/joint/reference); Spots/Dots (drawing and math to physical marks); Reverse Spots/Dots (existing marks to measurements and drawing references). Each teaches, guides, drills independently and reviews mistakes. Shared math assistance uses different numbers, never returns a job answer, resumes exact saved task. These are owner design requirements, not verified company procedures. Standalone safety/PPE deferred: P20 parked, removed as a prerequisite; do not remove essential technical accuracy/privacy or live release checks. Prioritize math and blueprint distance before other curriculum and simulator expansion. Mobile: no paper overlap, clipped inputs or misleading red selection X.
