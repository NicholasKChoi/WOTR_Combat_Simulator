# SGS-282 ticket (re-spec 1)

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-282-abbasid-guides.md`

Add the Abbasid Eco Wing 2TC (calibration) and 3-4 TC (holdout) guide files and register them. Component aoe4-build-order, Feature, M21, `standard`, about 5 lines of business logic, depends on SGS-280. Covers M21.1 and M21.2. No diagram required.

## Change

- The spec-gate gap is fixed. The 3-4 TC page's closing line (villagers up to 100, then the Military Wing) stays in `build`, and only those steps may end the comparison run unstarted. Every other step of both guides must start, which now also rules out a skipped step.
- The exception is named by what the line says, not by a time, because the line sits on the 11:40 Castle entry, which is also the last checkpoint.
- The spec-gate note on builders now reads "every Town Center the build makes".
- Both live sources were read again today. The Eco Wing guide ends with its 4:35 Town Center step, so it needs no exception.
- Cause of the bounce: the ticket's "no step left unstarted" clause was not checked against the page's last line and the run's end time.

## Checks

- Ticket lint: one `review-only` warning on criterion 4. It stands, because fidelity to a live external page and the wording of `notExpressed` and `choices` cannot be tested.
- Searches at `origin/main` (2c28757): no `guides/` or `listGuides` reference exists in code or docs, and the directory-reading tests read only `builds/`, `search/` and `pages/api/`. No test or doc is added to Scope.
- SGS-280 is `needs_spec` in TASK-GRAPH.md. This ticket uses `listGuides`, `compareGuide` and `circularityProblems` as its current file names them.

Open questions: none. Overlap: none beyond the dependency on SGS-280.

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-282-abbasid-guides.md
risk: standard
questions: 0
