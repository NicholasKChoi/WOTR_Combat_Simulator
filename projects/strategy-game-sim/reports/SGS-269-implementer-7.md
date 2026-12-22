# SGS-269 implementer report 7

- Ticket: SGS-269 (Abbasid berry bonuses, and no boar), risk standard. Rework 1 pass.
- Branch: `sgs-269-berries-no-boar`, base `origin/main`.
- Tip: `3a69816a7617628734c2b985064f22dc910b3fb7` (one commit on top of `07b81524eec407fdce9b2d2b29aca9e4d231b34e`).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-269-berries-no-boar`. `checkout.sh task` was not re-run (checkout reused as is), so no own-commit check applies.

## Files touched

- `lib/aoe4-build-order/test-helpers.ts`: exports `cycleRate`.
- `lib/aoe4-build-order/forbidden-nodes.test.ts`, `lib/aoe4-build-order/gather.test.ts`: local `cycleRate` deleted, imported from `test-helpers.ts` (no assertion changed).
- `docs/aoe4-build-order.md`: the berry sentence now ends "English, with no such row, has no civ berry bonus." (the exact replacement text from the ticket).

All Required-fixes boxes done (both items). Everything else from report 5 stands.

## Tests run

- `npx tsc --noEmit && npm run lint:dup && npx vitest run lib/aoe4-build-order`: 0 type errors, 0 clones, 81 files passed and 1 skipped, 2953 tests passed and 2 skipped (the two `BLOB_LIVE` tests).
- Codegen: empty in REPO.md, not run. Build: not re-run; no production code changed.
- No acceptance spec file added or edited.

## Pre-existing tests edited

- `gather.test.ts`: only the local `cycleRate` definition removed and imported; no assertion changed (structure edit the review asked for).

## Doc claims

- `docs/aoe4-build-order.md`: "English, with no such row, has no civ berry bonus." True per `abbasid.json` (the only civ file with berry rows) and the English tests in `forbidden-nodes.test.ts` "leaves the English %s rate as it is without the overlay rows".

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` line (tip `3a69816`): `at 3a69816a7617628734c2b985064f22dc910b3fb7 132ae8c84b8c6cd3`.

