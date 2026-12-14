# SGS-245: Charge units produced at the Council Hall their discounted cost

- **Type**: Bug
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: medium
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator: A1 (costs come from versioned data files), A2 (resources never go negative; the payment checks in `simulate.ts` and `engine-common.ts` decide it), A3 (same build and data give the same timings); all adjacent by path (`lib/aoe4-build-order/**`, `data/aoe4-build-order/**`)
- **Unverified assumptions**: none (the snapshot's `productionVariations` rows are read from the committed `english.json`, which the tests load for real)
- **LOC estimate**: 40 (`engine-common.ts` `costOf`, its unit-payment call sites in `simulate.ts`, the `SnapshotEntry` type in `data.ts` and `entrySchema` in `data-schema.ts`; business logic only)
- **Depends on**: SGS-243
- **On merge**: none
- **Source**: BACKLOG.md "(standalone bug) Priority: medium [follow-up SGS-240]" (Council Hall -10% discount unmodeled in 17.1)

## Context

The 17.1 Council Hall text says units it produces are "-10% cheaper", and the snapshot carries the resulting cost as a `productionVariations` row (`venue: "council-hall"`) on `longbowman-2`, `-3`, `-4`, `crossbowman-3`, `-4` and `handcannoneer-4`. The engine never reads that field, so a unit queued at the Council Hall is charged its full base cost and the `ENG 1TC Council Hall` prebuilt build, and any pasted build that produces there, pays more than the game does and reports later timings.

### Cause

`costOf(entry, units)` in `lib/aoe4-build-order/engine-common.ts` reads only `entry.costs` and takes no producer. Its unit-payment callers in `lib/aoe4-build-order/simulate.ts` (`payOrder`, `payUnit`, and the `produce` step handler's total) know the producing building but do not pass it. `SnapshotEntry` in `data.ts` and `entrySchema` in `data-schema.ts` do not declare `productionVariations`. The existing `snapshot-change.test.ts` test "moves no prebuilt build result through the fields no reader consumes" lists `productionVariations` as an unread field and asserts stripping it moves no result, so the gap was pinned as intended and no test compared a Council Hall unit's paid cost with the snapshot.

### Evidence

At the base, producing `longbowman` from `council-hall` spends 40 food and 50 wood per unit, while the snapshot's `longbowman-2` council-hall variation lists 36 food and 45 wood. The other rows are the same 10% off (`crossbowman-3`: 80 food 40 gold becomes 72 and 36; `handcannoneer-4`: 120 and 120 becomes 108 and 108). In every row the time and popcap equal the base entry's.

### Ruled out

No overlay row in `rules/english.json` grants a Council Hall bonus, and `effects.ts` has no cost property (`SUPPORTED_EFFECT_PROPERTIES` lists rates, carry capacity, move speed and `productionSpeed` only), so a hand-entered 0.9 multiplier would need a new effect property and a number typed into rules instead of read from the game data; reading the snapshot's own rows needs neither. `lib/aoe4-build-order/builds.ts` and the build JSON need no change: they only name the producer.

Docs: `docs/aoe4-build-order.md` Game data snapshot

## Scope

- `lib/aoe4-build-order/data.ts` and `data-schema.ts`: type and validate the optional `productionVariations` list of a snapshot entry (each row a venue baseId and a costs object with the same keys as the entry's `costs`), so the field is read through a typed, validated shape. Keep the schema's existing strictness on `costs`.
- `lib/aoe4-build-order/engine-common.ts` `costOf`: take the producing building's baseId (optional, so building, tech and house costs stay as they are) and, for a unit entry that has a `productionVariations` row whose venue equals that producer, use the row's food, wood, gold and stone. Without a matching row the entry's own `costs` apply. Popcap and time keep coming from the entry; no multiplier is written into code (A1).
- `lib/aoe4-build-order/simulate.ts`: every place a unit's cost is computed for a producer passes that producer, so the amount checked, reserved, held against the house hold and paid is one number. Examples: `payOrder` (queue payment, uses the instance's `baseId`), `payUnit`, and the `produce` step handler's `total` (uses the step's producer). Find any other unit-cost read with the same search (`costOf` callers in `simulate.ts`, `research.ts`, `houses.ts`, `wait-detail.ts`) and pass the producer wherever a unit is paid or waited on.
- Existing tests: a test of the changed behavior gets the new expected value; any other test keeps its expected value. Examples the search found, not a closed list: the pinned `ENG 1TC Council Hall` row in `simulate-house-gate.test.ts` (its result moves because that build produces longbowmen at the Council Hall); `snapshot-change.test.ts` moves `productionVariations` out of `UNREAD_FIELDS` and keeps its other stripped fields, since the field is now read; tests in `simulate-busy-buildings.test.ts` and `simulate-house-hold.test.ts` that produce longbowmen at `council-hall` are to be checked, and edited only if their expected value depends on the cost. The implementer lists every test it edits.
- Docs and comments made untrue (rule, not a closed list: every statement that the snapshot's variations are unread or that a unit's cost is only its `costs`): `docs/aoe4-build-order.md` Game data snapshot (names what the engine reads from entries) and the `More English bonuses` row of its extension table (the Council Hall discount is not an overlay row); the `engine-common.ts` entry in `lib/aoe4-build-order/README.md` and the doc comment on `costOf`; the `SnapshotEntry` doc comment in `data.ts` ("only the ones the simulator reads are typed"). The Council Hall production-speed bonus stays under the doc's "Later" list. Also: the comment above `SET_BUILD_NAMES` in `acceptance/aoe4-chart-zoom.spec.ts` pins the `ENG 1TC Council Hall` age-ups at "269 and 923 s" (the later one can move; fix the numbers or drop them), and in `simulate-house-gate.test.ts` the `ENG 1TC Council Hall` row of the "matches the timeline from before the limit lifted up to its cap instant" table: with the discount its pinned values no longer describe a pre-limit timeline, so the row is moved to its own test with a title true for it (or the title is reworded so it is true for every row), and the other rows keep their values. Each is fixed against the code the implementer builds. Acceptance specs that read the `ENG 1TC Council Hall` build and compute expectations from the API (examples: `aoe4-simulate-api-house-plan-ahead.spec.ts`, `aoe4-simulate-api-prebuilt-plans.spec.ts`, `aoe4-simulate-api-prebuilt-farms.spec.ts`, `aoe4-simulate-api-house-rule.spec.ts`, `aoe4-marker-labels.spec.ts`, `aoe4-chart-zoom.spec.ts`) and `simulate-house-hold.test.ts` (thin-wood council hall) may hold or not; the test or acceptance run decides, and any whose expected value depends on a Council Hall unit's cost is edited.
- The prebuilt builds must still meet the production floors and floating cap of `production-floors.ts`. If the cheaper units make `ENG 1TC Council Hall` fail one, report it as a blocker with the numbers; retuning the build or the bounds is an owner decision.

**Out of scope:** the Council Hall "+100% faster" production speed (no overlay row exists; `docs/aoe4-build-order.md` already lists it as Later), discounts for other venues (the snapshot has none), `english.json` or build JSON edits, the OpenAPI document, and any change to a Council Hall's own construction cost.

## Diagrams

The change sits in the production payment path of the event loop (read the cost, check it, pay it); the producer now reaches the cost lookup at each step.

```mermaid
flowchart LR
  subgraph read
    A[unit entry + producer baseId] --> B[costOf: matching productionVariations row, else entry costs]
  end
  subgraph act
    B --> C[afford check with reserve and house hold]
    C --> D[payUnit: payCost with the same amount]
  end
  subgraph record
    D --> E[military resources spent, queue item, timings]
  end
```

## Acceptance criteria

- [ ] (respec 1) A unit produced at the Council Hall is checked and paid at its council-hall variation cost, and a unit with no variation for its producer (the same unit from an archery range, a villager, a building, a tech) is paid its entry cost. A test produces the same longbowman from `council-hall` and from `archery-range` and asserts the resources spent differ by the variation's amount; before the change the council-hall case spends the entry cost, so that test fails there.
- [ ] The cost is read from the data, not computed: a test builds game data with a changed council-hall variation (a value that is not 90% of the entry cost) and asserts the engine spends that value. A multiplier written in code fails it.
- [ ] The checked, reserved, house-held and paid amounts are one number: a test where the bank covers the variation cost but not the entry cost shows a council-hall production starting at that instant with no `step-stuck` or wait warning, and resources never go below zero (A2). A test fails if any one of the check, reserve or payment path still uses the entry cost.
- [ ] A multi-count `produce` step at the Council Hall (count above 1, with the instance's own queue) pays the variation cost per unit.
- [ ] Popcap and production time of a council-hall unit equal the entry's (the variation row's time and popcap are not read, so a test fails if a row with a different time shifts the result).
- [ ] `productionVariations` is validated by the snapshot schema: a row with an unknown cost key or a non-numeric cost fails `data.test.ts` validation, and the committed `english.json` passes.
- [ ] The `ENG 1TC Council Hall` prebuilt build's result changes to the discounted run (the pinned result in `simulate-house-gate.test.ts` takes the value the engine returns, which the implementer records in the report), and every prebuilt build still meets the production floors and floating cap; the other prebuilt builds' results are unchanged except where they produce at a Council Hall.
- [ ] Pre-existing tests keep their assertions apart from those whose expected value depends on a Council Hall unit's cost, and `snapshot-change.test.ts` no longer treats `productionVariations` as unread; the implementer's report lists every edited test.
- [ ] `docs/aoe4-build-order.md`, `lib/aoe4-build-order/README.md` and the code comments named in Scope no longer say the engine ignores `productionVariations` or that a unit's cost is only its `costs` (review reads them against the code).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-14

- Underspecified: two stale statements about the Council Hall build (the chart-zoom age-up comment, the pre-limit pin title in the house-gate test) and an ambiguous "at the base" in criterion 1.
- Changed: both sites are in Scope with a rule for the acceptance specs that read the build, and criterion 1 says the council-hall case fails before the change.
- Still stands: no branch work exists yet.
