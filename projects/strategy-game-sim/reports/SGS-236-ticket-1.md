# SGS-236 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-236-key-results-table-fits-1200-1280.md

Summary: Bug, aoe4-build-order, Milestone none, medium priority, risk low, about 3 lines of business logic, no dependencies. Cause: `.scrolledTable { min-width: 30rem }` (540 px) in `components/apps/aoe4-build-order/results.module.css`, used only by `ComparePanel`, exceeds the 534 px Results column at 1200 and 1280 px, so the `compare-scroll` wrapper scrolls sideways. The existing fit test in `acceptance/aoe4-build-sets-compare.spec.ts` runs at 1800 px only, which is why it went unseen. Scope drops or lowers the min-width (keeping the wrapper as fallback) and adds a new acceptance spec, `acceptance/aoe4-compare-table-fit.spec.ts`, for the fit at `MIN_SUPPORTED_VIEWPORT` and `SPLIT_VIEWPORT` with one run and with a three-member set. Criteria: fit at both widths (one run and three members, each failing at the base), the 1800 px behavior kept, and no clipped cells.

Docs: the UI design doc's key results paragraph is named on the `Docs:` line. It says the table sits in a scrolling wrapper, which stays true, so no doc edit is needed.

Diagrams: none (single-component change).

Open questions: none.

Overlaps: ticket-lint warned `sibling-overlap` with SGS-230 on the compare spec. I put the new test in a new spec file to remove that. Lint now exits clean. SGS-232 and SGS-234 matched on doc paths mentioned only in search notes. I reworded those, and the lint no longer reports them.

Self-check: no scratch checkout was created. The search for `scrolledTable`, `30rem`, `compare-scroll` and `compare-key-numbers` found only the one spec that reads the wrapper.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-236-key-results-table-fits-1200-1280.md
risk: low
questions: 0
