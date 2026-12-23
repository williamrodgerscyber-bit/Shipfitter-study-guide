Do the next step.

Read AGENTS.md + docs/agent/STATE.json + TASKS.json + LOCKS.md. Run scripts/agent-check. Resume unexpired in_progress or claim lowest ready task in current phase with deps done. Execute only its prompt file. Verify, record evidence, update STATE/TASKS/PROGRESS same PR. If blocked/waiting Will, record and stop.
