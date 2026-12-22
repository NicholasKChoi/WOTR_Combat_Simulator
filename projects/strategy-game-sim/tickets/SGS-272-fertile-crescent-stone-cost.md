# SGS-272: Make Fertile Crescent discount the Abbasid town center's stone cost too

- **Type**: Bug
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: high
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none (the discount is an input from the owner's in-game check; the engine, the data and the shipped build run for real in every test)
- **LOC estimate**: 15 (business logic: one new effect row in `data/aoe4-build-order/rules/abbasid.json`; the tests and docs edits are excluded, about 30 test lines)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md standalone bug "Fertile Crescent should discount the town center's stone cost too" (owner, 2026-12-22); defect against M19.2 (`SGS-267` cost effects); blocks closing M19

## Context

In game the 30% Fertile Crescent discount applies to the town center's stone as well as its wood (owner, 2026-12-22), so an Abbasid town center after Fertile Crescent costs 280 wood and 210 stone. The Abbasid rules replace `fertile-crescent-2` with a single `woodCost` row, so the simulator charges 300 stone; the Abbasid Eco Wing 2TC build's second town center then pays 280 wood and 300 stone.

### Cause

`data/aoe4-build-order/rules/abbasid.json`, `techEffectOverrides["fertile-crescent-2"]` holds one row, `woodCost` `multiply 0.7` on `house`, `mill`, `lumber-camp`, `mining-camp`, `dock` and `town-center`; it has no `stoneCost` row. The engine already supports `stoneCost` (`SUPPORTED_EFFECT_PROPERTIES` in `lib/aoe4-build-order/effects.ts`), so only the data is short. The tests did not catch it because they pinned the wood-only behavior as intended: `lib/aoe4-build-order/engine-common.test.ts` ("after Fertile Crescent") asserts every non-wood resource of each selected building is unchanged, `lib/aoe4-build-order/abbasid-data.test.ts` ("carries the Fertile Crescent and Agriculture rows") pins the single row, and `acceptance/aoe4-abbasid-cost-effects.spec.ts` pins `town-center` at `280 + 300` with a comment that the discount leaves stone alone. Only the town center among the selected buildings has a stone cost (the other selected buildings cost wood only), so one row selecting `town-center` covers the defect. The same pattern, a cost effect row for one resource only, exists nowhere else: `agriculture-3` is the only other override and is a gather rate.

Docs: `docs/aoe4-build-order.md` (the `techEffectOverrides` paragraph and the Farms and mill coverage paragraph), `data/aoe4-build-order/README.md` (the Abbasid rules row of the file table and the `techEffectOverrides` paragraph)

## Scope

All paths are under the repo root, read at `origin/main` (7069ba2).

**Data** (`data/aoe4-build-order/rules/abbasid.json`): add a second row to `techEffectOverrides["fertile-crescent-2"]`: property `stoneCost`, effect `multiply`, value `0.7`, type `passive`, selecting `town-center` only, with a `source` that records the owner's in-game confirmation (2026-12-22) and `unverified` set to match that source. The existing `woodCost` row keeps its ids and value; its source text says the town center was added "not checked in game", so the implementer updates the wording only where it is now untrue. No loader, schema or engine change: the loader already replaces the entry's effects with these rows and the engine already evaluates `stoneCost`.

**Tests this change alters** (rule: a test of the changed behavior gets the new expected value; any other test keeps its assertions; the implementer lists every test it edits). Found by search, as examples, not a closed list:
- `lib/aoe4-build-order/engine-common.test.ts`, "after Fertile Crescent": the table asserts that all resources other than wood stay raw for every selected building, which fails for `town-center` once stone is discounted. Add the new case: a town center costs 280 wood and 210 stone after Fertile Crescent and 400 wood and 300 stone before it, and the other selected buildings and the farm keep their stone and other resources. The test asserts the base condition first (the town center's raw stone cost is above 0), so a data change that drops the stone cost fails loudly.
- `lib/aoe4-build-order/abbasid-data.test.ts`, "carries the Fertile Crescent and Agriculture rows": pins the exact row list of `fertile-crescent-2`; it gets the new row.
- `acceptance/aoe4-abbasid-cost-effects.spec.ts`, "after Fertile Crescent the economy buildings cost 70% of their wood": the `town-center` expected payment is `280 + 300` and the comment says the discount leaves stone alone; both become the new town center price, and the test title and comment are corrected. Run that spec file alone.
- Search found no other test pinning a town center stone price after Fertile Crescent (`simulate-cost-effects.test.ts` uses a mill and a house only). `lib/aoe4-build-order/builds.test.ts` loops the shipped builds and the Eco Wing 2TC reference check and expects them to hold; see the reference check below.

**Reference check re-run** (M19.4, `lib/aoe4-build-order/builds.test.ts`, "Abbasid Eco Wing 2TC build"): after the data change, run that file and the Eco Wing 2TC unit tests, and record in the report the measured Feudal `reachedAt`, the villager count at that instant, and the second town center's start time and the resources it paid. The reference criteria (Feudal within 15 s of 236 s and within 1 villager of 17) are unchanged. Stop rule (the one SGS-271 states, applied here): if the reference check fails after the fix, the implementer does not tune the build, its triggers, its builder counts or any other data value to pass it and does not edit the reference tolerance; it stops, reports `blocked` with the measured Feudal time, the measured villager count, and the likely cause. A different second town center start time that still passes the reference check and the "starts every non-reaction step, leaves no step waiting" test is not a failure; an assertion on the town center's timing that moved gets the new value only if it pins the value the engine returns (reported), never a hand value. The shipped build's Feudal time cannot move by this change in principle, since the town center is bought after Feudal; if it does move, report it.

**Docs and comments this makes untrue** (each fixed here; the implementer writes the replacement against the code, with no measured numbers):
- `docs/aoe4-build-order.md`: the `techEffectOverrides` paragraph says Abbasid replaces `fertile-crescent-2` with `woodCost` `multiply 0.7` on the six buildings; it must also state the `stoneCost` row on `town-center`. The Farms and mill coverage paragraph (Fertile Crescent does not select the farm) stays true.
- `data/aoe4-build-order/README.md`: the same statement in the `techEffectOverrides` paragraph (`woodCost` x0.7 on house, mill, lumber camp, mining camp, dock and town center), and the Abbasid rules row of the file table only if its wording ("Fertile Crescent and Agriculture") becomes untrue. The Eco Wing 2TC entry quotes no town center price and stays true.
- `acceptance/aoe4-abbasid-cost-effects.spec.ts`: the comment "A town center also costs 300 stone, which the discount leaves alone".
- Search of `lib/aoe4-build-order/README.md`, `ARCHITECTURE.md`, `docs/aoe4-build-order-ui.md`, `docs/aoe4-build-order-format.md` and `components/apps/aoe4-build-order/` found no statement of the Fertile Crescent discount's resources.

**Out of scope:** the farm (stays at full price), any other resource or building selected by Fertile Crescent, any change to the Eco Wing 2TC build JSON, to the engine, loader or schema, and to the reference tolerance; other Abbasid techs; the Dark Age opening.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] After Fertile Crescent, an Abbasid town center costs 280 wood and 210 stone, and before it 400 wood and 300 stone; the regression test on the cost the engine charges fails at the base (stone 300) and passes after the fix.
- [ ] After Fertile Crescent the other selected buildings (house, mill, lumber camp, mining camp, dock) keep their non-wood cost unchanged and the farm costs its full price; a test fails if the stone discount is selected onto any building other than the town center.
- [ ] The `fertile-crescent-2` override holds exactly a `woodCost` row and a `stoneCost` row, each `multiply 0.7`, passive, with a non-empty source; the data test pins the rows and fails at the base.
- [ ] Through the simulate API, a build that researches Fertile Crescent and then builds a town center pays the discounted wood and the discounted stone for it (the page-free API spec `acceptance/aoe4-abbasid-cost-effects.spec.ts` asserts the new town center payment, and fails at the base).
- [ ] The Eco Wing 2TC unit tests (reference check within 15 s and 1 villager of the guide, every step started and none waiting) pass after the fix, or the implementer reports `blocked` with the measured Feudal time, villager count and likely cause, without tuning any value; the report records the measured Feudal time, the villager count at it, and the second town center's payment, which cannot be quoted in the docs.
- [ ] `docs/aoe4-build-order.md` and `data/aoe4-build-order/README.md` state that Abbasid Fertile Crescent discounts the town center's stone as well as its wood, and no sentence in either says the discount is wood only; they quote no measured result.
- [ ] English results are unchanged (the Abbasid rules file is the only data file edited; no engine, loader or English data change), and existing tests keep their assertions apart from the three named above.
- [ ] No INVARIANTS.md regressions

## Open questions

none
