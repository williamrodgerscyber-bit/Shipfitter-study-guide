# F-AUTO-01 — Autonomous build path; Will end gates
Phase: demo. Depends: P14A. Owner request (Will, 2027-01-02 10:33 EST): "Not need my exact words to approve. Make it so it can work autonomously, flawlessly." Correction the same morning (approval order, main 39fc97b): P15/P59/P63 stay, as end gates after the finished phone demo; they never block building. Acceptance: see TASKS.json (hash-checked; never edit).
## Do
- Build tasks finish on an automated done record (docs/agent/APPROVAL.md) enforced by agent-check; checker ≠ builder is a separate session, or automated evidence after 24 h.
- P15/P59/P63: `gate: will_end`, pending Will's judgment of the finished phone demo; nothing on the build path depends on them; agent-next never returns them as work.
- Builders mark ready and merge their own green, verified PRs (merge commit, never squash) and verify Pages.
- Fix tasks from the 2026-12-30 audit ahead of P18. Instructor questions get safe defaults and block nothing.
- Stale docs get a dated banner. Hard safety rules unchanged.
## Checks
node scripts/agent-check.mjs; node scripts/check-autonomy.mjs; node scripts/agent-next.mjs; npm run typecheck; npm test; validators; npm run build; npm run check:p14a; node scripts/play-check.mjs --report-only (baseline).
