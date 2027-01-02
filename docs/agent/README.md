# Agent brain — do the next step
AGENTS.md (root) router; STATE/TASKS machine state; LOCKS locks; COVERAGE every-topic map+gates; DEFAULTS decided defaults; prompts/P01-P65+P14A (66 tasks); progress/Pxx.md evidence. Validator: node scripts/agent-check.mjs; next: node scripts/agent-next.mjs. Demo first; P15/P59/P63 Will end gates after the finished phone demo (never block building; docs/agent/APPROVAL.md); P14A privacy before deploy; P60 freeze before app.

Note: .github/workflows/* could not be pushed by Scout integration (403, 2026-12-23); P01 builder creates agent-check.yml + pages.yml exactly per DEFAULTS.md before any other work.
