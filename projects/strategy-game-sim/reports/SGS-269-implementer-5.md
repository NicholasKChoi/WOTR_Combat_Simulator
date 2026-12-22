# SGS-269 implementer report 5

- Ticket: SGS-269 (Abbasid berry bonuses, and no boar), risk standard.
- Branch: `sgs-269-berries-no-boar`, base `origin/main` (SGS-266 integrated).
- Tip: `07b81524eec407fdce9b2d2b29aca9e4d231b34e` (one commit).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-269-berries-no-boar`. The checkout was created by this run (no branch existed), so no own-commit check applies.

## Files touched

- `lib/aoe4-build-order/effects.ts`: `berryCarryCapacity` added to `SUPPORTED_EFFECT_PROPERTIES`.
- `data/aoe4-build-order/rules/base.json`: berry `capacityProperties` gains `berryCarryCapacity` after `carryCapacity`.
- `data/aoe4-build-order/rules/abbasid.json`: two `grantedBy: 'civ'` rows (`berryGatherRate` multiply 1.25, `berryCarryCapacity` change 3; `source` says the value comes from the owner-approved M19 design, `unverified: true`) and `forbiddenNodes` `["boar"]` (same source note, `unverified: true`).
- `lib/aoe4-build-order/data.ts`, `data-schema.ts`: optional `forbiddenNodes` hand value of `GatherNodeId[]` on `CivData` and `civRulesFileSchema`.
- `lib/aoe4-build-order/model.ts`: `unavailable-node` added to `BuildOrderIssue.code`.
- `lib/aoe4-build-order/schema.ts`: `BuildOrderCatalog.forbiddenNodes` (filled by `buildOrderCatalog`); `nodeAt` takes the catalog (and a `forbid` flag) and raises `unavailable-node`; `triggerSchema`, `startSchema`, `startVillagersSchema` became functions of the catalog; the `unknown-id` suggestion chooses from `catalog.nodes` / `catalog.finiteNodes`.
- `lib/aoe4-build-order/step-options.ts`: `nodes` and `finiteNodes` drop the civ's forbidden nodes, in constant order.
- `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md`, `docs/api/openapi.json`, `data/aoe4-build-order/README.md`: docs per the ticket's list (version unchanged at 2.13.0).
- Tests: `forbidden-nodes.test.ts` (new), `abbasid-data.test.ts`, `data.acceptance.test.ts`, `step-options.test.ts`, `simulate-api.acceptance.test.ts`.

## Tests run

- `npm test`: 137 files passed, 1 skipped (the pre-existing live blob file); 4508 passed, 2 skipped (the two `BLOB_LIVE` tests named in REPO.md Tooling gaps).
- New `forbidden-nodes.test.ts` (48 tests), encoding these invariants:
  - Abbasid berry rate equals the trip model with base rate x1.25 and base capacity +3, read from the data.
  - No other Abbasid node, and no English node, changes versus the same data with the overlay rows removed.
  - `berryCarryCapacity` is supported and listed on the berry node alone.
  - `catalog.forbiddenNodes` is `['boar']` on Abbasid and `[]` on English; the catalog pickers equal the filtered step options.
  - The civ rules schema rejects a non-gather-node id and loads a file without the field.
  - On Abbasid, boar in each of the nine positions gives exactly one `unavailable-node` issue naming the civ and boar; English accepts every position.
  - A `start.villagers` count of 0 is allowed, and `inputs.nodeAmounts.boar` is not checked.
  - Malformed `boar#2` and `boar#x` keep their existing codes.
  - The near-miss suggestion is never boar on Abbasid and is boar on English, for step fields and the depleted trigger.
  - A pasted Abbasid text gives the issue on its line; the same text with civ English validates.
- No acceptance spec (Playwright) file was added or edited; the specs in `lib/...acceptance.test.ts` are vitest unit-layer files and ran under `npm test`.
- Not run, and acceptance-test's job: `commands.acceptance` over the Playwright suite. No UI code changed.

## Pre-existing tests edited

