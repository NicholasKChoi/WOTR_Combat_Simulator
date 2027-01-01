# SGS-281 implementer report

- Ticket: SGS-281, branch `sgs-281-english-2tc-and-council-hall-guides`, base `origin/main` c3ac2b1
- Tip: `b2c55e24582c490601aa36a7e2dfc79822f72145` (author and committer NicholasKChoi; not pushed)
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-281-english-2tc-and-council-hall-guides`

## Files

- `data/aoe4-build-order/guides/english-2tc.json` (new): calibration guide, 41 steps, 17 checkpoints.
- `data/aoe4-build-order/guides/english-1tc-council-hall.json` (new): holdout guide, 25 steps, 7 checkpoints.
- `lib/aoe4-build-order/guides/guides.ts`: two imports and two list entries.
- `lib/aoe4-build-order/guides/guides.test.ts`: two rows in the per-guide table, one 11:00 villager test.

Both pages were read live on 2027-01-01.

## Simulated results (today's numbers)

- English 2 TC: no problems, every checkpoint reached. Abbey 2:21 (2:15), Feudal 4:49 (4:45), 2nd TC 5:53 (6:00), White Tower 9:38 (9:35), Castle 10:15 (10:20). One enforced checkpoint is `outside`: villagers at 11:00, 53 against 50.
- Council Hall: no problems, every checkpoint reached and within default. Hall started 2:20 (2:30), Feudal 4:19 (4:29), villagers 13/18/24/26 against 13/19/25/28.
- No `tolerance` exception is set.
- A probe at 3600 s found no unstarted step copy in `english-1tc`, `english-2tc` or `english-1tc-council-hall`.

## Line map: English 2 TC (step numbers are 1-based)

| page line | step, `notExpressed` (NE) or `choices` (C) |
|---|---|
| 0:00 all 6 to sheep, rally food | `start.rally` sheep |
| 0:00 scout brings sheep home | NE 1 |
| 0:20 villager 7 house, then mining camp at gold | steps 1, 3; C 3 |
| 0:40 villager 8 to gold | step 2 |
| 1:00 builder mines gold, villager 9 to sheep | step 3 `then`, step 4 |
| 2:00 10-12 to sheep | step 4 |
| 2:15 two gold villagers build the Abbey | step 6 |
| 2:20 villager 13 camp at stone | steps 5, 7; C 2 |
| 2:35 builder and 3 sheep villagers mine stone | step 7 `then`, step 8; C 4 |
| 2:40 villager 14 lumber camp | steps 9, 10; C 2 |
| 3:00 15 and 3 sheep villagers to wood, rally wood | steps 9, 11; C 2 |
| 3:20 builder chops, 16 to wood | step 10 `then`, step 9 |
| 3:40 villager 17 house | step 12 |
| 4:00 builder chops, 18 to wood | step 12 `then`, step 9 |
| 4:20 19 to wood; bank 300 stone | step 9; bank is the `banked-stone` checkpoint, C 1 |
| 4:45 Abbey builders and 20 to wood | step 6 `then`, step 9 |
| 4:45 send the King to harass | NE 2 |
| 4:50 4 stone villagers to wood | step 13 |
| 4:55 8 wood villagers build the 2nd TC on deer | step 16 |
| 5:20, 5:40 21, 22 to food | steps 14, 15; C 5, C 6 |
| 6:00 builders hunt deer, 23-24 to food | step 16 `then`, steps 14, 15; C 6 |
| 6:10 3 wood villagers to gold; both TCs make villagers | step 17; default villager production |
| 6:30, 7:00 25-29 to gold | steps 18, 19 |
| 7:15 barracks | step 20; spearmen NE 3 |
| 7:40 30-33 to food | steps 21, 22 |
| 7:40 farms around the TCs when deer runs out | step 41; NE 4, C 10 |
| 7:50 barracks builder chops | step 20 `then` |
| 8:00 34-35 to gold | steps 23, 24 |
| 8:30 36-38 to food; keep a house ahead | steps 25, 26; houses steps 27, 32; C 7 |
| 9:00 39-41 to wood | steps 28, 29 |
| 9:20 42-43 to food | steps 30, 31 |
| 9:35 19 food villagers build the White Tower | step 33; C 8 |
| 10:00, 10:20 44-47 to food | steps 30, 31 |
| 10:20 builders to wood | step 33 `then` |
| 10:30 Textiles, Double Broadax | steps 35, 36 |
| 10:45 Wheelbarrow | step 37; mill step 34, C 9 |
| 11:00 48-50 to farm fields | steps 38-40; C 12 |
| 11:00 men-at-arms, crossbows, longbows | NE 5 |

C 11 records what the page does not cover: sheep run out at 10:48 in the run (before the deer at 13:15) and those villagers stand idle. I added no step for it, because the page says nothing and no checkpoint reads food gatherers after 8:00. Review may want it handled as a forced change.

## Line map: Council Hall

| page row | step, NE or C |
|---|---|
| start: 4 starting villagers to sheep | `start.rally` sheep |
| start: 2 starting villagers build farms | steps 1, 2 |
| start: rally 1 to sheep, 3 to gold | step 3; C 2 |
| start: build mine and house | steps 4, 6; C 3 |
| start: next wood | step 5 |
| 2:30 age up with 3 from food | steps 7, 8; C 4 |
| 3:30 build lumber camp and mill | steps 9, 10, 11; C 5 |
| 3:30 add farms when possible | steps 12, 19, 23, 25; C 6 |
| 3:30 upgrades: wheelbarrow, broadaxe | steps 13, 14; C 7 |
| 3:30 upgrades: fertilization | NE 1 |
| 4:29 age up complete, 2 longbows | steps 15, 17, 18; C 8, C 9 |
| 4:29 push | NE 2 |
| 4:29 add barracks | step 16 |
| 6:30 longbows and spearmen 24/7 | steps 20, 21, 22, 24; C 8, C 10 |
| 7:30 10 longbows, 4 spearmen attack | NE 3 |
| Notes: upgrades when possible | same as the 3:30 upgrades |

The order of steps 5 and 6 (wood rally before the house) is forced: with the mine first and an auto-house already paid, the house waits for wood that only wood villagers bring, and every later step waits behind it. The same applies to step 9 (wood rally before lumber camp and mill).

## Tests

- `npx vitest run lib/aoe4-build-order/guides`: 172 passed.
- `npm test`: 5167 passed, 2 skipped (the two `blob-build-store.live` tests, which need `BLOB_LIVE=1` and a real store).
- Invariants encoded: each guide carries exactly its stated checkpoints, role, patch, url and house setting; every checkpoint is reached and every step copy starts; `english-2tc` has at least 50 villagers at 11:00.
- No acceptance spec added or edited.
- Pre-existing tests edited: none. `describe.each` gained two rows; its assertions are unchanged.
- Pinned outputs: none. The pinned values are the guides' own.
- Bug ticket: no.
- A later number correction that moves the deer run-out past 16:00 would leave the eight step 41 copies unstarted and fail `guides.test.ts` for `english-2tc`.

## Doc claims

No doc or code comment added or changed. The data README's "Guides" section names no stored guide. The `notExpressed` and `choices` strings are in the two JSON files, with the run times behind them given above.

## Mutation checks

`at b2c55e24582c490601aa36a7e2dfc79822f72145 b86c74d69da9c477`

| item | break | failed at |
|---|---|---|
| lib/aoe4-build-order/guides/guides.test.ts:50 | `english-2tc.json:57`: delete `inputs.autoHouses: false` | `lib/aoe4-build-order/guides/guides.test.ts:138` |
| lib/aoe4-build-order/guides/guides.test.ts:75 | `english-1tc-council-hall.json:48`: villagers count 28 to 27 | `lib/aoe4-build-order/guides/guides.test.ts:140` |
| lib/aoe4-build-order/guides/guides.test.ts:153 | `compare.ts:103`: villagers leave out the starting villagers (47) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| lib/aoe4-build-order/guides/guides.test.ts:157 | `compare.ts:103`: same break (47) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| claim lib/aoe4-build-order/guides/guides.test.ts:153 | "at least its 50 villagers": `compare.ts:103` drops the starting villagers (47) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| claim lib/aoe4-build-order/guides/guides.test.ts:153 | "at 11:00": `compare.ts:89` samples 60 s before the checkpoint (48) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| claim lib/aoe4-build-order/guides/guides.test.ts:153 | "no missing house blocks them": `english-2tc.json:45` delete the house at 42 villagers (49) | `lib/aoe4-build-order/guides/guides.test.ts:157` |

Extra breaks of the two rows' run test: deleting the `english-2tc` mill (`english-2tc.json:47`) and the Council Hall mill (`english-1tc-council-hall.json:24`) each failed `guides.test.ts:148` with the unstarted step copies.

The checks ran in the `mutate-SGS-281` scratch, provisioned with `bin/link-node-modules.sh` (no codegen); each break was reset and `git diff --exit-code` passed. `tree-record.py` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before and after; they match. The scratch is removed.

## Codegen, build, lint

- Codegen: none set.
- `npx next build`: compiled.
- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `REPO.md` `commands.build` and `acceptanceSetup` call `bin/link-node-modules.sh` under `/home/choin/git/...`, which does not exist on this machine. I ran the same script from `/home/user/WOTR_Combat_Simulator/.claude/code-factory/bin/`.

## Invariant check

- A1: upheld. No number enters simulation code; the JSON holds guide statements and build steps.
- A2, A3: upheld. Engine and comparison are untouched.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None found after the transcription drafts (drafts had a house and two researches that could not start; the committed files do not).

## Out-of-scope findings

- The Abbey of Kings description in `data/aoe4-build-order/aoe4world/english.json` says it queues a free King on completion, but `lib/aoe4-build-order/simulate.ts` `completeConstruction` spawns none: the `english-2tc` run has `spawnedPopulation` 54 at 11:00, which is 53 villagers and the scout. A King takes one population.

## Verdict
verdict: needs_review
tip: b2c55e24582c490601aa36a7e2dfc79822f72145
