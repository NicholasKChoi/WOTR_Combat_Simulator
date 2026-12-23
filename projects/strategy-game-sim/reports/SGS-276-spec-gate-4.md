# SGS-276 spec gate (report 4)

Read at `origin/main`. Depends-on is none. `ticket-lint.py` printed no errors. Its warnings are the sibling-overlap ones and the same two criterion warnings as report 2.

## Notes

- Both gaps from report 2 are closed by Re-spec 1. Scope now names the `ARCHITECTURE.md` "AoE4 build search" row (line 34 at base, which lists every `search/` module) and the library README Build search list (lines 124-131). The docs criterion names both. The unit-render criterion now covers the all-`best`-null hole with no emphasis.
- Sibling overlap (lint): SGS-273, 274, 275, 277, 278 and 279 share docs, `search-panel.tsx` and the `SearchProgress` literals with this ticket. The overlap is textual and additive (a field, a bullet, a row edit), and nothing removes or replaces another ticket's code, so there is no throwaway work. The rebase agent can resolve the conflicts.
- Lint "code-search" on criterion 7: false positive, since it is a Playwright test. Lint "review-only" on criterion 8: it covers docs, which no test can run, so a reviewer may confirm it.
- Grounding holds at base:
  - `search-worker-handler.ts` has `candidates` (line 36), `snapshot` (38) and `onCandidate` (41).
  - `search-panel.tsx` has `shown` (86), `keptRun` (93) and `HoleRows` (208).
  - `SearchCandidate` has `point` and `breakdown`, and `ScoreBreakdown` has `score` and `rejection` (`score.ts`).
  - `SearchTemplate.holes` exists.
- The emphasis data attribute is left unnamed. That is acceptable because the implementer writes both the unit and the Playwright test.
- The ticket matches the design M20 Contracts for `HoleScores`, `holeScores` and `SearchProgress.holeScores`. Risk `standard` is right: none of the `criticalPaths` symbols is touched.

## Verdict

verdict: READY