Rework pass: production code and every test body are unchanged from tip `07b8152`; the one test-file change moved the local `cycleRate` helper into `test-helpers.ts`, which shifted every `forbidden-nodes.test.ts` line from 27 on up by 4. The b01 to b53 break descriptions below are those of the earlier pass, and the table is that pass's table with each `forbidden-nodes.test.ts:<line>` moved by -4 (item text and break unchanged). This pass re-ran, in the scratch `mutate-SGS-269` (clone of the task branch at `3a69816`, provisioned with `bin/link-node-modules.sh .` through `run.sh`, one `npx vitest run` over `forbidden-nodes.test.ts` and `gather.test.ts` per break, reset with `git checkout --` and `git diff --exit-code` clean after each), the three breaks that exercise the moved helper: b03 (`abbasid.json` capacity +3 to 0) fails `forbidden-nodes.test.ts:29`; b02 (rate 1.25 to 1) fails `forbidden-nodes.test.ts:29`; a new break in `test-helpers.ts` `cycleRate` dropping `dropOff` does not fail `forbidden-nodes.test.ts:29` (the berry's drop-off is 0) but fails `gather.test.ts:28` and `gather.test.ts:35`, so the shared helper still checks the gather trip model. The other rows were not re-run (no code they cover changed); their lines are the shifted ones from the earlier run. `tree-record.sh` on the task checkout before the scratch and after its removal: empty status listing both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Failing line is `forbidden-nodes.test.ts` unless a file is named.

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
| lib/aoe4-build-order/forbidden-nodes.test.ts:27 | b02, b03 | | forbidden-nodes.test.ts:29 |
| claim forbidden-nodes.test.ts:27 "the trip-model rate" | b01 berry loses `berryCarryCapacity` | | forbidden-nodes.test.ts:29 |
| claim forbidden-nodes.test.ts:27 "the base rate times 1.25" | b02 rate 1.25 to 1 | | forbidden-nodes.test.ts:29 |
| claim forbidden-nodes.test.ts:27 "the base capacity plus 3" | b03 capacity +3 to 0 (only the rate applied) | | forbidden-nodes.test.ts:29 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:29 | b03 capacity +3 to 0 | | forbidden-nodes.test.ts:29 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:32 | b07, b06 (see its rows) | | forbidden-nodes.test.ts:34 |
| claim forbidden-nodes.test.ts:32 "leaves the Abbasid %s rate as it is" (7 rows: sheep, deer, boar, farm, wood, gold, stone) | b07 `gather.ts` applies `berryCarryCapacity` to every node | | forbidden-nodes.test.ts:34 (all 7 rows fail) |
| lib/aoe4-build-order/forbidden-nodes.test.ts:33 | b05 third Abbasid effect row | | forbidden-nodes.test.ts:33 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:34 | b06 sheep lists `berryCarryCapacity` | | forbidden-nodes.test.ts:34 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:37 | b08, b09 | | forbidden-nodes.test.ts:38 |
| claim forbidden-nodes.test.ts:37 "leaves the English %s rate as it is" (8 rows) | b08 English gains rate rows for every node; berry row also by b09 | | forbidden-nodes.test.ts:38 (all 8 rows fail) |
| lib/aoe4-build-order/forbidden-nodes.test.ts:38 | b09 English gains a berry row | | forbidden-nodes.test.ts:38 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:41 | b10, b01 | | forbidden-nodes.test.ts:42 |
| claim forbidden-nodes.test.ts:41 "a supported property" | b10 `effects.ts` drops it | | forbidden-nodes.test.ts:42 |
| claim forbidden-nodes.test.ts:41 "listed on the berry node alone" | b06 sheep lists it | | forbidden-nodes.test.ts:44 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:42 | b10 | | forbidden-nodes.test.ts:42 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:44 | b06 sheep lists it | | forbidden-nodes.test.ts:44 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:49 | b11, b12 | | forbidden-nodes.test.ts:50 |
| claim forbidden-nodes.test.ts:49 "boar forbidden for Abbasid" | b11 catalog `forbiddenNodes: []` | | forbidden-nodes.test.ts:50 |
| claim forbidden-nodes.test.ts:49 "nothing for English" | b12 `english.json` gains `forbiddenNodes` | | forbidden-nodes.test.ts:51 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:50 | b11 | | forbidden-nodes.test.ts:50 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:51 | b12 | | forbidden-nodes.test.ts:51 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:54 | b13, b14 | | forbidden-nodes.test.ts:56 |
| claim forbidden-nodes.test.ts:54 "catalog nodes come from the filtered options" | b13 catalog `nodes: NODE_REFS` | | forbidden-nodes.test.ts:56 |
| claim forbidden-nodes.test.ts:54 "catalog finiteNodes come from the filtered options" | b14 catalog `finiteNodes: FINITE_NODE_REFS` | | forbidden-nodes.test.ts:57 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:56 | b13 | | forbidden-nodes.test.ts:56 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:57 | b14 | | forbidden-nodes.test.ts:57 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:59 | b15 `step-options.ts` `nodes` unfiltered | | forbidden-nodes.test.ts:59 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:60 | b16 `step-options.ts` `finiteNodes` unfiltered | | forbidden-nodes.test.ts:60 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:61 | b17 `nodes` drops boar for every civ | rejected alternative: hard-coded boar | forbidden-nodes.test.ts:61 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:64 | b25, b19, b20 | | forbidden-nodes.test.ts:66 |
| claim forbidden-nodes.test.ts:64 "any civ" (a rules file naming deer and gold) | b25 catalog keeps the first id only | | forbidden-nodes.test.ts:66 |
| claim forbidden-nodes.test.ts:64 "the forbidden nodes its rules file names" (numbered deposits too) | b19 filter by whole ref | | forbidden-nodes.test.ts:67 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:66 | b25 | | forbidden-nodes.test.ts:66 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:67 | b19 `step-options.ts` `nodes` filters by whole ref | | forbidden-nodes.test.ts:67 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:68 | b20 `nodes` filters only numbered refs | | forbidden-nodes.test.ts:68 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:73 | b26, b27 | | forbidden-nodes.test.ts:76 |
| claim forbidden-nodes.test.ts:73 "an id that is not a gather node is rejected" | b26 `data-schema.ts` accepts any string | | forbidden-nodes.test.ts:76 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:75 | b27 `data-schema.ts` accepts only deer | | forbidden-nodes.test.ts:75 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:76 | b26 | | forbidden-nodes.test.ts:76 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:79 | b12, b28 | | forbidden-nodes.test.ts:80 |
| claim forbidden-nodes.test.ts:79 "a file without the field loads" | b28 `data-schema.ts` requires the field | | forbidden-nodes.test.ts:81 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:80 | b12 `english.json` gains `forbiddenNodes` | | forbidden-nodes.test.ts:80 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:81 | b28 | | forbidden-nodes.test.ts:81 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:108 | b29 and b30 to b38, b39 to b42 | | forbidden-nodes.test.ts:110 |
| claim forbidden-nodes.test.ts:108 "one unavailable-node issue" (9 rows: produce `rally`, rally `to`, build `from`, build `then`, move `from`, move `to`, `start.rally`, `start.villagers`, trigger `node`) | b30 to b38, one position each unchecked; each row fails on its own break | | forbidden-nodes.test.ts:110 (row i fails under b(29+i)) |
| claim forbidden-nodes.test.ts:108 "names the Abbasid civ and boar" | b41 message lacks the civ name | | forbidden-nodes.test.ts:114 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:110 | b29 no forbidden check | | forbidden-nodes.test.ts:110 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:112 | b39 `start.villagers` reports twice | | forbidden-nodes.test.ts:112 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:113 | b40 issue code `invalid` | | forbidden-nodes.test.ts:113 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:114 | b41 message lacks the civ name | | forbidden-nodes.test.ts:114 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:115 | b42 issue lacks `field` | | forbidden-nodes.test.ts:115 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:118 | b43 boar forbidden for every civ | rejected alternative: civ-independent boar rule | forbidden-nodes.test.ts:119 (all 9 rows fail) |
| lib/aoe4-build-order/forbidden-nodes.test.ts:119 | b43 | rejected alternative: civ-independent boar rule | forbidden-nodes.test.ts:119 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:122 | b44 | | forbidden-nodes.test.ts:123 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:123 | b44 count 0 checked | rejected alternative: check every `start.villagers` key | forbidden-nodes.test.ts:123 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:126 | b45 | | forbidden-nodes.test.ts:128 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:128 | b45 `nodeAmounts` checked | rejected alternative: check `inputs.nodeAmounts` | forbidden-nodes.test.ts:128 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:131 | b46 | | forbidden-nodes.test.ts:136 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:132 | b47 flips the invalid code, and b46 | rejected alternative (b46): check forbidden before validity | forbidden-nodes.test.ts:136 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:133 | b46 forbidden checked before ref validity | rejected alternative: forbidden first | forbidden-nodes.test.ts:136 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:136 | b46 | rejected alternative: forbidden first | forbidden-nodes.test.ts:136 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:139 | b47, b48, b49, b50 | | forbidden-nodes.test.ts:143 |
| claim forbidden-nodes.test.ts:139 "a near miss gives unknown-id" | b47 unknown-id code flipped | | forbidden-nodes.test.ts:143 |
| claim forbidden-nodes.test.ts:139 "no forbidden node on Abbasid" (rally row) | b48 suggestion choices use `NODE_REFS` | rejected alternative: unfiltered choices | forbidden-nodes.test.ts:144 |
| claim forbidden-nodes.test.ts:139 "no forbidden node on Abbasid" (trigger.node row) | b49 suggestion choices use `FINITE_NODE_REFS` | rejected alternative: unfiltered choices | forbidden-nodes.test.ts:144 |
| claim forbidden-nodes.test.ts:139 "boar is suggested on English" | b50 suggestion never boar | rejected alternative: boar dropped for every civ | forbidden-nodes.test.ts:145 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:143 | b47 | | forbidden-nodes.test.ts:143 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:144 | b48 (rally row), b49 (trigger.node row) | rejected alternative: unfiltered choices | forbidden-nodes.test.ts:144 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:145 | b50 suggestion never boar | rejected alternative: boar dropped for every civ | forbidden-nodes.test.ts:145 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:152 | b29 no forbidden check | | forbidden-nodes.test.ts:154 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:154 | b51 `toOrderIssue` drops the line (b29 for the issue itself) | | forbidden-nodes.test.ts:154 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:157 | b43 boar forbidden for every civ | rejected alternative: civ-independent boar rule | forbidden-nodes.test.ts:158 |
| lib/aoe4-build-order/forbidden-nodes.test.ts:158 | b43 | rejected alternative: civ-independent boar rule | forbidden-nodes.test.ts:158 |

Row-level notes on the table: the `forbidden-nodes.test.ts` rows at lines 135 to 137 are `it.each` rows `boar#2` (136) and `boar#x` (137): b46 fails both on line 140. Row 136 also fails under b47. The nine-position test (112) fails on line 114 under each of b30 to b38, one position per break, so no position is left unchecked.

## Invariant check

No production code changed; A1, A2, A3 upheld as in report 5.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None this pass.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 3a69816a7617628734c2b985064f22dc910b3fb7
