# SGS-271: Ship the Abbasid Eco Wing 2TC build with its guide reference check and a browser proof of the wing age-up

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M19
- **Priority**: high
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none (the build, the engine and the Abbasid data run for real in every test; the guide's own numbers are transcribed, not relied on from a service)
- **LOC estimate**: 5 (business logic: one import and one list entry in `builds.ts`; the build JSON file is data, and the two test files and the Playwright spec are tests; all excluded from the estimate, about 60 test lines)
- **Depends on**: SGS-266, SGS-267, SGS-268, SGS-269, SGS-270
- **On merge**: none
- **Source**: M19.4 of `MILESTONES.md` (M19.5 for the Playwright spec, the docs and the inverted single-Abbasid-build tests); the M19 design doc (Layouts, `builds/abbasid-eco-wing-2tc.json`; Behavior rules, reference check); plan `plans/M19-20261221.md` outline F and Design question 17

## Context

M19 teaches the simulator the Abbasid wing age-up, the Abbasid economy techs, the berry bonus, no boar and the Golden Age; this ticket proves the whole stack against a public guide, "Abbasid Eco Wing 2TC" (https://aoe4guides.com/builds/IChzRjEYxp0swT1dkdFM, author "Myself Fake", Season 11, July 2025, written before patch 17.x). The guide reaches Feudal at 3:56 (236 s) with 17 villagers, and the shipped build must land within 15 s and 1 villager of that, with the guide's own steps and no tuned hand values. Today exactly one Abbasid build ships, the Dark Age opening, and two tests assert it is the only one and the last in the list.

The guide steps below were supplied by the owner's launch message, read from the guide's API (`/api/builds/IChzRjEYxp0swT1dkdFM?overlay=true`) on 2026-12-21; the ticket author could not fetch the page from the factory (no network tool). The implementer transcribes from this list; when the guide page is reachable from the implementer's environment, a difference between it and this list is reported, not silently resolved.

## Scope

All paths are under the repo root; code is read at `origin/main` plus the Depends-on tickets' end state (M19 design contract names).

**The guide steps** (the source of the build; villagers shown food/wood/gold/stone):
- 0:00, 6 villagers (6/0/0/0): 5 go to berries and build the House of Wisdom and a house; 1 builds the House of Wisdom, then goes to sheep.
- 0:20, 8 villagers (6/0/2/0): 2 go to gold and build a mining camp.
- 1:00, 9 villagers (7/0/2/0): new villagers rally to sheep until the Economic Wing.
- 2:10, 12 villagers (10/0/2/0): click the Economic Wing (the Feudal click).
- 2:12, 12 villagers (5/5/2/0): new villagers rally to stone until 6 are there; the stone villagers build a mining camp and a house.
- 3:56, 17 villagers (5/5/2/5): Feudal arrives; queue Fertile Crescent and Fresh Foodstuffs.
- then 18 villagers (5/5/2/6): rally new villagers to wood.
- 4:35, 21 villagers (5/8/2/0 plus 6 builders): build the second town center on the woodline.

**New data file** `data/aoe4-build-order/builds/abbasid-eco-wing-2tc.json`: a `BuildOrder` with `civ: abbasid`, name `Abbasid Eco Wing 2TC`, `source` the guide URL, a `start` with a rally, and steps that follow the guide to the second town center, using the build grammar the existing builds use (`produce` from the capital town center, `build`, `rally`, `research`, `move`, triggers on time or villager count). Every number is a non-negative integer (the data README rule, so the build re-parses from its paste text). A guide step the paste grammar cannot express is left out, never approximated, and is listed in the README entry. The villager counts, builder counts and times come from the guide steps above; the implementer picks the trigger kind (time or villager count) that the guide's own wording gives for each step and records the choice in the report. Hand values are not tuned to reach the reference (see the stop rule below).

**Register it** (`lib/aoe4-build-order/builds.ts`): one import and one entry after `abbasidDarkAge`, so the Abbasid builds are listed Dark Age opening first, Eco Wing 2TC second, both after every English build. No `PRODUCTION_FLOORS` row (`production-floors.ts` stays the four English builds).

**Stop rule (owner, 2026-12-21).** After the build runs, if the Feudal `reachedAt` is more than 15 s from 236 s, or the villager count at that time differs from 17 by more than 1, the implementer must not tune hand values (a step time, a builder count, a trigger, a rally) toward the reference. It stops, reports `blocked` with the measured Feudal time, the measured villager count, and the likely cause (which rule or data value from SGS-266 to SGS-270 the gap points at), and leaves the build and its tests as transcribed. Transcription fixes are not tuning: a step that does not match the guide's step list above may be corrected to match it.

**Tests that this change inverts** (rule: every test whose assertion is that exactly one Abbasid build ships, or that the Dark Age build is the last listed, gets the new expected value; any other test keeps its assertions). Found by search, as examples, not a closed list (the implementer lists every test it edits):
- `lib/aoe4-build-order/builds.test.ts` "is the last shipped build and the only Abbasid one, behind the English builds in order": the English builds still come first and in order, the Abbasid builds are the Dark Age opening then the Eco Wing 2TC in that order, and the Dark Age build is no longer last. The rest of the `Abbasid Dark Age opening` describe keeps its assertions (it finds its build by name).
- `acceptance/aoe4-abbasid-shipped-build.spec.ts` "exactly one Abbasid build is shipped, after every English build": same inversion. Its 150 s tests (House of Wisdom built, no step waiting, age unchanged) describe the Dark Age opening, so they select that build by name instead of by position `SHIPPED[0]`; the Eco Wing 2TC gets its own API case that simulates it to a horizon past Feudal and checks a 200 that validates against the `SimulationResult` schema, with a Feudal entry in `ages`.
- Search found no other test that counts Abbasid builds or reads the last build; `lib/aoe4-build-order/builds.test.ts` "lists every JSON file in the builds folder" and the per-build `describe.each` (civ, source, start rally, paste round trip, validates against its civ's catalog) pick the new build up with no edit. The page specs that loop every shipped build or pick one by position (`aoe4-build-order-from`, `aoe4-build-order-client-check`, `aoe4-save-open`, `aoe4-my-builds`, `aoe4-auto-run`, `aoe4-step-annotations`, `aoe4-build-sets`, `aoe4-page-search`, `aoe4-save-status`) are expected to be unaffected, and the implementer runs each of those spec files alone to confirm; an assertion a new build breaks gets the new expected value, and the report lists it.
- Unit tests that loop over every shipped build (`listBuilds()`) run the new build with no edit, and with it an age-up research step, the Golden Age and the berry rules for the first time on a shipped build. Found by search, as examples, not a closed list: `lib/aoe4-build-order/simulate-skip.test.ts` (shipped presets run with no skip), `simulate-series.test.ts` (floating and spent balance, and non-negative integer series, per prebuilt build), `simulate-repeat.test.ts` (one timing per written step), `simulate-wait-details.test.ts` (the offers-recording test and the wait details adding up at 1200 s), `snapshot-change.test.ts` (no prebuilt build result moves through unread fields), `simulate-api.acceptance.test.ts` (200 and equal to the engine per shipped build), `schema.test.ts` and `saved-builds.test.ts` (accept each shipped build). Each is expected to pass unchanged; the implementer runs each of these files alone after the change and lists each in the report with its result. Rule for a failure: an assertion the new build breaks gets the new expected value only where it pins a per-build count or position (how many builds, which index); a failure that points at an engine rule or data value (a balance, a skip, a stuck or waiting step, a schema rejection, a non-integer series) is not edited and goes to the stop rule above, reported `blocked` with the failing test and the rule it points at.

**New unit tests** (`lib/aoe4-build-order/builds.test.ts`, a describe beside the Dark Age one; the existing `ABBASID`, `inputsFor`, `countAt` and `sampleIndex` helpers in `test-helpers.ts` are the pointers):
- The reference check: simulate the build at default inputs on Abbasid data to a horizon past Feudal; the `ages` entry for age 2 has `reachedAt` within 15 s of 236, and the villager count at that instant is within 1 of 17. The test first asserts that the Feudal entry exists, so a build that never ages up fails on the missing entry, not on a missing number.
- The build is valid on Abbasid data, rejected by the English catalog with an `unknown-id` issue, and starts with the `civ: abbasid` paste line (as the Dark Age build is checked).
- Every non-reaction step starts and none is stuck by a horizon past the second town center; no step is `waiting` at it.
- The build has a research step for the Economic Wing, and it is the step that produces the Feudal `ages` entry (the step's `completedAt` equals the Feudal `reachedAt`).
- The build has no `PRODUCTION_FLOORS` row, and the Eco Wing 2TC is not named in that table (the existing "has no production-floors row" test covers the Dark Age build; this one names the new one).

**New Playwright spec** (`acceptance/aoe4-abbasid-wing.spec.ts`, shaped like `acceptance/aoe4-civ.spec.ts` and the exemplars in `REPO.md`; helpers from `acceptance/helpers.ts`): open the page, pick `Abbasid Eco Wing 2TC` in the build select, wait for the run, and check on the real page that (a) the civ select reads Abbasid, (b) the chart shows an age marker for Feudal, and (c) the Economic Wing step reads as an age-up in the step annotation or step table (the kind the page shows for an age-up step; the implementer finds the test id the page already exposes). A control case selects the Dark Age opening and shows no age marker beyond the starting age. The first request of the page compiles the route, so the spec warms it up like the other Abbasid specs.

**Docs and comments this makes untrue** (each fixed here; the implementer writes the replacement against the code, with no measured numbers: the Feudal time and villager count live in the report and PR body, not the docs, and the docs state the tolerance rule only):
- `docs/aoe4-build-order-ui.md` (prebuilt builds section): the sentence "The five prebuilt builds are ... and the Abbasid `Abbasid Dark Age opening`" (six now); the paragraph "The Abbasid prebuilt build is a Dark Age opening, so it does not run the long-horizon bars above and has no production-floors row" (there are two Abbasid builds, and the new one ages up and ends at its second town center); state each Abbasid build's own bar, and that the Eco Wing 2TC meets a reference check against its guide.
- `data/aoe4-build-order/README.md`: the "Prebuilt builds" section's statement of which builds meet the long-horizon bar ("Every English build meets a bar" stays true; add that the Abbasid builds meet their own bars); add the `abbasid-eco-wing-2tc` entry (source, the steps it follows, every guide step left out and why, which hand values are the guide's, the omitted techs, and the reference check's tolerance of 15 s and 1 villager without a measured result), beside the `abbasid-dark-age` entry whose "Omitted: any wing, research and the Golden Age (not modeled)" is corrected by SGS-266 and not edited here.
- Search found no statement of the Abbasid build count in `README.md`, `ARCHITECTURE.md`, `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md`, `lib/aoe4-build-order/README.md` or `components/apps/aoe4-build-order/page-help.tsx`; `lib/aoe4-build-order/README.md` describes `builds.ts` generically and stays true. `docs/api/openapi.json` names `Abbasid Dark Age opening` only in a request example and stays true.

**Out of scope:** any rule or data change in the simulator (a gap goes to the stop rule above); the Dark Age opening build; search templates for the new build; `PRODUCTION_FLOORS`; the guide's later steps after the second town center; the owner's preview and production check (M19.6, a human action).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The prebuilt list holds exactly the four English builds first and in their existing order, then `Abbasid Dark Age opening`, then `Abbasid Eco Wing 2TC`; a test fails if the Eco Wing 2TC is listed before the Dark Age opening, before an English build, or missing, and the Dark Age opening is no longer asserted to be last.
- [ ] The Eco Wing 2TC has civ `abbasid`, the guide URL `https://aoe4guides.com/builds/IChzRjEYxp0swT1dkdFM` as its source, a start rally, and only non-negative integers; it re-parses from its own paste text to the same civ, start and steps, validates against the Abbasid catalog with no issue, and fails the English catalog with an `unknown-id` issue.
- [ ] At default inputs on Abbasid data, the build's age-2 entry in `ages` exists, its `reachedAt` is within 15 s of 236 s, and the villager count at that instant is within 1 of 17; a test fails when the Feudal time moves outside the tolerance (for example when the Economic Wing step is delayed by more than 15 s) and when the villager count at Feudal moves by more than 1 (for example when villager production is paused).
- [ ] The Economic Wing research step is the step whose completion produces the Feudal age entry: its `completedAt` equals the age-2 `reachedAt`, and the result carries an `age-up` marker at that time.
- [ ] By a horizon past the second town center, every non-reaction step has started, no step is `waiting`, and there is no `step-stuck` warning.
- [ ] The Eco Wing 2TC has no `PRODUCTION_FLOORS` row; the table still holds exactly the four English builds.
- [ ] Through the simulate API, `Abbasid Eco Wing 2TC` answers 200 and validates against the `SimulationResult` schema, with a Feudal entry in `ages`; the Dark Age opening still simulates to 150 s with no step waiting or stuck, the House of Wisdom completed and `ages` equal to `[{ age: 1, reachedAt: 0 }]`.
- [ ] On the real page, choosing `Abbasid Eco Wing 2TC` runs it, shows a Feudal age marker on the chart, and shows the Economic Wing step as an age-up; choosing `Abbasid Dark Age opening` shows no age-up marker. The Playwright spec asserts what is rendered, not a class or attribute alone.
- [ ] Every page spec that loops over or picks a shipped build by position is run alone after the change and passes; the implementer's report lists each spec file run and each assertion edited.
- [ ] (respec 1) Every unit test that loops over every shipped build runs the Eco Wing 2TC and passes with no assertion edited except one that pins a per-build count or position; the implementer runs each such file alone and lists it with its result, and a failure that points at an engine rule or data value is reported `blocked` under the stop rule rather than edited.
- [ ] `docs/aoe4-build-order-ui.md` and `data/aoe4-build-order/README.md` describe the new build as above, state no measured Feudal time or villager count, and no sentence in either says there is one Abbasid build, that the Abbasid prebuilt build is a Dark Age opening only, or that there are five prebuilt builds.
- [ ] English results and the Dark Age opening's results are unchanged by this ticket (it adds a build and edits tests and docs; no rule or data file other than the new build changes), and existing tests keep their assertions apart from the two inversions above.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-21

- Underspecified: the search for tests the new build touches covered page specs and the two inversions, not the unit tests that loop over every shipped build (skip, series, repeat, wait details, snapshot change, simulate API, schema, saved builds).
- Changed: Scope lists those files as examples with a rule (pass unchanged; only a per-build count or position gets a new expected value; an engine-rule failure goes to the stop rule), and a `(respec 1)` criterion requires running each alone and reporting it.
- No branch exists yet; nothing to keep or discard.
