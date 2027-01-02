# SGS-286 ticket report (3)

File: `projects/strategy-game-sim/tickets/SGS-286-engine-villagers-alive-series.md`

Re-spec 1 of the villagersAlive series ticket (aoe4-build-order, about 30 LOC, no dependencies). It folds in both spec-gate gaps:

- **Risk**: changed from `standard` to `high`. `simulateBuildOrder` in `simulate.ts` is a criticalPaths symbol, and its result literal and type gain a field. Criteria 1 to 3 are the tests that fail if the sample loop pushes a wrong value at a sample, so no new criterion is needed.
- **Fixtures** [mechanical]: `production-floors.test.ts` is removed from the list of `SimulationResult` literals. Its result is a partial `FloorSampleSource`, which has no type error without the field. I did not re-explore the code for this gap. I searched for the same pattern and found only that one site.

Diagrams: none (single-component change, the template's one-line sentence stays).
Open questions: none.
Overlap with other tickets: none found.

Lint: 0 errors in the ticket itself. Two items remain:
- One error: the TASK-GRAPH row still says `standard`, so lint reports that Risk `high` disagrees with it. Only the manager writes the graph, so the manager must update the SGS-286 row to `high`.
- One warning: review-only, on the docs criterion. That is text no test can run, so it stands.

## Out-of-scope findings

None.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-286-engine-villagers-alive-series.md
risk: high
questions: 0
