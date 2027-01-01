# SGS-282: Add the Abbasid Eco Wing 2TC and 3-4 TC guides

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M21
- **Priority**: medium
- **Risk**: standard
- **Invariants**: A1, A2, A3 (AoE4 Build Order Simulator)
- **Unverified assumptions**: none
- **LOC estimate**: 5 (two imports and two list entries in `guides/guides.ts`; the two guide JSON files and tests excluded)
- **Depends on**: SGS-280
- **On merge**: none
- **Source**: milestone criteria M21.1, M21.2; design/M21.md (Contracts, Layouts, Behavior rules)

## Context

The simulator is checked against published build guides, and no Abbasid guide is stored yet. The Eco Wing 2TC guide is a calibration guide that later number corrections are fitted to, and the 3-4 TC guide is a holdout that reaches Castle, so both must follow their pages' words before any number changes.

## Scope

Data plus registration. The guide file format, `listGuides`, `compareGuide` and `circularityProblems` come from SGS-280; no engine, schema, comparison, game number or prebuilt build changes.

**`data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json`** (new)
- `url` https://aoe4guides.com/builds/IChzRjEYxp0swT1dkdFM, `apiUrl` https://aoe4guides.com/api/builds/IChzRjEYxp0swT1dkdFM, `patch` `Season 11`, `role` `calibration`, `readAt` the day it is read.
- Checkpoints (design "Layouts"): `economic-wing` research started 2:10; Feudal 3:56; villagers 17 at 3:56; stone gatherers 5 at 3:56; `town-center` started 4:35; villagers 21 at 4:35.
- Houses stay automatic (no `autoHouses: false`): the guide lists only its opening house, and 10 (Capital Town Center) + 10 supply cannot hold 21 villagers and the scout.
- The guide lists no mill but researches Fresh Foodstuffs, which the game data researches at a mill. That added step is recorded in `choices`.

**`data/aoe4-build-order/guides/abbasid-3-4-tc.json`** (new)
- `url` https://macromindgg.com/build-orders/abbasid-3-4-town-center-boom/, no `apiUrl`, `patch` `17.0`, `role` `holdout`, `readAt` the day it is read.
- Checkpoints: `economic-wing` started 2:20; Feudal 4:00; villagers 18 at 4:00; stone gatherers 4 at 4:00; `town-center` instance 1 started 5:00 and completed 5:30; instance 2 completed 7:15; villagers 29 at 7:15; instance 3 completed 8:40; villagers 44 at 8:40 and 58 at 10:00; `culture-wing` started 10:00; Castle (`age` 3) 11:40; villagers 78 at 11:40. The guide's 2nd, 3rd and 4th Town Centers are instances 1, 2 and 3.
- `inputs.autoHouses` is `false`: the guide lists its houses, including "a house every 10 pop".
- Known forced changes, recorded in `choices` (design "Layouts", plan notes):
  - The guide's first house comes with villager 11, but 9 villagers and the scout fill the starting 10 supply, so it is built at 8 villagers.
  - Every Town Center the build makes takes builders from stone and wood, which one `build` step cannot name, so the wood builders move to stone first.
  - On completion the guide splits the builders between two resources, which a step's `then` cannot express.
- The 4th Town Center is built. The guide's branch for being attacked goes in `notExpressed`.
- The page's Castle entry (11:40, the last checkpoint) ends with its closing line: villagers from all Town Centers up to 100, then the Military Wing. Both stay steps of `build`. The comparison run ends 300 s after the last checkpoint, which can be too soon for them, so they alone may end the run unstarted. No trigger is bent to start them sooner, and they do not move to `notExpressed` for not starting in time.

**Both files**
- `build` is a new transcription of every step of the live page, and stops where the guide stops. Follow the design's `transcribe` and `circularity` rows. The prebuilt `builds/abbasid-eco-wing-2tc.json` uses guide times as triggers (some equal to checkpoint times), so it is not copied.
- The aoe4guides API marks units, buildings and resources with `<img>` tags, often with no text, so read their `src` names rather than stripping the tags. Node's `fetch` needs `NODE_USE_ENV_PROXY=1` here.
- Omitted guide steps go in `notExpressed`; forced changes go in `choices`. The build is not adjusted to bring a checkpoint closer, and no checkpoint has to be within tolerance.
- Only `older-patch`, `guide-inconsistent` and `not-expressible` exceptions may be set.

