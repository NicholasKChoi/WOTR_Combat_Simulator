# SGS-286 spec-gate report (2)

Read at `origin/main`. Lint: 0 errors, 3 warnings (2 critical-path, 1 review-only). The review-only warning is on the `docs/aoe4-build-order-format.md` criterion. That is text no test can run, so it is fine.

## Notes

- Item 1 (grounded scope): `aliveVillagers` (`simulate.ts:171`), the `spawnedPopulation.push` in the sample loop, the result literal, `model.ts` `SimulationResult`, and the acceptance contract's `Record<keyof SimulationResult, true>` (line ~507) all exist as described. The four example results in `openapi.json` (`spawnedPopulation` at lines 760, 1779, 2613, 4238) match the ticket's "four at the base". `acceptance/aoe4-simulate-api-edges.spec.ts:54` compares the response keys to `schemas.SimulationResult.properties`. It passes once the engine and the schema both gain the key, which the ticket does.
- Item 13: `aliveVillagers` does count gatherers, idle and walking, and `walking` includes builders (`simulate.ts:384` and `:494`). The ticket's claims about it are correct.
- Item 2: the criteria are observable. The "6 at the base data" value is the English start villager count, read from data.
- Item 11: the only other doc that mentions `gatherers` as a result field is `docs/aoe4-build-order-ui.md:130`, which is about charts and stays true. No other doc is made untrue.

## Spec gaps

- Risk (item 10) - The ticket says `standard`. `simulate.ts` is a `criticalPaths` file, and the change edits `simulateBuildOrder`, which is a listed symbol: the sample loop gains a push and the returned result literal and type gain a field. The lint warning fires for this reason. The added series is read-only and changes no step order, wake time or payment, but the symbol's return shape does change, and the rule counts a signature change as `high`. An implementer or tech-lead would then raise it at merge. Fix: set `Risk` to `high`, or have the ticket state why an additive read-only field on the return is not a change to the symbol. With `high`, item 16 needs a criterion naming a test that fails if the loop pushes the wrong value at the wrong sample. Criteria 1 to 3 already do this, so no new criterion is needed.
- Scope, fixtures list (item 2 or 13) - Scope says `lib/aoe4-build-order/production-floors.test.ts` "builds a literal" of `SimulationResult` that needs the field. It does not. Its `result` is a partial object typed by `FloorSampleSource` (`{ gatherRates: { food }, floating }`) in `production-floors.ts`, not a `SimulationResult`, so a missing `villagersAlive` is no type error there. An implementer who follows the ticket adds a field that file's type does not have. Fix: delete `production-floors.test.ts` from the "Examples found" list in Scope. The other four sites (`result-series.test.ts`, `results.test.ts`, `search/score.test.ts`, the acceptance contract spec) are correct. [mechanical]

## Out-of-scope findings

None.

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
