# SGS-267: Model technology cost effects, and fix Fertile Crescent and Agriculture with `techEffectOverrides`

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M19
- **Priority**: medium
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none
- **LOC estimate**: 110 (business logic: `effects.ts` about 10, `engine-common.ts` about 20, the payment call sites in `simulate.ts`, `research.ts` and `houses.ts` about 15, `data.ts` about 30, `data-schema.ts` about 15, `CivData` type about 5; tests, docs and `rules/abbasid.json` data excluded)
- **Depends on**: SGS-266 (shares files with it, including the Technologies list in `docs/aoe4-build-order.md` that SGS-266 renumbers; read SGS-266's end state first)
- **On merge**: none
- **Source**: M19.2 (Fresh Foodstuffs, Fertile Crescent, Agriculture on farms) and M19.5 (model and data docs, unit tests) of `MILESTONES.md`; `design/M19.md` Contracts (Cost properties, Overlay fields), Behavior rules (cost), Owner decisions; outline B of `plans/M19-20261221.md` with Design questions 6 and 7

## Context

The Abbasid economy techs Fresh Foodstuffs (villagers 40% cheaper), Fertile Crescent (economy buildings 30% cheaper) and Preservation of Knowledge (technologies 20% cheaper) change what things cost, but the engine reads only raw snapshot costs and `classifyTech` rejects their `foodCost`/`woodCost`/`goldCost` effects as `unsupported-tech`; the snapshot also codes Fertile Crescent as a `foodCost` on buildings that cost wood, and codes Agriculture as `foodGatherRate` (every food node) instead of farms only. Every payment and affordability check must see the modified cost without ever letting a bank go negative (A2), and English output must stay byte for byte unchanged because English data has no cost effect.

## Scope

All paths are under the repo root; code is read at `origin/main`.

**Cost properties** (`lib/aoe4-build-order/effects.ts`): add `foodCost`, `woodCost`, `goldCost` and `stoneCost` to `SUPPORTED_EFFECT_PROPERTIES`. They go through the existing `classifyTechnology` rules (`change` or `multiply`, `passive`) and `modifiedValue`, which already applies the sum of changes and then the product of multipliers; Abbasid `fresh-foodstuffs`, `fertile-crescent` (after the override below) and `preservation-of-knowledge` become `supported`, so they leave the Abbasid catalog's `rejectedTechs` and appear in its `techs`. `improved-processing` stays rejected as `unknown-tech-effect`. Update the doc comments on `SUPPORTED_EFFECT_PROPERTIES` and `classifyTech` only if they name the old set.

**Modified cost** (`lib/aoe4-build-order/engine-common.ts`): add `modifiedCostOf(entry: SnapshotEntry, units: number, producer: string | undefined, state: EffectState): Resources`, the design's contract. For each resource kind it takes the per-unit base from `costOf(entry, 1, producer)` (so a `productionVariations` row is the base the effects apply to), runs it through `modifiedValue(base, '<kind>Cost', target, state)` with target `{ baseId: entry.baseId, classes: [...entry.classes, entry.type], producer }`, clamps the result at 0 from below, then multiplies by `units`. Adding the entry's `type` (`technology`, `unit`, `building`, `upgrade`) to the target's classes is the owner's answer for Preservation of Knowledge: its snapshot selector `class [['technology']]` matches no snapshot class today, and after this ticket it makes every `technology` entry, wings included, 20% cheaper and no `upgrade` entry. The type is added only to cost targets, so no other property's evaluation changes. No rounding (Design question 7); `RESOURCE_TOLERANCE` keeps absorbing float noise in affordability. The clamp uses the literal 0 only: `simulate.test.ts` limits `engine-common.ts` numeric literals to 0, 1 and `1e-9`. `costOf` stays for data-only callers and tests.

**Payment sites**: every engine place that reads a raw cost to pay or check affordability uses `modifiedCostOf` with the engine state as the `EffectState` (an `EngineState` already is one) and the producer it passes today:
- `simulate.ts`: `payUnit` (unit payment at a producing instance), the `produce` handler's batch `total`, `startConstruction`, the `build` handler's `cost`, `payOrder` (default villager and military orders), `runHousePass` (the auto-house cost and the hold it sets).
- `research.ts`: `researchHandler`'s `cost`.
- `houses.ts`: `planAutoHouse`'s house cost fed to `gatherSeconds`.
These are examples of the rule: after this change no engine payment, reserve, hold, need or planner reads `costOf` directly. A step already waiting on resources re-offers each instant, so a cost tech completing while a step waits re-checks at the new price with no further change.

**Overlay field** (`lib/aoe4-build-order/data-schema.ts`, `data.ts`): `civRulesFileSchema` gains the optional `techEffectOverrides`, a record from snapshot entry id to an array of effect rows; `CivData` gets the matching optional field. A row is a snapshot effect (`property`, `select` required, `effect`, `value`, `type`) plus its own `source` and `unverified`, the shape an `OverlayEffect` already uses for hand values (the design's table says "a hand value with `source`"; a per-row label keeps `abbasid-data.test.ts`'s walk, which asserts `source` and `unverified` on every object with a `value` key, satisfied). `buildGameData` replaces the `effects` of each named entry with its row before indexing and freezing, beside `withEntryAges` and as a copy, so the snapshot object keeps its upstream effects and `byId` and `byBaseId` both see the fixed effects (so classification and evaluation read them). Load errors, thrown by `buildGameData`: an id that names no snapshot entry (`techEffectOverrides: unknown entry "<id>"`), and an id that names an entry that is not a technology. English has no such field and its `GameData` is unchanged.

**Abbasid data** (`data/aoe4-build-order/rules/abbasid.json`): add `techEffectOverrides` with two rows, each carrying `source` and `unverified`:
- `fertile-crescent-2`: one `woodCost` `multiply` 0.7 `passive` effect selecting ids `house`, `mill`, `lumber-camp`, `mining-camp`, `dock`, `town-center` (owner, 2026-12-21; the farm stays full price, as it is not an `economy_building`). It replaces the snapshot's mis-coded `foodCost` row.
- `agriculture-3`: one `farmGatherRate` `multiply` 1.15 `passive` effect selecting id `villager`; the base `farm` node's rate properties already include `farmGatherRate`, and the snapshot's `foodGatherRate` on `villager` and `farm` boosted every food node.
Fresh Foodstuffs keeps the snapshot's -40% (owner); Preservation of Knowledge runs from the snapshot as it is, through the type class above.

**Docs and comments made untrue** (each fixed here; the implementer writes the replacement text against the code it builds):
- `docs/aoe4-build-order.md`: the Technologies list of `SUPPORTED_EFFECT_PROPERTIES` (gains the four cost properties); the Model rules text on overlay effects and the data section's statement that a unit "pays that row's food, wood, gold and stone" (a payment now also passes through cost effects, with the type-as-class rule and the clamp); the loader paragraph that says Abbasid "has no effects and no upgrade targets yet, so its upgrades are rejected" and lists the optional overlay fields (gains `techEffectOverrides`); the "Farms and mill coverage" paragraph's "A farm costs its snapshot cost" (a building cost now passes through cost effects; the farm is not in Fertile Crescent's list, so it stays at full price); the "Coverage" list's technology bullet, whose supported-property list ("gather rate, carry capacity, move speed, production speed") omits the cost properties.
- `data/aoe4-build-order/README.md`: the `data/aoe4-build-order/rules/abbasid.json` row in the file table ("no overlay effects" and the field list), and a short `techEffectOverrides` paragraph beside the `entryAgeOverrides` one (what it replaces, copies, load errors).
- `lib/aoe4-build-order/README.md`: the `engine-common.ts` bullet (names `costOf` only) and the "Payment checks" and "Effects and rates" bullets of the event-loop section.
- No other doc, `ARCHITECTURE.md` row, OpenAPI text or page text names what changes (searched `docs/`, `README.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`, `data/aoe4-build-order/README.md`, `components/`, `pages/` for the three techs, `costOf`, `foodCost`, `entryAgeOverrides`, "snapshot cost" and the supported-property list).

**Existing tests**: a test of the changed behavior gets the new expected value; any other test keeps its expected value. Found by search: `lib/aoe4-build-order/abbasid-data.test.ts` "gives every hand value a source and a verified flag" pins the number of hand-value objects (`toHaveLength(9)`) and takes the new count once the two override rows are added (the implementer records it; sibling M19 tickets add rows too, so a rebase conflict here is mechanical). No test pins the Abbasid `rejectedTechs` for these three techs, and no English test depends on a cost property: `effects.test.ts` (property sets) and `snapshot-change.test.ts` (loops `SUPPORTED_EFFECT_PROPERTIES` over English entries) keep their assertions.

**Out of scope:** age-up wings and `advanceAge` (the wing's cost is modified here, its age effect is another ticket); `techRequires` gating of Fertile Crescent behind the Economic Wing; berry bonuses; Golden Age and `constructionModifier`; `improved-processing`; OpenAPI changes; any UI change; rounding of costs.

## Diagrams

This changes the payment path of the engine loop, so the path is shown by phase.

```mermaid
flowchart LR
  subgraph read
    A[entry, units, producer] --> B[costOf: entry costs or producer row, per unit]
    B --> C[modifiedValue per resource kind: effects of researched techs and overlay, target classes plus entry type]
    C --> D[clamp at 0, times units]
  end
  subgraph act
    D --> E{canAfford / canAffordHeld}
    E -- no --> F[step waits, reserve and need use the modified cost]
    E -- yes --> G[payCost]
  end
  subgraph record
    F --> H[wait detail and next wake]
    G --> I[spent category, step timing]
  end
```

## Acceptance criteria

- [ ] With the Abbasid data, Fresh Foodstuffs, Fertile Crescent and Preservation of Knowledge classify as `supported`, are absent from the Abbasid catalog's `rejectedTechs` and present in its `techs`, and no Abbasid technology is rejected for a cost property; `improved-processing` is still rejected as `unknown-tech-effect`. A test over the Abbasid technologies fails when any cost property is missing from the supported set.
- [ ] For every English entry and each producer it can be paid at (including the Council Hall rows), the modified cost with no cost effect active equals the raw cost for the same unit count, so English results cannot move; a test loops the English data and fails if the function changes an unmodified cost.
- [ ] A cost effect applies to the per-unit base before the unit count: with a `change` and a `multiply` active the result is (base + change) x multiplier x units, and a count above 1 scales the modified cost, not the raw one. A test uses a non-integer multiplier and a count above 1, and fails if the count is applied before the effects. A producer row's cost is the base the effects see: a test with a producer that has a row fails if the entry's own cost is used.
- [ ] A modified cost is never below 0: a `change` effect larger than a resource's cost yields 0 for that resource, and no payment makes a bank negative. A test fails if the clamp is removed.
- [ ] The entry's type counts as a class for cost effects only: after Preservation of Knowledge, a `technology` entry (a wing and one ordinary tech, as separate rows) costs 80% of its food, wood and gold, while an `upgrade` entry, a `unit` and a `building` cost the same as before; a test fails if the `technology` class is not matched and fails if an `upgrade` entry is discounted. The same effect on a non-cost property sees no added class.
- [ ] After Fresh Foodstuffs a villager costs 30 food at the producing building, and costs its raw food before it; a test fails if the effect is read from the raw cost.
- [ ] After Fertile Crescent, `house`, `mill`, `lumber-camp`, `mining-camp`, `dock` and `town-center` each cost 70% of their wood (a house 35 wood and a town center 280 wood, the design's values), their food and gold are unchanged, and a `farm` still costs its full 75 wood; a test fails if the farm is discounted or the discount lands on food.
- [ ] (respec 1) After Agriculture, the farm's effective gather rate (through `effectiveGatherRate`) equals the trip-cycle formula evaluated with the farm's base rate times 1.15 and its other inputs (capacity, walk, drop-off, move speed) unchanged, taken from `rules/base.json` and the simulation inputs; the berry and sheep effective rates equal their values without Agriculture. The case fails at the base, where Agriculture boosts every food node. The test reads the rate through the engine's gather path, not the override row, and does not assert a +15% rise in the net rate (the walk and drop-off terms make the net rise smaller).
- [ ] (respec 1) Each payment path charges the modified cost, each in its own test with a cost effect active whose result differs from the raw cost, and a test fails if its path still reads the raw cost: a `produce` step, a default villager order, a `build` step, an auto-house start, and a `research` step (Preservation of Knowledge makes a later tech cost 80%, so `spent.research` and the bank change by the modified amount).
- [ ] (respec 1) Each non-charge read of a cost uses the modified cost, each in its own test with a cost effect active, failing when that read uses the raw cost:
  - the `reserve` a waiting `produce`, `build` and `research` step sets is the modified cost, observed as what a non-villager order payment must leave in the bank while the step waits (one row per step kind);
  - the `need` `payOrder` records for an unaffordable order is the modified cost, observed as the next wake time (the order pays at the instant the bank covers the modified cost, not the raw one);
  - the auto-house hold (`houseHold`) is the modified house cost, observed as what a step payment must leave in the bank while a house is due;
  - `planAutoHouse` plans its gather window over the modified house cost: a case where the number of houses it returns with the house cost effect differs from the number with the raw cost.
- [ ] A step waiting on resources when a cost tech completes starts at that completion instant when the bank covers the new price but not the old one, and its reported wait ends there; a test fails if the wait keeps the cost it was reported with.
- [ ] `techEffectOverrides` loading: a row replaces the named entry's effects in both `byId` and `byBaseId` (the classification and the cost evaluation read the replaced effects) while the snapshot object keeps its original effects; an unknown entry id and an id that names a non-technology each throw a load error that names the id; the schema rejects a row missing `select`, `source` or `unverified`; `rules/abbasid.json` passes `civRulesFileSchema`; English has no `techEffectOverrides` and its `GameData` is unchanged. Tests fail if the loader mutates the snapshot, skips the type check, or applies a row to a different entry.
- [ ] `rules/abbasid.json` carries the two override rows described in Scope (a test pins their ids and the select ids, which are inputs from the owner), each with a non-empty `source` and a boolean `unverified`.
- [ ] (respec 1) The existing English build, golden-output and search tests pass with no expected value edited in the diff.
- [ ] (respec 1) The docs and READMEs named in Scope describe the cost properties, the type-as-class rule, the clamp and `techEffectOverrides`: no statement in them says Abbasid has no overlay effects, that a payment or a farm reads only a snapshot cost, or lists the supported technology properties without the cost properties. (review-checked, doc text)
- [ ] With no cost effect active, simulating the four English shipped builds takes at most 10% longer at the tip than at the base, measured in the same environment over repeated runs, and the two "starts below the hand-best point and searches to at least its score" tests in `lib/aoe4-build-order/search/examples.test.ts` each run within 10% of their base duration; the implementer report records both measurements. (rework 1)
- [ ] No INVARIANTS.md regressions: the existing literal check on `engine-common.ts` still passes unchanged.

## Open questions

none

## Re-spec 1 - 2026-12-21

- Underspecified: the Agriculture criterion claimed a +15% net farm rate, which the trip-cycle formula in `effectiveGatherRate` does not give; the payment criterion tested charges only, not the reserve, `payOrder` need, `houseHold` and `planAutoHouse` reads Scope requires; the English criterion was a process step; two `docs/aoe4-build-order.md` sites (the farm-cost sentence and the Coverage technology-property list) were missing from Scope.
- Changed: the Agriculture criterion states the formula rule; the payment criterion is split into charge tests plus one test per non-charge read; the English criterion is an outcome (tests pass, no expected value edited); both doc sites are in Scope and the docs criterion.
- No branch exists yet, so no branch work is affected.

## Rework 1 - 2026-12-21 (review)
Source: reports/SGS-267-review-6.md; passed tips: none; bounced tip: 61e27668ca117e94bc3b4457ea3abca86b69ca81

### Required fixes
- [x] lib/aoe4-build-order/engine-common.ts:42 - Evaluate the active effects once per `modifiedCostOf` call. Either collect each `<kind>Cost` change sum and multiplier product in one pass over the active effects (an exported helper in `effects.ts` beside `modifiedValue`, with the same select, condition and weight rules), or return `costOf(entry, units, producer)` when no active effect has a cost property. Results stay identical, and the clamp and per-unit order are unchanged. Record the English shipped-build bench and the two search-test durations at base and tip.
  criterion: new: With no cost effect active, simulating the four English shipped builds takes at most 10% longer at the tip than at the base, measured in the same environment over repeated runs, and the two "starts below the hand-best point and searches to at least its score" tests in `lib/aoe4-build-order/search/examples.test.ts` each run within 10% of their base duration; the implementer report records both measurements.
- [x] docs/aoe4-build-order.md:498 - (text) Replace the line with: "- `producer`: holds only when the modified value is a production time at an instance of that building, or the cost of a unit paid at that building."
