# SGS-267 implementer report 7 (rework 1)

- Ticket: SGS-267 (Feature, risk high). This pass is a corrective one for `## Rework 1` (review 6). It covers both Required-fixes items, and both boxes are ticked in the ticket.
- Branch: `sgs-267-cost-effects`, base `origin/main` 51814b3.
- Tip: 68dc7d1dc670c30a8069f0a4e0999bf4e0176352. This pass added two commits on top of 61e2766:
  - 264957d: the one-pass cost evaluation and the doc fixes.
  - 68dc7d1: renames the new test.
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-267-cost-effects`. `checkout.sh task` reused it at 61e2766.
- Own-commit check: skipped. The checkout had no `origin/sgs-267-cost-effects` ref before the call (common.md Skips), and the tip did not move.

## Files touched (this pass)

- `lib/aoe4-build-order/effects.ts`:
  - `activeEffects`, which built new arrays on every call, is replaced by `forEachActiveEffect`. It visits the same effects in the same order (completed technologies in `researchedIds` order, then the granted overlay rows) and allocates no arrays.
  - `modifiedValue` keeps its signature and result. It now accumulates through `forEachActiveEffect` and `addEffect`, which holds the select, condition and weight rules.
  - New exported `modifiedValues(bases, target, state)` modifies several properties of one target in a single pass, using the same `addEffect` rules.
- `lib/aoe4-build-order/engine-common.ts`: `modifiedCostOf` makes one `modifiedValues` call for the four `<kind>Cost` properties, not four `modifiedValue` calls. The per-unit base, the `entry.type` class, the clamp at 0 and the multiplication by `units` after the effects are all unchanged. `COST_PROPERTIES` maps each kind to its property name once, at module load.
- `lib/aoe4-build-order/modified-value.test.ts`: a new `modifiedValues` describe with one test.
- `docs/aoe4-build-order.md:498`: the `producer` condition line, replaced with the review's exact text.
- `lib/aoe4-build-order/README.md`: the `effects.ts` bullet and the "Effects and rates" bullet now name `modifiedValues`. The old sentence "`modifiedCostOf` read[s] `modifiedValue`" became untrue with this change.

## Performance (rework criterion)

Both measurements ran on the same machine in the same session. Base is a scratch checkout of `origin/main` 51814b3 (`bench-base-SGS-267`, removed afterwards).

**English shipped-build bench.** A throwaway script outside the repo (`$TMPDIR/implementer-SGS-267/bench.mts`) does the following:
- loads `loadGameData('english')`;
- takes the four English builds from `listBuilds()` (`english-1tc`, `english-spear-longbow-maa-crossbow`, `english-knight-longbow`, `english-1tc-council-hall`);
- resolves the default inputs with `resolveSimInputs({})`;
- warms up once, then runs 60 `simulateBuildOrder` calls of each build per round, for 3 rounds.

It was run with `node --import tsx bench.mts <dir> 60 3` through `run.sh`.

| tree | round times (ms) |
|---|---|
| base 51814b3 | 14454, 13687, 13787 |
| previous tip 61e2766 | 19486, 18393, 18605 |
| this tip (264957d code; 68dc7d1 only renames a test) | 7979, 7694, 7544 |

The tip is about 44% faster than the base, well inside the "at most 10% longer" bound. It beats the base because `modifiedValue`, which every gather-rate, move-speed and production-speed read calls, no longer allocates its effect list either.

**The two "starts below the hand-best point and searches to at least its score" tests in `search/examples.test.ts`.** Each was run alone, alternating base and tip, with `npx vitest run lib/aoe4-build-order/search/examples.test.ts -t '<template>.*starts below the hand-best point' --reporter=verbose`.

| test | base round 1 | tip round 1 | base round 2 | tip round 2 |
|---|---|---|---|---|
| 1TC Council Hall template | 27415 ms | 17766 ms | 27045 ms | 16967 ms |
| 2TC Abbey of Kings template | 32611 ms | 20351 ms | 32356 ms | 20280 ms |

At the tip, both tests take less time than at the base. An earlier run that started both tests in one vitest call (two parallel workers) was noisy: 1TC took 26483 ms at base and 32036 ms at tip, 2TC took 42248 ms at base and 30021 ms at tip. That is why the per-test alternating runs above are the ones recorded.

## Tests

- New test `modified-value.test.ts:145`, "gives each property the value modifiedValue gives it". It checks the invariant that `modifiedValues` equals `modifiedValue` for every property in one call:
  - The overlay has a wood multiply, a wood change, a gold change and a food row that selects nothing for this target. A stone property has no row.
  - It pins the values (wood (10+5)x2 = 30, gold 1+3 = 4, food 4, stone 7).
  - It checks that each value equals `modifiedValue` for that property.
- Touched test files (abbasid-data, engine-common, effects, simulate-cost-effects, houses, simulate-house-hold, modified-value): 7 files, 166 passed.
- `npm test` at the final tip: 137 files passed and 1 skipped (the accepted `BLOB_LIVE` skip); 4516 tests passed and 2 skipped. The full suite also passed at 264957d.
- The existing English loop test (`engine-common.test.ts:75`, `modifiedCostOf` equals `costOf` for every English entry at every producer) and every golden, build and search test pass unchanged, so results stay identical.
- No acceptance spec was added or edited.

## Pre-existing tests edited

None in this pass. The earlier passes' record (implementer 5) still stands: `abbasid-data.test.ts` count 9 to 11, and the `simulate-house-hold.test.ts` helper.

## Doc claims (this pass)

- `docs/aoe4-build-order.md:498`: "`producer`: holds only when the modified value is a production time at an instance of that building, or the cost of a unit paid at that building."
  - True by `effects.ts:conditionWeight` (it tests `condition.producer` against `target.producer`).
  - `simulate.ts` production-speed target passes `producer`. `engine-common.ts:modifiedCostOf` puts `producer` in the cost target, and `payUnit` and `payOrder` pass `instance.baseId`.
  - The text is the review's replacement, applied word for word.
- `lib/aoe4-build-order/README.md`: "`effects.ts`: the overlay effect interpreter (`modifiedValue`, `modifiedValues`) and `classifyTech`, ...". True: both are exported from `effects.ts`.
- `lib/aoe4-build-order/README.md`: "`gather.ts` and the production time calculation read `modifiedValue` from `effects.ts`, and `modifiedCostOf` reads `modifiedValues`, which modifies every cost property in one pass".
  - True by `gather.ts:15,24` and `simulate.ts:653` (`modifiedValue`).
  - True by `engine-common.ts:47`, a single `modifiedValues` call over `COST_PROPERTIES`, which holds all four cost properties.
- Code comments:
  - `effects.ts:forEachActiveEffect`: "Completed technologies' effects in research order, then the granted overlay rows; sums and products follow this order." True by the two loops in that function, and by `addEffect` accumulating in visit order. It is kept because float sums depend on this order.
  - `effects.ts:modifiedValues`: "modifiedValue for several properties of one target in a single pass over the active effects: each property's base mapped to its modified value." True by its single `forEachActiveEffect` call and its result map.
  - `engine-common.ts:modifiedCostOf`: the doc now says "goes through `modifiedValues`". That is the call at line 47.

## Pinned outputs

None of the "pin what the engine returns" kind. The new test's values are derived from its own overlay rows.

## Mutation checks

Built from: `at 68dc7d1dc670c30a8069f0a4e0999bf4e0176352 f0b9065807e79fc2`

- **Where:** the scratch checkout `worktrees/mutate-SGS-267`, made with `checkout.sh scratch ... mutate-SGS-267 sgs-267-cost-effects sgs-267-cost-effects` at 68dc7d1. The task checkout was clean, so nothing was copied in and no scratch commit was needed.
- **Provisioning:** `bash .../bin/link-node-modules.sh .` through `run.sh <scratch>`. No codegen is set. A clean run of the six test files gave 145 passed.
- **Method:** a driver (`$TMPDIR/implementer-SGS-267/driver.mjs`, with breaks in `breaks.mjs`) does this for each break:
  - applies the break, either one exact-text replacement on a named `file:line` or a JSON edit of a named entry;
  - runs `npx vitest run` on abbasid-data, engine-common, houses, modified-value, simulate-cost-effects and simulate-house-hold with the JSON reporter;
  - takes each failing test's own assertion `file:line` from its stack;
  - runs `git checkout -- <file>` and then `git diff --exit-code`.
- **Results:** all 87 breaks applied, every reset returned 0, and every break failed at least one test. A checker matched every table row's break and failing line (and row name, for table rows) against the recorded results: 0 missing.
- **Why every break was re-run, not only the new ones:** the production code under the cost breaks (`modifiedCostOf`, `modifiedValue`) changed in this pass. So the whole break set was re-run at the new lines.
- **Tree record:** `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, both before the scratch was created and after it was removed. They match.

