# SGS-276 ticket re-spec (report 3)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-276-hole-best-scores.md

## Summary

SGS-276 "Show the best score per hole value in the Search panel" (aoe4-build-order, M20, standard, about 150 LOC, Depends on none). I re-specced it once (Re-spec 1) to fold in the two `[mechanical]` gaps from `reports/SGS-276-spec-gate-2.md`:

- Docs gap: Scope now lists the `ARCHITECTURE.md` "AoE4 build search" row. That row lists every module in `lib/aoe4-build-order/search/`, so it is incomplete without `hole-scores.ts`. The docs criterion, tagged `(respec 1)`, now names this row alongside the library README module list. I searched `origin/main` for other docs that list the `search/` modules (`template-form.ts`, `worker-protocol.ts` across `*.md`). Only `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md` list them, and Scope now says so.
- Criterion gap: the unit-render criterion, tagged `(respec 1)`, now covers a hole whose values all have `best` null. It shows `—` for each value and marks none emphasised.

Nothing else changed. The criteria cover `holeScores` in four ways: rejection filtering, null for unevaluated values, order, and max and tie handling. They also cover:
- the handler posting it on progress and done, equal to `holeScores` at done;
- the panel rendering of scores, `—`, emphasis, all-null and renamed rows;
- clearing in step with the results table;
- a Playwright check on the real worker, including computed `font-weight`;
- the docs;
- the suite, typecheck and lint.

Diagrams: none. This is a single-component change outside the core control loop, and the ticket carries the "no diagram required" sentence.

Open questions: none.

## Overlap

- `ticket-lint.py --graph` printed no errors.
- Its sibling-overlap warnings stand. Adding `ARCHITECTURE.md` adds new pairs with SGS-273, SGS-275, SGS-277, SGS-278 and SGS-279. Those pairs come on top of the code-file overlaps with SGS-275 and SGS-279 that spec-gate already noted.
- Each overlap is textual: separate rows or bullets in the docs, and one added `SearchProgress` field next to SGS-279's `lineMap`. No ticket removes or replaces another's code, so no work gets thrown away.
- As the manager instructed, I added no dependency. If the manager wants to avoid the rebase conflicts on the shared code files, the option spec-gate named still holds: give SGS-279 `Depends on` SGS-276.
- Lint warning `code-search` on the Playwright criterion is a false positive. That criterion is a browser test, not a search over code.
- Lint warning `review-only` on the docs criterion stands. It covers docs, which no test can run.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-276-hole-best-scores.md
risk: standard
questions: 0
