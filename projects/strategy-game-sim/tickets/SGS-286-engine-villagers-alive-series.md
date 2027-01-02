# SGS-286: Add the villagersAlive result series to the engine

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M22
- **Priority**: medium
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none
- **LOC estimate**: 30 (`simulate.ts` sample loop and result literal, `model.ts` field; tests and OpenAPI JSON excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: M22 criterion M22.1; `design/M22.md` Modules (engine row), Contracts (`model.ts`), Callers of changed contracts (`SimulationResult.villagersAlive`), Criteria map M22.1

## Context

The search reference curves (later M22 tickets) need the number of villagers alive at each sample, counting builders and walkers. Today `SimulationResult` has no such series: `gatherers` counts only villagers gathering, and the engine computes alive villagers only inside `aliveVillagers(state)` in `lib/aoe4-build-order/simulate.ts` (gatherers, idle, and `walking`, which includes builders from `startConstruction` until `completeConstruction`). This ticket adds the series as an additive field; no existing series or timing changes.

## Scope

- `lib/aoe4-build-order/model.ts`: add `villagersAlive: number[]` to `SimulationResult` (villagers alive at each sample, same index as `times`), with a comment beside the neighbouring series comments stating it counts gathering, idle, walking and building villagers.
- `lib/aoe4-build-order/simulate.ts`: in `simulateBuildOrder`, collect the series in the sample loop beside `spawnedPopulation.push(...)`, with the value `aliveVillagers(engine)`, and return it in the result literal. `aliveVillagers` is read only; it and every other engine step keep their behavior, so no existing series changes.
- Every place that builds a `SimulationResult` literal or lists its keys adds the field (a missing field is a type error). Examples found: `components/apps/aoe4-build-order/result-series.test.ts`, `components/apps/aoe4-build-order/results.test.ts`, `lib/aoe4-build-order/search/score.test.ts` (each builds a `SimulationResult` literal beside `floating:`; `production-floors.test.ts` does not, its result is a partial `FloorSampleSource`, so it is untouched), and `acceptance/aoe4-simulate-api-contract.spec.ts` (`Record<keyof SimulationResult, true>`). Fixtures use a series of the right length; no existing assertion changes.
- `docs/api/openapi.json`: add `villagersAlive` to the `SimulationResult` schema properties (array of non-negative integers, one per `times` entry, description stating builders and walkers are counted and gatherers is only those gathering), to its `required` list (every response carries it), and to each example result beside `gatherers` (four examples at the base; every example result the file holds, so an example still matches the schema).
- `docs/aoe4-build-order-format.md`, result fields list (beside `gatherers` and `spawnedPopulation`): add a `villagersAlive` bullet stating what it counts. `gatherers`'s bullet says walking, building and idle villagers are not counted; it stays true and now points readers to `villagersAlive` for the total.
- Tests: add `villagersAlive` cases to `lib/aoe4-build-order/simulate-series.test.ts`, in the style of its neighbouring describe blocks (`run`, `editGameData`, `sampleIndex` helpers).
- Tests that pin the whole key set of a result or the OpenAPI schema (the acceptance contract spec's key record; any test comparing the result schema's `required` list) get the new key; any other test keeps its assertions.

**Out of scope:** using the series in search or charts (later tickets); changing `gatherers`; any change to engine timing, spending or the event loop; docs beyond the two named files (the M22 docs ticket covers the rest).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] (respec 1) For an English default start, `villagersAlive[0]` is the number of start villagers (6 at the base data), and the series has the same length as `times`. A test in `simulate-series.test.ts` fails if the series is missing or mis-sized.
- [ ] While villager production is running, the series rises: a test with a build that produces villagers shows `villagersAlive` at a later sample greater than at t=0 by the villagers spawned, and it never decreases.
- [ ] A villager building a structure stays counted: in a test where a villager is taken to build (a house or other building) the value at a sample between `startConstruction` and `completeConstruction` equals the value just before it, while `gatherers` summed over resources at that sample is lower. The test fails if the series counted only gathering villagers.
- [ ] A villager walking (after spawn, before it starts gathering) is counted at the sample it is walking in.
- [ ] Adding the series changes no other result field: a test (or an existing unchanged one) shows `times`, `gatherers`, `spent`, `spawnedPopulation` and `steps` of a run equal their values at the base.
- [ ] `docs/api/openapi.json` parses as JSON, its `SimulationResult` schema lists `villagersAlive` under `properties` and `required`, and every example result in the file carries `villagersAlive` with one entry per `times` entry; the acceptance contract spec's key record includes it and typechecks.
- [ ] `docs/aoe4-build-order-format.md` describes `villagersAlive` (review checks against `aliveVillagers` in `simulate.ts`).
- [ ] `npx tsc --noEmit` passes and the unit suite passes.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2027-01-02

- Underspecified: Risk was `standard` though `simulate.ts` `simulateBuildOrder` is a criticalPaths symbol whose return shape gains a field; Scope listed `production-floors.test.ts` as a `SimulationResult` literal, but it uses a partial `FloorSampleSource`.
- Changed: Risk is `high` (criteria 1 to 3 are the tests that fail if the loop pushes a wrong value at a sample); `production-floors.test.ts` removed from the fixture list.
- No branch work exists.
