# AI handoff — Shipfitter Trainer (for ChatGPT/Codex working alone)

By Hark, Sat 2027-01-02 (EST); updated the same day by F-AUTO-01 (autonomous build path, Will end gates). Self-contained. **Current repo files beat this note**: if `AGENTS.md`, `TASKS.json`, `LOCKS.md` or `DEFAULTS.md` differ, they win; fix this file in your next PR.

Repos: this one (`williamrodgerscyber-bit/Shipfitter-study-guide`) is **public**. The book/blueprint source is the **private** `williamrodgerscyber-bit/shipfitting-study-system`. Never copy private pages, images or long text from it into this repo.

---

## Math-first queue update · F-MATH-05

The owner’s math-only build-first locks supersede the legacy full-course order and snapshots below. Follow STATE.math_first and the computed queue. F-MATH-05 introduces a shared teaching screen on decimal-inch tenths. F-MATH-06 through F-MATH-11 cover the remaining math sequence and release checks. P58 retains its original acceptance and points to that math evidence. Excluded chapters and their composite audits are parked, with original acceptance unchanged. The personal end gates remain pending. Do not turn a verified slice into a completed demo claim.

## 1. Goal and definition of done

**Goal:** Will becomes proficient, on his own, at shipfitting math and blueprint reading as taught in his *Shipfitting Fundamentals* book (Electric Boat training) and the training blueprint packet.

Done means all of these are true on the live `/demo/`:

| # | Done when |
|---|---|
| D1 | Every scored topic is **VERIFIED against the book** (page cited) and matches `src/data/topics.json` + the registry scored set (test `topics.test.ts`). |
| D2 | **Teach before asking**: recognize → steps and why → by-hand twin with *different* numbers → calculator keys → guided → blank → mixed. |
| D3 | **Any correct method accepted** (any valid divisor or common bottom; partial reduction then "reduce again"). |
| D4 | **No answer giveaways**: never shows the value of the learner's assigned box; a miss reteaches with different numbers and resumes. |
| D5 | **Spaced review and mixed problems** exist (P44), as a study aid, never as a score or gate. |
| D6 | No XP, level, streak, score, pass/fail, or "scored" text shown to the learner (LOCKS). |
| D7 | Plays cleanly as a learner on a phone at **412×915 and 360×800** (section 3.5). |
| D8 | Then, and only then, Will judges the finished phone demo (end gates P15, P59; P63 laptop only if he likes it). You never approve for him, and you never wait for him while building. |

---

## 2. Roles and permissions

| Who | Does |
|---|---|
| **ChatGPT/Codex** | Main builder. Runs the queue (`node scripts/agent-next.mjs`) autonomously, one claimed task at a time. |
| **Hark** | Independent learner play-tester (412/360 px, real taps, screenshots) and builder **only** of tasks it claims with its own CLAIM PR. A Hark audit is a valid checker ≠ builder. |
| **Will** (owner) | Book and instructor answers, phone judgment, approval at P15/P59/P63. |

**Owner authority** (Will, recorded in `AGENTS.md` "Owner authority" and `docs/agent/APPROVAL.md`):
- 2026-12-30 12:22 EST: "No need to ask for my word to merge, deploy, or anything. You have authority to do whatever is needed"
- 2027-01-02 10:33 EST: "Not need my exact words to approve. Make it so it can work autonomously, flawlessly."
- 2027-01-02 approval order — **source files (do not edit)**: `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/shipfitter-chatgpt-base-2027-01-02.md` and `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/chatgpt-autonomous-playbook-2027-01-02.md`, section "Approval order — Will 2027-01-02": "P15/P59/P63 do not block building. Nothing needs Will's exact words until phone demo completely done and judged. No approval before complete demo. Desktop/laptop only if he likes finished demo."

Where older lines in the playbook say "STOP Will judgment" after a slice or "merge after Will word", the approval-order section and the 2026-12-30 authority win: keep building and merging; Will judges once, at the end.

