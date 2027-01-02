# AGENTS.md — Shipfitter demo/app (any AI)
Autonomous builder handoff (ChatGPT/Codex): read docs/AI-HANDOFF.md and docs/agent/APPROVAL.md after this file; this file wins on conflict.

## Owner authority (Will Rodgers, owner) — recorded 2027-01-02 by Hark, F-AUTO-01
- 2026-12-30 12:22 EST: "No need to ask for my word to merge, deploy, or anything. You have authority to do whatever is needed"
- 2027-01-02 10:33 EST: "Not need my exact words to approve. Make it so it can work autonomously, flawlessly."
- 2027-01-02, approval order (source, do not edit: `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/shipfitter-chatgpt-base-2027-01-02.md` and `THIS-IS-WHAT-I-WANT-MY-DEMO-TO-LOOK-LIKE/chatgpt-autonomous-playbook-2027-01-02.md`, section "Approval order — Will 2027-01-02"): "P15/P59/P63 do not block building. Nothing needs Will's exact words until phone demo completely done and judged. No approval before complete demo. Desktop/laptop only if he likes finished demo."

## Rules
CRITICAL: Demo first. Build the whole phone demo autonomously. No app/download before Will likes the finished demo (P15+P59) AND P60 freeze/tag/phase flip. Public deploy only after P14A privacy gate.
Repos: 1 shipfitting-study-system EB source PRIVATE. 2 Shipfitter-study-guide demo+app, treat as PUBLIC. Never copy private book/blueprint/handwritten/secrets to repo2/demo/outside AI. Redrawn/sanitized only. Corrections repo1 first.
Next step: `node scripts/agent-next.mjs` (set `AGENT_NAME` to your session name): RESUME your unexpired claim, else lowest-ID ready `F-*` fix, else CHECK a verify task you may check, else lowest-ID ready todo. Expired claims (>48h) = TAKEOVER after a comment on their PR; never take over a live claim. Read docs/agent/{STATE,TASKS,LOCKS,COVERAGE,DEFAULTS,APPROVAL}.md/json + that prompt only. Claim branch agent/<ID>-slug + draft PR `CLAIM <ID>`, 48h. Do ONLY that prompt. Never edit acceptance (hash-checked).
Finish (docs/agent/APPROVAL.md): green CI on exact head → `verify` → builder marks ready and merges its own PR with a merge commit (never squash) → verify live Pages. `done` needs the automated done record (CI green, agent-check, typecheck, tests, validators, build, privacy, acceptance checks, play-check 412×915 + 360×800). Checker ≠ builder = a separate session; if none checks within 24h the automated record suffices. Nothing waits on a human.
End gates P15/P59/P63 (`gate: will_end`): pending Will's judgment of the finished phone demo. Never claim, self-approve or mark them done; nothing on the build path depends on them; agent-next never returns them as work (only `WAIT_WILL` once the finished demo is live). Rejection → fix tasks F-P15-NN, keep building.
Instructor/owner questions never block: use the safe default (docs/AI-HANDOFF.md 6: unscored, placeholder, accept both forms) and keep the question open.
Hard rules (unchanged): no money; no secrets; no private textbook/blueprint images or page text beyond short cited facts; no handwriting or Will's answers; truth locks (book-verified only; VERIFIED/UNVERIFIED/CONFLICT; topics.test.ts); P14A privacy gate; never override another agent's live claim.
Adapters are pointers, not enforcement: agent-check/check-autonomy/CI enforce. If adapter and this file conflict, this file wins.
Locks + classroom + every-topic: docs/agent/LOCKS.md + COVERAGE.md. Defaults decided: docs/agent/DEFAULTS.md — do not re-decide.