Break codes (production `file:line` and the change). Paths are under `lib/aoe4-build-order/` unless shown.

- **engine-common.ts**
  - EC_PRODUCER: `:45` `costOf(entry, 1, producer)` becomes `costOf(entry, 1)`. Rejected alternative: the entry's own cost, not the producer row.
  - EC_UNITS_FIRST: `:45` becomes `costOf(entry, units, producer)`, and `:50` drops `* units`. Rejected alternative: the count applied before the effects.
  - EC_GATHER: `:36` the property becomes `${kind}GatherRate`.
  - EC_NOFOOD, EC_NOWOOD, EC_NOGOLD: `:36` that kind's property is misspelled (`foodcost`, `woodcost`, `goldcost`).
  - EC_FOODVALUE: `:50` every kind takes `modified.get('foodCost')`.
  - EC_NOCLAMP: `:50` `Math.max(0, ...)` is removed.
  - EC_RAW: `:50` becomes `base[kind] * units`. Rejected alternative: the raw cost.
  - EC_ZERO: `:50` the result is multiplied by 0.
  - EC_HARDCODE: `:50` every technology is multiplied by 0.8.
  - EC_NOTYPE: `:46` the classes lose `entry.type`.
  - EC_NOWINGTYPE: `:46` no type class for `age_up_upgrade` entries.
  - EC_UPGRADE_TECH, EC_UNIT_TECH, EC_BUILDING_TECH: `:46` that type is added as `technology`. EC_UPGRADE_TECH is the rejected alternative "an upgrade is discounted".
  - EC_WALKTYPE: `:92` the villager move-speed target also gets the villager's type. Rejected alternative: the type added for non-cost properties.
  - EC_PAY_NOFOOD, EC_PAY_NOWOOD, EC_PAY_NOGOLD: `:84` `payCost` leaves that resource in the bank.
  - EC_CANAFFORD_FW: `:57` `canAfford` checks food and wood only.
