# SGS-289 ticket report

File: `projects/strategy-game-sim/tickets/SGS-289-search-form-reference-run-loader.md`

Summary: "Search form reference fields, page run that resolves the reference, and the reference loader". Component aoe4-build-order, Type Feature (the launch allowed Chore, but the default source `current` changes what a page search sends), standard risk, about 280 lines of logic. It depends on SGS-287. It covers M22.5: the `SearchForm` fields and `#search` line round trip, issue location, `referenceIdFromInput`, the `referenceText` request field, `start(form, body, currentText)` with abortable loading of a saved-build reference, and `loadReferenceText`.

Three calls a reviewer might question:
- `SearchPanel` `FIELD_NAMES` is a `Record` over every form key, so the new fields need entries there to typecheck. That is the only markup-adjacent edit; the controls belong to the view ticket.
- `template-form.ts` is under `lib/` and no `lib/` module imports `components/`. Scope moves the two query-key constants to a `lib/aoe4-build-order/` module that `build-query.ts` re-exports.
- Defaulting to source `current` changes what existing run tests expect. Scope gives the rule: tests of the changed behavior get new values, and the others pin source `none`.

Diagram: one Mermaid flowchart (page run, loader and worker cross components).

Overlap: none with SGS-286 (different files). SGS-289 and the worker ticket both edit `search-run.ts` (`EMPTY_PROGRESS`), so the worker ticket must depend on this one, which the plan already does.

Self-check: `ticket-lint.py --graph --spec` printed no errors or warnings. The criteria name no search commands to run. I did not run the unit tests.

Open questions: none.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-289-search-form-reference-run-loader.md
risk: standard
questions: 0
