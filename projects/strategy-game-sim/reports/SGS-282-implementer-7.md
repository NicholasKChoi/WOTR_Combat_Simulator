# SGS-282 implementer report (rework 1)

- Ticket: SGS-282, "Add the Abbasid Eco Wing 2TC and 3-4 TC guides"
- Branch: `sgs-282-abbasid-guides`, one new commit on `b5a9679`, not pushed
- Tip: `a93f50c809f1239c868a9093c37f55b6d52d3296` (authored and committed as NicholasKChoi)
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-282-abbasid-guides`
- Own-commit check: not applicable, the checkout held no `origin/sgs-282-abbasid-guides` ref.

## Required fixes (all three done, ticked in the ticket)

1. `abbasid-3-4-tc.json:102` second farm step `repeat` 22 to 19, and the 11:40 farm entry in `choices` replaced with the review's text verbatim.
2. `guides.test.ts` farm comment line and farm clause of `closesThreeFourTc` deleted; `pause` and `military-wing` remain. The unstarted assertion (now line 108) fails at `repeat` 22 with step 89 copies 20, 21, 22.
3. The 3:30 entry inserted in `choices` after the "1:40: ..." entry, verbatim.

## Files touched

- `data/aoe4-build-order/guides/abbasid-3-4-tc.json`: second farm `repeat`, two `choices` entries (one replaced, one added).
- `lib/aoe4-build-order/guides/guides.test.ts`: exemption narrowed to the closing line.

## Guide line to transcription (criterion 4)

The map in `reports/SGS-282-implementer-5.md` holds, with these changes for the 3-4 TC page. `choices` now has one more entry, at position 4, so that map's "choice N" for N of 4 or more is now N+1.

- 3:30 "1 wood villager builds a lumber camp, then a house": steps 13, 14 and choice 4 (new).
- 7:15 "farms by the mill when sheep run out": steps 24, 89; choices 9 and 13; omit 3.

Step numbers are unchanged.

## Tests

- `lib/aoe4-build-order/guides`: 130 passed, 0 failed.
- `npm test`: 5125 passed, 2 skipped (the live Blob store skip `REPO.md` Tooling gaps accepts); 153 files passed, 1 skipped.
- Invariants encoded: each guide is listed with the page's role, patch, addresses, house setting and checkpoints; every checkpoint is reached; every step except the closing line's pauses and Military Wing starts; the 3-4 TC build has a Military Wing step.
- No acceptance spec added or edited.

## Pre-existing tests edited

None. The edited lines are in test code this ticket adds.

## Doc claims

- Choice: "11:40: the villagers after 78 still go to food, so a second farm step has 19, which with the first 37 gives every villager on sheep a farm once there are 100 villagers". Scratch probe of `compareGuide` on the guide: 56 farm copies (steps 24 and 89), 56 started, last at 959 s; gatherers at the run end are food 57 (one on berries), wood 22.
- Choice: "3:30: one wood villager builds the lumber camp and then the house, but no trigger waits for a building to finish, so both steps come at 16 villagers and each takes its own wood villager". Steps 13 and 14 (`abbasid-3-4-tc.json`) both trigger at 16 villagers from wood, and both start at 211.8 s in the probe; the trigger kinds are `time`, `villagers`, `depleted`, `bank` (review 6, finding 2).
- No new or changed comment; one comment line deleted.

## Pinned outputs

None.

## Mutation checks

`at a93f50c809f1239c868a9093c37f55b6d52d3296 859f79c865576192`

ECO = `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json`, TC = `data/aoe4-build-order/guides/abbasid-3-4-tc.json`.

| item | claim | break | failing line |
|---|---|---|---|
| lib/aoe4-build-order/guides/guides.test.ts:50 | | ECO:29, checkpoint `at` 130 to 131 | lib/aoe4-build-order/guides/guides.test.ts:100 |
| lib/aoe4-build-order/guides/guides.test.ts:69 | | TC:125, villagers-78 `at` 700 to 701 | lib/aoe4-build-order/guides/guides.test.ts:100 |
| lib/aoe4-build-order/guides/guides.test.ts:94 | | ECO:8, role to `holdout` | lib/aoe4-build-order/guides/guides.test.ts:97 |
| claim lib/aoe4-build-order/guides/guides.test.ts:94 | is listed | `guides.ts:8`, drop `abbasid34tc` from the list | lib/aoe4-build-order/guides/guides.test.ts:95 |
| claim lib/aoe4-build-order/guides/guides.test.ts:94 | role | ECO:8, role to `holdout` | lib/aoe4-build-order/guides/guides.test.ts:97 |
| claim lib/aoe4-build-order/guides/guides.test.ts:94 | patch | TC:5, `17.0` to `Season 13` | lib/aoe4-build-order/guides/guides.test.ts:97 |
| claim lib/aoe4-build-order/guides/guides.test.ts:94 | addresses (url) | ECO:4 and ECO:12, another url | lib/aoe4-build-order/guides/guides.test.ts:97 |
| claim lib/aoe4-build-order/guides/guides.test.ts:94 | addresses (no apiUrl) | TC:5, add a well-formed `apiUrl` | lib/aoe4-build-order/guides/guides.test.ts:97 |
| claim lib/aoe4-build-order/guides/guides.test.ts:94 | house setting | TC:110, `autoHouses` true; separately ECO:28, add `autoHouses: false` | lib/aoe4-build-order/guides/guides.test.ts:98 |
| claim lib/aoe4-build-order/guides/guides.test.ts:94 | checkpoints | TC:116, event `started` to `completed` | lib/aoe4-build-order/guides/guides.test.ts:100 |
| lib/aoe4-build-order/guides/guides.test.ts:95 | | `guides.ts:8`, drop `abbasid34tc` from the list | lib/aoe4-build-order/guides/guides.test.ts:95 |
| lib/aoe4-build-order/guides/guides.test.ts:97 | | ECO:8, role to `holdout` | lib/aoe4-build-order/guides/guides.test.ts:97 |
| lib/aoe4-build-order/guides/guides.test.ts:98 | | TC:110, `autoHouses` true | lib/aoe4-build-order/guides/guides.test.ts:98 |
| lib/aoe4-build-order/guides/guides.test.ts:100 | | TC:116, event `started` to `completed` | lib/aoe4-build-order/guides/guides.test.ts:100 |
| lib/aoe4-build-order/guides/guides.test.ts:103 | | ECO:25, delete the Town Center step | lib/aoe4-build-order/guides/guides.test.ts:106 |
| claim lib/aoe4-build-order/guides/guides.test.ts:103 | reaches every checkpoint | ECO:25, delete the Town Center step | lib/aoe4-build-order/guides/guides.test.ts:106 |
| claim lib/aoe4-build-order/guides/guides.test.ts:103 | starts every step it has to (waiting) | TC:37, first farm step `repeat` 37 to 60; separately TC:102, second farm step `repeat` 19 to 22 (unstarted: step 89 copies 20, 21, 22) | lib/aoe4-build-order/guides/guides.test.ts:108 |
| claim lib/aoe4-build-order/guides/guides.test.ts:103 | starts every step it has to (skipped, not only waiting) | ECO:23, add a 50-builder step with `skipAfterSeconds: 1` after it (probe: status `skipped`) | lib/aoe4-build-order/guides/guides.test.ts:108 |
| lib/aoe4-build-order/guides/guides.test.ts:106 | | ECO:25, delete the Town Center step | lib/aoe4-build-order/guides/guides.test.ts:106 |
| lib/aoe4-build-order/guides/guides.test.ts:108 | | TC:102, second farm step `repeat` 19 to 22 | lib/aoe4-build-order/guides/guides.test.ts:108 |
| lib/aoe4-build-order/guides/guides.test.ts:113 | | TC:107, delete the Military Wing step | lib/aoe4-build-order/guides/guides.test.ts:115 |
| claim lib/aoe4-build-order/guides/guides.test.ts:113 | has a step for the Military Wing | TC:107, delete the step (the build a move to `notExpressed` would leave) | lib/aoe4-build-order/guides/guides.test.ts:115 |
| lib/aoe4-build-order/guides/guides.test.ts:115 | | TC:107, delete the Military Wing step | lib/aoe4-build-order/guides/guides.test.ts:115 |

The breaks ran in the `mutate-SGS-282` scratch at the tip, provisioned with `bash <state dir>/bin/link-node-modules.sh .`. Each was reset with `git checkout` and `git diff --exit-code` before the next, and the scratch is removed. `tree-record.py` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before and after; the two match.

## Codegen, build, lint

- Codegen: none configured.
- Build: `link-node-modules.sh` then `npx next build`: completed.
- Lint: `npx tsc --noEmit && npm run lint:dup` passed, 0 clones.

## Invariant check

- A1: no game number is added.
- A2, A3: engine and comparison unchanged.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds

- `abbasid-3-4-tc.json`: three farm copies that could never start; covered by the unstarted assertion (`guides.test.ts:108`).

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: a93f50c809f1239c868a9093c37f55b6d52d3296
