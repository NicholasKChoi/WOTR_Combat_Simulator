# SGS-250 implementer report 9 (rework 1)

- Ticket: SGS-250, branch `sgs-250-example-search-templates`, base `origin/main`
- Tip: `ae435297cb34c21d3af7e7d9718915bab6d56a68` (one commit on top of `0b9258fbeea18026080e7f6bd8c5697821985b84`, not pushed)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-250-example-search-templates`
- `checkout.sh task` reused the checkout at the pre-call tip. There is no `origin/<branch>` ref, so the own-commit check was skipped. The tip was unchanged by the call.

## Rework checklist

- [x] examples.test.ts:145 claim row for the last-value case: added below (row `143 ... ends a list (last value)`).
- [x] examples.test.ts:229 claim row for the early side of the TC2 window, and all claim rows keyed at their test item's line: added below.
- [x] examples.test.ts:89 `resolveSimInputs` call and its throw replaced by `inputsFor(ENGLISH, { durationSeconds: 1200 })`; the `resolveSimInputs` import dropped, `inputsFor` imported from `../test-helpers`.
- [x] examples.test.ts:26 comment replaced verbatim.
- [x] README.md:206-207 replaced verbatim: "Not expressed: the guide's push and attack notes and houses (as in the prebuilt build), and the guide's Castle tech `fertilization`."

## Files touched

- `lib/aoe4-build-order/search/examples.test.ts`: import line, `simulatedText` body, one comment line.
- `data/aoe4-build-order/README.md`: one line of the 1TC entry.

No pre-existing test edited. No file under `lib/aoe4-build-order/search/` other than `examples.test.ts` changed.

## Tests

- `examples.test.ts`: 27 pass. Search test durations (budget 400, seed 1, 60 s timeout): 1TC Council Hall 26.1 s, 2TC Abbey of Kings 31.6 s.
- Full `npm test`: 120 files passed, 1 skipped; 3933 tests passed, 2 skipped.
- Invariants encoded: A1 (templates hold build tuning only), A3 (seeded search at seed 1 is deterministic).

## Doc claims

- README: "Not expressed: the guide's push and attack notes and houses (as in the prebuilt build), and the guide's Castle tech `fertilization`." The text is the ticket's verbatim fix. Source: `builds/english-1tc-council-hall.json:312` carries `"tech": "fertilization"`, and `english-1tc-council-hall.search.txt` has no `fertilization` line (grep finds none).
- Test comment (`examples.test.ts:26`): "Latest Feudal time in seconds the template's '#search age 2 by' line allows." It is the ticket's verbatim text. It matches `feudalDeadline` 280 and 315 in `EXAMPLES`, which test line 128 compares to the parsed `constraints.ages[0].by`.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` run: `at ae435297cb34c21d3af7e7d9718915bab6d56a68 dc8904cf60bc6724`. A second run at the final tip gave the same hash, so no test file changed after the breaks.

The checks ran in the `mutate-sgs-250` scratch (`checkout.sh scratch ... mutate-sgs-250 <branch> <branch>`), provisioned with `link-node-modules.sh .` through `run.sh`; no codegen is set. `tree-record.sh` on the task checkout before the scratch (after the commit) gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After the scratch was removed it gave the same empty listing and hash, so the two match. The scratch was removed.

The shifted lines meant every item's line changed, so every row was re-run at this tip. T1 and T2 are the 1TC and 2TC template files. Each break ran `vitest run examples.test.ts -t "<test name>"` and was reset (`git checkout -- <file>`, `git diff --exit-code` clean) before the next. Failing lines are in `examples.test.ts`.

