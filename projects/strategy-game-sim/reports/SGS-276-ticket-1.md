# SGS-276 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-276-hole-best-scores.md

Summary: "Show the best score per hole value in the Search panel" (Feature, M20, aoe4-build-order, standard, about 150 lines, no dependencies, On merge none). Read at origin/main d758cfe. Adds `search/hole-scores.ts` (`HoleScores`, `holeScores`), the `SearchProgress.holeScores` field, the handler snapshot (an incremental tally is allowed per plan Q12, with a test that `done` equals `holeScores` over the run's candidates), and the per-hole score lists in the `HoleRows` of `search-panel.tsx`. Scores read `keptRun`, so they clear and refill with the result table. The emphasis is a CSS module `font-weight` plus a data attribute, so Playwright can read the computed style. Criteria cover rejected candidates, never-evaluated values, ordering, ties, the handler on progress and `done`, the rendered panel (hidden for a renamed or removed row), clearing, and the Playwright run with a real worker.

Diagrams: none (single-component, outside the control loop).

Open questions: none.

Overlap: the plan notes mechanical conflicts with SGS-275, SGS-277 and SGS-279 in `worker-protocol.ts`, the handler and `search-panel.tsx` (separate fields). I added no `Depends on`, as the plan says.

Lint: `ticket-lint.py --graph ... --spec` gives no errors and two warnings that stand.
- A `code-search` warning on the Playwright criterion. It names the spec file `acceptance/aoe4-page-search.spec.ts` as the test to extend. It is not a search criterion.
- A `review-only` warning on the docs criterion. It covers doc text, which no test can run, so it keeps its review-checked form.

Docs searched: `docs/aoe4-build-order-ui.md` ("Searching from the page", the results-table paragraph) and `lib/aoe4-build-order/README.md` (Build search list) get edits. `docs/aoe4-build-order-search.md` describes no worker progress fields, so it gets none. `ARCHITECTURE.md` names no new file, so it stays true. Tests with `SearchProgress` literals that gain the field (examples): `search-panel.test.ts`, `search-run.test.ts`, `search-table-model.test.ts`, `search-test-helpers.ts`. `search-run.ts` `EMPTY_PROGRESS` also gains it.

Tooling note: `code-repo.sh` is missing, so I used `code-repo.py`, which printed `/home/choin/git/WOTR_Combat_Simulator`. I made no scratch checkout, so none needs removing.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-276-hole-best-scores.md
risk: standard
questions: 0
