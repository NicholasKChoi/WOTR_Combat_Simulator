# SGS-248 ticket report 3 (re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md`

## Summary

SGS-248, "Score build-search candidates and run the seeded optimizer" (aoe4-build-order, M16, Feature, high risk, about 350 business-logic lines, depends on SGS-247). It adds three new files: `search/random.ts`, `search/score.ts` and `search/optimize.ts`, plus their tests. This re-spec folds in both gaps from `reports/SGS-248-spec-gate-2.md`.

- **Gap 1 (untagged): the round control flow was not stated.** I re-read the design rule `optimize ordering` in design/M16.md and the `SearchPoint`/`holes` shape in SGS-247. Scope's Order rule now says:
  - A round walks the single moves first, holes in declaration order, down before up.
  - Pairs are drawn only after every single move fails: up to `2 x holes` draws of two distinct holes from the PRNG. The first hole is uniform over all holes and the second uniform over the rest. Signs go in the order (down,down), (down,up), (up,down), (up,up), for the two holes in declaration order. A repeated draw is allowed and its points are cache hits.
  - The round ends at the first strict improvement, and a new round starts from the new current point.
  - A round that accepts nothing is a local optimum.
  - A restart point is drawn with one uniform index per hole in declaration order. It becomes the current point even when rejected.
  - A cache hit takes part in local acceptance.
  - The sweep tries values in list order.
  - A new `(respec 1)` criterion covers the round flow: the neighbour after an accepted move is measured from the new point, down comes before up, no pairs are drawn while a single move is untried, and a one-hole template makes no pairs.
  - Why the original ticket was wrong: it copied the design's one-sentence round description without turning it into a loop with an order and PRNG draw points.
- **Gap 2 ([mechanical]): the Budget criterion.** It is reworded to "on a grid at least ten times the budget, `evaluated` equals the budget; on every run it never exceeds it". Scope's test bullet fixes that grid rule. I searched for other criteria with the same pattern. The Exhaustion criterion already uses "a budget far below the grid size" only for its overflow case, so it stands as written.
- **Spec-gate notes folded in as Scope lines:**
  - The budget check comes before `shouldStop`, so a reached budget ends `'budget'`.
  - A `waiting` step with a null `armedAt` is not stalled.

Diagrams: the existing state diagram is kept. It still matches: rounds loop on a strict improvement, and a round with no improvement goes to restart.

Searches (items 2, 11, 17): `git grep` at `origin/main` for `searchBuilds`, `scoreSearchResult`, `seededRandom`, `search/optimize` and `search/score` finds nothing. No existing test, doc or source comment is affected, and no rule exception is introduced.

Self-check items 1-15/17: skipped, since the ticket is `high` and spec-gate runs it.

Lint: 0 errors and 1 warning, `sibling-overlap` with SGS-246 on `lib/aoe4-build-order/model.ts`. The warning stands, as spec-gate 2 judged. SGS-248 only imports types from `model.ts` and edits no existing file. SGS-246 only adds a `skipped` member to `StepTiming.status`, and the stall rule (`status === 'waiting'`) behaves the same with or without it. The two tickets can run in parallel.

Open questions: none.

Overlap: none beyond the SGS-246 note above.

Branch work: none exists yet.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md
risk: high
questions: 0
