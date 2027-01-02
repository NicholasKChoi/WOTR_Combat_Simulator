# SGS-286 ticket report

File: `projects/strategy-game-sim/tickets/SGS-286-engine-villagers-alive-series.md`

Summary: "Add the villagersAlive result series to the engine" (Feature, M22, component aoe4-build-order, standard risk, ~30 lines of logic, no dependencies). It adds `SimulationResult.villagersAlive` in `model.ts`. `simulateBuildOrder` in `simulate.ts` pushes `aliveVillagers(engine)` in the sample loop beside `spawnedPopulation` and returns it. Fixtures and key records that build or list a `SimulationResult` get the field. They are the four test files with a `floating:` literal and the acceptance contract spec's `Record<keyof SimulationResult, true>`. The ticket also covers the `docs/api/openapi.json` schema, `required` list and every example result, and a bullet in `docs/aoe4-build-order-format.md`. Criteria cover: 6 at t=0 for English, the series rising with villager production and never falling, a builder staying counted, a walker counted, no other series changing, and the OpenAPI and typecheck gates.

Type: the launch said Feature or Chore; I wrote Feature because the API response gains a field.

Diagrams: none (single-component, outside the core loop).

Open questions: none. Overlap: none with B (different files).

Lint warnings left standing:
- The two `critical-path` warnings fire because `simulate.ts` is touched. The change adds one read-only series and alters no step order, wake time or payment check. The ticket says so, and the risk stays standard as the plan set it.
- The `review-only` warning is the doc-wording criterion for `docs/aoe4-build-order-format.md`, which is text no test can run.

Not done: I did not run the tests or mutation checks, since this is a spec. I did not look at how `acceptance/openapi-schemas.ts` reads the result schema. The ticket's rule for tests that pin the whole key set should cover it, but the implementer should check.

## Out-of-scope findings

None.

## Verdict
verdict: WRITTEN
ticket: projects/strategy-game-sim/tickets/SGS-286-engine-villagers-alive-series.md
risk: standard
questions: 0
