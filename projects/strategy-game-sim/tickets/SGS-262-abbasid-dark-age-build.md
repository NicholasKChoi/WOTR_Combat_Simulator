# SGS-262: Ship the Abbasid Dark Age build and run every shipped-build test on its own civ's data

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M18
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none (the Abbasid snapshot, its `house-of-wisdom` entry and the overlay's `entryAgeOverrides` come from SGS-258 and are loaded for real by every test here; no test fakes them)
- **LOC estimate**: 12 (business logic: the `builds.ts` import and list entry and the by-civ helper in `test-helpers.ts`; the fixture JSON, test edits and docs excluded)
- **Depends on**: SGS-261, SGS-263
- **On merge**: none
- **Source**: M18.4 (a Dark Age Abbasid build simulates) and M18.5 (unit tests over every build) of `MILESTONES.md`; `design/M18.md` Layouts (`builds/abbasid-dark-age.json`, paste sample), Criteria map (M18.4); outline E of `plans/M18-20261221.md` with its design question 11

## Context

After SGS-258 to SGS-261 the data, routes, paste text and page carry a civ, but no shipped build is Abbasid, and every test that loops over `listBuilds()` runs each build on English data. This ticket ships the one Abbasid fixture the milestone names (a Dark Age opening that builds the House of Wisdom, a house and a Mill on berries) and makes those tests pick each build's own civ data, so adding a build of another civ never means editing them again. The House of Wisdom must be built without advancing the age: SGS-258's `entryAgeOverrides` makes its entry age 1, and `isLandmark` (`lib/aoe4-build-order/landmarks.ts`, class `age[1-3]_landmarkN`) is false for it, because upstream gives it the class `landmark` but no `ageN_landmarkN` class (read at the pinned upstream commit `4152ba70`); `completeConstruction` in `simulate.ts` advances the age only when `entry.age === state.age && isLandmark(entry)`, so neither guard lets it advance.

## Scope

All paths are under the repo root; code is read at `origin/main`. Names from the dependency tickets are used exactly: `CivId`, `CIV_IDS`, `DEFAULT_CIV` (`model.ts`, SGS-258); `ABBASID` (`test-helpers.ts`, SGS-258); `civCatalog(civ)` (`lib/aoe4-build-order/civ-catalog.ts`, new in SGS-259); the `civ:` line, `formatBuildOrderText` and `textCiv(text)` (`parse-text.ts`, SGS-260).

**The fixture** (`data/aoe4-build-order/builds/abbasid-dark-age.json`, new): a `BuildOrder` with `civ: "abbasid"`, a name that does not contain `1TC` (a test finds the English build by that substring), a `source`, a `start.rally`, and Dark Age steps only, in the order the design's Layouts lists them. Every number is a non-negative integer so it re-parses from its paste text unchanged. It holds at least: continuous villager production at `capital-town-center`; `build house-of-wisdom` at 0:00 (trigger `time` 0, as the design's paste sample writes `@0:00`); at least one `build house`; a `build mill` whose `then` is `berry`; and at least one step that sends villagers to wood or gold (a rally, or a camp with `then` wood or gold). It names no wing, no landmark and no research. The implementer works out the steps, counts and timings from the Abbasid data and simulates them to 2:30 (150 s), so that every non-reaction step starts and no step is stuck. `source` is a free string: when the steps follow a published guide it is that guide's address, otherwise it says the opening is hand-written from the design; the data README entry (below) says which, and lists any guide step left out and why.

**Registering it** (`lib/aoe4-build-order/builds.ts`): import the file and append it last in `BUILDS`, so every `const [first, second] = listBuilds()` and every `listBuilds()[n]` in the tests and acceptance specs keeps an English build. Do not reorder the English builds.

**By-civ data helper** (`lib/aoe4-build-order/test-helpers.ts`): export `dataForCiv(civ: CivId): GameData`, returning `ENGLISH` for `english` and `ABBASID` for `abbasid` (the same instances `loadGameData` caches), beside `ENGLISH` and `ABBASID`.

