# SGS-282 implementer report

- Ticket: SGS-282, "Add the Abbasid Eco Wing 2TC and 3-4 TC guides"
- Branch: `sgs-282-abbasid-guides` (new, from `origin/main` 8c3cc32), one commit, not pushed
- Tip: `b5a967959e6da4447afade72b12ccce3fd4f78c0` (authored and committed as NicholasKChoi)
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-282-abbasid-guides`
- Own-commit check: not applicable, the checkout did not exist before the call.

## For review: one judgement call on criterion 3

The 3-4 TC build has a second farm step (step 89, reaction on sheep depletion, `repeat` 22) that the test exempts from "every step starts". The 7:15 line says farms when sheep run out, and the food rally stays in force for the villagers after 78, who exist only because of the closing line ("up to 100"). Step 24 has 37 farms (the 38 food of the 11:40 line less the berry villager) and all start. Step 89 has one farm for each villager from 78 to 100; 19 copies start and 3 stay waiting. I read step 89 as only carrying out the closing line, which criterion 3 lets end the run unstarted. If review reads it otherwise, the alternative is to drop step 89, which leaves the food villagers after the 37th idle on dry sheep. That contradicts the guide's farm line, so I did not choose it.

## Files touched

- `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json`: new guide, calibration, 11 steps, 6 checkpoints.
- `data/aoe4-build-order/guides/abbasid-3-4-tc.json`: new guide, holdout, 94 steps, 14 checkpoints, `autoHouses: false`.
- `lib/aoe4-build-order/guides/guides.ts`: two imports and two list entries.
- `lib/aoe4-build-order/guides/guides.test.ts`: a two-row table for the guides and one Military Wing test.

Both pages were read live on 2027-01-01 (the aoe4guides API and the macromindgg page).

## Guide line to transcription (criterion 4)

Step numbers are 1-based positions in `build.steps`. "choice N" and "omit N" are the Nth `choices` and `notExpressed` entries of that file.

### Eco Wing 2TC (API `steps`)

| page line | transcription |
|---|---|
| 0:00 "5 villagers to berries (build a House of Wisdom + house)" | `start` berry 5; step 2 (house); choice 2 |
| 0:00 "1 villager builds House of Wisdom and goes to sheep" | `start` sheep 1; step 1; choice 2 |
| 0:20 no text, food 6 gold 2 | `start.rally` gold; choice 3 |
| 1:00 "rally to sheep until Economic Wing" | step 3 |
| 2:10 Economic Wing | step 4 |
| 2:12 "rally stone until 6 villagers" (wood 5) | step 5 (move 5 to wood, choice 4), step 6 |
| 3:56 "Queue Fertile Crescent & Fresh Foodstuffs" | steps 8, 9; step 7 is the mill the page does not list (choice 5) |
| (no time) "rally wood" | step 10 |
| 4:35 "Build 2nd Town Center", 6 builders | step 11; choice 6 |

`notExpressed` is empty. Choice 1 covers the triggers. The page lists no mining camp or lumber camp, so none is built.

### 3-4 TC (page "Step by step")

| page line | transcription |
|---|---|
| 0:00 5 to sheep; 1 builds a mill at the berries | `start.rally` sheep; step 1; choice 2 |
| 0:00 scout brings sheep home | omit 1 |
| 0:40 7-8 to sheep; 1 sheep villager builds a gold mining camp | `start.rally`; step 2 |
| 1:20 9-10 to gold | step 4 |
| 1:40 villager 11 builds a house, then the House of Wisdom, then chops | steps 3 (house, choice 3), 5, 7 |
| 2:20 12 to food, 13 to wood; Economic Wing | steps 6, 8, 9 |
| 2:25 4 sheep villagers to wood | step 10 |
| 3:00 2 new villagers build a stone mining camp | steps 11, 12 |
| 3:20 villager 16 to stone; 3:40 villager 17 to stone | step 11's rally still holds |
| 3:30 1 wood villager builds a lumber camp, then a house | steps 13, 14 |
| 4:00 Feudal; 18 to food; Fresh Foodstuffs | steps 9 (Feudal), 15, 16 |
| 4:20 19 to stone; Fertile Crescent | steps 17, 18 |
| 4:25 the 3 gold villagers to stone | step 19 |
| 4:40 villager 20 to food | steps 20, 21; choice 4 |
| 5:00 8 stone + 2 wood build the 2nd TC by sheep or deer | steps 22, 23; choice 5; omit 2 |
| 5:30 6 builders to stone, 4 to wood; both TCs make villagers, new ones to food | step 25; choice 6; default villager order with the rallies of steps 20, 21 |
| 6:30 23-25: 2 food, 1 wood | steps 20, 21, then 26, 27 |
| 6:30 "A house every 10 pop" | steps 33, 44, 58, 80, 85, 88, 90, 91; choice 7 |
| 6:45 26 to food; 6 stone + 4 wood build the 3rd TC | steps 28-31; choice 5 |
| 7:15 6 builders to stone, 4 to wood; 27-29 to food | step 32; choice 6; rallies 28, 29 still hold |
| 7:15 farms by the mill when sheep run out | steps 24, 89; choices 8, 12; omit 3 |
| 7:40 30-33: 2 food, 2 gold | steps 34, 35 |
| 8:00 34-37: 2 food, 2 wood | steps 36-39 |
| 8:05 safe: 6 stone + 4 wood build the 4th TC | steps 40, 41; choice 5 |
| 8:05 attacked: skip it, spearman + archer | omit 4 |
| 8:40 6 builders to gold, 4 to wood; 38-44: 4 food, 1 wood, 2 stone | steps 42, 43, 45-49; choice 6 |
| 10:00 45-58 food, wood, gold in turn | steps 50-57, 59-78; choice 9 |
| 10:00 at 1200 food + 600 gold, Culture Wing | step 79; choice 10 |
| 11:40 Castle, the split at 78 villagers | steps 81-84, 86, 87; choice 11 |
| 11:40 villagers from all TCs up to 100, then the Military Wing | default villager order, steps 92, 93 (choice 13), step 89 (choice 12), step 94 |

Choice 1 covers the triggers. The page's coach note about early pressure repeats the 8:05 branch (omit 4).

## Measured at today's numbers (not pinned)

- Eco Wing: Economic Wing 130 vs 120, Feudal 236 vs 220 (outside), villagers 17 vs 17, stone 5 vs 5, 2nd TC started 275 vs 308 (outside), villagers 21 vs 19. Every step starts.
- 3-4 TC: Feudal 240 vs 240, Castle 700 vs 713, outside on 2nd TC completed (330 vs 363), villagers at 520 (44 vs 40), at 600 (58 vs 54) and at 700 (78 vs 74); the other nine are within default.
- The page's "food, wood, gold in turn" does not give its own totals (choice 9).

## Tests

- `lib/aoe4-build-order/guides`: 130 passed, 0 failed.
- `npm test`: 5125 passed, 2 skipped (the live Blob store skip `REPO.md` Tooling gaps accepts); 153 files passed, 1 skipped.
- Invariants encoded: each guide is listed with the page's role, patch, addresses, house setting and checkpoints; every checkpoint is reached; every step outside the closing line starts; the 3-4 TC build has a Military Wing step. SGS-280's loops cover file name, `build.source`, catalog check and `compareGuide` problems.
- No acceptance spec added or edited.

## Pre-existing tests edited

None. `guides.test.ts` only gains an import and new blocks.

## Doc claims

No doc changed: the guide docs do not say which guides are stored. New test comments:

- "The 3-4 TC page's closing line, villagers up to 100 and then the Military Wing, can fall after the run ends." True by the ticket's Re-spec 1; the run ends at 1000 s (`compare.ts:compareGuide`, largest `at` 700 + `MARGIN_SECONDS`).
- "The 22 farms are for the villagers after the page's last count, 78." `abbasid-3-4-tc.json` step 89; the page's last count is the 11:40 line.
- "Tolerance exceptions are not something the page says." The page has no tolerance; the assertion drops that field.

## Pinned outputs

None.

## Mutation checks

`at b5a967959e6da4447afade72b12ccce3fd4f78c0 4e36790ca649b678`

Paths in the break column: ECO = `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json`, TC = `data/aoe4-build-order/guides/abbasid-3-4-tc.json`.

| item | claim | break | failing line |
|---|---|---|---|
| lib/aoe4-build-order/guides/guides.test.ts:52 | | ECO:29, checkpoint `at` 130 to 131 | lib/aoe4-build-order/guides/guides.test.ts:102 |
| lib/aoe4-build-order/guides/guides.test.ts:71 | | TC:125, villagers-78 `at` 700 to 701 | lib/aoe4-build-order/guides/guides.test.ts:102 |
| lib/aoe4-build-order/guides/guides.test.ts:96 | | ECO:8, role to `holdout` | lib/aoe4-build-order/guides/guides.test.ts:99 |
| claim lib/aoe4-build-order/guides/guides.test.ts:96 | is listed | `guides.ts:8`, drop `abbasid34tc` from the list | lib/aoe4-build-order/guides/guides.test.ts:97 |
| claim lib/aoe4-build-order/guides/guides.test.ts:96 | role | ECO:8, role to `holdout` | lib/aoe4-build-order/guides/guides.test.ts:99 |
| claim lib/aoe4-build-order/guides/guides.test.ts:96 | patch | TC:5, `17.0` to `Season 13` | lib/aoe4-build-order/guides/guides.test.ts:99 |
| claim lib/aoe4-build-order/guides/guides.test.ts:96 | addresses (url) | ECO:4 and ECO:12, another url | lib/aoe4-build-order/guides/guides.test.ts:99 |
| claim lib/aoe4-build-order/guides/guides.test.ts:96 | addresses (no apiUrl) | TC:5, add an `apiUrl` | lib/aoe4-build-order/guides/guides.test.ts:99 |
| claim lib/aoe4-build-order/guides/guides.test.ts:96 | house setting | TC:110, `autoHouses` true; separately ECO:28, add `autoHouses: false` | lib/aoe4-build-order/guides/guides.test.ts:100 |
| claim lib/aoe4-build-order/guides/guides.test.ts:96 | checkpoints | TC:116, event `started` to `completed` | lib/aoe4-build-order/guides/guides.test.ts:102 |
| lib/aoe4-build-order/guides/guides.test.ts:97 | | `guides.ts:8`, drop `abbasid34tc` from the list | lib/aoe4-build-order/guides/guides.test.ts:97 |
| lib/aoe4-build-order/guides/guides.test.ts:99 | | ECO:8, role to `holdout` | lib/aoe4-build-order/guides/guides.test.ts:99 |
| lib/aoe4-build-order/guides/guides.test.ts:100 | | TC:110, `autoHouses` true | lib/aoe4-build-order/guides/guides.test.ts:100 |
| lib/aoe4-build-order/guides/guides.test.ts:102 | | TC:116, event `started` to `completed` | lib/aoe4-build-order/guides/guides.test.ts:102 |
| lib/aoe4-build-order/guides/guides.test.ts:105 | | ECO:25, delete the Town Center step | lib/aoe4-build-order/guides/guides.test.ts:108 |
| claim lib/aoe4-build-order/guides/guides.test.ts:105 | reaches every checkpoint | ECO:25, delete the Town Center step | lib/aoe4-build-order/guides/guides.test.ts:108 |
| claim lib/aoe4-build-order/guides/guides.test.ts:105 | starts every step it has to (waiting) | TC:37, first farm step `repeat` 37 to 60 | lib/aoe4-build-order/guides/guides.test.ts:110 |
| claim lib/aoe4-build-order/guides/guides.test.ts:105 | starts every step it has to (skipped, not only waiting) | ECO:23, add a 50-builder step with `skipAfterSeconds: 1` after it | lib/aoe4-build-order/guides/guides.test.ts:110 |
| lib/aoe4-build-order/guides/guides.test.ts:108 | | ECO:25, delete the Town Center step | lib/aoe4-build-order/guides/guides.test.ts:108 |
| lib/aoe4-build-order/guides/guides.test.ts:110 | | TC:37, first farm step `repeat` 37 to 60 | lib/aoe4-build-order/guides/guides.test.ts:110 |
| lib/aoe4-build-order/guides/guides.test.ts:115 | | TC:107, delete the Military Wing step | lib/aoe4-build-order/guides/guides.test.ts:117 |
| claim lib/aoe4-build-order/guides/guides.test.ts:115 | has a step for the Military Wing | TC:107, delete the step (the build a move to `notExpressed` would leave) | lib/aoe4-build-order/guides/guides.test.ts:117 |
| lib/aoe4-build-order/guides/guides.test.ts:117 | | TC:107, delete the Military Wing step | lib/aoe4-build-order/guides/guides.test.ts:117 |

The breaks ran in the `mutate-SGS-282` scratch at the tip, provisioned with `bash <state dir>/bin/link-node-modules.sh <scratch>`. Each was reset with `git checkout` and `git diff --exit-code`, and the scratch is removed. `tree-record.py` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both before and after; the two match.

## Codegen, build, lint

- Codegen: none configured.
- Build: `node_modules` from `link-node-modules.sh`, then `npx next build`: compiled successfully.
- Lint: `npx tsc --noEmit && npm run lint:dup` passed, 0 clones in both configs.

## Invariant check

- A1: no game number is added; the files hold guide statements and build steps.
- A2, A3: engine and comparison unchanged.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds

None to report beyond transcription work before the commit.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: b5a967959e6da4447afade72b12ccce3fd4f78c0