The two new claim rows (the rework's fixes) are marked NEW.

| item (file:line) | claim / row | break | failing line |
|---|---|---|---|
| 124 directives | name | T1 name text changed | 125 |
| 124 | name | T2 name text changed | 125 |
| 124 | duration | T1 `duration 21:00` | 126 |
| 124 | score | T1 `military at 14:00` | 127 |
| 124 | float | T1 `float weight 3` | 127 |
| 124 | age | T1 `age 2 by 4:50` | 128 |
| 124 | age | T2 `age 2 by 4:40` | 128 |
| 124 | stall | T1 `stall 100s` | 128 |
| 124 | budget | T1 `budget 1400` | 129 |
| 124 | hand search grids | T1 `W 4..22 step 2` | 130 |
| 124 | hand search grids | T2 `R2 0,2,4,6` | 130 |
| 133 start | guide values | T1 `F 5..10 = 8` | 134 |
| 133 | guide values | T2 `D 4..8 = 7` | 134 |
| 137 hand-best | claim: inside every hole list | T1 `W` list without 16 | 138 |
| 137 | claim: inside every hole list | T2 `D 4,5,6,8` | 138 |
| 137 | claim: the template accepts it | T1 `age 2 by 4:20` | 140 |
| 137 | claim: the template accepts it | T2 `age 2 by 4:50` | 140 |
| 143 expansion | claim: accepted at a value that writes a count (zero) | T1 `#if R >= 0` | 149 |
| 143 | zero | T2 `#if R2 >= 0` | 149 |
| 143 | zero | T2 `#if R >= 0` | 149 |
| 143 | claim: accepted at the first value | T1 `at {F-5} vils rally` (`at 0 vils` at F=5) | 149 |
| 143 | first value | T2 `move {S-3} sheep` (count 0 at S=3) | 149 |
| 143 | expansion ok | T1 farm trigger `+F/(F-5)` (divide by zero at F=5) | 148 |
| 143 | expansion ok | T2 mill trigger `+F/(F-6)` | 148 |
| 143 NEW | claim: accepted at the last value ("ends a list") | T1 `at {F+3+W-(W/24)*(F+3+W)} vils build farm from wood then farm x8` (writes `at 0 vils` only at `W=24`; the failure message is `W=24: expected false to be true`) | 149 |
| 154 largest tail | within the step limit | T1 `#repeat 80` | 159 |
| 154 | within the step limit | T2 `#repeat 80` | 159 |
| 162 skip suffix | claim: the lines exist | T1 `when food >= 401` | 165 |
| 162 | lines exist | T2 `when food >= 401` (both lines) | 165 |
| 162 | claim: every line has the suffix | T1 suffix removed | 166 |
| 162 | every line | T2 suffix removed from both lines | 166 |
| 162 | every line | T2 suffix removed from the R2 line only | 166 |
| 169 tail at hand-best | outlasts the run | T1 `#repeat 1` | 171 |
| 169 | outlasts the run | T2 `#repeat 1` | 171 |
| 174 start below / search | claim: the hand-best point is accepted | T1 `age 2 by 4:20` | 176 |
| 174 | claim: the start scores below hand-best | T1 farm trigger `+(F-7)*(F-7)*60` (hand F=8 delayed) | 178 |
| 174 | claim: the start scores below hand-best | T2 mill trigger `+(F-10)*(F-10)*6` (hand F=7 delayed) | 178 |
| 174 | claim: the search reaches at least hand-best (rejected alternative: the start is the best) | `optimize.ts` `options.budget ?? template.budget` replaced by `1` | 180 (both examples) |
| 183 tail at search best | outlasts the run | T1 `#repeat 3` | 184 |
| 183 | outlasts the run | T2 `#repeat 3` | 184 |
| 187 Feudal by deadline | the template's deadline | T1 `age 2 by 6:00` | 188 |
| 187 | the template's deadline | T2 `age 2 by 7:00` and `abbey-of-kings with 1` | 188 |
| 205 stone miners | claim: moves `S-1` | T2 `move {S}` (3 rows fail) | 208 |
| 205 | row S=3 | T2 `move {S-1-(5-S)/2}` | 208 |
| 205 | row S=4 | T2 `move {S-1-(S-3)*(5-S)}` | 208 |
| 205 | row S=5 | T2 `move {S-1-(S-3)/2}` | 208 |
| 205 | claim: the move is completed | T2 `at 150 vils move {S-1} sheep to stone` (never armed; 3 rows fail) | 209 |
| 205 | claim: one rallied (peak equals S) | T2 wood rally `at {F+2+S} vils` (3 rows fail) | 210 |
| 213 stone-to-wood move | claim: the line is present | T2 line deleted | 217 |
| 213 | claim: before the town-center step | T2 line moved after `produce villager from town-center#1` | 218 |
| 221 Feudal within 30 s of 4:45 | upper side | T2 `age 2 by 7:00` and `abbey-of-kings with 1` | 222 |
| 221 | lower side | `construction.ts` build time divided by 4 | 222 |
| 227 TC2 within 30 s of 4:55 | late side | T2 `@8:00 build town-center` | 229 |
| 227 NEW | early side | scratch game data `english.json` town-center cost wood 400 to 100 and stone 300 to 0 (`startedAt` about 228 s; the failure message is `expected 66.6 to be less than or equal to 30`) | 229 |
| 232 no stone floating | after 30 s past TC2 | T2 `when stone >= 300 move all stone to wood` deleted | 237 |

A reorder of `build town-center` ahead of `build lumber-camp` and the stone-to-wood move, tried first for the early side, did not move the placement below 265 s and the test still passed. The game-data cost break is the one in the table.

## Codegen, build, lint

- codegen: none set.
- `npx tsc --noEmit && npm run lint:dup`: pass, 0 clones.
- `npx next build`: not re-run this pass. Only a test file and one README line changed, and `tsc --noEmit` covers the test file. The previous pass built clean at the one commit below this.
- `npm test`: pass as above.
- No acceptance spec added or edited.

## Invariant check

A1, A3 upheld as in the previous pass (templates unchanged; seeded search). A2 not touched.

## Unverified assumptions

None added.

## Defects fixed in code this ticket adds or changes

None beyond the checklist.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: ae435297cb34c21d3af7e7d9718915bab6d56a68
