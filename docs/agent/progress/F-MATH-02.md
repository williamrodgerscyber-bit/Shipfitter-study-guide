# F-MATH-02 — math full-screen teaching and intermediate checks

Owner: continue math only. No job-module changes.

- Native full-height teaching dialog, saved step and open state, safe-area footer, voice toggle/replay, separate reference drawer with sample blueprint and no loss of step.
- Optional guided intermediate checks in 18 skills, with a specific correction and separate parallel example. No inference from a wrong final answer.
- Added two decimal feet-and-inches families with synthetic values. Checked section 1d on book p. 50 directly: carry/borrow 12 across feet and inches; base ten within decimal inches. Existing source trace for pp. 50–52 also consulted. No images, book exercise numbers, or private labels copied.
- All 39 math skills remain accessible, original source status and existing cockpit helpers preserved.

Local: 158 unit tests (15 files), typecheck, production build, search/coverage/pack validators pass. Browser regression and privacy checks passed on exact code candidate fac6913d3feb2641ee77bc80b8fe6ddf14303434 (CI 52946746502, Agent Check 52946746237, P14A 52946746242). This evidence-only update requires its own green CI. Remaining: intermediate checks for other skills; book-specific remaining math remains unverified. Phone acceptance pending.