- **effects.ts**
  - EF_NOFOODCOST, EF_NOWOODCOST, EF_NOGOLDCOST, EF_NOSTONECOST: `:17`, `:18`, `:19` or `:20` removes that property from `SUPPORTED_EFFECT_PROPERTIES`.
  - EF_ORDER: `:200` `modifiedValues` returns `base * multiplier + change`. Rejected alternative: the multiplier before the change.
  - EF_ALLTECHS: `:127` the active effects come from every `byId` entry, researched or not.
  - EF_NOUNKNOWN: `:60` the unknown-property check becomes `false && ...`.
  - EC_STONEWOOD: `:194` a `woodCost` effect is also added to `stoneCost`.
  - MV_ALLPROPS: `:192` every effect goes into the first property's total. Rejected alternative: properties not kept apart.
  - MV_FIRSTONLY: `:198` only the first property gets a value.
  - MV_BASE: `:200` each value is its base.
  - MV_SINGLE_ORDER: `:182` `modifiedValue` returns `base * multiplier + change`.
- **data.ts**
  - DA_NOAPPLY: `:177` returns `entries` unchanged.
  - DA_INPLACE: `:177` uses `Object.assign(entry, {effects})`, which mutates the snapshot entry.
  - DA_BYIDONLY: `:189` skips `withTechEffects`, and `:199` applies the row in `byId` only.
  - DA_NEXT: `:177` a row is also applied to the entry after the named one.
  - DA_NOUNKNOWNCHECK: `:170` becomes `if (false)`.
  - DA_TYPE_UPGRADEONLY, DA_TYPE_BUILDINGONLY: `:173` `!== 'technology'` becomes `=== 'upgrade'` or `=== 'building'`.
  - DA_ENGLISH: `:177` every other technology loses its first effect.
