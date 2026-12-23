# SGS-276 spec gate (report 2)

Read at `origin/main`. The Depends-on is none. `ticket-lint.py` printed no errors. Its warnings are the sibling-overlap ones and two criterion warnings, judged below.

## Notes

- Sibling overlap (lint): SGS-276 shares `worker-protocol.ts`, `search-worker-handler.ts`, `search-run.ts` and the `SearchProgress` test literals with SGS-279. It shares `search-panel.tsx` and its CSS with SGS-275, SGS-277 and SGS-279. SGS-279 depends only on SGS-275. The overlap is textual: SGS-276 adds one field to `EMPTY_PROGRESS`, `snapshot()` and the literals, and SGS-279 adds `lineMap` to `best` rows. Nothing in either removes or replaces the other's code, so there is no throwaway work. The rebase agent can resolve the conflicts. If the manager prefers, give SGS-279 `Depends on` SGS-276 to avoid them.
- Lint warning "code-search" on criterion 7: false positive. That criterion is a Playwright test, not a search over code.
- Lint warning "review-only" on criterion 8: the criterion is about docs, which no test can run, so a reviewer may confirm it.
- Scope grounding holds: `search-worker-handler.ts` `run` and `snapshot`, `search-run.ts` `EMPTY_PROGRESS`, `search-panel.tsx` `HoleRows`, `keptRun`, `shown` and `ResultTable`, and `ScoreBreakdown.rejection` and `.score` on `candidate.breakdown` all exist at base. `ResultTable` reads `keptRun`, so the clearing rule is implementable as written.
- The ticket matches design M20 Contracts for `HoleScores`, `holeScores`, `SearchProgress.holeScores` and the "hole scores" Behavior rules.
- Existing tests that touch `SearchProgress` literals: `search-panel.test.ts` (`EMPTY`, `WITH_ROW`), `search-run.test.ts` (`progressOf`), `search-table-model.test.ts` (`progress`), `search-test-helpers.ts`. All are covered by the rule "a literal the typecheck flags". The tab-order test pins the testid order only for rendered elements. With `holeScores: []` in `WITH_ROW` nothing new renders, so it is unaffected.
- The emphasis data attribute is left unnamed. That is acceptable because the implementer writes both the unit and the Playwright test.
- Criterion 9 ("only edits to pre-existing tests are the added progress field") reads as covering edits to existing assertions. New cases appended to `search-panel.test.ts`, the handler test and `aoe4-page-search.spec.ts` are additions, not edits.

## Spec gaps

- Docs (item 11) - Scope says `ARCHITECTURE.md` "stays true", but it checks only the "AoE4 page search" row (line 35). The "AoE4 build search" row (line 34) lists every module in `lib/aoe4-build-order/search/` (`template.ts`, `score.ts`, `optimize.ts`, `random.ts`, `cli-format.ts`, `cli-run.ts`, `template-form.ts`, `worker-protocol.ts`), so the new `search/hole-scores.ts` makes it incomplete. An implementer following Scope would leave it stale - add `ARCHITECTURE.md` row "AoE4 build search" to Scope: it names `hole-scores.ts` (the best score per hole value), and the criterion naming the library README bullet also names this row. [mechanical]
- Acceptance criteria 5 (item 2) - Scope states "none [emphasised] when every `best` is null", but no criterion covers it. An implementer could emphasise all `—` values and no test would fail - add to the unit-render criterion the case of a hole whose values all have `best` null: it shows `—` for each value and marks none emphasised. [mechanical]

## Verdict

verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