- `data.acceptance.test.ts` "gather node rates, capacities, ... match the ticket table": berry row `['carryCapacity']` became `['carryCapacity', 'berryCarryCapacity']`; every other row is unchanged. Rule: a test of the changed behavior gets the new expected value.
- `abbasid-data.test.ts` "gives every hand value a source and a verified flag": `toHaveLength(9)` became `12` (two effect rows and `forbiddenNodes`). Same rule.
- `abbasid-data.test.ts` "models no effects and no upgrade targets" became "models the two berry bonuses and no upgrade targets": the effects assertion lists the two rows; the upgrade-target assertions are untouched. Same rule.
- `step-options.test.ts`, `simulate-api.acceptance.test.ts`: only new tests added. "lists the fixed choices" keeps its English assertions.
- `step-options.test.ts` also gained the `ABBASID` import.

## Doc claims

- `docs/aoe4-build-order.md`: "`forbiddenNodes` is a hand value listing gather nodes the civ's villagers cannot gather: Abbasid lists `boar`, English has none." True per `rules/abbasid.json` `forbiddenNodes` and `CivData.forbiddenNodes?` (absent in `english.json`).
- `docs/aoe4-build-order.md`: "Abbasid has two civ effects (berries gather faster and carry more) and no upgrade targets yet, so its upgrades are rejected as `unsupported-tech`." Per `abbasid.json` `effects` (2 rows) and `upgradeTargets: {}`; the second clause is the pre-existing sentence.
- `docs/aoe4-build-order.md`: "Abbasid villagers gather berries faster and carry more from them: two civ overlay rows ... The berry node lists `berryCarryCapacity` among its `capacityProperties`, so the bonus changes no other node's capacity, and English, with no such row, gathers berries at the base rate." Per `base.json` (berry only) and the tests "keeps berryCarryCapacity ... listed on the berry node alone" and "leaves the English %s rate ...".
- `docs/aoe4-build-order.md`: "gathering sheep, berries, hunt (deer, and boar for a civ that may gather it) ...": `forbiddenNodes` in `abbasid.json` and `stepOptions`.
- `docs/aoe4-build-order.md`: `berryCarryCapacity` added to the `SUPPORTED_EFFECT_PROPERTIES` list: `effects.ts`.
- `docs/aoe4-build-order-format.md` Node references: the `unavailable-node` positions (step `rally`, `to`, `from`, `then`, `start.rally`, a `depleted` trigger's `node`, a `start.villagers` key above 0) and the exclusions (count 0, `inputs.nodeAmounts`, malformed refs keep their issue, pickers and suggestions omit the node): `schema.ts` `nodeAt`, `startVillagersSchema`, `stepUnion`, `triggerSchema`, and the tests in `forbidden-nodes.test.ts`.
- `docs/aoe4-build-order-format.md` issue-code table row `unavailable-node`: message form `<civ name> villagers cannot gather <node>` from `schema.ts` `nodeAt`.
- `docs/api/openapi.json`: `BuildOrderIssue.code` enum and description gain `unavailable-node`; the API test "answers an Abbasid order naming boar with 400 ..." pins the response.
- `data/aoe4-build-order/README.md`: the `abbasid.json` row, and "`forbiddenNodes` in a civ's rules file is a hand value ... an id that is not a gather node fails the file schema, and the field is absent for English. Abbasid lists `boar` ... the step and start pickers leave it out." Per `data-schema.ts`, `rules/abbasid.json`, `step-options.ts`.
- Seam comments (code): `BuildOrderCatalog.forbiddenNodes` "The gather nodes this civ's villagers cannot gather, so a ref to one is an unavailable-node issue; empty when the civ has none." (`schema.ts`); `nodeRefIssue` doc now says "(a civ's forbidden nodes are checked separately, by nodeAt)"; `CivData.forbiddenNodes` comment in `data.ts`.
- Not written, as the ticket said none was needed: `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`, `docs/aoe4-build-order-ui.md`, `page-help.tsx`.

## Pinned outputs

None. The berry value is computed from the data, not pinned.

## Mutation checks

`mutation-items.sh` line (tip `07b8152`): `at 07b81524eec407fdce9b2d2b29aca9e4d231b34e 6b07018e4c4105c9`.

Breaks ran in the scratch `mutate-SGS-269` (a clone of the task branch, committed with the final step-options test), provisioned with `link-node-modules.sh .` through `run.sh`, one `npx vitest run` over the five test files per break. Each break was reset with `git checkout --`, and the script checked `git diff --stat` empty after every break. `tree-record.sh` on the task checkout before the scratch and after its removal: empty status listing both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. Breaks are named b01 to b53; the failing line is `forbidden-nodes.test.ts` unless a file is named. Where a break fails several lines, the one named is the item's own.

Production and data breaks used (file:what):

- b01 `base.json` berry loses `berryCarryCapacity`.
- b02 `abbasid.json` rate 1.25 to 1.
- b03 capacity +3 to 0.
- b04 rate 1.25 to 1.2.
- b05 a third Abbasid effect row (value 1).
- b06 `base.json` sheep lists `berryCarryCapacity`.
- b07 `gather.ts` applies `berryCarryCapacity` to every node.
- b08 `english.json` gains rows for food, wood, gold, stone and hunt rates.
- b09 `english.json` gains a berry rate row.
- b10 `effects.ts` drops `berryCarryCapacity`.
- b11 `schema.ts` `forbiddenNodes: []`.
- b12 `english.json` gains `forbiddenNodes`.
- b13 `schema.ts` catalog `nodes: NODE_REFS`.
- b14 `schema.ts` catalog `finiteNodes: FINITE_NODE_REFS`.
- b15 `step-options.ts` `nodes` unfiltered.
- b16 `step-options.ts` `finiteNodes` unfiltered.
- b17 `step-options.ts` `nodes` drops `boar` for every civ.
- b18 `step-options.ts` `finiteNodes` drops `boar` for every civ.
- b19 `step-options.ts` `nodes` filters by whole ref.
- b20 `step-options.ts` `nodes` filters only numbered refs.
- b21 `step-options.ts` `nodes` reversed.
- b22 `step-options.ts` `nodes` also drops wood.
- b23 `step-options.ts` `finiteNodes` reversed.
- b24 `step-options.ts` `finiteNodes` also drops gold.
- b25 `schema.ts` catalog `forbiddenNodes` keeps the first id only.
- b26 `data-schema.ts` accepts any string.
- b27 `data-schema.ts` accepts only `deer`.
- b28 `data-schema.ts` requires the field.
- b29 `schema.ts` `nodeAt` has no forbidden check.
- b30 to b38 one position each unchecked (produce `rally`, rally `to`, build `from`, build `then`, move `from`, move `to`, `start.rally`, `start.villagers`, trigger `node`).
- b39 `start.villagers` reports twice.
- b40 issue code `invalid`.
- b41 message without the civ name.
- b42 issue without `field`.
- b43 boar forbidden for every civ.
- b44 count 0 checked.
- b45 `nodeAmounts` checked.
- b46 forbidden check before ref validity.
- b47 unknown-id code flipped to `syntax`.
- b48 suggestion choices use `NODE_REFS`.
- b49 suggestion choices use `FINITE_NODE_REFS`.
- b50 suggestion filters `boar` for every civ.
- b51 `toOrderIssue` drops the step's line.
- b52 `abbasid.json` loses `forbiddenNodes`.
- b53 `abbasid.json` gains an upgrade target.

| item | break | alternative substituted (stated choices) | failing assertion |
|---|---|---|---|
| lib/aoe4-build-order/abbasid-data.test.ts:69 | b52 `abbasid.json` loses `forbiddenNodes` (also b05, b53) | | abbasid-data.test.ts:69 |
| lib/aoe4-build-order/abbasid-data.test.ts:86 | b02, b03, b53 (see its rows) | | abbasid-data.test.ts:87 |
| claim abbasid-data.test.ts:86 "the two berry bonuses" | b04 `abbasid.json` rate 1.25 to 1.2 | | abbasid-data.test.ts:87 |
| claim abbasid-data.test.ts:86 "no upgrade targets" | b53 `abbasid.json` gains an upgrade target | | abbasid-data.test.ts:91 |
| lib/aoe4-build-order/abbasid-data.test.ts:87 | b02 rate row 1.25 to 1 | | abbasid-data.test.ts:87 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:67 | b29 no forbidden check | | simulate-api.acceptance.test.ts:70 |
| claim simulate-api.acceptance.test.ts:67 "400" | b29 no forbidden check | | simulate-api.acceptance.test.ts:70 |
| claim simulate-api.acceptance.test.ts:67 "one unavailable-node issue" | b41 message without the civ name | | simulate-api.acceptance.test.ts:71 |
| claim simulate-api.acceptance.test.ts:67 "the same order named english with 200" | b43 boar forbidden for every civ | rejected alternative: a civ-independent boar rule | simulate-api.acceptance.test.ts:72 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:70 | b29 no forbidden check | | simulate-api.acceptance.test.ts:70 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:71 | b41 message without the civ name | | simulate-api.acceptance.test.ts:71 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:72 | b43 boar forbidden for every civ | rejected alternative: civ-independent boar rule | simulate-api.acceptance.test.ts:72 |
| lib/aoe4-build-order/step-options.test.ts:28 | b15, b16, b17, b18 (see its rows) | | step-options.test.ts:29 |
| claim step-options.test.ts:28 "drops the nodes a civ forbids" | b15 `nodes` unfiltered | | step-options.test.ts:29 |
| claim step-options.test.ts:28 "keeps the rest in constant order" | b21 `nodes` reversed | | step-options.test.ts:29 |
| claim step-options.test.ts:28 "keeps the rest" | b22 `nodes` also drops wood | | step-options.test.ts:29 |
| lib/aoe4-build-order/step-options.test.ts:29 | b15 `nodes` unfiltered | | step-options.test.ts:29 |
| lib/aoe4-build-order/step-options.test.ts:30 | b16 `finiteNodes` unfiltered (b23 reversed, b24 drops gold) | | step-options.test.ts:30 |
| lib/aoe4-build-order/step-options.test.ts:32 | b17 `nodes` drops boar for every civ (a hard-coded boar rule, rejecting the data-driven list) | rejected alternative: hard-coded boar | step-options.test.ts:32 |
| lib/aoe4-build-order/step-options.test.ts:33 | b18 `finiteNodes` drops boar for every civ | rejected alternative: hard-coded boar | step-options.test.ts:33 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:31 | b02, b03 | | forbidden-nodes.test.ts:33 |
| claim forbidden-nodes.test.ts:31 "the trip-model rate" | b01 berry loses `berryCarryCapacity` | | forbidden-nodes.test.ts:33 |
| claim forbidden-nodes.test.ts:31 "the base rate times 1.25" | b02 rate 1.25 to 1 | | forbidden-nodes.test.ts:33 |
| claim forbidden-nodes.test.ts:31 "the base capacity plus 3" | b03 capacity +3 to 0 (only the rate applied) | | forbidden-nodes.test.ts:33 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:33 | b03 capacity +3 to 0 | | forbidden-nodes.test.ts:33 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:36 | b07, b06 (see its rows) | | forbidden-nodes.test.ts:38 |
| claim forbidden-nodes.test.ts:36 "leaves the Abbasid %s rate as it is" (7 rows: sheep, deer, boar, farm, wood, gold, stone) | b07 `gather.ts` applies `berryCarryCapacity` to every node | | forbidden-nodes.test.ts:38 (all 7 rows fail) |
| lib/aoe4-build-order/forbidden-nodes.test.ts:37 | b05 third Abbasid effect row | | forbidden-nodes.test.ts:37 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:38 | b06 sheep lists `berryCarryCapacity` | | forbidden-nodes.test.ts:38 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:41 | b08, b09 | | forbidden-nodes.test.ts:42 |
| claim forbidden-nodes.test.ts:41 "leaves the English %s rate as it is" (8 rows) | b08 English gains rate rows for every node; berry row also by b09 | | forbidden-nodes.test.ts:42 (all 8 rows fail) |
| lib/aoe4-build-order/forbidden-nodes.test.ts:42 | b09 English gains a berry row | | forbidden-nodes.test.ts:42 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:45 | b10, b01 | | forbidden-nodes.test.ts:46 |
| claim forbidden-nodes.test.ts:45 "a supported property" | b10 `effects.ts` drops it | | forbidden-nodes.test.ts:46 |
| claim forbidden-nodes.test.ts:45 "listed on the berry node alone" | b06 sheep lists it | | forbidden-nodes.test.ts:48 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:46 | b10 | | forbidden-nodes.test.ts:46 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:48 | b06 sheep lists it | | forbidden-nodes.test.ts:48 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:53 | b11, b12 | | forbidden-nodes.test.ts:54 |
| claim forbidden-nodes.test.ts:53 "boar forbidden for Abbasid" | b11 catalog `forbiddenNodes: []` | | forbidden-nodes.test.ts:54 |
| claim forbidden-nodes.test.ts:53 "nothing for English" | b12 `english.json` gains `forbiddenNodes` | | forbidden-nodes.test.ts:55 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:54 | b11 | | forbidden-nodes.test.ts:54 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:55 | b12 | | forbidden-nodes.test.ts:55 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:58 | b13, b14 | | forbidden-nodes.test.ts:60 |
| claim forbidden-nodes.test.ts:58 "catalog nodes come from the filtered options" | b13 catalog `nodes: NODE_REFS` | | forbidden-nodes.test.ts:60 |
| claim forbidden-nodes.test.ts:58 "catalog finiteNodes come from the filtered options" | b14 catalog `finiteNodes: FINITE_NODE_REFS` | | forbidden-nodes.test.ts:61 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:60 | b13 | | forbidden-nodes.test.ts:60 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:61 | b14 | | forbidden-nodes.test.ts:61 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:63 | b15 `step-options.ts` `nodes` unfiltered | | forbidden-nodes.test.ts:63 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:64 | b16 `step-options.ts` `finiteNodes` unfiltered | | forbidden-nodes.test.ts:64 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:65 | b17 `nodes` drops boar for every civ | rejected alternative: hard-coded boar | forbidden-nodes.test.ts:65 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:68 | b25, b19, b20 | | forbidden-nodes.test.ts:70 |
| claim forbidden-nodes.test.ts:68 "any civ" (a rules file naming deer and gold) | b25 catalog keeps the first id only | | forbidden-nodes.test.ts:70 |
| claim forbidden-nodes.test.ts:68 "the forbidden nodes its rules file names" (numbered deposits too) | b19 filter by whole ref | | forbidden-nodes.test.ts:71 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:70 | b25 | | forbidden-nodes.test.ts:70 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:71 | b19 `step-options.ts` `nodes` filters by whole ref | | forbidden-nodes.test.ts:71 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:72 | b20 `nodes` filters only numbered refs | | forbidden-nodes.test.ts:72 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:77 | b26, b27 | | forbidden-nodes.test.ts:80 |
| claim forbidden-nodes.test.ts:77 "an id that is not a gather node is rejected" | b26 `data-schema.ts` accepts any string | | forbidden-nodes.test.ts:80 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:79 | b27 `data-schema.ts` accepts only deer | | forbidden-nodes.test.ts:79 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:80 | b26 | | forbidden-nodes.test.ts:80 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:83 | b12, b28 | | forbidden-nodes.test.ts:84 |
| claim forbidden-nodes.test.ts:83 "a file without the field loads" | b28 `data-schema.ts` requires the field | | forbidden-nodes.test.ts:85 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:84 | b12 `english.json` gains `forbiddenNodes` | | forbidden-nodes.test.ts:84 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:85 | b28 | | forbidden-nodes.test.ts:85 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:112 | b29 and b30 to b38, b39 to b42 | | forbidden-nodes.test.ts:114 |
| claim forbidden-nodes.test.ts:112 "one unavailable-node issue" (9 rows: produce `rally`, rally `to`, build `from`, build `then`, move `from`, move `to`, `start.rally`, `start.villagers`, trigger `node`) | b30 to b38, one position each unchecked; each row fails on its own break | | forbidden-nodes.test.ts:114 (row i fails under b(29+i)) |
| claim forbidden-nodes.test.ts:112 "names the Abbasid civ and boar" | b41 message lacks the civ name | | forbidden-nodes.test.ts:118 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:114 | b29 no forbidden check | | forbidden-nodes.test.ts:114 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:116 | b39 `start.villagers` reports twice | | forbidden-nodes.test.ts:116 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:117 | b40 issue code `invalid` | | forbidden-nodes.test.ts:117 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:118 | b41 message lacks the civ name | | forbidden-nodes.test.ts:118 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:119 | b42 issue lacks `field` | | forbidden-nodes.test.ts:119 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:122 | b43 boar forbidden for every civ | rejected alternative: civ-independent boar rule | forbidden-nodes.test.ts:123 (all 9 rows fail) |
| lib/aoe4-build-order/forbidden-nodes.test.ts:123 | b43 | rejected alternative: civ-independent boar rule | forbidden-nodes.test.ts:123 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:126 | b44 | | forbidden-nodes.test.ts:127 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:127 | b44 count 0 checked | rejected alternative: check every `start.villagers` key | forbidden-nodes.test.ts:127 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:130 | b45 | | forbidden-nodes.test.ts:132 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:132 | b45 `nodeAmounts` checked | rejected alternative: check `inputs.nodeAmounts` | forbidden-nodes.test.ts:132 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:135 | b46 | | forbidden-nodes.test.ts:140 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:136 | b47 flips the invalid code, and b46 | rejected alternative (b46): check forbidden before validity | forbidden-nodes.test.ts:140 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:137 | b46 forbidden checked before ref validity | rejected alternative: forbidden first | forbidden-nodes.test.ts:140 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:140 | b46 | rejected alternative: forbidden first | forbidden-nodes.test.ts:140 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:143 | b47, b48, b49, b50 | | forbidden-nodes.test.ts:147 |
| claim forbidden-nodes.test.ts:143 "a near miss gives unknown-id" | b47 unknown-id code flipped | | forbidden-nodes.test.ts:147 |
| claim forbidden-nodes.test.ts:143 "no forbidden node on Abbasid" (rally row) | b48 suggestion choices use `NODE_REFS` | rejected alternative: unfiltered choices | forbidden-nodes.test.ts:148 |
| claim forbidden-nodes.test.ts:143 "no forbidden node on Abbasid" (trigger.node row) | b49 suggestion choices use `FINITE_NODE_REFS` | rejected alternative: unfiltered choices | forbidden-nodes.test.ts:148 |
| claim forbidden-nodes.test.ts:143 "boar is suggested on English" | b50 suggestion never boar | rejected alternative: boar dropped for every civ | forbidden-nodes.test.ts:149 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:147 | b47 | | forbidden-nodes.test.ts:147 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:148 | b48 (rally row), b49 (trigger.node row) | rejected alternative: unfiltered choices | forbidden-nodes.test.ts:148 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:149 | b50 suggestion never boar | rejected alternative: boar dropped for every civ | forbidden-nodes.test.ts:149 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:156 | b29 no forbidden check | | forbidden-nodes.test.ts:158 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:158 | b51 `toOrderIssue` drops the line (b29 for the issue itself) | | forbidden-nodes.test.ts:158 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:161 | b43 boar forbidden for every civ | rejected alternative: civ-independent boar rule | forbidden-nodes.test.ts:162 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:162 | b43 | rejected alternative: civ-independent boar rule | forbidden-nodes.test.ts:162 |

Row-level notes on the table: the `forbidden-nodes.test.ts` rows at lines 135 to 137 are `it.each` rows `boar#2` (136) and `boar#x` (137): b46 fails both on line 140. Row 136 also fails under b47. The nine-position test (112) fails on line 114 under each of b30 to b38, one position per break, so no position is left unchecked.

## Codegen, build, lint

- `codegen`: empty in REPO.md, not run.
- `build`: `link-node-modules.sh . && npx next build` passed.
- `lint`: `npx tsc --noEmit && npm run lint:dup` passed (0 clones, no type errors, test files included).
- `commands.unit`: `npm test` passed (above).
- `git diff --stat origin/main` shows only the files listed above; no tool-made changes to revert.

## Invariant check

- A1 (game numbers only from versioned data): the berry rate/capacity bonuses and the forbidden list live in `rules/abbasid.json` and `base.json`; no number is in code. The `unverified: true` source notes say the values come from the owner-approved M19 design.
- A2 (resources never negative): no change to spending or affordability.
- A3 (determinism): no randomness or clock added; the schema cache is keyed by catalog as before.

## Unverified assumptions added

None added. The ticket lists none, and nothing external is faked.

## Defects fixed in code this ticket adds or changes

- A count of 0 in `start.villagers` would have been rejected for boar on Abbasid, and the Abbasid default start itself names `boar: 0`: `startVillagersSchema` checks forbidden nodes only for counts above 0. Test: "allows a start.villagers count of 0 on Abbasid".

## Out-of-scope findings

- None in code the diff does not touch. Note: the "omitted `start.villagers`" case in the acceptance criteria has no break that fails it (nothing is checked when the field is absent, and the Abbasid default start is built from counts above 0), so the final test covers only count 0; the omitted case is carried by the unchanged schema (`start.villagers` is `.optional()`), not by a test of its own.
- The criterion "English ... simulate" for every position is covered by the English acceptance of each position at validation plus the API test that an English order with `boar` answers 200 and so reaches the engine. I did not add a per-position simulate run because no production break could fail it.

## Verdict

verdict: needs_review
tip: 07b81524eec407fdce9b2d2b29aca9e4d231b34e