**What that means:**
- Builders **mark ready and merge their own green, verified PRs** (every check run on the exact head green, play-checked per 3.5) with a **merge commit, never squash** (PR #51 was squash-merged; don't repeat), then verify the live Pages deploy (3.4).
- `done` uses the **automated done record** in `docs/agent/APPROVAL.md`. Checker ≠ builder means a separate session (fresh ChatGPT/Codex session or Hark); if nobody checks within 24 h, the automated evidence is enough. It never deadlocks the queue.
- **Still never:** spend money; commit secrets/tokens; publish private textbook or blueprint images, or page text beyond short cited facts; publish handwriting or Will's written answers; teach anything not book-verified; skip the P14A privacy gate; override or merge another agent's **live** claim (claims older than 48 h may be taken over after a comment on its PR); edit a task's `acceptance` (hash-checked).
- `docs/CONTINUE-SHIPFITTER-APP.md` "Never merge by automation" (2026-12-28) is superseded (banner added there).

**End gates — what the repo says now (F-AUTO-01, 2027-01-02):**

| Gate | TASKS.json | Depends | Rule |
|---|---|---|---|
| P15 | `todo`, `gate: will_end` | P58 (finished demo live) | Will plays the **finished** phone demo and judges it. `approval_status`: pending Will's judgment of finished phone demo. |
| P59 | `todo`, `gate: will_end` | P58, P15 | Final demo approval of the exact version/commit, when Will likes it. Then P60 freeze → P61–P62 download. |
| P63 | `todo`, `gate: will_end` | P62 | Desktop/laptop acceptance, only if Will liked the finished demo. |

Nothing on the build path depends on an end gate; only P60–P62 and P64–P65 (`ships_after_judgment: true`) do. `agent-check` and `node scripts/check-autonomy.mjs` fail otherwise. `agent-next` never returns an end gate as work; it prints `WAIT_WILL P15` only once everything before it is done. No agent claims, self-approves or marks them done. `STATE.json`: `end_gate_status` = "pending Will's judgment of finished phone demo", `approval_record` = `null` until Will approves.

---

## 3. How to work

### 3.1 Queue
1. `AGENT_NAME=<you> node scripts/agent-next.mjs`: RESUME your unexpired claim; else the lowest-ID ready `F-*` fix (or TAKEOVER of an expired claim); else CHECK a `verify` task you may check (separate session now, anyone after 24 h); else the **lowest-ID ready `todo`**. End gates are never returned as work. `blocked`/`waiting_owner` carry a `safe_default` and nothing depends on a `waiting_owner` task.
2. Read `AGENTS.md`, `docs/agent/{STATE.json,TASKS.json,LOCKS.md,COVERAGE.md,DEFAULTS.md}` and `docs/agent/prompts/<ID>.md`. Do only that prompt.
3. Claim: branch `agent/<ID>-slug`, draft PR `CLAIM <ID> — …`, TASKS.json `status: in_progress` + `claim {agent, branch, claimed_at, expires_at (+48h), pr}`.
4. New task = TASKS.json entry (`id,title,phase,depends,status,claim,evidence,acceptance,prompt,acceptance_sha256`) + prompt file + progress file. Hash: `node -e "console.log(require('crypto').createHash('sha256').update(process.argv[1]).digest('hex').slice(0,16))" "<acceptance>"`
5. Same PR: typed `evidence` (commands, results, commit, pr, url, version, checker, `verify_started_at`), `docs/agent/progress/<ID>.md`, status `verify`, `"evidence_rule": "docs/agent/APPROVAL.md"` on every new task. Merge it yourself when green. `done` follows `docs/agent/APPROVAL.md` (a `CHECK <id>` task from agent-next).

### 3.2 Commands (`package.json`, CI order)
`npm ci` · `npm run typecheck` · `npm test` · `npm run validate:coverage` · `npm run validate:packs` · `npm run build` · `npx playwright install --with-deps chromium` · `npm run check:p06` … `check:p10`, `check:p13` · `npm run check:p14a` (privacy; after build) · `node scripts/agent-check.mjs` · `node scripts/check-autonomy.mjs` · `node scripts/agent-next.mjs` · learner play-check `node scripts/play-check.mjs --task <ID> --out docs/agent/evidence/<ID>/play-check.json --shots /tmp/shots` (after build). Workflows: `ci.yml`, `agent-check.yml`, `p14a-privacy.yml` (PRs, `agent/**`), `pages.yml` (deploy).

### 3.3 Version bump (app changes only)
Same string in `src/version.ts` (`APP_VERSION`), `index.html` (`shipfitter-build` meta), `public/sw.js` (`VERSION`). On conflict take the higher bump.

### 3.4 Deploy and verify live
- Pages deploys from **main only**, on pushes touching `src/ public/ index.html package*.json vite.config.ts scripts/ data/ preview-slice1/ proof/` (not `docs/`). It requires P14A `done` and P14's claim branch `main`, rebuilds `demo/` + `preview-slice2/`, runs `check:p14a`, and the bot pushes **"Build sanitized Shipfitter demo for Pages"** to main. Pull after it.
- Live check at `https://williamrodgerscyber-bit.github.io/Shipfitter-study-guide/demo/`: `shipfitter-build` meta and `sw.js` `VERSION` equal yours; `assets/index-*.js` matches main's `demo/assets/`; grep that bundle for a string you added or removed.

### 3.5 Learner play-check (required before claiming it works)
Play as a learner in Playwright Chromium, mobile + touch (DPR ~2.6), at **412×915 and 360×800**: tap, type, make deliberate mistakes, try a valid alternative method, and look at every screenshot. Minimums: **instructions ≥16px, labels ≥14px, badges ≥12px, every tap target ≥44×44px**, no clipped inputs, no overlap, no horizontal scroll, no misleading red. `scripts/play-check.mjs` measures these on 34 screens per size and records `play-check/v1` JSON; still look at the screenshots. Passing scripts alone is not a play-check (lesson of 2026-12-28).

---

## 4. Content rules

- **The book (and blueprint packet) is the source of truth; an instructor answer overrides the book.** Status words: **VERIFIED** (read on the page, page cited), **UNVERIFIED** (title-only, never drilled, never an answer key, never scored), **CONFLICT** (book disagrees with itself; stop-and-ask).
- Exactly **5 practice questions per section**; random fresh numbers; never solve the book's own exercises.
- No invented numbers, scenarios, tolerances or EB wording. Label your own additions "Teaching explanation (not book text)".
- Generic practice may stay playable but unscored and labelled (LOCKS 2026-12-23 workaround; 2026-12-29 title-only rule — see 6).

### 4.1 Truth-locked (still locked in `topics.test.ts` — do not teach as fact)
Preheat group, heat input formula, technique-sheet range, backing strap (S = ½T), tolerances (no rounding), landing/bevel/root, frame spacing Virginia/Columbia **values**, conversion chart values, RFR frame-web exception, J0039 J/E vs K/F, six manufacturing markings, GAP syllabus. Unlocking any of these is its own task with the page cite.

### 4.2 Newly VERIFIED (Hark textbook verification, 2026-12-30)
Source: private repo `williamrodgerscyber-bit/shipfitting-study-system`, draft PR #58, file `quality-control/verification/frame-spacing-and-reference-math-2026-12-30.md`. Cite that path plus the book page.

| Now VERIFIED | Pages |
|---|---|
| Ch10 frame-line rules: FWD = bow, low FR numbers left; frame lines 1–5 ft apart; Virginia web side (FR 65 and forward → AFT side; FR 66 and aft → FWD side) | 326–327, 335 |
| Add/subtract boxes: FWD on LEFT add / on RIGHT subtract; AFT on LEFT subtract / on RIGHT add; "draw a picture" strategy; web thickness zero in 10b | 330 |
| Worked Examples 1–4 (printed answers re-added and correct) | 330–332 |
| A chart row's distance applies to **each** frame space in its FROM–TO range (shown by examples, not worded) | 328 + 330–331 |
| Web side / ZERO point rule with red dots | 335 |
| Full **.500"** web examples (crossing case reduces the measurement; no half-thickness rule printed) | 336 |
| Lines of the ship, AMA/BMA, water/buttock lines every 4 ft, midship FR 65–66, PRF/RFR | 63–76 (some faint) |

**Chart values** (Virginia p.328, Columbia p.329) are verified in the private report. The book footnote says they are "for training purposes only and do not represent actual numbers." You may use the few rows a drill needs as short cited facts (page + report path) in a task that unlocks `frame-spacing-*`; never paste the full chart or a page image. If unsure what the privacy gate allows, point to the private report instead of copying values.

**Still CONFLICT:** RFR 77 (pp.66, 327, 335) vs RFR 65 (p.73). Learner UI shows only the placeholder **"Frame-web exception — waiting on instructor"** (PR #46, topic `uv-frame-web-exception`). Instructor question Q01.

**Still UNVERIFIED (gaps in the report):**
- Faded pp.66 (interval bullet under highlighter), 69, 70, 72, 73, 74 — needs a clear photo from Will.
- p.337 Exercise 3 "FR 6S" (8 or 5?).
- Side-of-web rule for midship FR 100/101 (Columbia-style) — not printed.
- Same-side fixture case (is web thickness added or ignored?) — not printed.
- 10d part (b): what the printed dimension means and what "the appropriate measurement" is.
- Also: "AT MIDSHIP", FP, AP undefined; FWD arrow points right on p.337 (trap).

---

## 5. Current state (checked Sat 2027-01-02 ~10:30 EST)

- `main`: `c8af3cea` (bot build after merge `01262b1` of PR #52). CI, Agent Check, P14A, Pages all green on `01262b1`.
- Live build: `app-shell-p17-paper-math-v2`; live `sw.js` VERSION matches; bundle `assets/index-kOkaFtD_.js` = main's `demo/assets/`.
- `agent-check`: OK, 71 tasks. `agent-next`: **NEXT P18**; waiting/blocked: P11 (J0039, waiting_owner), P20 (safety parked by owner).
- In `verify`: P14 (needs public HTTPS/offline evidence), F-P15-03, F-RFR-01, F-MATH-01, F-MATH-02, F-MATH-04.

**Open PRs**

| PR | Branch | Owner | Note |
|---|---|---|---|
| #35 | agent/P14-demo-deploy | ChatGPT (P14 claim, expired 2026-12-31) | Draft, conflicts, based on `agent/P11-rebased-main`. P14 now deploys from main; likely close after recording. |
| #50 | refactor/shipfitter-procedure-manual | unrecorded (no TASKS entry) | Draft, "No merge or deployment" in its body. Don't touch without a claim. |

**Recently merged:** #39 P17 calculator, #42 look upgrade, #46 RFR placeholder, #47 frame/axis drills, #48–#49 F-MATH-01/02 (2026-12-30/31), #51 Paper Math, #52 F-MATH-04 (2027-01-02).

**Update (F-AUTO-01, 2027-01-02):** #35 closed (P14 deploys from main; its work is superseded). #50 left open as a draft; ChatGPT's playbook step 0–1 is to rebase it onto main and build the Subtracting Feet/Inches slice — if you take it, claim it with a TASKS entry first.

**Next, in order** (what `agent-next` returns):
1. **Fix tasks** now in TASKS.json: F-P15-01, F-P15-02, F-P15-04, F-P16-01 … F-P16-08, F-P17-01, F-P19-01 (depend P14A, P16, P17: all done), ahead of P18. F-P15-04 carries the rest of the audit's old "F-P15-03" (shorter Home + Install) because F-P15-03 is the look upgrade.
2. **CHECK** the `verify` backlog (P14, F-P15-03, F-RFR-01, F-MATH-01/02/04, F-HANDOFF-01, F-AUTO-01) per `docs/agent/APPROVAL.md`. Failing play-checks become new `F-` tasks.
3. P18 → P19 (P21 depends on P16, P17, **P18, P19**).
4. **P21 Ch1 Math 1a–1g**, then P22–P43, **P44 spaced review/mixed**, P45–P58 (finished demo live).
5. `WAIT_WILL P15`: Will judges the finished phone demo (end gates, section 2).
6. Promote Ch10 topics to VERIFIED per 4.2 (a new F-task; touches truth-lock test).

### 5.1 Learner findings (Hark audit #2 of 0c88591, 2026-12-30), re-checked by reading main c8af3ce code

"Unknown" = needs a play-check; code alone can't tell. Use the acceptance column (then hash it) when you add the task.

| Task | Finding | Status | Acceptance sketch |
|---|---|---|---|
| F-P15-01 | "Scored (VERIFIED)", "Clean reps only", "VERIFIED · scored", "N steps checked" shown; Test opens on "Cheat" tab | **Still open** (TestScreen, HomeScreen, CockpitParts, data/topics.ts, App.tsx) | No score/scored/clean-reps/"N of M checked" in learner text; Test opens on the paper |
| F-P15-02 | Job-door correct choice listed first, no shuffle; spotlight marks it | **Still open** (engine/jobDoors.ts) | Seeded option shuffle saved for resume; no pre-choice spotlight |
| F-P15-04 | No in-app Install; Home ~4.9 screens | Install **still open**; Home unknown, likely open | Home ≈ 1 screen (hero, Continue, math, More); `beforeinstallprompt` button |
| F-P16-01 | Ft-in Guided has no step-1 input (dead end) | Unknown | 20 random correct plays per ft-in door reach "complete"; Skip/Check never strand |
| F-P16-02 | Frac→Dec accepts 0.5, then rejects "5" (wants 0.500) | Unknown; needs Will (6) | State expected form before step 1 or carry the accepted form; test denominators 2–32 |
| F-P16-03 | Partial reduction rejected with false "divisor must fit both…" | Message **still open** (registry.ts:98); logic unknown | Any common divisor >1, then "reduce again"; teach finding a divisor; twin with a real reduction (e.g. 12/16) |
| F-P16-04 | Decimal point drawn below the answer row | Unknown | Answer row reads the true sum with the point inside (snapshot test) |
| F-P16-05 | Solo pre-prints points and columns | Unknown | True blank grid; learner places points |
| F-P16-06 | 2nd miss shows "Correct value: …"; empty Check counts as "Unit" miss | Reveal **still open** (MathCockpit.tsx ~104, ~696); empty Check unknown | Empty = "Fill the box first", counts nothing; 2nd miss reteaches with other numbers, never reveals; error kind by step type |
| F-P16-07 | VERIFIED ft-in/frac-to-dec show "Common bottom… UNVERIFIED generic practice"; red chips | Subtitle **still open** (MathCockpit.tsx:898); red unknown | Correct subtitle per door; red only for a real miss |
| F-P16-08 | FAB shows "SAMPLE ADDRESS" beside inputs; copying only | **Still open** (engine/mathDoors.ts) | No answer beside inputs; question above model; ≥1 signed-distance step, fresh numbers |
| F-P17-01 | Several calculator controls; keypad clipped | Controls **still open** (Calculator.tsx, MathCockpit.tsx); clipping unknown after #39 | One control; all key rows + display visible at 360 and 412; keys shown once |
| F-P19-01 | "Time-Freeze", "Mistake Ledger", "active shipyard freeze", "Scout", "Integer math only"; Search/Settings say UNVERIFIED is "never drilled" while Adding Fractions plays | **Still open** (MathCockpit, registry, AppShellScreens, freeze.ts) | Plain words ("Follow along", "Steps"); Search/Settings claims true |
| (#42) | Text sizes, 44px taps | Fixed per Hark check 2026-12-30 | Re-check every new screen |

---

## 6. Waiting on Will / instructor — never blocks (safe default meanwhile: **don't score it**)

| Decision | Default until answered |
|---|---|
| Lowest terms in one step, or stepwise allowed? | Accept any valid divisor and offer "reduce again"; score only the final lowest-terms answer. |
| Key table: ½ printed as .5 or .500? | Accept both; say the form you expect before asking. |
| Adding Fractions: playable generic practice (2026-12-30 scope) or title-only (2026-12-29 rule)? In Mixed drill? | Keep it unscored and labelled; take it out of Mixed drill; make Search/Settings text true. |
| Method wording for finding a divisor / common bottom | Label as "Teaching explanation (not book text)"; don't score the wording. |
| Ch2 §2a–2b reference-math wording (FAB distance) | Generic unscored practice only. |
| RFR 77 vs 65 (Q01) | Placeholder only (PR #46). |
| Calculator (COVERAGE.md): regular calculator; test is open book, open notes, calculator; any correct fraction method; **exact model/keys open (Q02)** | Basic four-function keys only; no scientific keys assumed. |
| Faded pages, FR 6S, midship 100/101, same-side web, 10d(b) | Title-only / unscored. |

Questions live in `docs/agent/INSTRUCTOR-QUESTION-PACK.md` (Q01–Q21). Add new ones there.

---

## 7. Stop and ask (when blocked)

1. **Never guess** a book value, rule, wording or answer; never pick a side of a CONFLICT.
2. Record the exact blocker in that task's TASKS.json entry (`status: blocked` or `waiting_owner`, evidence `results` line with page/question), add or update the instructor question, and comment on the CLAIM PR with the same text.
3. Move to the next task `agent-next` gives. A blocked task blocks only its dependents.
4. Stop (and say so in the PR) before: money, secrets, private images/page text, approving an end gate, another agent's live claim, editing `acceptance`, or anything outside the owner scope in LOCKS.md.
5. If you loop more than twice on the same failure, stop, record what you tried, and move on.

Hark keeps play-testing main and files `F-…` tasks with evidence.
