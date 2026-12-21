# SGS-261 ticket re-spec (round 1)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-261-page-civ-picker.md

## Summary

SGS-261 "Add the civ select and pick the page's catalog by the text's civ, per member in sets" (aoe4-build-order, M18, Feature, standard). It is now about 145 business-logic LOC, up from 130. It depends on SGS-258, SGS-259 and SGS-260. I folded the three gaps from `reports/SGS-261-spec-gate-2.md` into Scope and the criteria:

1. **Page decisions are now tested code.** Scope adds a "Decisions in tested code" block with three pure exported functions:
   - `catalogForText(catalogs, text)` in `auto-run.ts`. `settledFields`, the auto-run controller, `useSetRuns` and the page's active catalog all call it.
   - `bestBuildOrder(bestText, catalogs)` in `search-add-to-set.ts`. It replaces `textToBuildOrder(bestText, catalog)` in `addSearchBest`.
   - `civSelectState({ text, busy, setOpen })` in `civ-select.tsx`. It returns the civ (`textCiv(text)`) and the disabled flag.

   New unit criteria (respec 1) cover `civSelectState` (a table) and `catalogForText`/`bestBuildOrder` (an Abbasid text, with a non-vacuous single-catalog precondition). The page-safe catalog criterion now also asserts that every civ catalog shares one `dataPatch`. The old review-checked page-behavior criterion is replaced by a page-wiring criterion: the page calls those functions, and the typecheck proves no `catalog` prop or variable is left.
2. **Disabled flag (mechanical).** It is stated as `busy || openSet !== null`. Scope notes that at the base the Build select and the duration field use `busy` alone and keep doing so. The `civSelectState` table has a set-open-only row and a busy-only row. The `BuildInput` criterion checks that the civ select's disabled state is not also applied to the Build select.
3. **Run-bar layout specs (mechanical).**
   - Scope adds "Acceptance specs that measure the run bar" with a rule: each spec keeps its assertions, and a break is fixed in this ticket's layout, never in the spec. The acceptance-test stage runs them.
   - Examples are listed:
     - `aoe4-build-sets.spec.ts`: `member labels`/`readPicker`, and the 1200 px `contentShare`/`barShare`/`saveRowOneLine` test.
     - `aoe4-my-builds.spec.ts`: layout of the save panel.
     - `aoe4-min-width.spec.ts`.
     - `aoe4-split-scroll.spec.ts`.
     - `aoe4-data-patch.spec.ts`.
     - `aoe4-auto-run.spec.ts`: the `no Run control` test.
   - The Run bar Scope requires the civ field to use the existing `styles.runField` wrapper with `form-select`, and adds no width rule to `workbench.module.css`.
   - A new criterion requires those specs to pass unchanged.

The spec-gate's out-of-scope notes (design/M18.md line 188 says toolbar where the ticket says run bar; PROJECT.md Out of scope) are left alone as instructed. The ticket's run-bar placement stands.

Diagrams: none. The ticket keeps "Single-component change outside the core control loop; no diagram required."

Open questions: none.

Overlap: none found with other open tickets. SGS-263 (browser spec) and SGS-262 depend on this ticket and do not use the three new helper names. The helper names are not in the design's Contracts. Only this ticket uses them, so I raised no designer question.

Self-check (spec-gate items 1-15, 17): not run, since the ticket is `standard` and spec-gate runs it. The searches behind items 2, 11 and 17 were run:
- **Tests:** the run-bar layout specs and selector collisions; no `combobox` or bare `select` locators in `acceptance/`.
- **Docs:** the existing docs list still covers what changes.
- **Rule exceptions:** none.

ticket-lint (`--graph`, `--spec` against origin/main): no errors, no warnings.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-261-page-civ-picker.md
risk: standard
questions: 0
