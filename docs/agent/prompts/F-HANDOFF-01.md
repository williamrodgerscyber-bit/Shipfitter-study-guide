# F-HANDOFF-01 — AI handoff doc for autonomous building
Phase: demo. Depends: P14A. Owner request (Will, 2027-01-02): give ChatGPT/Codex everything it needs to finish the Shipfitter goal without asking Hark. No Will gate. Acceptance: see TASKS.json (hash-checked; never edit).
## Inputs
AGENTS.md, docs/agent/{STATE.json,TASKS.json,LOCKS.md,COVERAGE.md,DEFAULTS.md,INSTRUCTOR-QUESTION-PACK.md}, open PRs, Hark's play-audit #2 (2026-12-30) and textbook verification (private repo PR #58).
## Scope
Docs only: add docs/AI-HANDOFF.md (goal/done, roles and merge permission, Will gates exactly as TASKS.json states them, queue/commands/version/deploy/live-verify/play-check, content rules and truth locks with the 2026-12-30 verification update, current state, decisions waiting on Will, stop-and-ask) and one pointer line at the top of AGENTS.md. No app, data, test or acceptance change; no version bump. No secrets, private page images or Will's answers.
## Checks
agent-check, agent-next, typecheck, tests, build, check:p14a; CI green on the exact head.
## Finish
Status `verify` with typed evidence.
