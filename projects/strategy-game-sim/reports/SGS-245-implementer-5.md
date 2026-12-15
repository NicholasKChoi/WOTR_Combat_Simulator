# SGS-245 implementer report

- Ticket: SGS-245, charge units produced at the Council Hall their discounted cost (Bug, risk high)
- Branch: `sgs-245-council-hall-unit-discount`
- Tip: `4786608b98670ea4e2b1b62a7eb8bbb289e0b6cf` (two commits on `origin/main` 6431b06)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-245-council-hall-unit-discount`
- Own-commit check: skipped. The checkout did not exist before the `checkout.sh task` call (it printed `created ... 6431b06`).

## Files touched

- `lib/aoe4-build-order/data.ts`: adds the `SnapshotCosts` and `ProductionVariation` types and the optional `SnapshotEntry.productionVariations`. Rewords the `SnapshotEntry` doc comment.
- `lib/aoe4-build-order/data-schema.ts`: moves the strict `costs` schema into `costsSchema` and validates the optional `productionVariations: [{ venue, costs: costsSchema }]` with it.
- `lib/aoe4-build-order/engine-common.ts`: `costOf(entry, units, producer?)` uses the `productionVariations` row whose `venue` equals the producer, else `entry.costs`. Doc comment updated.
- `lib/aoe4-build-order/simulate.ts`: passes the producer at the three unit-payment sites: `payUnit` (`instance.baseId`), the `produce` handler's `total` (`step.producer`) and `payOrder` (`instance.baseId`).
- `lib/aoe4-build-order/simulate-venue-cost.test.ts` (new): six engine tests of the venue cost.
- `lib/aoe4-build-order/engine-common.test.ts`: adds a `costOf` producer table.
- `lib/aoe4-build-order/data.test.ts`: adds three schema defect rows for `productionVariations`.
- `lib/aoe4-build-order/simulate-house-gate.test.ts`: new pin for the Council Hall row, and a reworded table title.
- `lib/aoe4-build-order/snapshot-change.test.ts`: `productionVariations` is no longer in `UNREAD_FIELDS`. The precondition and post-strip checks changed to match.
- `docs/aoe4-build-order.md`: Game data snapshot paragraph, Coverage bullet and Extension points row.
- `lib/aoe4-build-order/README.md`: `engine-common.ts` module entry.
- `acceptance/aoe4-chart-zoom.spec.ts`: comment above `SET_BUILD_NAMES` (Council Hall Castle age-up 923 s changed to 920 s).

The other `costOf` callers need no producer. `research.ts:57` pays a tech, `houses.ts:44` a house, `simulate.ts` `startConstruction` and `build` a building, and `runHousePass` a house. No other code reads `entry.costs` food, wood, gold or stone (grep `\.costs\b` outside tests returns only `costOf`). `wait-detail.ts` has no `costOf` call; it receives the already-computed need.

## Tests

- New and changed unit tests: `simulate-venue-cost.test.ts` 6/6 pass, `engine-common.test.ts`, `data.test.ts` and `snapshot-change.test.ts` all pass (62 tests across the four files).
- Full suite `npm test`: 114 files passed and 1 skipped; 3613 tests passed and 2 skipped. The 2 skips are the accepted `blob-build-store.live.test.ts` Tooling gap (needs `BLOB_LIVE=1`).
- Invariants the tests encode:
  - The cost is the producer's variation row, or the entry cost when there is no row or no producer (criteria 1, 2).
  - The produce handler's check, its reserve, `payUnit` and `payOrder` all use one amount. The bank never goes negative (A2) (criteria 3, 4).
  - Time and popcap come from the entry, never the row (criterion 5).
  - The schema rejects a bad row (criterion 6).
  - The Council Hall prebuilt build's pinned result moved, and the other pins hold (criterion 7).
- Production floors: `production-floors.test.ts` passes in the full suite. Every prebuilt build still meets the floors and the floating cap, so there is no blocker.
- Acceptance spec edited (comment only): `acceptance/aoe4-chart-zoom.spec.ts`.
  - Command: `bash run.sh <checkout> "bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 540 npx playwright test acceptance/aoe4-chart-zoom.spec.ts"`
  - Result: 32 passed (1.4 m).
- Not run, by rule (acceptance-test's run): the other specs that read `ENG 1TC Council Hall`. These are `aoe4-simulate-api-house-plan-ahead`, `-prebuilt-plans`, `-prebuilt-farms`, `-house-rule` and `aoe4-marker-labels`. I did not edit them. A grep shows no hard-coded Council Hall timing in them, and they compute expectations from the API. The acceptance run decides whether they hold.

## Pre-existing tests edited

- `simulate-house-gate.test.ts:'%s matches its pinned timeline up to its cap instant'` (was `'%s matches the timeline from before the limit lifted up to its cap instant'`).
  - Row `ENG 1TC Council Hall`: reachedAt `1158.2043721756909` changed to `1152.4554673084108`, digest `8a940a7a15538c4f` changed to `e72209fa557b350b`.
  - The title is reworded so it is true for every row. The other two rows keep their values.
  - Allowed by Scope: the pinned row moves because the build produces longbowmen at the Council Hall, and Scope says to move the row or reword the title.
- `snapshot-change.test.ts:'moves no prebuilt build result through the fields no reader consumes'`.
  - `UNREAD_FIELDS` drops `productionVariations`.
  - The precondition that read the `longbowman-2` council-hall row (36/45) became "longbowman-2 holds every `UNREAD_FIELDS` key".
  - The post-strip assertion `not.toContain('productionVariations')` is deleted. No production break can fail it, since only the test's own `editGameData` strip decides it.
  - Allowed by Scope ("`snapshot-change.test.ts` moves `productionVariations` out of `UNREAD_FIELDS` and keeps its other stripped fields").
- `simulate-busy-buildings.test.ts` and `simulate-house-hold.test.ts` (thin-wood council hall) were checked as Scope asked. Both pass unedited.

## Doc claims

- `data.ts` `SnapshotCosts`: "The resource, population and time cost of a snapshot entry." The fields are food, wood, gold, stone, popcap and time.
- `data.ts` `ProductionVariation`: "The cost of a unit when produced at one building (`venue`, a baseId); the simulator reads only its food, wood, gold and stone."
  - Only `costOf` reads a row, and it reads `RESOURCE_KINDS` (`model.ts:25`, `['food','wood','gold','stone']`).
- `data.ts` `SnapshotEntry`: "upstream entries keep every field, and only the ones the snapshot schema checks are typed."
  - The typed fields (id, baseId, name, type, civs, age, classes, producedBy, costs, productionVariations, effects, description) are the keys of `entrySchema` in `data-schema.ts`.
- `engine-common.ts` `costOf`: "the entry's `productionVariations` row whose venue is the producing building's baseId when there is one, else the entry's own `costs`." This is `engine-common.ts` `costOf`, line 1 of its body.
- `docs/aoe4-build-order.md` Game data snapshot:
  - "A unit entry's optional `productionVariations` rows each name a producing building (`venue`, a `baseId`) and a `costs` object with the same keys as the entry's `costs`."
    - `data-schema.ts` `costsSchema`, used for both.
  - "the data test rejects a row whose `costs` has another key or a non-numeric value."
    - `data.test.ts` defect rows "an extra oliveoil cost key in a production variation" and "a string cost in a production variation".
  - "A unit paid at a building that has a row pays that row's food, wood, gold and stone (the snapshot's Council Hall rows are its 10% discount); at any other building it pays its entry's `costs`."
    - `costOf` and its callers in `simulate.ts` `payUnit`, `produce` and `payOrder`.
    - Every row in `english.json` is `venue: "council-hall"` at 90% of the entry, as listed in the ticket Evidence. I rechecked all six rows.
  - "Its production time and population always come from the entry's `costs`, never from a row."
    - `simulate.ts` `productionSeconds` (`entry.costs.time`), `payUnit` and `spawnUnit` (`entry.costs.popcap`), and `produce` (`entry.costs.popcap`). Covered by the test "keeps the entry's production time and popcap when the row lists others".
- `docs/aoe4-build-order.md` Coverage: "units produced at the Council Hall pay its discounted cost from the snapshot's `productionVariations`". Same code.
- `docs/aoe4-build-order.md` Extension points row: "More English bonuses (Council Hall production speed, Network of Castles, Abbey of Kings) | ... no code (the Council Hall unit discount is the snapshot's `productionVariations` rows, not an overlay row)".
  - `rules/english.json` has no Council Hall row, as the ticket's Ruled out section says.
  - The "Later: Council Hall longbow production speed" line is unchanged.
- `lib/aoe4-build-order/README.md`: "`costOf`, which takes a unit's cost from the snapshot's `productionVariations` row for its producing building when there is one". Same as `costOf`.
- `acceptance/aoe4-chart-zoom.spec.ts:733`: "269 and 920 s (Council Hall) in a 1200 s run."
  - A probe of `simulateBuildOrder(ENG 1TC Council Hall, durationSeconds 1200).ages` returned reachedAt `[0, 269, 920.1323636645085]`.
  - The probe file was deleted and never committed. The Knight/Longbow (262.57, 776.54) and Spear/Longbow (379, 680.31) values were confirmed unchanged.

## Pinned outputs

- `simulate-house-gate.test.ts` "ENG 1TC Council Hall matches its pinned timeline up to its cap instant":
  - `simulate(name, 1800).populationCapReachedAt` = `1152.4554673084108`.
  - The `digestTimeline` of `simulate(name, 1152)` = `e72209fa557b350b`.
  - Inputs: the shipped `ENG 1TC Council Hall` build, `ENGLISH`, `inputsFor(ENGLISH, { durationSeconds })`.
- Engine values pinned by the new tests:
  - Test 3: spent 81 = 36 + 45 for one council-hall longbowman-2.
  - Test 5: 243 for three.
  - Test 2: 18 = 7 + 11 for the edited row.

## Bug regression at base

- Test: `simulate-venue-cost.test.ts` "pays the council-hall row for a longbowman there and the entry cost for one from an archery range".
- Base: `origin/main` 6431b06116643aaca9640bcb09c19a5ac5fc03a3, in the scratch `regress-SGS-245` (created with `checkout.sh scratch ... regress-SGS-245 origin/main`, removed afterwards).
- Command: `bash run.sh <scratch> "bash .../bin/link-node-modules.sh . && timeout 300 npx vitest run lib/aoe4-build-order/simulate-venue-cost.test.ts -t 'pays the council-hall row'"`.
- Result at base: `AssertionError: expected 90 to be 81` at `simulate-venue-cost.test.ts:50`, the line `expect(spentMilitary(hall)).toBe(row.costs.food + row.costs.wood)`. The council-hall longbowman spends the entry's 40 + 50.

## Mutation checks

Built from: `at 4786608b98670ea4e2b1b62a7eb8bbb289e0b6cf 4226ae6186ba41ac`. I reran it at the final tip and got the same line, so no test changed after the breaks.

The checks ran in the scratch checkout `mutate-SGS-245`, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SGS-245 sgs-245-council-hall-unit-discount sgs-245-council-hall-unit-discount` at 4786608. The task checkout was clean, so there was nothing to copy in.
- Provisioning: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .`, the repo's lockfile install (its own hardlinked cache, not the task checkout's). There is no codegen.
- Each break was applied by a driver script, then `npx vitest run <file> -t <name>` ran through `run.sh <scratch>`. After each break: `git checkout -- <file>` and `git diff --exit-code`, so breaks never stacked.
- `tree-record.sh` on the task checkout before: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After the scratch was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. They match.

The `costOf` lookup line is `engine-common.ts:27` (signature at 26). In `simulate.ts`: `spawnUnit` popcap 374, `payUnit` 392, `produce` `total` 423, its check 424, the resource-wait return 425, `payOrder` 629, `productionSeconds` 641. `payCost` lines are `engine-common.ts:64` (subtract) and `:66` (spent).

| item | kind | break (file:line, change) | alternative substituted | failing assertion |
|---|---|---|---|---|
| engine-common.test.ts:51 | test | (rows below) | | engine-common.test.ts:56 |
| engine-common.test.ts:51 claim "takes the producer row" | claim | engine-common.ts:27 `costs = entry.costs` | ignore the producer (base behavior) | engine-common.test.ts:56 |
| engine-common.test.ts:52 | row | engine-common.ts:27 `costs = entry.costs` | ignore the producer (base behavior) | engine-common.test.ts:56 (row "takes the producer row" only failed) |
| engine-common.test.ts:53 | row | engine-common.ts:27 `productionVariations?.[0]?.costs ?? entry.costs` | any row regardless of venue | engine-common.test.ts:56 (row "for a producer without a row" failed) |
| engine-common.test.ts:54 | row | engine-common.ts:27 `find((row) => producer === undefined \|\| row.venue === producer)` | first row when no producer is given | engine-common.test.ts:56 (row "with no producer" only failed) |
| engine-common.test.ts:56 | assertion | engine-common.ts:27 `costs = entry.costs` | | engine-common.test.ts:56 |
| simulate-house-gate.test.ts:139 | row | engine-common.ts:27 `costs = entry.costs` | base behavior | simulate-house-gate.test.ts:142 (got 1158.2043721756909) |
| simulate-venue-cost.test.ts:43 | test | engine-common.ts:27 `costs = entry.costs` | base behavior | simulate-venue-cost.test.ts:50 |
| simulate-venue-cost.test.ts:43 claim "pays the council-hall row for a longbowman there" | claim | engine-common.ts:27 `costs = entry.costs` | entry cost at every producer | simulate-venue-cost.test.ts:50 (90 vs 81) |
| simulate-venue-cost.test.ts:43 claim "the entry cost for one from an archery range" | claim | engine-common.ts:27 `productionVariations?.[0]?.costs ?? entry.costs` | row at any producer | simulate-venue-cost.test.ts:51 (81 vs 90) |
| simulate-venue-cost.test.ts:47 | assertion | english.json:2166-2167 longbowman-2 council-hall row 36/45 changed to 40/50 (data) | | simulate-venue-cost.test.ts:47 |
| simulate-venue-cost.test.ts:50 | assertion | engine-common.ts:27 `costs = entry.costs` | | simulate-venue-cost.test.ts:50 |
| simulate-venue-cost.test.ts:51 | assertion | engine-common.ts:27 `productionVariations?.[0]?.costs ?? entry.costs` | | simulate-venue-cost.test.ts:51 |
| simulate-venue-cost.test.ts:52 | assertion | engine-common.ts:64 payCost subtracts nothing (`Math.max(0, state.resources[kind])`) | | simulate-venue-cost.test.ts:52 (0 vs 4) |
| simulate-venue-cost.test.ts:53 | assertion | engine-common.ts:64 payCost skips wood only | | simulate-venue-cost.test.ts:53 (0 vs 5) |
| simulate-venue-cost.test.ts:56 | test | engine-common.ts:27 0.9 multiplier on entry costs when a row matches | fixed fraction of the entry cost | simulate-venue-cost.test.ts:63 |
| simulate-venue-cost.test.ts:56 claim "spends the row read from the data" | claim | engine-common.ts:27 `costs = entry.costs` | entry cost | simulate-venue-cost.test.ts:63 (90 vs 18) |
| simulate-venue-cost.test.ts:56 claim "not a fixed fraction of the entry cost" | claim | engine-common.ts:27 `some(row.venue === producer) ? entry costs x 0.9 : entry.costs` | 10% multiplier written in code | simulate-venue-cost.test.ts:63 (81 vs 18) |
| simulate-venue-cost.test.ts:63 | assertion | engine-common.ts:27 0.9 multiplier | multiplier | simulate-venue-cost.test.ts:63 |
| simulate-venue-cost.test.ts:64 | assertion | engine-common.ts:64 payCost skips wood only | | simulate-venue-cost.test.ts:64 (wood 5000 vs 4989) |
| simulate-venue-cost.test.ts:67 | test | simulate.ts:423 `costOf(entry, targets.length)` | check at entry cost | simulate-venue-cost.test.ts:73 |
| simulate-venue-cost.test.ts:67 claim "bank that covers the row but not the entry cost" | claim | english.json:2076 longbowman-2 entry food 40 changed to 36 (data) | | simulate-venue-cost.test.ts:70 |
| simulate-venue-cost.test.ts:67 claim "starts at once" | claim | simulate.ts:423 `costOf(entry, targets.length)` | check at entry cost | simulate-venue-cost.test.ts:73 (startedAt null) |
| simulate-venue-cost.test.ts:67 claim "with no wait" | claim | simulate.ts:423 `costOf(entry, targets.length)` | check at entry cost | simulate-venue-cost.test.ts:73 (waitSeconds and step-stuck in the same object) |
| simulate-venue-cost.test.ts:67 claim "nothing negative" | claim | simulate.ts:392 payUnit `costOf(entry, 1)` plus engine-common.ts:64 floor removed | payment at entry cost | simulate-venue-cost.test.ts:74 (noneNegative: -4) |
| simulate-venue-cost.test.ts:70 | assertion | english.json:2076 entry food 40 changed to 36 (data) | | simulate-venue-cost.test.ts:70 |
| simulate-venue-cost.test.ts:73 | assertion | simulate.ts:423 `costOf(entry, targets.length)` | check at entry cost | simulate-venue-cost.test.ts:73 |
| simulate-venue-cost.test.ts:75 | assertion | simulate.ts:392 payUnit `costOf(entry, 1)` | payment at entry cost | simulate-venue-cost.test.ts:75 (90 vs 81) |
| simulate-venue-cost.test.ts:76 | assertion | engine-common.ts:64 payCost subtracts nothing | | simulate-venue-cost.test.ts:76 (36/45 left) |
| simulate-venue-cost.test.ts:79 | test | simulate.ts:425 `reserve: costOf(entry, targets.length)` | reserve at entry cost | simulate-venue-cost.test.ts:86 |
| simulate-venue-cost.test.ts:79 claim "holds the row, not the entry cost, as the reserve" | claim | simulate.ts:425 `reserve: costOf(entry, targets.length)` | reserve at entry cost | simulate-venue-cost.test.ts:86 (1 crossbowman vs 2) |
| simulate-venue-cost.test.ts:79 claim "a council-hall step waiting on resources" | claim | simulate.ts:424 `if (false)` (check always passes) | | simulate-venue-cost.test.ts:85 (startedAt 0) |
| simulate-venue-cost.test.ts:85 | assertion | simulate.ts:424 `if (false)` | | simulate-venue-cost.test.ts:85 |
| simulate-venue-cost.test.ts:86 | assertion | simulate.ts:425 `reserve: costOf(entry, targets.length)` | reserve at entry cost | simulate-venue-cost.test.ts:86 |
| simulate-venue-cost.test.ts:89 | test | simulate.ts:629 payOrder `costOf(entry, 1)` | queue payment at entry cost | simulate-venue-cost.test.ts:92 |
| simulate-venue-cost.test.ts:89 claim "pays the row for every unit of a multi-count step" | claim | simulate.ts:629 payOrder `costOf(entry, 1)` | queue payment at entry cost | simulate-venue-cost.test.ts:92 (2 vs 3) |
| simulate-venue-cost.test.ts:89 claim "the last on an exact bank" | claim | engine-common.ts:64 payCost subtracts nothing | | simulate-venue-cost.test.ts:94 (108/135 left vs 0) |
| simulate-venue-cost.test.ts:92 | assertion | simulate.ts:629 payOrder `costOf(entry, 1)` | | simulate-venue-cost.test.ts:92 |
| simulate-venue-cost.test.ts:93 | assertion | engine-common.ts:66 spent adds `cost.food` only | | simulate-venue-cost.test.ts:93 (108 vs 243) |
| simulate-venue-cost.test.ts:94 | assertion | engine-common.ts:64 payCost subtracts nothing | | simulate-venue-cost.test.ts:94 |
| simulate-venue-cost.test.ts:97 | test | simulate.ts:641 production time from the row | row time read | simulate-venue-cost.test.ts:105 |
| simulate-venue-cost.test.ts:97 claim "keeps the entry's production time" | claim | simulate.ts:641 `base = (row?.costs.time ?? entry.costs.time) / speed` | variation row time | simulate-venue-cost.test.ts:105 (completedAt 99) |
| simulate-venue-cost.test.ts:97 claim "and popcap" | claim | simulate.ts:374 spawnUnit adds the row's popcap for `at.baseId` | variation row popcap | simulate-venue-cost.test.ts:106 (5 vs 1) |
| simulate-venue-cost.test.ts:105 | assertion | simulate.ts:641 row time | | simulate-venue-cost.test.ts:105 |
| simulate-venue-cost.test.ts:106 | assertion | simulate.ts:374 row popcap | | simulate-venue-cost.test.ts:106 |
| snapshot-change.test.ts:73 | assertion | english.json:2093 longbowman-2 `weapons` key renamed (data) | | snapshot-change.test.ts:73 |
| data.test.ts defect row "an extra oliveoil cost key in a production variation" (not listed by the script; checked anyway) | row | data-schema.ts variation `costs: z.object(costsSchema.shape)` (non-strict) | | data.test.ts:87 (that row only) |
| data.test.ts defect row "a string cost in a production variation" | row | data-schema.ts variation costs `.extend({ food: z.union([z.number(), z.string()]) })` | | data.test.ts:87 (that row only) |
| data.test.ts defect row "a production variation without a venue" | row | data-schema.ts `venue: z.string().optional()` | | data.test.ts:87 (that row only) |

Every break above failed only the named test or row at the named line. None of them failed through a setup error or timeout.

## Codegen, build, lint

- codegen: not set.
- build (`link-node-modules.sh . && npx next build`): succeeded.
- lint (`npx tsc --noEmit && npm run lint:dup`): tsc clean; jscpd found 0 clones.
- I reran lint and the full unit suite at the final tip: clean and green.
- Every stage ran, and no acceptance spec was blocked.

## Invariant check

- A1: upheld. The discounted cost is read from the snapshot's `productionVariations` rows. No multiplier is in code (test "spends the row read from the data, not a fixed fraction of the entry cost").
- A2: upheld.
  - The check, reserve, house hold and payment all use the one `costOf(..., producer)` amount. `heldNeed(total, [houseHold])` uses the same `total`.
  - `payCost` still floors at 0.
  - Tests 3 to 5 check no negative bank, and that no waiting step-stuck warning appears at the exact-cost bank.
- A3: upheld. The lookup is a pure `find` on frozen data, with no randomness or clock. The `simulate-house-gate` "returns deeply equal results" test still passes.

## Unverified assumptions added

None. The tests read the committed `english.json` rows. Only test-built `GameData` (via `editGameData`) changes a row's values.

## Defects fixed in code this ticket changes

None beyond the ticket's own bug.

## Out-of-scope findings

- `data/aoe4-build-order/snapshot-source.mjs` `unknownCostKeys`, used by the refresh script and the "uses only allowed cost keys" data test, checks only `entry.costs`, not `productionVariations[].costs`.
  - The zod schema now rejects an unknown key in a row, but the refresh script's own guard would not catch one.
  - This is low severity, because the data test catches it before merge. The code is outside this diff.

## Verdict
verdict: needs_review
tip: 4786608b98670ea4e2b1b62a7eb8bbb289e0b6cf
