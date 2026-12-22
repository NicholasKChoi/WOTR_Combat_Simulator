# SGS-267 implementer report 5

- Ticket: SGS-267 (Feature, risk high): technology cost effects, `modifiedCostOf`, `techEffectOverrides`, Fertile Crescent and Agriculture fixes.
- Branch: `sgs-267-cost-effects`, from `origin/main` 51814b3 (SGS-266 is in it).
- Tip: 61e27668ca117e94bc3b4457ea3abca86b69ca81. Commits: ba57eef (the feature), 7b583ce and 61e2766 (test-only cleanups that came out of the mutation pass).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-267-cost-effects`. It was created fresh on this pass, so there was no pre-call record and no own-commit check (common.md Skips).
- Prerequisites: node 24 through `commands.shellSetup`. node_modules came from the repo's own `link-node-modules.sh`. Nothing was missing.

## Files touched

- `lib/aoe4-build-order/effects.ts`: adds `foodCost`, `woodCost`, `goldCost` and `stoneCost` to `SUPPORTED_EFFECT_PROPERTIES`.
- `lib/aoe4-build-order/engine-common.ts`: new `modifiedCostOf(entry, units, producer, state)`. It starts from the per-unit `costOf` base, runs each resource through `modifiedValue` with `<kind>Cost`, uses target classes plus `entry.type`, floors the result at 0, then multiplies by `units`.
- `lib/aoe4-build-order/simulate.ts`: these sites now read `modifiedCostOf`: `payUnit`, the `produce` total and reserve, `startConstruction`, the `build` cost and reserve, `payOrder` cost and need, and `runHousePass` cost and hold. No `costOf` import remains.
- `lib/aoe4-build-order/research.ts`: `researchHandler` cost and reserve read `modifiedCostOf`.
- `lib/aoe4-build-order/houses.ts`: `planAutoHouse` gathers over `modifiedCostOf(house, 1, undefined, state)`.
- `lib/aoe4-build-order/data-schema.ts`: `effectOverrideSchema` (snapshot effect fields, required `select`, `source`, `unverified`) and the optional `techEffectOverrides` record on `civRulesFileSchema`.
- `lib/aoe4-build-order/data.ts`: the `TechEffectOverride` type and the `CivData.techEffectOverrides` field. `withTechEffects` runs after `withEntryAges`: it throws for an unknown id or a non-technology id, and replaces effects on a copy. The `buildGameData` doc comment is updated.
- `data/aoe4-build-order/rules/abbasid.json`: `techEffectOverrides` with the `fertile-crescent-2` row (woodCost x0.7 on house, mill, lumber-camp, mining-camp, dock, town-center) and the `agriculture-3` row (farmGatherRate x1.15 on villager). Each row has a `source`, and both are `unverified: true`.
- `docs/aoe4-build-order.md`: the productionVariations payment sentence, the hand-entered rules paragraph (adds `techEffectOverrides`), the hand-value labeling sentence, the farm-cost sentence, a new cost-properties paragraph under Overlay effects, the Coverage technology bullet, and the Technologies property list.
- `data/aoe4-build-order/README.md`: the `rules/abbasid.json` table row and a new `techEffectOverrides` paragraph.
- `lib/aoe4-build-order/README.md`: the `engine-common.ts` bullet, the Payment checks bullet and the Effects and rates bullet.
- Tests: `engine-common.test.ts` (new `modifiedCostOf` describe), new file `simulate-cost-effects.test.ts`, `abbasid-data.test.ts` (count 9 to 11, plus new `techEffectOverrides` and Abbasid cost-technology describes), `houses.test.ts` (one new test), `simulate-house-hold.test.ts` (one new test, plus an optional helper field).

## Tests

- `npm test` at the final tip: 137 files passed, 1 skipped (the accepted `BLOB_LIVE` blob skip); 4515 tests passed, 2 skipped.
  - An earlier full run had `search/examples.test.ts` fail two tests after 60 to 83 s each. That file passed 27 of 27 when run alone, and the two full runs before and after it passed. It looks like load-related slowness, not this diff.
- The files this ticket touches (abbasid-data, engine-common, simulate-cost-effects, houses, simulate-house-hold): 129 passed.
- Invariants the tests encode:
  - A2: a modified cost is never below 0, and a step that can afford only the modified price waits otherwise.
  - A1: Fertile Crescent and Agriculture values come from `rules/abbasid.json`.
  - English output is unchanged: `modifiedCostOf` equals `costOf` for every English entry at every producer, with every tech researched and every building built. The English golden, build and search tests pass, and no expected value was edited in the diff.
- No acceptance spec was added or edited.

## Pre-existing tests edited

- `lib/aoe4-build-order/abbasid-data.test.ts:"gives every hand value a source and a verified flag"`: `toHaveLength(9)` becomes `toHaveLength(11)`, the two new override rows. The ticket's "Existing tests" paragraph names this test and says it takes the new count.
- `lib/aoe4-build-order/simulate-house-hold.test.ts`: `HoldGame` gains an optional `houseWoodMultiplier` and `holdGame` pushes a civ `woodCost` row when it is set. Only the helper and a new test changed; no existing assertion or expected value did.
- `lib/aoe4-build-order/houses.test.ts`, `engine-common.test.ts`: new tests only.

## Doc claims

Each claim was reread against the code.

- docs "A unit paid at a building that has a row takes that row's food, wood, gold and stone as its base cost ... Every payment and affordability check then passes that base cost through the active cost effects (Overlay effects)."
  - True by `engine-common.ts:modifiedCostOf` (`costOf(entry, 1, producer)`) and the call sites listed above.
- docs "`techEffectOverrides` maps a technology entry `id` to the effect rows that replace its snapshot `effects` ... each row is a snapshot effect with a required `select` and its own `source` and `unverified`. The loader applies it to copies of the entries, in both `byId` and `byBaseId`, so classification and evaluation read the replaced effects; an `id` that names no entry, or names an entry that is not a technology, is a load error. Abbasid replaces two: ..."
  - True by `data.ts:withTechEffects`, `data-schema.ts:effectOverrideSchema` and `rules/abbasid.json` `techEffectOverrides`.
- docs "Abbasid has no upgrade targets yet, so its upgrades are rejected as `unsupported-tech`; its rules file fixes the snapshot through `entryAgeOverrides` and `techEffectOverrides`."
  - True by `rules/abbasid.json` (`upgradeTargets: {}`, both override fields) and `effects.ts:classifyUpgrade`.
- docs "for an overlay effect row or a `techEffectOverrides` row, as fields of the row itself."
  - True by `data.ts:TechEffectOverride` (`source`, `unverified`).
- docs "A farm costs its snapshot cost passed through the active cost effects, like any building; Fertile Crescent does not select it, so an Abbasid farm stays at full price."
  - True by `simulate.ts:build` and `startConstruction` (modifiedCostOf), and by the FC select list, which has no farm.
- docs cost-properties paragraph: "For each resource, the per-unit base (...) is modified by that resource's cost property, floored at 0, then multiplied by the unit count; costs are not rounded."
  - True by `engine-common.ts:modifiedCostOf`.
- docs: "The target of a cost property is the entry being paid for, and its classes include the entry's `type` ..., so Preservation of Knowledge's selector, the class `technology`, makes every technology 20% cheaper, House of Wisdom wings included, and no `upgrade`."
  - True by `modifiedCostOf` target classes `[...entry.classes, entry.type]`, the snapshot PoK `select.class [['technology']]`, and the test rows wing, tech, upgrade.
- docs: "The type is added for cost properties only; no other property's target gains it."
  - True: `entry.type` is added only in `modifiedCostOf`, and every other `ModifierTarget` (gather.ts, simulate.ts spawn and production, engine-common villagerWalkSeconds) uses `classes` alone.
- docs: "Every payment, step reserve, order need, auto-house hold and auto-house plan reads the modified cost, so a cost technology completing while a step waits on resources makes the step re-check at the new price at that instant."
  - True: no engine `costOf` call remains (`grep` over simulate.ts, research.ts, houses.ts). The test `simulate-cost-effects.test.ts:152` checks the re-check instant.
- docs: "English data has no cost effect, so every English cost is its snapshot cost."
  - True by `engine-common.test.ts:75` (all English entries, all producers, everything researched and built).
- docs Coverage: "every technology whose effects use supported properties (gather rate, carry capacity, move speed, production speed, and the food, wood, gold and stone cost)".
  - True by `effects.ts:SUPPORTED_EFFECT_PROPERTIES` and `classifyTechnology`.
- docs Technologies: "`SUPPORTED_EFFECT_PROPERTIES` are ..., `productionSpeed`, `foodCost`, `woodCost`, `goldCost` and `stoneCost`."
  - True by `effects.ts:4-21`.
- data README row: "an empty `effects` list, no upgrade targets, `entryAgeOverrides` and `techEffectOverrides` (Fertile Crescent and Agriculture)".
  - True by `rules/abbasid.json`.
- data README paragraph (what `techEffectOverrides` replaces, the copy, the load errors, the two Abbasid rows).
  - True by `data.ts:withTechEffects` and `rules/abbasid.json`.
  - Its claim that `farmGatherRate` is the property "which only the farm node reads" is true by `rules/base.json`: `farmGatherRate` appears only in `gatherNodes.farm.rateProperties`.
- lib README `engine-common.ts` bullet ("`modifiedCostOf`, which passes that per-unit cost through the active cost effects, floors it at 0 and scales it by the unit count, and which every engine payment and affordability check reads"); the Payment checks bullet ("on costs from `modifiedCostOf`; step reserves, order needs, the auto-house hold and `planAutoHouse` read the same modified cost"); the Effects and rates bullet ("`gather.ts`, the production time calculation and `modifiedCostOf` read `modifiedValue`").
  - True by the same call sites and `engine-common.ts:47`.
- Code doc comments:
  - `engine-common.ts:modifiedCostOf` says what the code does.
  - `data.ts:buildGameData` adds "effect fixes for unknown or non-technology entries" and "An entry with an age fix or an effect fix is indexed as a copy, so the snapshot object keeps its upstream age and effects".
  - `data.ts:TechEffectOverride` and the `CivData.techEffectOverrides` comment describe the field.

## Pinned outputs

None of the "pin what the engine returns" kind. `abbasid-data.test.ts:72` pins the hand-value count at 11: 9 before, plus the `fertile-crescent-2` and `agriculture-3` rows.

## Mutation checks

Built from: `at 61e27668ca117e94bc3b4457ea3abca86b69ca81 d6ea2b653b59f138`

- **Where it ran:** in the scratch checkout `worktrees/mutate-SGS-267`, created from `sgs-267-cost-effects` at the tip.
- **Copy-in:** none, because the task checkout was clean.
- **Provisioning:** `bash .../bin/link-node-modules.sh .` through `run.sh` (the repo's lockfile install). No codegen is set.
- **How each break ran:** a driver applied one break, ran `npx vitest run` on the five touched test files with the JSON reporter, read each failing test's own `file:line`, then ran `git checkout -- <file>` and `git diff --exit-code`. Every reset returned 0.
- **Tree record:** `tree-record.sh` gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before the scratch was created and after it was removed. They match.

Break codes (production `file:line` and change). Paths are `lib/aoe4-build-order/` unless shown.

- **engine-common.ts**
  - EC_PRODUCER: `engine-common.ts:43` `costOf(entry, 1, producer)` becomes `costOf(entry, 1)`. Rejected alternative: the entry cost, not the producer row.
  - EC_UNITS_FIRST: `engine-common.ts:43,47` base `costOf(entry, units, ...)` and no `* units`. Rejected alternative: count applied before the effects.
  - EC_GATHER: `engine-common.ts:47` property `${kind}GatherRate`.
  - EC_FOODPROP: `engine-common.ts:47` every kind reads `'foodCost'`.
  - EC_NOFOOD, EC_NOWOOD, EC_NOGOLD: `engine-common.ts:47` that one kind's property misspelled (`foodcost`, `woodcost` or `goldcost`).
  - EC_STONEWOOD: `engine-common.ts:47` stone reads `woodCost`.
  - EC_NOCLAMP: `engine-common.ts:47` `Math.max(0, ...)` removed.
  - EC_RAW: `engine-common.ts:47` `cost[kind] = base[kind] * units`. Rejected alternative: raw cost.
  - EC_ZERO: `engine-common.ts:47` result `* 0`.
  - EC_HARDCODE: `engine-common.ts:47` every technology is always multiplied by 0.8.
  - EC_NOTYPE: `engine-common.ts:44` classes without `entry.type`.
  - EC_NOWINGTYPE: `engine-common.ts:44` no type class for `age_up_upgrade` entries.
  - EC_UPGRADE_TECH, EC_UNIT_TECH, EC_BUILDING_TECH: `engine-common.ts:44` the `upgrade`, `unit` or `building` type is added as `technology`. EC_UPGRADE_TECH is the rejected alternative "an upgrade is discounted".
  - EC_WALKTYPE: `engine-common.ts:89` the villager move-speed target also gets `villager.type`. Rejected alternative: type added for non-cost properties.
  - EC_PAY_NOFOOD, EC_PAY_NOWOOD, EC_PAY_NOGOLD: `engine-common.ts:81` payCost leaves that one resource in the bank.
  - EC_CANAFFORD_FW: `engine-common.ts:54` canAfford checks food and wood only.
- **effects.ts**
  - EF_NOFOODCOST, EF_NOWOODCOST, EF_NOGOLDCOST, EF_NOSTONECOST: `effects.ts:17`, `:18`, `:19` or `:20` removes that property from `SUPPORTED_EFFECT_PROPERTIES`.
  - EF_ORDER: `effects.ts:180` `base * multiplier + change`.
  - EF_ALLTECHS: `effects.ts:126` active effects come from every byId entry, researched or not.
  - EF_NOUNKNOWN: `effects.ts:60` the unknown-property check becomes `if (false)`.
- **data.ts**
  - DA_NOAPPLY: `data.ts:177` returns `entries` unchanged.
  - DA_INPLACE: `data.ts:177` `Object.assign(entry, {effects})`, which mutates the snapshot entry.
  - DA_BYIDONLY: `data.ts:189` overrides are applied after indexing, to `byId` only.
  - DA_NEXT: `data.ts:177` a row is also applied to the entry after the named one.
  - DA_NOUNKNOWNCHECK: `data.ts:170` the unknown-id throw is removed.
  - DA_TYPE_UPGRADEONLY and DA_TYPE_BUILDINGONLY: `data.ts:173` `!== 'technology'` becomes `=== 'upgrade'` or `=== 'building'`.
  - DA_ENGLISH: `data.ts:177` every other technology loses its first effect.
- **data-schema.ts**
  - DS_SELECT_OPT, DS_SOURCE_OPT, DS_UNV_OPT: `data-schema.ts:98` makes that field optional.
  - DS_CHANGEONLY: `data-schema.ts:98` `effect: z.literal('change')`.
- **Catalog**
  - SO_NOFC: `step-options.ts:76` techs filter out `fertile-crescent`.
  - SC_REJFC: `schema.ts:195` adds `fertile-crescent` to rejectedTechs.
- **simulate.ts**
  - SI_PRODUCE_TOTALRAW: `simulate.ts:420` total from `costOf`.
  - SI_PRODUCE_SKIP: `simulate.ts:421` becomes `if (false)`.
  - SI_PAYUNIT_RAW: `simulate.ts:389` payUnit pays `costOf`.
  - SI_PRODUCE_RESERVE_RAW: `simulate.ts:422` reserve `costOf`.
  - SI_BUILD_RAW: `simulate.ts:519` build cost from `costOf`. Rejected alternative: the waiting step keeps the raw price.
  - SI_BUILD_SKIP: `simulate.ts:521` becomes `if (false)`.
  - SI_BUILD_RESERVE_RAW: `simulate.ts:522` reserve `costOf`.
  - SI_START_RAW: `simulate.ts:470` startConstruction pays `costOf`.
  - SI_HOUSE_CHECK_RAW: `simulate.ts:735` the house affordability check uses `costOf`.
  - SI_HOLD_RAW: `simulate.ts:745` hold `costOf(house, 1)`.
  - SI_NOHOLD: `simulate.ts:745` hold `undefined`.
  - SI_PAYORDER_RAW: `simulate.ts:642` payOrder cost from `costOf`.
  - SI_NEED_RAW: `simulate.ts:645` need pushed as `costOf`.
  - SI_NORESERVE: `simulate.ts:643` the non-villager need drops `engine.reserve`.
  - SI_NOPAYORDER: `simulate.ts:635` payOrder returns at once.
- **research.ts**
  - RE_RAW: `research.ts:61` cost from `costOf`.
  - RE_RESERVE_RAW: `research.ts:63` reserve `costOf`.
  - RE_NOCOMPLETE: `research.ts:27` the `markCompleted` call is removed.
- **houses.ts**
  - HO_RAW: `houses.ts:44` gathers over `costOf`.
  - HO_NOGATHER: `houses.ts:48` the gather term is dropped from the horizon.
- **Data files**
  - AB_NOAGRI: `data/aoe4-build-order/rules/abbasid.json:94` deletes the `agriculture-3` row. Rejected alternative: the snapshot's every-food-node Agriculture; this is the base's behavior.
  - AB_NOFC: `rules/abbasid.json:74` deletes the `fertile-crescent-2` row. Rejected alternative: the snapshot's foodCost row, where the discount lands on food.
  - AB_FC_NOTC: `rules/abbasid.json:84` drops `town-center`.
  - AB_FC_FARM: `rules/abbasid.json:84` adds `farm`.
  - AB_AGRI_VAL: `rules/abbasid.json:103` 1.15 becomes 1.2.
  - AB_FC_SRC: `rules/abbasid.json:90` source `""`.
  - AB_FC_UNV: `rules/abbasid.json:91` unverified `"yes"`.
  - EN_TECH_RULES: `rules/english.json:1` adds `"techEffectOverrides": {}`.
  - SN_FC_PROP: `aoe4world/abbasid.json:8878` fertile-crescent-2 effect property becomes woodCost.
  - SN_FC_TIME0: `aoe4world/abbasid.json:8878` fertile-crescent-2 time 0.
  - SN_WHEEL: `aoe4world/abbasid.json:12621` wheelbarrow-1 effects become `[unknown]`.
  - SN_HOUSE0: `aoe4world/abbasid.json:4855` house-1 wood 0.
  - SN_FARM0: `aoe4world/abbasid.json:4799` farm-1 wood 0.
  - SN_MILL30: `aoe4world/abbasid.json:5276` mill-1 wood 30.
  - EN_VILL45: `aoe4world/english.json:4297` villager-1 food 45.
  - EN_VILL_UNIT: `aoe4world/english.json:4297` villager-1 classes plus `unit`.
  - EN_LB_ROW: `aoe4world/english.json:2045` longbowman-2 council-hall row wood set to the entry's wood.
  - EN_HOUSE25: `aoe4world/english.json:5539` house-1 wood 25.
  - BA_CAPPROP: `rules/base.json:199` farm capacityProperties gains `farmGatherRate`.

| item | break | failed at |
|---|---|---|
| lib/aoe4-build-order/abbasid-data.test.ts:72 | AB_NOAGRI | abbasid-data.test.ts:72 |
| lib/aoe4-build-order/abbasid-data.test.ts:163 | AB_NOAGRI | abbasid-data.test.ts:165 |
| claim abbasid-data.test.ts:163 carries the Fertile Crescent and Agriculture rows | AB_NOAGRI | abbasid-data.test.ts:165 |
| claim abbasid-data.test.ts:163 each with a source | AB_FC_SRC | abbasid-data.test.ts:171 |
| claim abbasid-data.test.ts:163 and a verified flag | AB_FC_UNV | abbasid-data.test.ts:172 |
| lib/aoe4-build-order/abbasid-data.test.ts:165 | AB_NOAGRI | abbasid-data.test.ts:165 |
| lib/aoe4-build-order/abbasid-data.test.ts:166 | AB_FC_NOTC | abbasid-data.test.ts:166 |
| lib/aoe4-build-order/abbasid-data.test.ts:169 | AB_AGRI_VAL | abbasid-data.test.ts:169 |
| lib/aoe4-build-order/abbasid-data.test.ts:171 | AB_FC_SRC | abbasid-data.test.ts:171 |
| lib/aoe4-build-order/abbasid-data.test.ts:172 | AB_FC_UNV | abbasid-data.test.ts:172 |
| lib/aoe4-build-order/abbasid-data.test.ts:176 | DA_NOAPPLY | abbasid-data.test.ts:179 |
| claim abbasid-data.test.ts:176 replaces the effects in both indexes | DA_BYIDONLY | abbasid-data.test.ts:180 |
| claim abbasid-data.test.ts:176 the imported snapshot keeps its upstream effects | DA_INPLACE | abbasid-data.test.ts:181 |
| lib/aoe4-build-order/abbasid-data.test.ts:179 | DA_NOAPPLY | abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:180 | DA_BYIDONLY | abbasid-data.test.ts:180 |
| lib/aoe4-build-order/abbasid-data.test.ts:181 | DA_INPLACE | abbasid-data.test.ts:181 |
| lib/aoe4-build-order/abbasid-data.test.ts:183 | SN_FC_PROP | abbasid-data.test.ts:183 |
| lib/aoe4-build-order/abbasid-data.test.ts:186 | DA_NOAPPLY | abbasid-data.test.ts:191 |
| claim abbasid-data.test.ts:186 applies a row to the named entry only | DA_NEXT | abbasid-data.test.ts:195 |
| claim abbasid-data.test.ts:186 as a copy | DA_INPLACE | abbasid-data.test.ts:193 |
| claim abbasid-data.test.ts:186 the snapshot object passed in keeps its effects | DA_INPLACE | abbasid-data.test.ts:193 |
| lib/aoe4-build-order/abbasid-data.test.ts:191 | DA_NOAPPLY | abbasid-data.test.ts:191 |
| lib/aoe4-build-order/abbasid-data.test.ts:192 | DA_BYIDONLY | abbasid-data.test.ts:192 |
| lib/aoe4-build-order/abbasid-data.test.ts:193 | DA_INPLACE | abbasid-data.test.ts:193 |
| lib/aoe4-build-order/abbasid-data.test.ts:195 | DA_NEXT | abbasid-data.test.ts:195 |
| lib/aoe4-build-order/abbasid-data.test.ts:199 | DA_NOAPPLY | abbasid-data.test.ts:204 |
| claim abbasid-data.test.ts:199 classification reads the replaced effects | DA_NOAPPLY | abbasid-data.test.ts:204 |
| claim abbasid-data.test.ts:199 cost evaluation reads the replaced effects | EC_NOFOOD | abbasid-data.test.ts:206 |
| lib/aoe4-build-order/abbasid-data.test.ts:203 | SN_WHEEL | abbasid-data.test.ts:203 |
| lib/aoe4-build-order/abbasid-data.test.ts:204 | DA_NOAPPLY | abbasid-data.test.ts:204 |
| lib/aoe4-build-order/abbasid-data.test.ts:206 | EC_NOFOOD | abbasid-data.test.ts:206 |
| lib/aoe4-build-order/abbasid-data.test.ts:209 | DA_NOUNKNOWNCHECK | abbasid-data.test.ts:216 |
| claim abbasid-data.test.ts:209 throws a load error naming the id | DA_NOUNKNOWNCHECK (error is a TypeError without the id) | abbasid-data.test.ts:216 |
| lib/aoe4-build-order/abbasid-data.test.ts:210 | DA_NOUNKNOWNCHECK | abbasid-data.test.ts:216 (row "names no snapshot entry") |
| lib/aoe4-build-order/abbasid-data.test.ts:211 | DA_TYPE_UPGRADEONLY | abbasid-data.test.ts:216 (row "names a building" only) |
| lib/aoe4-build-order/abbasid-data.test.ts:212 | DA_TYPE_BUILDINGONLY | abbasid-data.test.ts:216 (row "names an upgrade" only) |
| lib/aoe4-build-order/abbasid-data.test.ts:216 | DA_NOUNKNOWNCHECK | abbasid-data.test.ts:216 |
| lib/aoe4-build-order/abbasid-data.test.ts:219 | DS_SELECT_OPT | abbasid-data.test.ts:222 |
| claim abbasid-data.test.ts:219 rejected for a row missing select | DS_SELECT_OPT | abbasid-data.test.ts:222 (row select) |
| claim abbasid-data.test.ts:219 rejected for a row missing source | DS_SOURCE_OPT | abbasid-data.test.ts:222 (row source) |
| claim abbasid-data.test.ts:219 rejected for a row missing unverified | DS_UNV_OPT | abbasid-data.test.ts:222 (row unverified) |
| lib/aoe4-build-order/abbasid-data.test.ts:221 | DS_CHANGEONLY | abbasid-data.test.ts:221 |
| lib/aoe4-build-order/abbasid-data.test.ts:222 | DS_SOURCE_OPT | abbasid-data.test.ts:222 |
| lib/aoe4-build-order/abbasid-data.test.ts:225 | EN_TECH_RULES | abbasid-data.test.ts:226 |
| claim abbasid-data.test.ts:225 absent for English | EN_TECH_RULES | abbasid-data.test.ts:226 |
| claim abbasid-data.test.ts:225 English entries keep their snapshot effects | DA_ENGLISH | abbasid-data.test.ts:228 |
| lib/aoe4-build-order/abbasid-data.test.ts:226 | EN_TECH_RULES | abbasid-data.test.ts:226 |
| lib/aoe4-build-order/abbasid-data.test.ts:228 | DA_ENGLISH | abbasid-data.test.ts:228 |
| lib/aoe4-build-order/abbasid-data.test.ts:237 | EF_NOFOODCOST | abbasid-data.test.ts:238 |
| claim abbasid-data.test.ts:237 lists fresh-foodstuffs as a supported tech | EF_NOFOODCOST | abbasid-data.test.ts:238 (fresh-foodstuffs) |
| claim abbasid-data.test.ts:237 lists fertile-crescent as a supported tech | EF_NOWOODCOST | abbasid-data.test.ts:238 (fertile-crescent) |
| claim abbasid-data.test.ts:237 lists preservation-of-knowledge as a supported tech | EF_NOGOLDCOST | abbasid-data.test.ts:238 (preservation-of-knowledge) |
| claim abbasid-data.test.ts:237 lists %s (in the catalog techs) | SO_NOFC | abbasid-data.test.ts:239 |
| claim abbasid-data.test.ts:237 not a rejected one | SC_REJFC | abbasid-data.test.ts:240 |
| lib/aoe4-build-order/abbasid-data.test.ts:238 | EF_NOFOODCOST | abbasid-data.test.ts:238 |
| lib/aoe4-build-order/abbasid-data.test.ts:239 | SO_NOFC | abbasid-data.test.ts:239 |
| lib/aoe4-build-order/abbasid-data.test.ts:240 | SC_REJFC | abbasid-data.test.ts:240 |
| lib/aoe4-build-order/abbasid-data.test.ts:243 | EF_NOGOLDCOST | abbasid-data.test.ts:244 |
| claim abbasid-data.test.ts:243 rejects no Abbasid technology for a cost property | EF_NOGOLDCOST | abbasid-data.test.ts:244 |
| claim abbasid-data.test.ts:243 still rejects Improved Processing as unknown | EF_NOUNKNOWN | abbasid-data.test.ts:245 |
| lib/aoe4-build-order/abbasid-data.test.ts:244 | EF_NOGOLDCOST | abbasid-data.test.ts:244 |
| lib/aoe4-build-order/abbasid-data.test.ts:245 | EF_NOUNKNOWN | abbasid-data.test.ts:245 |
| lib/aoe4-build-order/abbasid-data.test.ts:248 | EF_NOSTONECOST | abbasid-data.test.ts:252 |
| claim abbasid-data.test.ts:248 supports a technology whose one effect is foodCost | EF_NOFOODCOST | abbasid-data.test.ts:252 (foodCost) |
| claim abbasid-data.test.ts:248 ... woodCost | EF_NOWOODCOST | abbasid-data.test.ts:252 (woodCost) |
| claim abbasid-data.test.ts:248 ... goldCost | EF_NOGOLDCOST | abbasid-data.test.ts:252 (goldCost) |
| claim abbasid-data.test.ts:248 ... stoneCost | EF_NOSTONECOST | abbasid-data.test.ts:252 (stoneCost only) |
| lib/aoe4-build-order/abbasid-data.test.ts:252 | EF_NOSTONECOST | abbasid-data.test.ts:252 |
| lib/aoe4-build-order/engine-common.test.ts:75 | EC_PRODUCER | engine-common.test.ts:85 |
| claim engine-common.test.ts:75 equals costOf for every English entry | EC_ZERO | engine-common.test.ts:85 |
| claim engine-common.test.ts:75 at every producer it can be paid at | EC_PRODUCER (entry cost, not row) | engine-common.test.ts:85 (crossbowman-3 at council-hall) |
| claim engine-common.test.ts:75 with every tech researched and every building built | EC_GATHER | engine-common.test.ts:85 (villager-1) |
| lib/aoe4-build-order/engine-common.test.ts:85 | EC_PRODUCER | engine-common.test.ts:85 |
| lib/aoe4-build-order/engine-common.test.ts:90 | EC_UNITS_FIRST | engine-common.test.ts:95 |
| claim engine-common.test.ts:90 applies the change and then the multiplier | EF_ORDER (multiplier then change) | engine-common.test.ts:95 |
| claim engine-common.test.ts:90 to the per-unit cost, and scales the result by the unit count | EC_UNITS_FIRST (count before effects) | engine-common.test.ts:95 |
| lib/aoe4-build-order/engine-common.test.ts:93 | EN_VILL45 | engine-common.test.ts:93 |
| lib/aoe4-build-order/engine-common.test.ts:95 | EF_ORDER | engine-common.test.ts:95 |
| lib/aoe4-build-order/engine-common.test.ts:96 | EC_FOODPROP | engine-common.test.ts:96 |
| lib/aoe4-build-order/engine-common.test.ts:99 | EC_PRODUCER | engine-common.test.ts:104 |
| claim engine-common.test.ts:99 takes a producer's row as the base | EC_PRODUCER (entry's own cost) | engine-common.test.ts:104 |
| lib/aoe4-build-order/engine-common.test.ts:103 | EN_LB_ROW | engine-common.test.ts:103 |
| lib/aoe4-build-order/engine-common.test.ts:104 | EC_PRODUCER | engine-common.test.ts:104 |
| lib/aoe4-build-order/engine-common.test.ts:112 | EC_NOCLAMP | engine-common.test.ts:115 |
| claim engine-common.test.ts:112 floors a resource at 0 when a change exceeds its cost | EC_NOCLAMP | engine-common.test.ts:115 |
| lib/aoe4-build-order/engine-common.test.ts:115 | EC_NOCLAMP | engine-common.test.ts:115 |
| lib/aoe4-build-order/engine-common.test.ts:122 | EC_NOTYPE | engine-common.test.ts:136 |
| claim engine-common.test.ts:122 discounts ... on food | EC_NOFOOD | engine-common.test.ts:136 (wing and fertile-crescent rows) |
| claim engine-common.test.ts:122 discounts ... on wood | EC_NOWOOD | engine-common.test.ts:136 (wheelbarrow row) |
| claim engine-common.test.ts:122 discounts ... on gold | EC_NOGOLD | engine-common.test.ts:136 (three technology rows) |
| lib/aoe4-build-order/engine-common.test.ts:123 | EC_NOWINGTYPE | engine-common.test.ts:136 (wing row only) |
| lib/aoe4-build-order/engine-common.test.ts:124 | EC_NOWOOD | engine-common.test.ts:136 (wheelbarrow row) |
| lib/aoe4-build-order/engine-common.test.ts:125 | EC_NOFOOD | engine-common.test.ts:136 (fertile-crescent row) |
| lib/aoe4-build-order/engine-common.test.ts:126 | EC_UPGRADE_TECH (upgrade discounted) | engine-common.test.ts:136 (upgrade row only) |
| lib/aoe4-build-order/engine-common.test.ts:127 | EC_UNIT_TECH | engine-common.test.ts:136 (unit row) |
| lib/aoe4-build-order/engine-common.test.ts:128 | EC_BUILDING_TECH | engine-common.test.ts:136 (building row only) |
| lib/aoe4-build-order/engine-common.test.ts:131 | SN_HOUSE0 | engine-common.test.ts:131 (building row) |
| lib/aoe4-build-order/engine-common.test.ts:133 | EC_HARDCODE | engine-common.test.ts:133 |
| lib/aoe4-build-order/engine-common.test.ts:136 | EC_NOTYPE | engine-common.test.ts:136 |
| lib/aoe4-build-order/engine-common.test.ts:141 | EC_NOTYPE | engine-common.test.ts:147 |
| claim engine-common.test.ts:141 adds the entry type as a class | EC_NOTYPE | engine-common.test.ts:147 |
| claim engine-common.test.ts:141 for cost properties only | EC_WALKTYPE (type added to the move-speed target) | engine-common.test.ts:148 |
| lib/aoe4-build-order/engine-common.test.ts:145 | EN_VILL_UNIT | engine-common.test.ts:145 |
| lib/aoe4-build-order/engine-common.test.ts:147 | EC_NOTYPE | engine-common.test.ts:147 |
| lib/aoe4-build-order/engine-common.test.ts:148 | EC_WALKTYPE | engine-common.test.ts:148 |
| lib/aoe4-build-order/engine-common.test.ts:151 | EC_RAW | engine-common.test.ts:156 |
| claim engine-common.test.ts:151 a villager costs 30 food after Fresh Foodstuffs | EC_RAW (raw cost) | engine-common.test.ts:156 |
| claim engine-common.test.ts:151 its raw 50 before | EF_ALLTECHS | engine-common.test.ts:155 |
| lib/aoe4-build-order/engine-common.test.ts:155 | EF_ALLTECHS | engine-common.test.ts:155 |
| lib/aoe4-build-order/engine-common.test.ts:156 | EC_RAW | engine-common.test.ts:156 |
| lib/aoe4-build-order/engine-common.test.ts:163 | AB_NOFC | engine-common.test.ts:177 |
| claim engine-common.test.ts:163 makes a %s cost %s of its wood | AB_NOFC (snapshot foodCost row, discount on food) | engine-common.test.ts:177 |
| claim engine-common.test.ts:163 leaves its other resources | EC_STONEWOOD | engine-common.test.ts:178 (town-center row) |
| lib/aoe4-build-order/engine-common.test.ts:164 | AB_NOFC | engine-common.test.ts:177 (house row) |
| lib/aoe4-build-order/engine-common.test.ts:165 | AB_NOFC | engine-common.test.ts:177 (mill row) |
| lib/aoe4-build-order/engine-common.test.ts:166 | AB_NOFC | engine-common.test.ts:177 (lumber-camp row) |
| lib/aoe4-build-order/engine-common.test.ts:167 | AB_NOFC | engine-common.test.ts:177 (mining-camp row) |
| lib/aoe4-build-order/engine-common.test.ts:168 | AB_NOFC | engine-common.test.ts:177 (dock row) |
| lib/aoe4-build-order/engine-common.test.ts:169 | AB_FC_NOTC | engine-common.test.ts:177 (town-center row only) |
| lib/aoe4-build-order/engine-common.test.ts:170 | AB_FC_FARM (farm discounted) | engine-common.test.ts:177 (farm row only) |
| lib/aoe4-build-order/engine-common.test.ts:173 | SN_FARM0 | engine-common.test.ts:173 (farm row) |
| lib/aoe4-build-order/engine-common.test.ts:175 | EF_ALLTECHS | engine-common.test.ts:175 |
| lib/aoe4-build-order/engine-common.test.ts:177 | AB_NOFC | engine-common.test.ts:177 |
| lib/aoe4-build-order/engine-common.test.ts:178 | EC_STONEWOOD | engine-common.test.ts:178 |
| lib/aoe4-build-order/engine-common.test.ts:181 | AB_NOFC | engine-common.test.ts:186 |
| claim engine-common.test.ts:181 makes a %s cost %s wood | AB_NOFC | engine-common.test.ts:186 |
| lib/aoe4-build-order/engine-common.test.ts:182 | AB_NOFC | engine-common.test.ts:186 (house row) |
| lib/aoe4-build-order/engine-common.test.ts:183 | AB_FC_NOTC | engine-common.test.ts:186 (town-center row) |
| lib/aoe4-build-order/engine-common.test.ts:184 | AB_FC_FARM | engine-common.test.ts:186 (farm row) |
| lib/aoe4-build-order/engine-common.test.ts:186 | AB_NOFC | engine-common.test.ts:186 |
| lib/aoe4-build-order/houses.test.ts:132 | HO_RAW | houses.test.ts:138 |
| claim houses.test.ts:132 plans its window over the house cost after cost effects | HO_RAW (raw cost) | houses.test.ts:138 |
| lib/aoe4-build-order/houses.test.ts:137 | HO_NOGATHER | houses.test.ts:137 |
| lib/aoe4-build-order/houses.test.ts:138 | HO_RAW | houses.test.ts:138 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:58 | SI_PAYUNIT_RAW | simulate-cost-effects.test.ts:65 |
| claim simulate-cost-effects.test.ts:58 a produce step pays the discounted unit | SI_PAYUNIT_RAW | simulate-cost-effects.test.ts:65 |
| claim simulate-cost-effects.test.ts:58 on a bank that only covers the discount | SI_PRODUCE_SKIP | simulate-cost-effects.test.ts:62 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:62 | SI_PRODUCE_SKIP | simulate-cost-effects.test.ts:62 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:64 | SI_PRODUCE_TOTALRAW | simulate-cost-effects.test.ts:64 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:65 | SI_PAYUNIT_RAW | simulate-cost-effects.test.ts:65 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:66 | EC_PAY_NOFOOD | simulate-cost-effects.test.ts:66 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:69 | SI_PAYORDER_RAW | simulate-cost-effects.test.ts:74 |
| claim simulate-cost-effects.test.ts:69 a default villager order pays the discounted villager | SI_PAYORDER_RAW | simulate-cost-effects.test.ts:74 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:72 | EN_VILL45 | simulate-cost-effects.test.ts:72 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:74 | SI_PAYORDER_RAW | simulate-cost-effects.test.ts:74 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:77 | SI_START_RAW | simulate-cost-effects.test.ts:83 |
| claim simulate-cost-effects.test.ts:77 a build step pays the discounted building | SI_START_RAW | simulate-cost-effects.test.ts:83 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:80 | SI_BUILD_SKIP | simulate-cost-effects.test.ts:80 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:82 | SI_BUILD_RAW | simulate-cost-effects.test.ts:82 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:83 | SI_START_RAW | simulate-cost-effects.test.ts:83 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:84 | EC_PAY_NOWOOD | simulate-cost-effects.test.ts:84 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:87 | SI_HOUSE_CHECK_RAW | simulate-cost-effects.test.ts:95 |
| claim simulate-cost-effects.test.ts:87 an auto-house start pays the discounted house | SI_START_RAW | simulate-cost-effects.test.ts:95 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:93 | EN_HOUSE25 | simulate-cost-effects.test.ts:93 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:95 | SI_HOUSE_CHECK_RAW | simulate-cost-effects.test.ts:95 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:98 | RE_RAW | simulate-cost-effects.test.ts:103 |
| claim simulate-cost-effects.test.ts:98 a research step after Preservation of Knowledge pays 80% of the later tech | EC_NOTYPE (technology class not matched) | simulate-cost-effects.test.ts:103 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:102 | RE_NOCOMPLETE | simulate-cost-effects.test.ts:102 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:103 | RE_RAW | simulate-cost-effects.test.ts:103 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:105 | EC_PAY_NOFOOD | simulate-cost-effects.test.ts:105 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:106 | EC_PAY_NOWOOD | simulate-cost-effects.test.ts:106 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:107 | EC_PAY_NOGOLD | simulate-cost-effects.test.ts:107 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:110 | EC_NOCLAMP | simulate-cost-effects.test.ts:114 |
| claim simulate-cost-effects.test.ts:110 a cost floored at 0 is paid as nothing | EC_NOCLAMP | simulate-cost-effects.test.ts:114 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:113 | SI_NOPAYORDER | simulate-cost-effects.test.ts:113 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:114 | EC_NOCLAMP | simulate-cost-effects.test.ts:114 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:121 | SI_NORESERVE | simulate-cost-effects.test.ts:132 |
| claim simulate-cost-effects.test.ts:121 the reserve of a %s step is what a spearman order leaves in the bank | SI_NORESERVE | simulate-cost-effects.test.ts:132 (all three rows) |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:122 | SI_PRODUCE_RESERVE_RAW | simulate-cost-effects.test.ts:133 (produce row only) |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:123 | SI_BUILD_RESERVE_RAW | simulate-cost-effects.test.ts:133 (build row only) |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:124 | RE_RESERVE_RAW | simulate-cost-effects.test.ts:133 (research row only) |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:129 | EC_CANAFFORD_FW | simulate-cost-effects.test.ts:129 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:132 | SI_NORESERVE | simulate-cost-effects.test.ts:132 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:133 | SI_PRODUCE_RESERVE_RAW | simulate-cost-effects.test.ts:133 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:138 | SI_NEED_RAW | simulate-cost-effects.test.ts:147 |
| claim simulate-cost-effects.test.ts:138 pays a villager the instant the income covers the discounted cost | SI_NEED_RAW (need is the raw cost) | simulate-cost-effects.test.ts:147 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:146 | EC_ZERO | simulate-cost-effects.test.ts:146 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:147 | SI_NEED_RAW | simulate-cost-effects.test.ts:147 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:152 | SI_BUILD_RAW | simulate-cost-effects.test.ts:160 |
| claim simulate-cost-effects.test.ts:152 starts the step at the completion instant | SI_BUILD_RAW (the wait keeps the raw price) | simulate-cost-effects.test.ts:160 |
| claim simulate-cost-effects.test.ts:152 when the bank covers the new price but not the old one | SN_MILL30 | simulate-cost-effects.test.ts:155 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:155 | SN_MILL30 | simulate-cost-effects.test.ts:155 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:156 | SI_BUILD_SKIP | simulate-cost-effects.test.ts:156 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:159 | SN_FC_TIME0 | simulate-cost-effects.test.ts:159 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:160 | SI_BUILD_RAW | simulate-cost-effects.test.ts:160 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:161 | EC_PAY_NOWOOD | simulate-cost-effects.test.ts:161 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:170 | AB_AGRI_VAL | simulate-cost-effects.test.ts:174 |
| claim simulate-cost-effects.test.ts:170 raises the farm rate through its base rate only | BA_CAPPROP | simulate-cost-effects.test.ts:174 |
| claim simulate-cost-effects.test.ts:170 by the trip-cycle formula | AB_AGRI_VAL | simulate-cost-effects.test.ts:174 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:174 | AB_AGRI_VAL | simulate-cost-effects.test.ts:174 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:177 | AB_NOAGRI | simulate-cost-effects.test.ts:178 |
| claim simulate-cost-effects.test.ts:177 leaves the berry rate unchanged | AB_NOAGRI (base: every food node boosted) | simulate-cost-effects.test.ts:178 (berry) |
| claim simulate-cost-effects.test.ts:177 leaves the sheep rate unchanged | AB_NOAGRI (base: every food node boosted) | simulate-cost-effects.test.ts:178 (sheep) |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:178 | AB_NOAGRI | simulate-cost-effects.test.ts:178 |
| lib/aoe4-build-order/simulate-house-hold.test.ts:83 | SI_HOLD_RAW | simulate-house-hold.test.ts:86 |
| claim simulate-house-hold.test.ts:83 holds the house cost after cost effects | SI_HOLD_RAW (hold is the raw house cost) | simulate-house-hold.test.ts:86 |
| lib/aoe4-build-order/simulate-house-hold.test.ts:85 | SI_NOHOLD | simulate-house-hold.test.ts:85 |
| lib/aoe4-build-order/simulate-house-hold.test.ts:86 | SI_HOLD_RAW | simulate-house-hold.test.ts:86 |

Assertions the mutation pass showed no break could fail on their own check were deleted or renamed before the final table (commits 7b583ce, 61e2766):

- `stone unchanged` in the Preservation of Knowledge rows: no row costs stone.
- The bank checks after the villager-order and auto-house payments: spent and bank move together with no income.
- `floating.food` all 0 and `noneNegative` in the clamp run.
- `farm rate > before`: it is implied by the formula assertion.
- `venues contains council-hall`: the file's describe-level setup already throws without the row.
- The "at the town center" claim in the Fresh Foodstuffs test name: the villager has no producer row.
- The rows-only classification check was rewritten to use a `buildTime` row, so it fails when the override is not read.

## Codegen, build, lint

- codegen: not set.
- build: `link-node-modules.sh . && npx next build` passed at ba57eef. Only tests changed after it.
- lint: `npx tsc --noEmit && npm run lint:dup` gave 0 errors and 0 clones at the final tip.
- unit: `npm test` passed, as above.
- No stage was skipped and no acceptance spec was touched.

## Invariant check

- **A1** (numbers from versioned data): upheld. The Fertile Crescent and Agriculture values live in `rules/abbasid.json` with a source. The engine has no new number: `engine-common.ts` literals are still only 0, 1 and 1e-9, and the existing literal check in `simulate.test.ts` passes unchanged.
- **A2** (resources never negative): upheld. `modifiedCostOf` floors each resource at 0, and `payCost` still floors the bank. Every affordability check, reserve, hold and need reads the same modified cost the payment charges.
- **A3** (determinism): upheld. Nothing reads time or randomness, and `GameData` stays frozen. Overrides are applied to copies before freezing.

## Unverified assumptions added

None. The tests use only shipped data, or civ overlay rows passed through `editGameData`, and no external behavior is faked.

## Defects fixed in code this ticket adds or changes

None beyond the ticket's scope.

## Out-of-scope findings

- `lib/aoe4-build-order/search/examples.test.ts` ("1TC Council Hall template" and "2TC Abbey of Kings template", "starts below the hand-best point ...") failed once in a full `npm test` run. The runs took 83 s and 60 s; both passed alone and in two other full runs. This looks like a load-sensitive timeout in a long search test; this diff does not touch search code.

## Verdict
verdict: needs_review
tip: 61e27668ca117e94bc3b4457ea3abca86b69ca81