- **data-schema.ts**
  - DS_SELECT_OPT, DS_SOURCE_OPT, DS_UNV_OPT: `:98` that field becomes optional.
  - DS_CHANGEONLY: `:98` adds `effect: z.literal('change')`.
- **Catalog**
  - SO_NOFC: `step-options.ts:76` the techs filter out `fertile-crescent`.
  - SC_REJFC: `schema.ts:195` adds `fertile-crescent` to the rejected techs.
- **simulate.ts**
  - SI_PAYUNIT_RAW: `:389` `payUnit` pays `costOf`.
  - SI_PRODUCE_TOTALRAW: `:420` the total comes from `costOf`.
  - SI_PRODUCE_SKIP: `:421` becomes `if (false)`.
  - SI_PRODUCE_RESERVE_RAW: `:422` the reserve is `costOf`.
  - SI_START_RAW: `:470` `startConstruction` pays `costOf`.
  - SI_BUILD_RAW: `:519` the build cost comes from `costOf`. Rejected alternative: a waiting step keeps the raw price.
  - SI_BUILD_SKIP: `:521` becomes `if (false)`.
  - SI_BUILD_RESERVE_RAW: `:522` the reserve is `costOf`.
  - SI_NOPAYORDER: `:635` `payOrder` returns at once.
  - SI_PAYORDER_RAW: `:642` the order cost comes from `costOf`.
  - SI_NORESERVE: `:643` the non-villager need drops `engine.reserve`.
  - SI_NEED_RAW: `:645` the need is pushed as `costOf`.
  - SI_HOUSE_CHECK_RAW: `:735` the house affordability check uses `costOf`.
  - SI_HOLD_RAW: `:745` the hold is `costOf(house, 1)`.
  - SI_NOHOLD: `:745` the hold is `undefined`.
- **research.ts**
  - RE_NOCOMPLETE: `:27` the `markCompleted` call is removed.
  - RE_RAW: `:61` the cost comes from `costOf`.
  - RE_RESERVE_RAW: `:63` the reserve is `costOf`.
- **houses.ts**
  - HO_RAW: `:44` gathers over `costOf`.
  - HO_NOGATHER: `:48` the gather term is dropped from the horizon.
- **Rules files**
  - AB_NOAGRI: `data/aoe4-build-order/rules/abbasid.json:94` the `agriculture-3` row is deleted. Rejected alternative: the base's every-food-node Agriculture.
  - AB_NOFC: `rules/abbasid.json:74` the `fertile-crescent-2` row is deleted. Rejected alternative: the snapshot's `foodCost` row, where the discount lands on food.
  - AB_FC_NOTC: `rules/abbasid.json:84` drops `town-center`.
  - AB_FC_FARM: `rules/abbasid.json:84` adds `farm`.
  - AB_AGRI_VAL: `rules/abbasid.json:103` 1.15 becomes 1.2.
  - AB_FC_SRC: `rules/abbasid.json:90` the source becomes `""`.
  - AB_FC_UNV: `rules/abbasid.json:91` `unverified` becomes `"yes"`.
  - EN_TECH_RULES: `rules/english.json:1` adds `techEffectOverrides: {}`.
  - BA_CAPPROP: `rules/base.json:199` the farm's `capacityProperties` gains `farmGatherRate`.
