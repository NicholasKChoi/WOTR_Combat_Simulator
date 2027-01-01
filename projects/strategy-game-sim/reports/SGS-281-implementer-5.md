# SGS-281 implementer report (rework 1)

- Ticket: SGS-281, branch `sgs-281-english-2tc-and-council-hall-guides`, base `origin/main`
- Tip: `4d9c56a5e7ab4f3a16a130ea5d7a1ad9fc67b289` (one new commit on b2c55e2; author and committer NicholasKChoi; not pushed)
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-281-english-2tc-and-council-hall-guides`

## Rework done

The one Required fix is applied with its exact text, and its box is ticked.

- `data/aoe4-build-order/guides/english-2tc.json`: new move of 2 from deer to sheep before the White Tower step; deer farm step `repeat` 8 to 6; the two `choices` lines replaced as given.
- `lib/aoe4-build-order/guides/guides.test.ts`: new test `starts the White Tower with at most 44 villagers`. It also asserts that the step started, because a null `startedAt` would sample the start of the run and pass. The starting count comes from `buildOrderCatalog(data).startVillagerTotal` (6) instead of a literal.

## Check of every other build and move step, both guides

Method: a temporary probe in the `mutate-SGS-281` scratch (removed, never committed). It printed each build and move step's armed time, start time and wait details, and every instant at which a step's trigger held while its resource had fewer villagers than the step asks for. The engine checks villagers before resources (`simulate.ts` `build`), so a resource wait cannot mask a villager shortage.

**Result: I found no other step that waits for villagers to be produced or for a count the guide does not supply.** No move step waited at all. The villager waits that remain:

| guide, step | wait | why |
|---|---|---|
| english-2tc step 3, mining camp from gold | 25 s | the guide's own sequence: the builder is still building the step 1 house and then walks to gold |
| english-2tc step 7, mining camp from stone | 3.9 s | walk: the rallied villager has not arrived |
| english-2tc step 10, lumber camp from wood | 5 s | walk, as above |
| english-2tc step 34, White Tower from sheep | 5 s (553.4 s to 558.4 s; 19 needed, 16 available) | walk: the 2 moved deer villagers and the newest villager have not arrived |
| english-1tc-council-hall step 4, mining camp from gold | 5 s | walk |

The White Tower therefore still starts 5 s after it is armed. This is travel time from the prescribed move, not a wait for new villagers; the step starts with 43 villagers (the review's figure; the new test bounds it at 44).

Steps with no trigger (council hall steps 6, 10, 16) show a short resource only at time 0, while earlier steps are still ahead of them in the list. None records a villager wait when its turn comes. Their later waits are on resources.

Simulated checkpoints at this tip: White Tower 558 s (575), Castle 595 s (620), villagers at 9:35 45 (43), at 10:20 49 (47), at 11:00 53 (50, `outside`, as before). Council Hall is unchanged.

## Line map changes (English 2 TC, 1-based steps)

The rest of the map in `SGS-281-implementer-3.md` holds; the Council Hall map is unchanged.

| page line | step, `choices` (C) |
|---|---|
| 9:35 19 food villagers build the White Tower | steps 33 (move), 34; C 8 |
| 10:20 builders to wood | step 34 `then` |
| 10:30 Textiles, Double Broadax | steps 36, 37 |
| 10:45 Wheelbarrow | step 38; mill step 35, C 9 |
| 11:00 48-50 to farm fields | steps 39-41; C 12 |
| 7:40 farms around the TCs when deer runs out | step 42 (6 copies); C 10 |

## Tests

- `npx vitest run lib/aoe4-build-order/guides`: 173 passed (run on the fix before the final test cleanup; `npm test` below covers the committed files).
- `npm test`: 5168 passed, 2 skipped (`blob-build-store.live`, which needs `BLOB_LIVE=1` and a real store).
- Invariant added: in `english-2tc` the White Tower starts, with at most 44 villagers.
- No acceptance spec added or edited. No pre-existing test edited. No pinned outputs. Not a Bug ticket.

## Doc claims

The two replaced `choices` strings in `english-2tc.json`:

- "9:35: a build step takes its builders from one resource and only 17 of the 25 food villagers are on sheep, so 2 deer villagers move to sheep first and all 19 White Tower builders come from sheep": `simulate.ts` `build` reads `step.from` only; steps 33 and 34 of the file. The 17 is the review's trace (the probe shows 16 arrived at 553.4 s, with the newest still walking).
- "7:40: when the deer runs out, each of the 6 villagers still on deer builds a farm and works it; the page gives no farm count": step 42 has `repeat: 6`, and the probe shows all 6 copies starting at 873.5 s.

## Mutation checks

`at 4d9c56a5e7ab4f3a16a130ea5d7a1ad9fc67b289 f68ec6dedb9bb209`

| item | break | failed at |
|---|---|---|
| lib/aoe4-build-order/guides/guides.test.ts:50 | `english-2tc.json:58`: delete `inputs.autoHouses: false` | `lib/aoe4-build-order/guides/guides.test.ts:138` |
| lib/aoe4-build-order/guides/guides.test.ts:75 | `english-1tc-council-hall.json:48`: villagers count 28 to 27 | `lib/aoe4-build-order/guides/guides.test.ts:140` |
| lib/aoe4-build-order/guides/guides.test.ts:153 | `compare.ts:103`: villagers leave out the starting villagers (47) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| lib/aoe4-build-order/guides/guides.test.ts:157 | `compare.ts:103`: same break (47) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| claim lib/aoe4-build-order/guides/guides.test.ts:153 | "at least its 50 villagers": `compare.ts:103` drops the starting villagers (47) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| claim lib/aoe4-build-order/guides/guides.test.ts:153 | "at 11:00": `compare.ts:89` samples 60 s before the checkpoint (48) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| claim lib/aoe4-build-order/guides/guides.test.ts:153 | "no missing house blocks them": `english-2tc.json:45` delete the house at 42 villagers (49) | `lib/aoe4-build-order/guides/guides.test.ts:157` |
| lib/aoe4-build-order/guides/guides.test.ts:160 | `english-2tc.json:46`: delete the deer to sheep move (45) | `lib/aoe4-build-order/guides/guides.test.ts:169` |
| lib/aoe4-build-order/guides/guides.test.ts:166 | `english-2tc.json:47`: White Tower `builders` 19 to 99, so it never starts (null) | `lib/aoe4-build-order/guides/guides.test.ts:166` |
| lib/aoe4-build-order/guides/guides.test.ts:169 | `english-2tc.json:46`: delete the deer to sheep move (45) | `lib/aoe4-build-order/guides/guides.test.ts:169` |
| claim lib/aoe4-build-order/guides/guides.test.ts:160 | "starts the White Tower": `english-2tc.json:47` `builders` 99 | `lib/aoe4-build-order/guides/guides.test.ts:166` |
| claim lib/aoe4-build-order/guides/guides.test.ts:160 | "with at most 44 villagers": `english-2tc.json:46` delete the move (45) | `lib/aoe4-build-order/guides/guides.test.ts:169` |

Extra breaks of the two rows' run test: deleting the `english-2tc` mill (`english-2tc.json:48`) and the Council Hall mill (`english-1tc-council-hall.json:24`) each failed `guides.test.ts:148` with unstarted step copies.

The checks ran in the `mutate-SGS-281` scratch, provisioned with `bin/link-node-modules.sh` (no codegen); each break was reset and `git diff --exit-code` passed. `tree-record.py` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before and after; they match. The scratch is removed.

## Codegen, build, lint

- Codegen: none set.
- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx next build`: compiled.
- `REPO.md` `commands.build` and `acceptanceSetup` name `bin/link-node-modules.sh` under `/home/choin/git/...`, which is not on this machine; the same script is at `/home/user/WOTR_Combat_Simulator/.claude/code-factory/bin/`.

## Invariant check

- A1: upheld. No number enters simulation code.
- A2, A3: upheld. Engine and comparison are unchanged in the commit.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

`english-2tc.json`, White Tower step waited for villagers 44 and 45; test `starts the White Tower with at most 44 villagers`.

## Out-of-scope findings

Already reported, still open: the Abbey of Kings description in `data/aoe4-build-order/aoe4world/english.json` promises a free King, and `simulate.ts` `completeConstruction` spawns none.

## Verdict
verdict: needs_review
tip: 4d9c56a5e7ab4f3a16a130ea5d7a1ad9fc67b289