**`lib/aoe4-build-order/guides/guides.ts`** (new in SGS-280): one import and one list entry per guide.

**Tests**: add cases for the two guides to `guides/guides.test.ts` (one table). SGS-280's loops over `listGuides()` there cover the file name, `build.source`, the catalog check and `compareGuide` problems without edits. Existing tests keep their expected values: none at the base reads `data/aoe4-build-order/guides/`, and `builds.test.ts` reads the unchanged prebuilt build.

**Docs**: none to change. The base has no guide docs, and the ones SGS-280 adds describe the guide modules, the file format and how to add a guide, not which guides are stored. If a sentence or `guides/` comment it leaves says the ENG 1TC guide is the only one, fix it.

**Out of scope:** the English 2 TC and Council Hall guides; the `guide-check` command, report and `summary.json`; game numbers, trip and walk seconds, the engine; the prebuilt builds; exceptions with cause `guide-approximate` or `simulator-gap`; the strict tolerance test and the set-level rules.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `listGuides()` includes `abbasid-eco-wing-2tc`, and a test shows its role, `patch`, `url`, `apiUrl`, automatic houses, and exactly the six checkpoints in Scope (kind, time and kind fields).
- [ ] `listGuides()` includes `abbasid-3-4-tc`, and a test shows its role, `patch`, `url`, `autoHouses: false`, and exactly the fourteen checkpoints in Scope (kind, time and kind fields, including each Town Center `instance` and `event`).
- [ ] For both guides `compareGuide` reports no problems (so `circularityProblems` is empty), no checkpoint is `not-reached`, and every step of the build has started by the end of the comparison run (none is waiting, never armed or skipped). The one exception: in `abbasid-3-4-tc`, steps that only carry out the page's closing line (villagers up to 100, then the Military Wing) need not have started. A test fails if any other step has not started, or if the build has no step for the Military Wing. (respec 1)
- [ ] Each guide's build, `notExpressed` and `choices` account for every step of its live page, and `choices` includes the forced changes listed in Scope. Review checks this against the page: the implementer's report maps each guide line to its step, `notExpressed` line or `choices` line.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2027-01-01

- Underspecified: the ticket required both every line of the page in `build` and no step left unstarted, but the 3-4 TC page's closing line (100 villagers, then the Military Wing) can fall after the comparison run ends.
- Changed: those closing-line steps stay in `build` and alone may end the run unstarted; every other step must start, which now also rules out a skipped step. The stone-and-wood builder note covers every Town Center.
- Existing branch work: none (no branch).

## Rework 1 - 2027-01-01 (review)
Source: reports/SGS-282-review-6.md; passed tips: none; bounced tip: b5a967959e6da4447afade72b12ccce3fd4f78c0

### Required fixes
- [x] data/aoe4-build-order/guides/abbasid-3-4-tc.json:102 - Change the second farm step's `repeat` from 22 to 19, and replace the choice at line 145 with: "11:40: the villagers after 78 still go to food, so a second farm step has 19, which with the first 37 gives every villager on sheep a farm once there are 100 villagers"
- [x] lib/aoe4-build-order/guides/guides.test.ts:45 - Delete the comment line "The 22 farms are for the villagers after the page's last count, 78." and the farm clause of `closesThreeFourTc` (line 49), leaving `pause` and `military-wing`. The assertion at line 110 must then fail when `abbasid-3-4-tc.json:102` `repeat` goes from 19 to 22: the unstarted list goes from `[]` to step 89 copies 20, 21 and 22. Precondition: the build reaches 100 villagers (827 s) before the run ends (1000 s), which holds. Record that break.
- [x] data/aoe4-build-order/guides/abbasid-3-4-tc.json:136 - (text) Insert this entry in `choices` after the "1:40: ..." entry: "3:30: one wood villager builds the lumber camp and then the house, but no trigger waits for a building to finish, so both steps come at 16 villagers and each takes its own wood villager"
