# SGS-281: Add the English 2 TC and ENG 1TC Council Hall guides

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M21
- **Priority**: medium
- **Risk**: standard
- **Invariants**: A1, A2, A3 (AoE4 Build Order Simulator)
- **Unverified assumptions**: none
- **LOC estimate**: 4 (two imports and two list entries in `guides/guides.ts`; the two guide JSON files and tests excluded)
- **Depends on**: SGS-280, SGS-282
- **On merge**: none
- **Source**: milestone criteria M21.1, M21.2; design/M21.md (Contracts, Layouts, Behavior rules, Defaults)

## Context

The simulator is checked against five published guides. This adds two: `english-2tc`, a calibration guide that reaches Castle, and `english-1tc-council-hall`, a holdout whose numbers are never tuned to, so its build has to follow the guide's words and not the simulator's results.

## Scope

The guide file format, `listGuides`, `compareGuide`, `circularityProblems` and the directory and per-guide tests come from SGS-280. This ticket adds data through them. Read each live page (both answer to Node's `fetch` with `NODE_USE_ENV_PROXY=1`) and copy every step, not only the checkpoint table. Follow the `transcribe`, `circularity` and `exception` rows of design/M21.md "Behavior rules".

**`data/aoe4-build-order/guides/english-2tc.json`** (new): https://macromindgg.com/build-orders/english-2-tc/, `patch` `17.0`, `role` `calibration`.
- Checkpoints: the `english-2tc` row of design/M21.md "Layouts", including the three `banked` ones. The build stops where the guide stops (11:00).
- `inputs.autoHouses` is `false`, as the design's example has it. The guide's two dated houses do not cover its population (each Town Center and house gives 10 supply, and it passes 40 villagers), so its standing instruction to keep a house ahead of the population is also written as `build house` steps, recorded in `choices`.
- `search/english-2tc-abbey.search.txt` transcribes the same guide with search holes and added steps. It helps with ids and grammar, but it is not the source: the live page is.

**`data/aoe4-build-order/guides/english-1tc-council-hall.json`** (new): https://www.aoeivbuilds.com/build_orders/259, `patch` `7.0.5861 (Season 5)`, `role` `holdout`.
- Checkpoints: the `english-1tc-council-hall` row of "Layouts". The build stops where the guide stops (7:30).
- The Feudal landmark is `council-hall`; the guide names it only by its units (record in `choices`).
- The guide does not schedule its houses, so auto-houses stay on.
- `builds/english-1tc-council-hall.json` is not reused: it has owner-added steps, and `time` triggers equal to this guide's checkpoint times.
- A guide step that needs an age the guide never reaches goes in `notExpressed`.

**Both files**: `build.source` equals `url`; `readAt` is the day the page is read; omitted guide steps go in `notExpressed`, forced changes in `choices`. Only `older-patch`, `guide-inconsistent` and `not-expressible` exceptions may be set. The build is not adjusted to bring a checkpoint closer, and this ticket does not require a checkpoint to be within tolerance. The implementer's report maps each guide line to its step, `notExpressed` line or `choices` line, so review can check the transcription against the page.

**`lib/aoe4-build-order/guides/guides.ts`** (new in SGS-280): one import and one list entry per guide.

**Tests**: SGS-280's loops in `guides/guides.test.ts` cover both guides without edits. Add the per-guide cases in the criteria below. A test that pins the whole set of listed guides, if SGS-280 has one, takes the two new slugs.

**Docs**: none to change. The base has no guide docs, and the ones SGS-280 adds describe the guide modules, the file format and how to add a guide, not which guides are stored. If a sentence or `guides/` comment it leaves says which guides are stored, add these two.

**Out of scope:** the Abbasid guides; any change to the engine, game numbers, the prebuilt builds or search templates; `simulator-gap` and `guide-approximate` exceptions and the strict tolerance test; the `guide-check` command and `summary.json`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `listGuides()` includes `english-2tc` as a calibration guide and `english-1tc-council-hall` as a holdout guide, and a test shows each carries exactly the checkpoints of its design "Layouts" row (kind, fields, `at` and guide value).
- [ ] `compareGuide` reaches every `age` and `building` checkpoint of both guides, including Castle in `english-2tc`.
- [ ] In the `english-2tc` run, the simulated villager count at the 11:00 checkpoint is at least the guide's, so a supply block from missing houses fails the test.
- [ ] Both files pass SGS-280's per-guide tests: file name equals `slug`, `build.source` equals `url`, `checkBuildOrder` returns the build unchanged, and `compareGuide` reports no problems.
- [ ] In the `english-2tc` run, the White Tower step starts with at most 44 villagers, so a wait for builders the guide does not wait for fails the test. (rework 1)
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2027-01-01 (review)
Source: reports/SGS-281-review-4.md; passed tips: none; bounced tip: b2c55e24582c490601aa36a7e2dfc79822f72145

### Required fixes
- [x] data/aoe4-build-order/guides/english-2tc.json:46 - Insert this step directly before the White Tower step: `{ "trigger": { "kind": "villagers", "count": 43 }, "action": "move", "count": 2, "from": "deer", "to": "sheep" },`. In the deer farm step (line 54) change `"repeat": 8` to `"repeat": 6`. Replace `choices` line 92 with: `"9:35: a build step takes its builders from one resource and only 17 of the 25 food villagers are on sheep, so 2 deer villagers move to sheep first and all 19 White Tower builders come from sheep",`. In `choices` line 94 change `each of the 8 villagers on deer` to `each of the 6 villagers still on deer`. Add a test in `describe('the English 2 TC guide')` of `guides.test.ts` that finds the White Tower step's `startedAt` and asserts the villager count (6 starting plus produced) at the last sample at or before it is at most 44. It fails when the new move step is deleted: the count is 45 without the move and 43 with it. Then re-run and re-record the mutation checks.
  criterion: new: In the `english-2tc` run, the White Tower step starts with at most 44 villagers, so a wait for builders the guide does not wait for fails the test.
