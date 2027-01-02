# F-AUTO-01 — Autonomous build path; Will end gates

Owner request (Will, 2027-01-02 10:33 EST): "Not need my exact words to approve. Make it so it can work autonomously, flawlessly." Correction the same morning (approval order on main 39fc97b, `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/chatgpt-autonomous-playbook-2027-01-02.md` and `shipfitter-chatgpt-base-2027-01-02.md`): P15/P59/P63 are end gates after the finished phone demo, not deleted and not auto-approved; they never block building.

## What changed
- `docs/agent/APPROVAL.md` (new): automated done record for build tasks (CI green on the commit, agent-check, typecheck, tests, validators, build, privacy, acceptance checks, play-check at 412×915 and 360×800); checker ≠ builder as a separate session, or automated evidence after 24 h; failed checks park on a fix task (`check_blocked_by`) instead of stalling; end-gate procedure.
- TASKS.json: P15/P59/P63 `gate: will_end`, `approval_status` "pending Will's judgment of finished phone demo", acceptance text and hashes unchanged; P15 now depends on P58 (finished demo) instead of P14; P60–P62, P64–P65 `ships_after_judgment`; every open build task `evidence_rule: docs/agent/APPROVAL.md`; P11/P20 `safe_default`; 13 audit fix tasks F-P15-01, F-P15-02, F-P15-04, F-P16-01…08, F-P17-01, F-P19-01 (depend P14A, P16, P17) with prompts; F-AUTO-01.
- STATE.json: `will_gates` replaced by `end_gates`, `end_gate_status`, `approval_authority` (dated quotes + approval-order source), `done_record_mode: automated`, schemas, checker timeout 24 h, claim expiry 48 h.
- `scripts/agent-lib.mjs` (new), `scripts/agent-check.mjs` (enforces done records, end-gate rules, no build task on an end gate or a human wait), `scripts/agent-next.mjs` (RESUME own claim → F-fix/TAKEOVER → CHECK → NEXT; end gates never returned as work, `WAIT_WILL` only at the end), `scripts/check-autonomy.mjs` (asserts the graph and that agent-next returns real work), `scripts/play-check.mjs` (learner play-check evidence, `play-check/v1`).
- Docs: AGENTS.md (owner authority), AI-HANDOFF.md sections 1–3, 5, 6, 7; dated banners on CONTINUE-SHIPFITTER-APP.md ("Never merge by automation" superseded), shipfitter-complete-locks.md, DECISIONS.md, BASELINE-AUDIT-P03.md; LOCKS.md owner authorization 2027-01-02; DEFAULTS.md override line; README, NEXT_STEP, agent README, adapters (.cursor, muse), PR templates; P15/P59/P63 and F-P15-03 prompts.
- PR #54 is this task. PR #35 (expired P14 claim, conflicts) closed with a comment: P14 deploys from main; superseded. PR #50 left open, noted in the handoff.

## Not changed
No app code, data, tests, acceptance text, version, or VERIFIED/UNVERIFIED status. Privacy gate, truth locks, no-money/no-secrets rules unchanged. ChatGPT's two 2027-01-02 files untouched.

## Baseline play-check
`docs/agent/evidence/F-AUTO-01/play-check-baseline.json` (main app `app-shell-p17-paper-math-v2`): 34 screens per size; 0 small taps, 0 horizontal scroll, 0 page errors; 415 text runs per size below the 16/14/12 px minimums (lessons, topics, track pages, door subtitles). Feeds F-P15-03 CHECK / new fix tasks.
