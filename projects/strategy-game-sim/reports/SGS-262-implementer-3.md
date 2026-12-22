# SGS-262 implementer report (pass 3)

- Ticket: SGS-262, Ship the Abbasid Dark Age build and run every shipped-build test on its own civ's data
- Branch: `sgs-262-abbasid-dark-age-build`, base `origin/main` 910a280d8e0f1617c6be84593bd8fe1c64de54cb
- Tip: `a2eb9e3638cfede1c45c9c9d72fdfb0877341d40` (one commit, authored on the task branch, not pushed)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-262-abbasid-dark-age-build`
- The checkout did not exist before, so there was no pre-call record and no own-commit check.

## Files touched

- `data/aoe4-build-order/builds/abbasid-dark-age.json` (new): the fixture. Villager production from `capital-town-center`, `build house-of-wisdom` at time 0 (2 builders from sheep, then sheep), `build house`, `build mill` then `berry`, a rally of new villagers to wood at the 10th villager, and `build lumber-camp` from wood. It has a `source`, `start.rally: sheep`, no research, and only integers.
- `lib/aoe4-build-order/builds.ts`: import and last entry in `BUILDS`.
- `lib/aoe4-build-order/test-helpers.ts`: `dataForCiv(civ)`, a `Record<CivId, GameData>` lookup of `ENGLISH` and `ABBASID`.
- `lib/aoe4-build-order/test-helpers.test.ts` (new): `dataForCiv` returns the same instances, and English lacks `house-of-wisdom`.
- `lib/aoe4-build-order/builds.test.ts`: per-build checks run over every build (civ in `CIV_IDS`, round trip with civ, validation on own civ's catalog). The long-horizon bars run only over `englishBuilds()` and keep every assertion. A new English-set test asserts the four English names, first and in order. A new `Abbasid Dark Age build` describe holds the fixture, validation, 150 s, age and data-guard checks.
- `lib/aoe4-build-order/production-floors.ts`: three doc comments now say "English prebuilt build". No row was added.
- `lib/aoe4-build-order/saved-builds.test.ts`, `schema.test.ts`, `simulate-api.acceptance.test.ts`, `simulate-repeat.test.ts`, `simulate-skip.test.ts`, `simulate-wait-details.test.ts`, `snapshot-change.test.ts`, `simulate-series.test.ts`: every-build tests use `dataForCiv(build.civ)` (details below).
- `docs/aoe4-build-order-ui.md`, `data/aoe4-build-order/README.md`: docs (below).
- Acceptance helper `acceptance/helpers.ts` and the looping specs: not edited.

## Tests run

- `npm test`: 135 files passed, 1 skipped (the live blob file, as in `REPO.md` Tooling gaps); 4423 tests passed, 2 skipped. Run on the tip's code. The last edit after that run was removing one redundant assertion, and I re-ran `builds.test.ts` and the full suite afterwards (same numbers).
- `npx tsc --noEmit` and `npm run lint:dup` (the `lint` command): clean, 0 clones.
- `npx next build`: passes.
- Codegen: not set in `REPO.md`.
- Invariants encoded: the fixture simulates with no stuck step at 150 s (A3, A2); the House of Wisdom completes with the age unchanged (the age guard and the data guards are pinned separately); every shipped build validates and simulates on its own civ's data (A1).

Acceptance specs (run, not edited). Each was run alone as `run.sh <checkout> "timeout 560 npx playwright test <file>"` after `link-node-modules.sh` and `npm run acceptance:setup`:

| spec | result |
|------|--------|
| `acceptance/aoe4-build-order-from.spec.ts` | 9 passed, including the Abbasid build's loop row |
| `acceptance/aoe4-build-order-client-check.spec.ts` | 15 passed |
| `acceptance/aoe4-save-open.spec.ts` | 10 passed |
| `acceptance/aoe4-my-builds.spec.ts` | 76 passed |
| `acceptance/aoe4-auto-run.spec.ts` | 14 passed |
| `acceptance/aoe4-step-annotations.spec.ts` | 32 passed |

(The first two were also run in one call before the single-file runs; same results.) I added or edited no acceptance spec file.

## Pre-existing tests edited

- `builds.test.ts` per-build `describe.each` ("is an English build with a source and a start rally" is now "has a civ, a source and a start rally", "round-trips through the paste format" is now "... with its civ", "validates" is now "validates against the catalog of its own civ"): `civ === 'english'` became "civ in `CIV_IDS`", the round trip also compares `civ`, validation uses `buildOrderCatalog(dataForCiv(build.civ))`. Ticket Scope names this edit.
- `builds.test.ts` long-horizon block (`simulateTo`, step starts, floors, `farm-idle`, gold run-out, idle at depletion): the `describe.each` now iterates `englishBuilds()` and is titled "English prebuilt build %s"; every assertion inside is unchanged. Ticket Scope "The long-horizon bars stay English-only".
- `schema.test.ts` "accepts the shipped build %s unchanged": catalog is `buildOrderCatalog(dataForCiv(build.civ))`.
- `saved-builds.test.ts` "accepts the shipped build %s": same catalog change.
- `simulate-series.test.ts` "balances floating and spent..." and "is a non-negative integer per sample...": data is `dataForCiv(build.civ)` (the start resources come from that data too). "is the same for two runs and non-decreasing per series on the prebuilt build %s" now iterates `englishBuilds`, is retitled "...English prebuilt build %s", and a test "has English builds to check" asserts the set is non-empty first. Its assertions are unchanged; Abbasid has one production building, so `first.length > 1` is a long-economy property, as Scope names.
- `simulate-repeat.test.ts` "gives %s one timing per written step...", `simulate-skip.test.ts` "%s runs with no skip...", `simulate-wait-details.test.ts` (`simulateBuild` helper and the "counts every failed offer" run), `simulate-api.acceptance.test.ts` "answers 200 with exactly what the engine produces": each build runs on `dataForCiv(build.civ)`. In `simulate-skip.test.ts` the `inputs` moved into the test body so they are per build.
- `snapshot-change.test.ts` "moves no prebuilt build result through the fields no reader consumes": `editGameData` now takes `from` per build (`dataForCiv(build.civ)`), and the stripped data is compared with the same civ's shipped data.
- Search found no other every-build loop: `parse-text.test.ts` already filters English; the other `listBuilds()` uses pick by index or name.

## Doc claims

- `docs/aoe4-build-order-ui.md`: "Every prebuilt build is paste-representable: it re-parses from its own paste text to the same `start` and `steps`, and with the same `civ`." True by `builds.test.ts` "round-trips through the paste format with its civ".
- Same file: "every English prebuilt build meets this bar" and "Each English build also meets its production floors and floating cap at 1200 s": `builds.test.ts` `englishBuilds()` loop; `PRODUCTION_FLOORS` has only the four English rows (asserted at `builds.test.ts:253`).
- Same file: "The Abbasid prebuilt build is a Dark Age opening, so it does not run the long-horizon bars above and has no production-floors row. Its own bar, at default inputs on Abbasid data at a Dark Age horizon: every non-reaction step has started, no step is `waiting`, there is no `step-stuck` warning, and the age is unchanged, though it builds the House of Wisdom (which completes at its own time without an age-up)." True by `builds.test.ts` "starts every non-reaction step and leaves no step waiting or stuck by 150 s" and "completes the House of Wisdom within 150 s without advancing the age". No time or count is quoted.
- Same file: "The five prebuilt builds are `ENG 1TC`, ..., `ENG 1TC Council Hall` and the Abbasid `Abbasid Dark Age opening`." True by `builds.test.ts:195` and `:66`.
- `data/aoe4-build-order/README.md`: "Every English build meets a bar in the simulation..." and "Each English build also meets production floors": same tests as above.
- Same file: "The Abbasid build is a Dark Age opening and meets its own bar instead, by rule: at a Dark Age horizon on Abbasid data every non-reaction step starts, no step is waiting or stuck, and the age does not change."
- Same file, the `abbasid-dark-age` entry: it states it is hand-written with no guide (the fixture `source` reads "Hand-written from the Abbasid game data: no published guide was transcribed."), lists the steps (`builds/abbasid-dark-age.json`), says "the snapshot gives it age 2 but no `age2_landmark1` class, so `rules/abbasid.json` sets its entry age to 1 (`entryAgeOverrides`) and `isLandmark` is false for it, so completing it fires no age-up" (pinned by `builds.test.ts:260` to `:266`), and lists omitted items (wings, research, Golden Age) and the hand-written values. No measured time or count is quoted.
- `lib/aoe4-build-order/production-floors.ts`: "The least villagers, military units and food per minute an English prebuilt build must reach", "The production floors of each English prebuilt build", "The most of any one resource an English prebuilt build may leave" (three comments, consistent with the four English rows).

## Pinned outputs

None.

## Bug ticket

Not a Bug (Feature).

## Mutation checks

Run from `mutation-items.sh` at `at a2eb9e3638cfede1c45c9c9d72fdfb0877341d40 399cb73792c41818`. All breaks ran in the `mutate-SGS-262` scratch (clone of the task branch at the tip, `link-node-modules.sh` for dependencies, no codegen set), through `run.sh <scratch> "npx vitest run <file>"`. Each break was reset with `git checkout -- .` and `git diff --exit-code`.

`tree-record.sh` on the task checkout before the scratch: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing). After removing the scratch: the same output, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. They match.

The break column names the file edited; "fixture" is `data/aoe4-build-order/builds/abbasid-dark-age.json`.

| item | break | failing assertion |
|------|-------|-------------------|
| lib/aoe4-build-order/builds.test.ts:42 | fixture `civ` set to `french` | lib/aoe4-build-order/builds.test.ts:43 |
| claim lib/aoe4-build-order/builds.test.ts:42 civ in `CIV_IDS` | same | lib/aoe4-build-order/builds.test.ts:43 |
| claim lib/aoe4-build-order/builds.test.ts:42 source | fixture `source` removed | lib/aoe4-build-order/builds.test.ts:44 |
| claim lib/aoe4-build-order/builds.test.ts:42 start rally | fixture `start` set to `{}` | lib/aoe4-build-order/builds.test.ts:45 |
| lib/aoe4-build-order/builds.test.ts:43 | fixture `civ` set to `french` | lib/aoe4-build-order/builds.test.ts:43 |
| lib/aoe4-build-order/builds.test.ts:48 | `parse-text.ts` formatter: `if (order.civ !== DEFAULT_CIV)` to `if (false)` | lib/aoe4-build-order/builds.test.ts:52 |
| claim lib/aoe4-build-order/builds.test.ts:48 round trip of start | fixture `start` `{}` (no rally) | lib/aoe4-build-order/builds.test.ts:53 |
| claim lib/aoe4-build-order/builds.test.ts:48 with its civ | formatter drops the civ line | lib/aoe4-build-order/builds.test.ts:52 |
| lib/aoe4-build-order/builds.test.ts:52 | formatter drops the civ line | lib/aoe4-build-order/builds.test.ts:52 |
| lib/aoe4-build-order/builds.test.ts:58 | fixture House of Wisdom building set to `no-such-building` | lib/aoe4-build-order/builds.test.ts:60 |
| claim lib/aoe4-build-order/builds.test.ts:58 own civ's catalog | rejected alternative, English data for every build: `test-helpers.ts` `dataForCiv` returns `ENGLISH` always | lib/aoe4-build-order/builds.test.ts:60 |
| lib/aoe4-build-order/builds.test.ts:65 | `english-1tc.json` `civ` set to `abbasid` | lib/aoe4-build-order/builds.test.ts:66 |
| claim lib/aoe4-build-order/builds.test.ts:65 the four English builds | same | lib/aoe4-build-order/builds.test.ts:66 |
| claim lib/aoe4-build-order/builds.test.ts:65 listed first | `builds.ts` puts the Abbasid import first | lib/aoe4-build-order/builds.test.ts:67 |
| claim lib/aoe4-build-order/builds.test.ts:65 in order | `builds.ts` swaps two English builds | lib/aoe4-build-order/builds.test.ts:66 |
| lib/aoe4-build-order/builds.test.ts:66 | `english-1tc.json` `civ` set to `abbasid` | lib/aoe4-build-order/builds.test.ts:66 |
| lib/aoe4-build-order/builds.test.ts:67 | `builds.ts` puts the Abbasid import first | lib/aoe4-build-order/builds.test.ts:67 |
| lib/aoe4-build-order/builds.test.ts:195 | `builds.ts` Abbasid first and last entry removed | lib/aoe4-build-order/builds.test.ts:197 |
| claim lib/aoe4-build-order/builds.test.ts:195 the last shipped build | same | lib/aoe4-build-order/builds.test.ts:197 |
| claim lib/aoe4-build-order/builds.test.ts:195 the only Abbasid one | `english-1tc.json` `civ` set to `abbasid` | lib/aoe4-build-order/builds.test.ts:198 |
| claim lib/aoe4-build-order/builds.test.ts:195 behind the English builds in order | `builds.ts` swaps two English builds | lib/aoe4-build-order/builds.test.ts:199 |
| lib/aoe4-build-order/builds.test.ts:197 | `builds.ts` Abbasid first and last entry removed | lib/aoe4-build-order/builds.test.ts:197 |
| lib/aoe4-build-order/builds.test.ts:198 | `english-1tc.json` `civ` set to `abbasid` | lib/aoe4-build-order/builds.test.ts:198 |
| lib/aoe4-build-order/builds.test.ts:199 | `builds.ts` swaps two English builds | lib/aoe4-build-order/builds.test.ts:199 |
| lib/aoe4-build-order/builds.test.ts:202 | fixture `produce` step removed | lib/aoe4-build-order/builds.test.ts:204 |
| claim lib/aoe4-build-order/builds.test.ts:202 villager production | same | lib/aoe4-build-order/builds.test.ts:204 |
| claim lib/aoe4-build-order/builds.test.ts:202 House of Wisdom at time 0 | fixture House of Wisdom trigger set to 1 s | lib/aoe4-build-order/builds.test.ts:205 |
| claim lib/aoe4-build-order/builds.test.ts:202 a house | fixture `house` step removed | lib/aoe4-build-order/builds.test.ts:206 |
| claim lib/aoe4-build-order/builds.test.ts:202 a mill on berries | fixture mill `then` set to `wood` | lib/aoe4-build-order/builds.test.ts:207 |
| claim lib/aoe4-build-order/builds.test.ts:202 a wood or gold step | fixture rally and lumber camp removed, `then` values set to `sheep` | lib/aoe4-build-order/builds.test.ts:208 |
| lib/aoe4-build-order/builds.test.ts:204 | fixture `produce` step removed | lib/aoe4-build-order/builds.test.ts:204 |
| lib/aoe4-build-order/builds.test.ts:205 | fixture House of Wisdom trigger set to 1 s | lib/aoe4-build-order/builds.test.ts:205 |
| lib/aoe4-build-order/builds.test.ts:206 | fixture `house` step removed | lib/aoe4-build-order/builds.test.ts:206 |
| lib/aoe4-build-order/builds.test.ts:207 | fixture mill `then` set to `wood` | lib/aoe4-build-order/builds.test.ts:207 |
| lib/aoe4-build-order/builds.test.ts:208 | fixture rally and lumber camp removed, `then` values set to `sheep` | lib/aoe4-build-order/builds.test.ts:208 |
| lib/aoe4-build-order/builds.test.ts:211 | fixture `source` removed | lib/aoe4-build-order/builds.test.ts:213 |
| claim lib/aoe4-build-order/builds.test.ts:211 source | same | lib/aoe4-build-order/builds.test.ts:213 |
| claim lib/aoe4-build-order/builds.test.ts:211 start rally | fixture `start` `{}` | lib/aoe4-build-order/builds.test.ts:214 |
| claim lib/aoe4-build-order/builds.test.ts:211 no research step | fixture gets a `research wheelbarrow` step | lib/aoe4-build-order/builds.test.ts:215 |
| claim lib/aoe4-build-order/builds.test.ts:211 integers | fixture rally trigger count set to 10.5 | lib/aoe4-build-order/builds.test.ts:218 |
| claim lib/aoe4-build-order/builds.test.ts:211 non-negative | fixture rally trigger count set to -1 | lib/aoe4-build-order/builds.test.ts:218 |
| lib/aoe4-build-order/builds.test.ts:213 | fixture `source` removed | lib/aoe4-build-order/builds.test.ts:213 |
| lib/aoe4-build-order/builds.test.ts:214 | fixture `start` `{}` | lib/aoe4-build-order/builds.test.ts:214 |
| lib/aoe4-build-order/builds.test.ts:215 | fixture gets a `research wheelbarrow` step | lib/aoe4-build-order/builds.test.ts:215 |
| lib/aoe4-build-order/builds.test.ts:217 | fixture `trigger`, `builders` and the rally step removed (no numbers left) | lib/aoe4-build-order/builds.test.ts:217 |
| lib/aoe4-build-order/builds.test.ts:221 | `schema.ts` civ check `civ === catalog.civ ? undefined` to `true ? undefined`, plus fixture House of Wisdom set to `house` | lib/aoe4-build-order/builds.test.ts:223 |
| claim lib/aoe4-build-order/builds.test.ts:221 rejected by the English catalog with unknown-id | same | lib/aoe4-build-order/builds.test.ts:223 |
| claim lib/aoe4-build-order/builds.test.ts:221 also as an English order | fixture House of Wisdom set to `house` | lib/aoe4-build-order/builds.test.ts:225 |
| claim lib/aoe4-build-order/builds.test.ts:221 valid on Abbasid data | fixture gets an extra `no-such-building` step | lib/aoe4-build-order/builds.test.ts:226 |
| lib/aoe4-build-order/builds.test.ts:223 | `schema.ts` civ check skipped plus fixture House of Wisdom set to `house` | lib/aoe4-build-order/builds.test.ts:223 |
| lib/aoe4-build-order/builds.test.ts:225 | fixture House of Wisdom set to `house` | lib/aoe4-build-order/builds.test.ts:225 |
| lib/aoe4-build-order/builds.test.ts:226 | fixture gets an extra `no-such-building` step | lib/aoe4-build-order/builds.test.ts:226 |
| lib/aoe4-build-order/builds.test.ts:229 | formatter drops the civ line | lib/aoe4-build-order/builds.test.ts:230 |
| claim lib/aoe4-build-order/builds.test.ts:229 civ line first | same | lib/aoe4-build-order/builds.test.ts:230 |
| lib/aoe4-build-order/builds.test.ts:230 | formatter drops the civ line | lib/aoe4-build-order/builds.test.ts:230 |
| lib/aoe4-build-order/builds.test.ts:233 | fixture `house` step gets `repeat: 2` | lib/aoe4-build-order/builds.test.ts:235 |
| claim lib/aoe4-build-order/builds.test.ts:233 one timing per step | same | lib/aoe4-build-order/builds.test.ts:235 |
| claim lib/aoe4-build-order/builds.test.ts:233 every non-reaction step starts | fixture gets a `time 200` house step (not reached) | lib/aoe4-build-order/builds.test.ts:237 |
| claim lib/aoe4-build-order/builds.test.ts:233 no step waiting | fixture gets a `barracks` step (waits for a prerequisite) | lib/aoe4-build-order/builds.test.ts:236 |
| claim lib/aoe4-build-order/builds.test.ts:233 no stuck warning | `simulate.ts` stuck warnings also emitted for `in-progress` steps | lib/aoe4-build-order/builds.test.ts:238 |
| lib/aoe4-build-order/builds.test.ts:235 | fixture `house` step gets `repeat: 2` | lib/aoe4-build-order/builds.test.ts:235 |
| lib/aoe4-build-order/builds.test.ts:236 | fixture gets a `barracks` step | lib/aoe4-build-order/builds.test.ts:236 |
| lib/aoe4-build-order/builds.test.ts:237 | fixture gets a `time 200` house step | lib/aoe4-build-order/builds.test.ts:237 |
| lib/aoe4-build-order/builds.test.ts:238 | `simulate.ts` stuck warnings also emitted for `in-progress` steps | lib/aoe4-build-order/builds.test.ts:238 |
| lib/aoe4-build-order/builds.test.ts:241 | fixture House of Wisdom step removed | lib/aoe4-build-order/builds.test.ts:244 |
| claim lib/aoe4-build-order/builds.test.ts:241 completes | fixture House of Wisdom trigger set to 200 s | lib/aoe4-build-order/builds.test.ts:245 |
| claim lib/aoe4-build-order/builds.test.ts:241 within 150 s | fixture House of Wisdom trigger set to 148 s plus `simulate.ts` `finalStatus` returns `completed` for any started step | lib/aoe4-build-order/builds.test.ts:246 |
| claim lib/aoe4-build-order/builds.test.ts:241 age unchanged | `landmarks.ts` `LANDMARK_CLASS` also matches `^landmark$` (the rejected alternative: any entry with the class `landmark` is a landmark) | lib/aoe4-build-order/builds.test.ts:247 |
| claim lib/aoe4-build-order/builds.test.ts:241 no age-up marker | `simulate.ts` pushes an age marker on completing any `landmark`-class entry without advancing the age | lib/aoe4-build-order/builds.test.ts:248 |
| lib/aoe4-build-order/builds.test.ts:244 | fixture House of Wisdom step removed | lib/aoe4-build-order/builds.test.ts:244 |
| lib/aoe4-build-order/builds.test.ts:245 | fixture House of Wisdom trigger set to 200 s | lib/aoe4-build-order/builds.test.ts:245 |
| lib/aoe4-build-order/builds.test.ts:246 | trigger 148 s plus `finalStatus` returns `completed` for any started step | lib/aoe4-build-order/builds.test.ts:246 |
| lib/aoe4-build-order/builds.test.ts:247 | `LANDMARK_CLASS` also matches `^landmark$` | lib/aoe4-build-order/builds.test.ts:247 |
| lib/aoe4-build-order/builds.test.ts:248 | marker pushed on `landmark`-class completion | lib/aoe4-build-order/builds.test.ts:248 |
| lib/aoe4-build-order/builds.test.ts:251 | `production-floors.ts` gets an `Abbasid Dark Age opening` row | lib/aoe4-build-order/builds.test.ts:252 |
| claim lib/aoe4-build-order/builds.test.ts:251 no Abbasid row | same | lib/aoe4-build-order/builds.test.ts:252 |
| claim lib/aoe4-build-order/builds.test.ts:251 only the English rows | `production-floors.ts` gets an `Other build` row | lib/aoe4-build-order/builds.test.ts:253 |
| lib/aoe4-build-order/builds.test.ts:252 | `production-floors.ts` gets an `Abbasid Dark Age opening` row | lib/aoe4-build-order/builds.test.ts:252 |
| lib/aoe4-build-order/builds.test.ts:253 | `production-floors.ts` gets an `Other build` row | lib/aoe4-build-order/builds.test.ts:253 |
| lib/aoe4-build-order/builds.test.ts:260 | `data.ts` skips `byId.set` for `house-of-wisdom` | lib/aoe4-build-order/builds.test.ts:261 |
| claim lib/aoe4-build-order/builds.test.ts:260 both maps hold it | `data.ts` skips `byBaseId` indexing for `house-of-wisdom` | lib/aoe4-build-order/builds.test.ts:262 |
| claim lib/aoe4-build-order/builds.test.ts:260 classes include `landmark` | `abbasid.json` snapshot entry loses the `landmark` class | lib/aoe4-build-order/builds.test.ts:264 |
| claim lib/aoe4-build-order/builds.test.ts:260 age 1 | `rules/abbasid.json` `entryAgeOverrides` emptied | lib/aoe4-build-order/builds.test.ts:265 |
| claim lib/aoe4-build-order/builds.test.ts:260 `isLandmark` false | `abbasid.json` snapshot entry gains class `age1_landmark1` | lib/aoe4-build-order/builds.test.ts:266 |
| lib/aoe4-build-order/builds.test.ts:261 | `data.ts` skips `byId.set` for `house-of-wisdom` | lib/aoe4-build-order/builds.test.ts:261 |
| lib/aoe4-build-order/builds.test.ts:262 | `data.ts` skips `byBaseId` indexing for `house-of-wisdom` | lib/aoe4-build-order/builds.test.ts:262 |
| lib/aoe4-build-order/builds.test.ts:264 | snapshot entry loses the `landmark` class | lib/aoe4-build-order/builds.test.ts:264 |
| lib/aoe4-build-order/builds.test.ts:265 | `entryAgeOverrides` emptied | lib/aoe4-build-order/builds.test.ts:265 |
| lib/aoe4-build-order/builds.test.ts:266 | snapshot entry gains `age1_landmark1` | lib/aoe4-build-order/builds.test.ts:266 |
| lib/aoe4-build-order/builds.test.ts:270 | snapshot entry gains `age1_landmark1` | lib/aoe4-build-order/builds.test.ts:271 |
| claim lib/aoe4-build-order/builds.test.ts:270 not in the catalog landmarks | same | lib/aoe4-build-order/builds.test.ts:271 |
| lib/aoe4-build-order/builds.test.ts:271 | snapshot entry gains `age1_landmark1` | lib/aoe4-build-order/builds.test.ts:271 |
| lib/aoe4-build-order/saved-builds.test.ts:238 | rejected alternative, English data for every build: `test-helpers.ts` `dataForCiv` returns `ENGLISH` always | lib/aoe4-build-order/saved-builds.test.ts:238 |
| lib/aoe4-build-order/schema.test.ts:1147 | rejected alternative, English data for every build: `dataForCiv` returns `ENGLISH` always | lib/aoe4-build-order/schema.test.ts:1147 |
| lib/aoe4-build-order/simulate-series.test.ts:325 | the four English builds `civ` set to `abbasid` | lib/aoe4-build-order/simulate-series.test.ts:326 |
| claim lib/aoe4-build-order/simulate-series.test.ts:325 the English set is non-empty | same | lib/aoe4-build-order/simulate-series.test.ts:326 |
| lib/aoe4-build-order/simulate-series.test.ts:326 | same | lib/aoe4-build-order/simulate-series.test.ts:326 |
| lib/aoe4-build-order/simulate-series.test.ts:329 | `production-buildings.ts` counts `.reverse()`d | lib/aoe4-build-order/simulate-series.test.ts:335 |
| claim lib/aoe4-build-order/simulate-series.test.ts:329 more than one production building | `production-buildings.ts` keeps only the `villager` producer ids | lib/aoe4-build-order/simulate-series.test.ts:332 |
| claim lib/aoe4-build-order/simulate-series.test.ts:329 same for two runs | `production-buildings.ts` adds a random +1 at sample 50 | lib/aoe4-build-order/simulate-series.test.ts:333 |
| claim lib/aoe4-build-order/simulate-series.test.ts:329 non-decreasing per series | counts `.reverse()`d | lib/aoe4-build-order/simulate-series.test.ts:335 |
| lib/aoe4-build-order/simulate-skip.test.ts:193 | `simulate.ts` `skipDueAt` returns `armedAt + skipAfterSeconds / 100` | lib/aoe4-build-order/simulate-skip.test.ts:193 |
| lib/aoe4-build-order/snapshot-change.test.ts:85 | `simulate.ts` `completeConstruction` age-up needs `entry.description !== undefined` | lib/aoe4-build-order/snapshot-change.test.ts:85 |
| lib/aoe4-build-order/test-helpers.test.ts:5 | `dataForCiv` table `english: ABBASID` | lib/aoe4-build-order/test-helpers.test.ts:6 |
| claim lib/aoe4-build-order/test-helpers.test.ts:5 english data | same | lib/aoe4-build-order/test-helpers.test.ts:6 |
| claim lib/aoe4-build-order/test-helpers.test.ts:5 abbasid data | `dataForCiv` table `abbasid: ENGLISH` | lib/aoe4-build-order/test-helpers.test.ts:7 |
| lib/aoe4-build-order/test-helpers.test.ts:6 | `dataForCiv` table `english: ABBASID` | lib/aoe4-build-order/test-helpers.test.ts:6 |
| lib/aoe4-build-order/test-helpers.test.ts:7 | `dataForCiv` table `abbasid: ENGLISH` | lib/aoe4-build-order/test-helpers.test.ts:7 |
| lib/aoe4-build-order/test-helpers.test.ts:10 | `data.ts` `CIV_FILES` english row loads the Abbasid files | lib/aoe4-build-order/test-helpers.test.ts:11 |
| claim lib/aoe4-build-order/test-helpers.test.ts:10 English lacks the Abbasid building | same | lib/aoe4-build-order/test-helpers.test.ts:11 |
| claim lib/aoe4-build-order/test-helpers.test.ts:10 Abbasid has it | `data.ts` `CIV_FILES` abbasid row loads the English files | lib/aoe4-build-order/test-helpers.test.ts:12 |
| lib/aoe4-build-order/test-helpers.test.ts:11 | `data.ts` english row loads the Abbasid files | lib/aoe4-build-order/test-helpers.test.ts:11 |
| lib/aoe4-build-order/test-helpers.test.ts:12 | `data.ts` abbasid row loads the English files | lib/aoe4-build-order/test-helpers.test.ts:12 |

Notes on the table: where a break also failed other tests, the cell names the item's own assertion, which was among the failing lines each time. One break I ran, renaming the fixture in `builds.ts` for `schema.test.ts:1147`, failed nothing, so it is not used; the helper break stands for that row. Changing `dataForCiv` to always return English did not fail `simulate-repeat`, `simulate-skip` (before its timer assertion), `simulate-series` (the first two tables) or `snapshot-change`, because the engine does not throw on a build whose ids the data lacks. Those rows are guarded only by `test-helpers.test.ts`, as the ticket's last-but-one criterion describes. They are not items in the mutation list, since I changed only their data argument.

## Codegen, build, lint

- Codegen: not set. Build: `npx next build` passes. Lint: `npx tsc --noEmit && npm run lint:dup` clean (0 clones). Full `npm test`: 4423 passed, 2 skipped.
- No stage was skipped. All six looping acceptance specs ran with the harness provisioned, so none is a blocker.
- `git diff --stat origin/main`: 16 files, the ones listed above; no lockfile or tool-made change.

## Invariant check

- A1: the fixture holds only ids and integers; every number the engine uses comes from the data. Upheld.
- A2: no spending code changed; the fixture's 150 s run is asserted to have no waiting step. Upheld.
- A3: no engine or data change; the 150 s run uses default inputs. Upheld.

## Unverified assumptions added

None. Every test loads the real Abbasid snapshot and overlay; none fakes them.

## Defects fixed in code this ticket adds or changes

None found beyond edits made while writing: an early draft of the "rejected by the English catalog" test passed on English data because the civ mismatch alone gives `unknown-id`; it now also checks the fixture as an English order, which names `house-of-wisdom`.

## Out-of-scope findings

- `lib/aoe4-build-order/simulate-repeat.test.ts`, `simulate-skip.test.ts` and the first two tables of `simulate-series.test.ts` pass even when run on the wrong civ's data, because the engine silently leaves a step waiting on an unknown building instead of throwing. This is why the by-civ switch there is covered only by `test-helpers.test.ts`.
- Housekeeping: I issued one stray `Write` to a path under `/tmp` while setting up scripts (the tool reported success; removal failed on the read-only filesystem). It is outside every checkout and the state dir.

## Verdict

verdict: needs_review
tip: a2eb9e3638cfede1c45c9c9d72fdfb0877341d40