- **Snapshot files**
  - SN_FC_PROP: `aoe4world/abbasid.json:8878` the `fertile-crescent-2` effect property becomes `woodCost`.
  - SN_FC_TIME0: `aoe4world/abbasid.json:8878` the `fertile-crescent-2` time becomes 0.
  - SN_WHEEL: `aoe4world/abbasid.json:12621` the `wheelbarrow-1` effect property becomes `unknown`.
  - SN_HOUSE0: `aoe4world/abbasid.json:4855` `house-1` wood becomes 0.
  - SN_FARM0: `aoe4world/abbasid.json:4799` `farm-1` wood becomes 0.
  - SN_MILL30: `aoe4world/abbasid.json:5276` `mill-1` wood becomes 30.
  - EN_VILL45: `aoe4world/english.json:4297` `villager-1` food becomes 45.
  - EN_VILL_UNIT: `aoe4world/english.json:4297` `villager-1` classes gain `unit`.
  - EN_LB_ROW: `aoe4world/english.json:2045` the `longbowman-2` council-hall row wood is set to the entry's wood.
  - EN_HOUSE25: `aoe4world/english.json:5539` `house-1` wood becomes 25.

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
| claim abbasid-data.test.ts:209 throws a load error naming the id | DA_NOUNKNOWNCHECK (error is a TypeError without the id) | abbasid-data.test.ts:216 (row "no snapshot entry") |
| lib/aoe4-build-order/abbasid-data.test.ts:210 | DA_NOUNKNOWNCHECK | abbasid-data.test.ts:216 (row "names no snapshot entry") |
| lib/aoe4-build-order/abbasid-data.test.ts:211 | DA_TYPE_UPGRADEONLY | abbasid-data.test.ts:216 (row "names a building") |
| lib/aoe4-build-order/abbasid-data.test.ts:212 | DA_TYPE_BUILDINGONLY | abbasid-data.test.ts:216 (row "names an upgrade") |
| lib/aoe4-build-order/abbasid-data.test.ts:216 | DA_NOUNKNOWNCHECK | abbasid-data.test.ts:216 |
| lib/aoe4-build-order/abbasid-data.test.ts:219 | DS_SELECT_OPT | abbasid-data.test.ts:222 |
| claim abbasid-data.test.ts:219 rejected for a row missing select | DS_SELECT_OPT | abbasid-data.test.ts:222 (row "missing select") |
| claim abbasid-data.test.ts:219 rejected for a row missing source | DS_SOURCE_OPT | abbasid-data.test.ts:222 (row "missing source") |
| claim abbasid-data.test.ts:219 rejected for a row missing unverified | DS_UNV_OPT | abbasid-data.test.ts:222 (row "missing unverified") |
| lib/aoe4-build-order/abbasid-data.test.ts:221 | DS_CHANGEONLY | abbasid-data.test.ts:221 |
| lib/aoe4-build-order/abbasid-data.test.ts:222 | DS_SOURCE_OPT | abbasid-data.test.ts:222 |
| lib/aoe4-build-order/abbasid-data.test.ts:225 | EN_TECH_RULES | abbasid-data.test.ts:226 |
| claim abbasid-data.test.ts:225 absent for English | EN_TECH_RULES | abbasid-data.test.ts:226 |
| claim abbasid-data.test.ts:225 English entries keep their snapshot effects | DA_ENGLISH | abbasid-data.test.ts:228 |
| lib/aoe4-build-order/abbasid-data.test.ts:226 | EN_TECH_RULES | abbasid-data.test.ts:226 |
| lib/aoe4-build-order/abbasid-data.test.ts:228 | DA_ENGLISH | abbasid-data.test.ts:228 |
| lib/aoe4-build-order/abbasid-data.test.ts:237 | EF_NOFOODCOST | abbasid-data.test.ts:238 |
| claim abbasid-data.test.ts:237 lists fresh-foodstuffs as a supported tech | EF_NOFOODCOST | abbasid-data.test.ts:238 (row "fresh-foodstuffs") |
| claim abbasid-data.test.ts:237 lists fertile-crescent as a supported tech | EF_NOWOODCOST | abbasid-data.test.ts:238 (row "fertile-crescent") |
| claim abbasid-data.test.ts:237 lists preservation-of-knowledge as a supported tech | EF_NOGOLDCOST | abbasid-data.test.ts:238 (row "preservation-of-knowledge") |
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
| claim abbasid-data.test.ts:248 supports a technology whose one effect is foodCost | EF_NOFOODCOST | abbasid-data.test.ts:252 (row "is foodCost") |
| claim abbasid-data.test.ts:248 ... woodCost | EF_NOWOODCOST | abbasid-data.test.ts:252 (row "is woodCost") |
| claim abbasid-data.test.ts:248 ... goldCost | EF_NOGOLDCOST | abbasid-data.test.ts:252 (row "is goldCost") |
| claim abbasid-data.test.ts:248 ... stoneCost | EF_NOSTONECOST | abbasid-data.test.ts:252 (row "is stoneCost") |
| lib/aoe4-build-order/abbasid-data.test.ts:252 | EF_NOSTONECOST | abbasid-data.test.ts:252 |
| lib/aoe4-build-order/engine-common.test.ts:75 | EC_PRODUCER | engine-common.test.ts:85 |
| claim engine-common.test.ts:75 equals costOf for every English entry | EC_ZERO | engine-common.test.ts:85 |
| claim engine-common.test.ts:75 at every producer it can be paid at | EC_PRODUCER (entry cost, not the row) | engine-common.test.ts:85 |
| claim engine-common.test.ts:75 with every tech researched and every building built | EC_GATHER | engine-common.test.ts:85 |
| lib/aoe4-build-order/engine-common.test.ts:85 | EC_PRODUCER | engine-common.test.ts:85 |
| lib/aoe4-build-order/engine-common.test.ts:90 | EC_UNITS_FIRST | engine-common.test.ts:95 |
| claim engine-common.test.ts:90 applies the change and then the multiplier | EF_ORDER (multiplier then change) | engine-common.test.ts:95 |
| claim engine-common.test.ts:90 to the per-unit cost, and scales the result by the unit count | EC_UNITS_FIRST (count before effects) | engine-common.test.ts:95 |
| lib/aoe4-build-order/engine-common.test.ts:93 | EN_VILL45 | engine-common.test.ts:93 |
| lib/aoe4-build-order/engine-common.test.ts:95 | EF_ORDER | engine-common.test.ts:95 |
| lib/aoe4-build-order/engine-common.test.ts:96 | EC_FOODVALUE | engine-common.test.ts:96 |
| lib/aoe4-build-order/engine-common.test.ts:99 | EC_PRODUCER | engine-common.test.ts:104 |
| claim engine-common.test.ts:99 takes a producer's row as the base | EC_PRODUCER (entry's own cost) | engine-common.test.ts:104 |
| lib/aoe4-build-order/engine-common.test.ts:103 | EN_LB_ROW | engine-common.test.ts:103 |
| lib/aoe4-build-order/engine-common.test.ts:104 | EC_PRODUCER | engine-common.test.ts:104 |
| lib/aoe4-build-order/engine-common.test.ts:112 | EC_NOCLAMP | engine-common.test.ts:115 |
| claim engine-common.test.ts:112 floors a resource at 0 when a change exceeds its cost | EC_NOCLAMP | engine-common.test.ts:115 |
| lib/aoe4-build-order/engine-common.test.ts:115 | EC_NOCLAMP | engine-common.test.ts:115 |
| lib/aoe4-build-order/engine-common.test.ts:122 | EC_NOTYPE | engine-common.test.ts:136 |
| claim engine-common.test.ts:122 discounts ... on food | EC_NOFOOD | engine-common.test.ts:136 (row "economic-wing-1") |
| claim engine-common.test.ts:122 discounts ... on wood | EC_NOWOOD | engine-common.test.ts:136 (row "wheelbarrow-1") |
| claim engine-common.test.ts:122 discounts ... on gold | EC_NOGOLD | engine-common.test.ts:136 (row "fertile-crescent-2") |
| lib/aoe4-build-order/engine-common.test.ts:123 | EC_NOWINGTYPE | engine-common.test.ts:136 (row "economic-wing-1") |
| lib/aoe4-build-order/engine-common.test.ts:124 | EC_NOWOOD | engine-common.test.ts:136 (row "wheelbarrow-1") |
| lib/aoe4-build-order/engine-common.test.ts:125 | EC_NOFOOD | engine-common.test.ts:136 (row "fertile-crescent-2") |
| lib/aoe4-build-order/engine-common.test.ts:126 | EC_UPGRADE_TECH (upgrade discounted) | engine-common.test.ts:136 (row "elite-archers-4") |
| lib/aoe4-build-order/engine-common.test.ts:127 | EC_UNIT_TECH | engine-common.test.ts:136 (row "villager-1") |
| lib/aoe4-build-order/engine-common.test.ts:128 | EC_BUILDING_TECH | engine-common.test.ts:136 (row "house-1") |
| lib/aoe4-build-order/engine-common.test.ts:131 | SN_HOUSE0 | engine-common.test.ts:131 (row "house-1") |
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
| claim engine-common.test.ts:163 leaves its other resources | EC_STONEWOOD | engine-common.test.ts:178 (row "town-center") |
| lib/aoe4-build-order/engine-common.test.ts:164 | AB_NOFC | engine-common.test.ts:177 (row "a house cost") |
| lib/aoe4-build-order/engine-common.test.ts:165 | AB_NOFC | engine-common.test.ts:177 (row "a mill cost") |
| lib/aoe4-build-order/engine-common.test.ts:166 | AB_NOFC | engine-common.test.ts:177 (row "a lumber-camp cost") |
| lib/aoe4-build-order/engine-common.test.ts:167 | AB_NOFC | engine-common.test.ts:177 (row "a mining-camp cost") |
| lib/aoe4-build-order/engine-common.test.ts:168 | AB_NOFC | engine-common.test.ts:177 (row "a dock cost") |
| lib/aoe4-build-order/engine-common.test.ts:169 | AB_FC_NOTC | engine-common.test.ts:177 (row "a town-center cost") |
| lib/aoe4-build-order/engine-common.test.ts:170 | AB_FC_FARM (farm discounted) | engine-common.test.ts:177 (row "a farm cost") |
| lib/aoe4-build-order/engine-common.test.ts:173 | SN_FARM0 | engine-common.test.ts:173 (row "a farm cost") |
| lib/aoe4-build-order/engine-common.test.ts:175 | EF_ALLTECHS | engine-common.test.ts:175 |
| lib/aoe4-build-order/engine-common.test.ts:177 | AB_NOFC | engine-common.test.ts:177 |
| lib/aoe4-build-order/engine-common.test.ts:178 | EC_STONEWOOD | engine-common.test.ts:178 |
| lib/aoe4-build-order/engine-common.test.ts:181 | AB_NOFC | engine-common.test.ts:186 |
| claim engine-common.test.ts:181 makes a %s cost %s wood | AB_NOFC | engine-common.test.ts:186 |
| lib/aoe4-build-order/engine-common.test.ts:182 | AB_NOFC | engine-common.test.ts:186 (row "house cost 35") |
| lib/aoe4-build-order/engine-common.test.ts:183 | AB_FC_NOTC | engine-common.test.ts:186 (row "town-center cost 280") |
| lib/aoe4-build-order/engine-common.test.ts:184 | AB_FC_FARM | engine-common.test.ts:186 (row "farm cost 75") |
| lib/aoe4-build-order/engine-common.test.ts:186 | AB_NOFC | engine-common.test.ts:186 |
| lib/aoe4-build-order/houses.test.ts:132 | HO_RAW | houses.test.ts:138 |
| claim houses.test.ts:132 plans its window over the house cost after cost effects | HO_RAW (raw cost) | houses.test.ts:138 |
| lib/aoe4-build-order/houses.test.ts:137 | HO_NOGATHER | houses.test.ts:137 |
| lib/aoe4-build-order/houses.test.ts:138 | HO_RAW | houses.test.ts:138 |
| lib/aoe4-build-order/modified-value.test.ts:145 | MV_ALLPROPS (properties not kept apart) | modified-value.test.ts:155 |
| claim modified-value.test.ts:145 gives each property | MV_FIRSTONLY | modified-value.test.ts:155 |
| claim modified-value.test.ts:145 the value modifiedValue gives it | MV_SINGLE_ORDER | modified-value.test.ts:156 |
| lib/aoe4-build-order/modified-value.test.ts:155 | MV_BASE | modified-value.test.ts:155 |
| lib/aoe4-build-order/modified-value.test.ts:156 | MV_SINGLE_ORDER | modified-value.test.ts:156 |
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
| claim simulate-cost-effects.test.ts:121 the reserve of a %s step is what a spearman order leaves in the bank | SI_NORESERVE | simulate-cost-effects.test.ts:132 |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:122 | SI_PRODUCE_RESERVE_RAW | simulate-cost-effects.test.ts:133 (row "produce step") |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:123 | SI_BUILD_RESERVE_RAW | simulate-cost-effects.test.ts:133 (row "build step") |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:124 | RE_RESERVE_RAW | simulate-cost-effects.test.ts:133 (row "research step") |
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
| claim simulate-cost-effects.test.ts:177 leaves the berry rate unchanged | AB_NOAGRI (base: every food node boosted) | simulate-cost-effects.test.ts:178 (row "berry") |
| claim simulate-cost-effects.test.ts:177 leaves the sheep rate unchanged | AB_NOAGRI (base: every food node boosted) | simulate-cost-effects.test.ts:178 (row "sheep") |
| lib/aoe4-build-order/simulate-cost-effects.test.ts:178 | AB_NOAGRI | simulate-cost-effects.test.ts:178 |
| lib/aoe4-build-order/simulate-house-hold.test.ts:83 | SI_HOLD_RAW | simulate-house-hold.test.ts:86 |
| claim simulate-house-hold.test.ts:83 holds the house cost after cost effects | SI_HOLD_RAW (hold is the raw house cost) | simulate-house-hold.test.ts:86 |
| lib/aoe4-build-order/simulate-house-hold.test.ts:85 | SI_NOHOLD | simulate-house-hold.test.ts:85 |
| lib/aoe4-build-order/simulate-house-hold.test.ts:86 | SI_HOLD_RAW | simulate-house-hold.test.ts:86 |

