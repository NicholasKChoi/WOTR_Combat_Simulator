# SGS-281 review report

- Branch `sgs-281-english-2tc-and-council-hall-guides`, tip `b2c55e24582c490601aa36a7e2dfc79822f72145`, base `origin/main` (c3ac2b1). First full review.
- Result: one blocking finding, in the `english-2tc` White Tower step. The rest of both transcriptions matches the live pages.

## Blocking findings

1. `data/aoe4-build-order/guides/english-2tc.json:46` - contract, correctness - The White Tower step asks for 19 builders from sheep at 43 villagers, but the build has only 17 villagers on sheep then. The other 8 food villagers are on deer.
   - **Trace.** I ran `compareGuide` on the tip. The step is armed at 553.4 s with food, gold and villager count all met. It then waits 25 s with `{"kind":"villagers","node":"sheep","needed":19,"available":16}`, until villagers 44 and 45 have been made and have walked to the sheep. It starts at 578.4 s with 45 villagers, not the page's 43.
   - **Why it matters.** The page says "9:35, 43 villagers: 19 food villagers build The White Tower", leaving 6 on food. This step causes the `white-tower` and `castle` checkpoints of a calibration guide. The invented wait moves both about 20 s later: 578 and 615 s now, against 558 and 595 s with the builders available. Later number corrections would be fitted to that delay. design/M21.md "Behavior rules" wants the causing step to start when it can, and a forced change written in `choices`. `choices` line 92 says the builders come from sheep but not that the step waits for two later villagers.
   - **Direction.** Use the pattern `abbasid-3-4-tc.json` already uses when builders come from two resources: move the missing villagers first. Add a move of 2 from deer to sheep at 43 villagers just before the White Tower step. The deer farm step then has 6 copies, not 8, because two copies would never start. Update the two `choices` lines.
   - **Checked in the scratch.** With the move and 6 copies, all 172 tests under `lib/aoe4-build-order/guides` pass. The step starts at 558.4 s with 43 villagers and leaves 6 on food, as the page says. Castle is 595 s, and both checkpoints stay within the default tolerance. Deleting the house at 42 villagers still fails the 11:00 test (49 against 50).
   - This follows the page's words. It moves both checkpoints further from the guide's times, so it is not tuning.

## Acceptance criteria

| # | criterion | verdict | evidence |
|---|---|---|---|
| 1 | both guides listed with role and exactly the "Layouts" checkpoints | pass | `guides.test.ts:50-89` rows through the test at `:132`; I compared every row with design/M21.md "Layouts" |
| 2 | every `age` and `building` checkpoint reached, Castle included | pass | `guides.test.ts:143`; my run reaches all of them (Castle 615 s) |
| 3 | `english-2tc` villagers at 11:00 at least the guide's | pass | `guides.test.ts:153`; 53 against 50, and 49 with a house removed |
| 4 | SGS-280's per-guide tests pass for both files | pass | 172 passed under `lib/aoe4-build-order/guides` |
| 5 | no INVARIANTS.md regressions | pass | below |

## Invariants

- A1 holds: no number enters simulation code. The JSON holds guide statements and build steps.
- A2 and A3 hold: the engine and `compare.ts` are untouched.

## Transcription check

I fetched both pages and compared every line with the build, `notExpressed` and `choices`.

- **English 2 TC**: counts, splits and triggers follow the page except for finding 1. The choices for the two extra houses, the mill, the early wood rally and the rally per building type are all recorded.
- **Council Hall**: the rally counts reproduce the page's splits (4/3/3 plus 3 builders, 8/8/3, 9/13/3, 11/14/3). The landmark choice is recorded. Fertilization is age 3 in `aoe4world/english.json`, so its `notExpressed` line is right. No step uses a guide time.
- No tolerance exception is set, so none has a forbidden cause.

## Tests and mutation record

- `mutation-items.py check` over the full range printed nothing (exit 0).
- The three claim rows for `guides.test.ts:153` each fail at `:157`, the assertion that checks the claim.
- No pre-existing assertion changed; the `describe.each` table gained two rows.
- Finding 1 changes `english-2tc.json`, which recorded breaks were run against, so the implementer must re-run and re-record them.

## Lint, build, bot

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx next build`: compiled.
- Review bot: none configured.
- UI inspection: not run. The diff changes no UI, and the page does not import the guides.

## Non-blocking notes

- `villagers-50` is `outside` (53 against 50). The ticket does not require it to be in tolerance, and the design expects it.
- In the current run sheep run out at 10:48. With finding 1 fixed it is 11:20, after the guide stops, and still before the deer. `choices` line 95 stays true and needs no edit. I agree no farm step should be invented for those villagers.
- The implementer's out-of-scope finding stands for triage: the Abbey of Kings description promises a free King, and the run makes none. I did not check `simulate.ts` for it.

## Coverage

- Reviewed: all four changed files, `compare.ts`, the three existing guide files, the data README "Guides" section, and both live pages.
- Did not run: the full `npm test` (only the `guides` directory) or any acceptance test. `LSP` was not available.

## Required fixes

- [ ] data/aoe4-build-order/guides/english-2tc.json:46 - Insert this step directly before the White Tower step: `{ "trigger": { "kind": "villagers", "count": 43 }, "action": "move", "count": 2, "from": "deer", "to": "sheep" },`. In the deer farm step (line 54) change `"repeat": 8` to `"repeat": 6`. Replace `choices` line 92 with: `"9:35: a build step takes its builders from one resource and only 17 of the 25 food villagers are on sheep, so 2 deer villagers move to sheep first and all 19 White Tower builders come from sheep",`. In `choices` line 94 change `each of the 8 villagers on deer` to `each of the 6 villagers still on deer`. Add a test in `describe('the English 2 TC guide')` of `guides.test.ts` that finds the White Tower step's `startedAt` and asserts the villager count (6 starting plus produced) at the last sample at or before it is at most 44. It fails when the new move step is deleted: the count is 45 without the move and 43 with it. Then re-run and re-record the mutation checks.
  criterion: new: In the `english-2tc` run, the White Tower step starts with at most 44 villagers, so a wait for builders the guide does not wait for fails the test.

## Verdict
verdict: REQUEST_CHANGES
tip: b2c55e24582c490601aa36a7e2dfc79822f72145
text-only: no