**Tests that run every shipped build on English data** switch to `dataForCiv(build.civ)` (and `buildOrderCatalog(dataForCiv(build.civ))` or `civCatalog(build.civ)` where a catalog is built from it). The rule: every test that loops over `listBuilds()` and passes `ENGLISH`, `loadGameData('english')`, or one English catalog to a function that takes a build, runs each build on its own civ's data. Examples found by search, not a closed list (the implementer lists every test it edits): `builds.test.ts` (its per-build `describe.each`: the `civ === 'english'` assertion becomes "the civ is one of `CIV_IDS`", and validation and the simulation use the build's own data), `schema.test.ts` ("accepts the shipped build ... unchanged"), `saved-builds.test.ts` ("accepts the shipped build"), `simulate-series.test.ts` (the three `it.each(listBuilds()...)` tables), `simulate-repeat.test.ts` ("shipped builds carry no repeat"), `simulate-skip.test.ts` ("shipped presets"), `simulate-wait-details.test.ts` (the every-build runs near "counts every failed offer" and "the wait details add up"), `snapshot-change.test.ts` ("moves no prebuilt build result through the fields no reader consumes": `editGameData` takes its `from` data per build), and `simulate-api.acceptance.test.ts` (expected result from the build's civ data). A test whose assertion is a long-economy property the Dark Age fixture cannot meet (for example "more than one production building", or any 1200 s floor) iterates only the English builds, selected by `civ === 'english'`, and first asserts that selection is non-empty. Search found no other test that loops every build; tests that pick a build by name or by index (`listBuilds()[0]`, `.find(name)`) are unaffected and keep their assertions.

**The long-horizon bars stay English-only** (`builds.test.ts`, `production-floors.ts`): the per-build checks that need a long economy (every step started and none waiting at 1200 s and 3600 s, the production floors and floating cap at 1200 s, no `farm-idle` through 3600 s, gold run-out reactions, no idle villager at a depletion through 1800 s) run over the English builds, with every assertion unchanged. `PRODUCTION_FLOORS` gets no row for the Abbasid build. The Abbasid build gets its own checks in `builds.test.ts` at a 150 s horizon (the criteria below). Doc comments in `production-floors.ts` that say "a prebuilt build" or "each prebuilt build" become "an English prebuilt build" in meaning.

**Acceptance helper** (`acceptance/helpers.ts`, `buildOrderFrom(text)`): SGS-263 makes it pick the catalog by `textCiv(text)`, which is why this ticket depends on it; the specs that loop every build call `buildOrderFrom`, and the Abbasid build would fail them with an English-only helper. No edit here.

**Acceptance specs that loop every shipped build** stay unedited unless the run shows they must change: `aoe4-build-order-from.spec.ts` (SGS-263 also adds a case to it; add nothing there), `aoe4-build-order-client-check.spec.ts`, `aoe4-save-open.spec.ts`, `aoe4-my-builds.spec.ts`, `aoe4-auto-run.spec.ts`, and `aoe4-step-annotations.spec.ts` (its longest-build pick). The implementer runs each of those files alone and records the result. Specs that list English builds by explicit name or import (`aoe4-simulate-api-prebuilt-farms.spec.ts` and the other `aoe4-simulate-api-*` specs) are unaffected.

**Docs and comments this makes untrue** (each fixed here; the implementer writes the replacement against the code):
- `docs/aoe4-build-order-ui.md`, the prebuilt-builds paragraphs: "every prebuilt build meets this bar" (1200 s and 3600 s, floors, `farm-idle`, depletion) now holds for the English builds; the Abbasid build's own bar is stated by rule (no step stuck and the age unchanged at a Dark Age horizon, no time quoted); "Each build named with `1TC`..." is English-only; "The four prebuilt builds are ..." gains the Abbasid build.
- `data/aoe4-build-order/README.md`, "Prebuilt builds": the opening "Every build meets a bar in the simulation..." and the production-floors sentence apply to the English builds; add an `abbasid-dark-age` entry in the style of the English entries (name, source, what the steps do and why, transcription choices, omitted steps, hand-written values and their basis), with no measured time; say that it is built at 0:00 without advancing the age.
- `lib/aoe4-build-order/production-floors.ts` doc comments (above); the `builds.ts` header comment stays true.

**Out of scope:** any engine, schema, data, route, page or paste-grammar change (SGS-258 to SGS-261 own those; if the fixture does not simulate because of a data or engine gap, stop and report it instead of working around it); wing age-ups, research, Golden Age and any Abbasid effect (M19); a production-floors row or a 1200 s economy for the Abbasid build; the Playwright civ spec and `ARCHITECTURE.md` (the browser-spec outline); reordering the English builds.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] The fixture is the last entry of `listBuilds()`, its civ is `abbasid`, and it holds the steps Scope lists (villager production, `house-of-wisdom` at time 0, a `house`, a `mill` with `then` `berry`, a wood or gold gathering step), with a non-empty `source`, a `start.rally`, no research step, and only non-negative integers as numbers; a test fails if the fixture is registered first or any English build moves.
- [ ] Every shipped build validates against the catalog of its own civ with no issue, and a test first asserts the English catalog rejects the Abbasid fixture with an `unknown-id` issue, so the check cannot pass on English data. Every shipped build round-trips through its paste text with the same `civ`, `start` and `steps`, and the Abbasid text starts with the `civ: abbasid` line.
- [ ] The fixture, run on Abbasid data to 150 s with default inputs, starts every non-reaction step, leaves no step `waiting`, and produces no `step-stuck` warning; its House of Wisdom step is `completed` with a completion time within 150 s.
- [ ] The age stays 1: that run's `ages` holds only the starting age-1 entry, and it records no age-up marker, though the House of Wisdom completed. A test fails if completing the House of Wisdom advances the age (for example if `isLandmark` accepted any entry with the class `landmark`).
- [ ] The two guards are pinned separately in the data: for every `house-of-wisdom` entry in the Abbasid data (`byId` and `byBaseId` alike) the age is 1, its classes include `landmark` (asserted first, so the check is not vacuous), and `isLandmark` is false for it; the Abbasid catalog's `landmarks` list does not contain `house-of-wisdom`. A refresh that gives it an `ageN_landmarkN` class, or that loses the override, fails a data assertion with its own message rather than only the simulation one.
- [ ] `dataForCiv` returns `ENGLISH` for `english` and `ABBASID` for `abbasid`. Every test the rule in Scope covers uses each build's own civ data: a test fails if the helper always returns English data (the Abbasid build's ids are unknown there, which a test first asserts).
- [ ] The simulate API handler answers 200 for the Abbasid fixture, also with `autoHouses` off, and its body equals the engine's result on Abbasid data for the default inputs.
- [ ] The long-horizon English bars keep every assertion: each English build still meets its production floors, floating cap, `farm-idle`, depletion and run-out checks (pre-existing tests keep their assertions, and each of those loops first asserts its set of builds is non-empty and holds only English builds). The Abbasid build has no `PRODUCTION_FLOORS` row and no test holds it to the 1200 s bars.
- [ ] With the shipped Abbasid build listed, `aoe4-build-order-from.spec.ts` (its loop returns each build's `start` and `steps`) and the other looping specs in Scope pass when run alone.
- [ ] Review-checked docs: `docs/aoe4-build-order-ui.md` and `data/aoe4-build-order/README.md` no longer say every prebuilt build meets the 1200 s and 3600 s bars or lists four builds, name the Abbasid build and its own bar by rule, and the README entry says whether the steps follow a guide and which values are hand-written. No doc quotes a measured time or count.
- [ ] No INVARIANTS.md regressions

## Open questions

none