Notes on this table:

- **Rejected-alternative breaks.** Each break written as a working implementation of the alternative is named in its row. These are EC_PRODUCER, EC_UNITS_FIRST, EF_ORDER, EC_UPGRADE_TECH, EC_WALKTYPE, EC_RAW, AB_NOFC, AB_FC_FARM, AB_NOAGRI, SI_BUILD_RAW, SI_NEED_RAW, SI_HOLD_RAW, HO_RAW and MV_ALLPROPS.
- **Rework choice.** The choice "evaluate the active effects once per call" has a rejected alternative: four `modifiedValue` calls. That alternative gives identical results, so no unit test can tell the two apart. The bench above is the evidence for it.
- **Test renamed.** The new test was first named "gives each property in one call the value modifiedValue gives it". "In one call" is not a claim any break can fail, so it was dropped from the name (commit 68dc7d1).
- **Breaks redefined.** EC_FOODPROP and the old EC_STONEWOOD from implementer 5 were written against four separate `modifiedValue` calls. Under the one-pass map, both broke the "before" assertions first. They were replaced:
  - EC_FOODVALUE: every kind takes the food value.
  - EC_STONEWOOD: a `woodCost` effect also lands on stone, at `effects.ts:194`.
  - Both fail on their own item's assertion (rows `:96` and `:178`).

## Codegen, build, lint

- codegen: not set.
- build: `link-node-modules.sh . && npx next build` passed at 264957d. The only commit after it renames a test.
- lint: `npx tsc --noEmit && npm run lint:dup` gave 0 type errors and 0 clones at the final tip.
- unit: `npm test` passed, as above.
- No stage was skipped. No acceptance spec was touched.

## Invariant check

- **A1** (numbers from versioned data): upheld. The engine has no new numeric literal. `engine-common.ts` gains only a string template, and the literal check in `simulate.test.ts` passes unchanged.
- **A2** (resources never negative): upheld. `modifiedCostOf` still floors each resource at 0, and `payCost` still floors the bank. Every check, reserve, hold and need reads the same `modifiedCostOf` result as before.
- **A3** (determinism): upheld. Effects are visited in the same order as before, so sums and products are bit-identical, and the English loop and golden tests pass unchanged. Nothing reads time or randomness.
- **S3** (bounded time): not in this diff's paths. This pass makes every simulation faster.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `lib/aoe4-build-order/engine-common.ts:modifiedCostOf`: about 38% slower simulations, English included (review 6, finding 1). It is fixed by the single-pass `modifiedValues`. Covered by `modified-value.test.ts:145` (results equal `modifiedValue`), by the unchanged English loop at `engine-common.test.ts:75`, and by the bench above.
- `docs/aoe4-build-order.md:498`: the untrue `producer` sentence (review 6, finding 2), replaced verbatim.

## Out-of-scope findings

None. The search-test timeouts implementer 5 reported came from this diff's slowdown (review 6), and this pass fixes them.

## Cleanup

- Removed scratch checkouts: `mutate-SGS-267` and `bench-base-SGS-267`.
- The scratch scripts are under `$TMPDIR/implementer-SGS-267/`, outside the state dir.
- No process is left running.

## Verdict
verdict: needs_review
tip: 68dc7d1dc670c30a8069f0a4e0999bf4e0176352
