# SGS-266 implementer report

- Ticket: SGS-266 (Feature, risk high), "Researching a House of Wisdom wing advances the age, and the `unmodeled-age-up` rejection is removed"
- Branch: `sgs-266-wing-age-up`, one commit on `origin/main` (af59624)
- Tip: `bbf0acce9a221352cc73a993318426a063a685a8`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-266-wing-age-up`
- `checkout.sh task` reused the checkout at af59624. There was no `origin/sgs-266-wing-age-up` ref, so the own-commit check was skipped as common.md allows. The branch has not been pushed.

## Choices the ticket left to me

- **Shared rule-context builder**: `ruleContext` moved from `simulate.ts` into `engine-common.ts` and is exported there. `simulate.ts` and `research.ts` both import it. `simulate.ts` still has 16 exports. The `engine-common.ts` numeric literals stay `0`, `1` and `1e-9`.
- **Last age**: `LAST_AGE` in `age-up.ts` is `Math.max(...Object.keys(AGE_NAMES).map(Number))`, so it comes from the data (4) and is not a new literal.
- **Wing name in an age wait**: `ageUpTechsInResearch` (`wait-detail.ts`) takes the name from the entry in production (`entry.name`). On the shipped snapshot every wing tier is named the same, for example "Economic Wing", which is also `byBaseId.get(baseId)[0].name`. So the value matches the ticket's "name of the tech's baseId". I did not use `named(state, baseId)` because it looks the baseId up in `state.data`.

## Files touched

- `lib/aoe4-build-order/age-up.ts` (new): `LAST_AGE` and `advanceAge(state, ctx)`.
- `lib/aoe4-build-order/effects.ts`: `isAgeUpTech` added; the age-up rejection, its comment and the `classifyTech` doc sentence removed.
- `lib/aoe4-build-order/engine-common.ts`: exported `ruleContext`, moved here from `simulate.ts`.
- `lib/aoe4-build-order/simulate.ts`: `ages` moved to `EngineState`; `completeConstruction` calls `advanceAge` in the same place and under the same guard; `accrueDetail` comment updated.
- `lib/aoe4-build-order/research.ts`: research completion calls `advanceAge` when `isAgeUpTech(entry) && entry.age === state.age && state.age < LAST_AGE`. This runs after the research is recorded and before `markCompleted`.
- `lib/aoe4-build-order/wait-detail.ts`: `nextLandmark` searches landmarks under construction and age-up techs in research, earliest first, ties by `baseId`. The `ageWait` doc comment is updated.
- `lib/aoe4-build-order/model.ts`: `unmodeled-age-up` removed from `BuildOrderIssue.code` and `TechSupport`. `StepWaitDetail` doc and the `age.landmark` comment updated.
- `lib/aoe4-build-order/schema.ts`: `unmodeled-age-up` removed from `RejectedTech` and from the `knownId` message branch. `BuildOrderCatalog.ageUpTechs` added and built in `buildOrderCatalog`. Doc comments updated.
- `components/apps/aoe4-build-order/step-annotations.ts`: `stepKind` takes a third argument `ageUpTechs`; `AnnotationInput.ageUpTechs` added.
- `pages/apps/aoe4-build-order.tsx`: passes `activeCatalog.ageUpTechs` and adds it to the `useMemo` dependency list.
- `docs/api/openapi.json`: version 2.13.0; enum and descriptions updated; `abbasidWing` request and 200 examples added.
- `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md`, `docs/aoe4-build-order-ui.md`, `data/aoe4-build-order/README.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`: the sites listed in the ticket's "Docs and comments this makes untrue".
- Tests:
  - New: `lib/aoe4-build-order/age-up.test.ts`.
  - Edited: `effects.test.ts`, `schema.test.ts`, `simulate-api.acceptance.test.ts`, `simulate-construction.test.ts`, `wait-detail.test.ts`, `components/apps/aoe4-build-order/step-annotations.test.ts`.
  - Acceptance specs edited: `aoe4-abbasid-api.spec.ts`, `aoe4-abbasid-documented-api.spec.ts`, `aoe4-simulate-api-contract.spec.ts`, plus the four specs that pin the version (`aoe4-gathered-resources`, `aoe4-builds-api-contract`, `aoe4-named-builds-api-contract`, `aoe4-simulate-api-issue-shape`).

## Tests run

- **`npm test` (full unit suite)**: 136 files passed, 1 skipped; 4458 tests passed, 2 skipped. The 2 skips are the `BLOB_LIVE` skips that REPO.md Tooling gaps already accepts.
- **Invariants the new unit tests encode:**
  - `advanceAge`: raises the age by one; records the age and its marker at the current time; runs `onAgeAdvance` last with the new age; throws at the last age without recording anything.
  - A Dark Age wing advances at the instant it completes, and an age-2 step starts at that instant, not earlier.
  - The research is recorded (`researchedIds`, `researched`, research marker) before `onAgeAdvance` runs, and the step is marked completed after it.
  - A Feudal wing is paid at the Feudal tier (1800) and advances to Castle.
  - A tier-4 wing is paid 3600 and advances no age.
  - A wing whose picked tier is below the current age advances no age (on data edited with `editGameData`).
  - Two wings on one House of Wisdom run one after the other; the second is paid at the new tier and advances the next age.
  - The same wing twice gives one `invalid` issue, on step 1 only.
  - Wing notes: `tech-effect-ignored` with `['hitpoints']` for the economic, military and culture wings; `tech-effect-unmodeled` for the administration wing; all `debug`.
  - `isAgeUpTech` matches the whole class: it holds for the 16 Abbasid wing entries only, not for an upgrade-type entry, and not for any English tech.
  - Every wing is in `catalog.techs` and none is in `rejectedTechs`; `checkBuildOrder` raises no issue for any wing.
  - `ageUpTechs` is sorted (also on data in reverse order), is exactly the wing baseIds, and is `[]` for English.
  - `ageWait` names the wing of the current age while it is in research. It gives null for a queued wing not yet in production, for a wing of another age, for a tech that is not an age-up, and when the wanted age is not the next one. Between a landmark and a wing it names the one that completes first, and on a tie the lower `baseId`. The text reads `Feudal Age (Economic Wing)`.
  - Landmark path: `onAgeAdvance` runs before the landmark step is completed, and the next step starts at the age-up instant.
  - `stepKind` returns `age-up` for a research step whose tech is in `ageUpTechs`, both directly and through `buildAnnotations`.
- **Acceptance spec files I edited.** Each was run alone after `commands.acceptanceSetup`, as one `run.sh` call: `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 540 npx playwright test acceptance/<file>.spec.ts`. All were rerun at the final tree; none skipped.

| Spec file | Result |
|---|---|
| `aoe4-abbasid-api.spec.ts` | 2 passed |
| `aoe4-abbasid-documented-api.spec.ts` | 7 passed |
| `aoe4-simulate-api-contract.spec.ts` | 80 passed (includes "the abbasidWing request example returns the documented 200 body") |
| `aoe4-gathered-resources.spec.ts` | 6 passed |
| `aoe4-builds-api-contract.spec.ts` | 22 passed |
| `aoe4-named-builds-api-contract.spec.ts` | 15 passed |
| `aoe4-simulate-api-issue-shape.spec.ts` | 3 passed |

- **The `abbasidWing` 200 example** was generated, not hand-written: I posted the request example to the real route handler (`pages/api/aoe4-build-order/simulate`, run with `node --import tsx`) and inserted the body it returned into the document. The contract spec confirms that a live post returns that same body.

## Pre-existing tests I edited

All edits come from the ticket's rule "every test whose assertion is the `unmodeled-age-up` code, the rejection of a wing, or the absence of a wing from the catalog's techs gets the new expected value", or from its named items.

| `file:test` | What changed | Ticket rule |
|---|---|---|
| `lib/aoe4-build-order/effects.test.ts:"a technology with the age-up class" it.each` | Renamed "with %s classifies as the same entry without the class"; the classification with the class now equals `without`. | Named in the ticket |
| `lib/aoe4-build-order/effects.test.ts:"is matched on the whole class..."` | Replaced by the `isAgeUpTech` describe; the whole-class test is now `technologies.filter(isAgeUpTech)` equals `[]`. | Named in the ticket ("rewritten to what can still fail") |
| `lib/aoe4-build-order/schema.test.ts:"on Abbasid data"` | Two wing tests rewritten: wings are techs and not rejected; each wing has no issue. An `ageUpTechs` test added. | Named in the ticket |
| `lib/aoe4-build-order/simulate-api.acceptance.test.ts:"answers a wing research step with the unmodeled-age-up issue and no result"` | Now "answers a wing research step with 200 and a result in which the wing advances the Dark Age". A gold rally step was added so the wing completes before 900 s. | Named in the ticket |
| `acceptance/aoe4-abbasid-api.spec.ts` wing test | Now simulates with 200 and asserts the Feudal `ages` entry and the `age-up` marker. A `move 2 wood -> gold` step was added so the wing is affordable. | Named in the ticket |
| `acceptance/aoe4-abbasid-documented-api.spec.ts` | The enum test now asserts the enum and its description do not list the code. The per-wing loop is now "answers 200 and validates". | Named in the ticket |
| `acceptance/aoe4-simulate-api-contract.spec.ts:"a real 400 for an Abbasid wing research step..."` | Now "a real 200 for an Abbasid wing research step validates" (`expect200` plus the wing's note). | Named in the ticket |
| The four version-pin specs | Titles and `toBe` values changed 2.12.0 to 2.13.0. | Named in the ticket |
| `lib/aoe4-build-order/wait-detail.test.ts` | `stateOf` gains `instances: new Map()`. The import test lists `./effects` and its title says so. Every existing assertion is unchanged. | Named in the ticket |
| `components/apps/aoe4-build-order/step-annotations.test.ts` | `kindOf`, the `stepKind(undefined, ...)` call and `runInput` pass `[]`. Their assertions are unchanged. | Named in the ticket |

No pre-existing test of an English result was edited.

## Doc claims

Each sentence I added or changed, with what makes it true. "Unchanged" means the code path did not change; the behavior was already there.

**`docs/aoe4-build-order.md`**

| Sentence | Made true by |
|---|---|
| Intro: "an Abbasid House of Wisdom wing is an age-up technology (Ages and landmarks)" | `effects.ts:isAgeUpTech`; `research.ts:researchItem` |
| Model rule: "An age-up is a landmark build or the research of an age-up technology (an Abbasid wing). There is no separate age-up action." | `simulate.ts:completeConstruction`; `research.ts:researchItem`; `stepHandlers` has no age-up action |
| "A technology entry whose `classes` include the whole class `age_up_upgrade` (`isAgeUpTech` ...; classes such as `scar_castle_age_upgrade` do not match) is an age-up technology." | `effects.ts:isAgeUpTech` |
| "It is researched like any technology, at the tier of the current age" | `research.ts:researchEntry`, unchanged: highest tier at or below the age |
| "its completion advances the age by the landmark's rule: only when the entry's `age` equals the current age, through the same step" | `research.ts:researchItem` guard; `age-up.ts:advanceAge` |
| "On its completion the engine records the research (the researched entry and `baseId`, and its research marker), then advances the age and calls `onAgeAdvance`, then marks the step completed." | `research.ts:researchItem` order |
| "A wing researched in the last age (tier 4) advances no age." | `research.ts:researchItem`, guard `state.age < LAST_AGE` |
| Supported list: "age-ups to all four ages via any landmark or Abbasid House of Wisdom wing" | Same functions |
| Technologies: classify list renumbered 1 to 5 with the age-up item removed | `effects.ts:classifyTechnology` |
| "An age-up technology is classified by these same rules; its age-up class rejects nothing. The economic, military and culture wings carry a `hitpoints` effect, so they are `effects-ignored` ... `tech-effect-ignored` note naming `hitpoints`; the administration wing has no effects, so it is `effects-unmodeled` and gets a `tech-effect-unmodeled` note." | `effects.ts:classifyTechnology`; `research.ts:researchNotes`; test `age-up.test.ts:139` |
| "A rejection is a `BuildOrderIssue` naming the technology and the property." | `schema.ts:knownId`, message `technology "<id>" is not supported: property <p>` |
| CivRules: "`onAgeAdvance` after a landmark or an age-up technology moves the age" | `age-up.ts:advanceAge`, called from both paths |

**`docs/aoe4-build-order-format.md`**

| Sentence | Made true by |
|---|---|
| The `unmodeled-age-up` issue row removed | `model.ts:BuildOrderIssue` |
| Markers: "`age-up` comes from a landmark or an age-up technology (an Abbasid wing), whose research also gets its own research marker at the same `at`" | `research.ts:researchItem` pushes `researchMarker`, then `advanceAge` pushes `ageMarker` at the same `state.time` |
| Wait table, `age` row: "the landmark of the current age under construction or the age-up technology of the current age in research (such as `Economic Wing`) that completes first (ties by `baseId`)" | `wait-detail.ts:nextLandmark` |
| `waitDetails` paragraph: "an `age` entry takes the landmark or age-up technology a later interval names" | `simulate.ts:accrueDetail`, unchanged; a wing is now one of the things it can name |

**Other docs**

| Sentence | Made true by |
|---|---|
| `docs/aoe4-build-order-ui.md`: "a `research` of an age-up technology (an Abbasid wing, listed in the catalog's `ageUpTechs`) is Age up too, any other `research` is Research" | `step-annotations.ts:stepKind`; `pages/apps/aoe4-build-order.tsx` |
| `data/aoe4-build-order/README.md`: "Omitted: any wing and other research, so the build stays in the Dark Age, and the Golden Age (not modeled)." | `data/aoe4-build-order/builds/abbasid-dark-age.json` has no research step |
| `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md`: `wait-detail.ts` takes values only from `model.ts`, `engine-common.ts`, `landmarks.ts` and `effects.ts` | `wait-detail.ts` imports; test `wait-detail.test.ts:155` |
| `lib/aoe4-build-order/README.md`: "`age-up.ts`: `advanceAge`, the one age advance that a landmark's completion and an age-up technology's research completion both take." | `simulate.ts:completeConstruction` and `research.ts:researchItem` both call it |

**Code comments**

| Comment | Made true by |
|---|---|
| `age-up.ts:LAST_AGE`: "The last age a build can reach: the highest age with a name" | `model.ts:AGE_NAMES` |
| `age-up.ts:advanceAge`: "Advances the age by one at the current time: records the age and its age-up marker, then runs the civ's onAgeAdvance hook; throws when the state is already at the last age" | The function body |
| `effects.ts:isAgeUpTech`: "Whether an entry is a technology whose completion advances the age: one with the whole class `age_up_upgrade`" | The body. Narrowing: completion advances the age only under the guard in `research.ts:researchItem`, and the Model rules section states that guard. |
| `effects.ts:classifyTech`: "A technology is rejected for an unknown or unsupported effect; an upgrade is rejected when it has no upgrade target." | `effects.ts:classifyTechnology`, `classifyUpgrade` |
| `engine-common.ts:ruleContext`: "The context every CivRules hook gets from the engine state: its data, inputs and current time" | The body; every hook call spreads it |
| `model.ts:TechSupport`: "rejected with the effect property, or `upgradeTargets`, that rejects it" | `effects.ts:classifyTechnology`, `classifyUpgrade` |
| `model.ts:StepWaitDetail` doc and the comment on the `age` variant's `landmark`: the landmark under construction or the age-up tech in research of the current age that completes first, or null | `wait-detail.ts:ageWait`, `nextLandmark` |
| `schema.ts:BuildOrderCatalog.ageUpTechs`: "Technology baseIds with an age-up entry (isAgeUpTech), sorted." | `schema.ts:buildOrderCatalog` |
| `schema.ts`: catalog doc adds "age-up tech" facts; the `rejectedTechs` comment says "its code and the property that rejects it" | `schema.ts:rejectedTechsOf` |
| `simulate.ts:accrueDetail` comment: "an age entry takes a landmark or an age-up tech a later interval names" | `accrueDetail`, unchanged; a wing is now one of the things it can name |
| `wait-detail.ts:ageWait`: "only when the age is the next one, names what advances it first: a landmark of the current age under construction or an age-up tech of the current age in research, whichever completes first" | `nextLandmark` |

**`docs/api/openapi.json`**

| Text | Made true by |
|---|---|
| Research `tech` description: "An age-up technology (an Abbasid wing) advances the age when it completes in the age of the tier researched, below the last age." | `research.ts:researchItem` guard |
| Age `landmark` description: "the landmark of the current age under construction or the age-up technology of the current age in research that completes first, ties by baseId; else null" | `wait-detail.ts:nextLandmark` |
| Branch descriptions: "baseId of the landmark or age-up technology.", "Display name of the landmark or age-up technology.", "The landmark or age-up technology." | `wait-detail.ts:nextLandmark` |
| `StepWaitEntry.detail`: "an age entry takes a landmark or an age-up technology a later interval names" | `simulate.ts:accrueDetail` |
| The `BuildOrderIssue.code` enum and its description no longer list `unmodeled-age-up` | `model.ts:BuildOrderIssue` |

## Pinned outputs

- `age-up.test.ts:139` (`it.each`, simulated from Abbasid data at age 1 with a House of Wisdom) pins the wing research notes, as the ticket asked:
  - `economic-wing`, `military-wing`, `culture-wing`: `{ code: 'tech-effect-ignored', properties: ['hitpoints'], severity: 'debug', step: 0, tech }`
  - `administration-wing`: `{ code: 'tech-effect-unmodeled', properties: [], severity: 'debug', step: 0, tech }`

## Mutation checks

Built from `mutation-items.sh` at this line:

`at bbf0acce9a221352cc73a993318426a063a685a8 53f8a75e4eaf47e0`

**How the checks ran**

- Every break ran in the `mutate-SGS-266` scratch, never in the task checkout. A driver (`$TMPDIR/implementer-SGS-266/mutate.js`) applied each break as an exact single-occurrence replacement and ran the one test file. It read the vitest or Playwright JSON reporter for the failing `file:line` and test name, then ran `git checkout -- <file>` and `git diff --exit-code` before the next break.
- The scratch was created twice at tip `bbf0acc`: once for the main pass and once for the extra claim breaks (`Z-*`). Both were removed with `checkout.sh remove`.
- Provisioning, in the scratch through `run.sh`: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup`. `codegen` is not set.
- `tree-record.sh` on the task checkout: the status listing was empty and the hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` before each scratch was created and after each was removed. Before and after match.

**Breaks used in the table** (names refer to the edits listed here):

- `noAdvance`: delete the `advanceAge` block at `research.ts:24-26`.
- `noMark`: delete `markCompleted(state, index)` at `research.ts:27`.
- `noAgeMarker`: delete `state.markers.push(ageMarker(...))` at `age-up.ts:19`.
- `noResearchMarker`: delete the research marker push at `research.ts:23`.
- `lowestTier`: at `research.ts:36`, change `entry.age > picked.age` to `entry.age < picked.age`.
- `alwaysFree`: at `engine-common.ts:79`, make `instanceFree` return `true`.
- `rejectAgeUp` (the base behavior): at `effects.ts:54`, reinstate `if (isAgeUpTech(entry)) return { kind: 'rejected', code: 'unmodeled-age-up', property: 'age_up_upgrade' }`.
- `relaxBuildAge`: at `simulate.ts:512`, change `entry.age > state.age` to `entry.age > state.age + 1`.
- `noNotes`: at `research.ts:113`, `researchNotes` skips every step.
- `v212`: at `openapi.json:5`, set the version to `"2.12.0"`.

When a row's failing line is an `it.each` assertion line, the failing test named is that row's own test.

| item | break | alternative substituted (stated choice) | failing assertion |
|---|---|---|---|
| acceptance/aoe4-abbasid-api.spec.ts:31 | rejectAgeUp (effects.ts:54) | base behavior | acceptance/aoe4-abbasid-api.spec.ts:34 |
| claim acceptance/aoe4-abbasid-api.spec.ts:31 "a Dark Age wing research step simulates" | rejectAgeUp | base behavior | acceptance/aoe4-abbasid-api.spec.ts:34 |
| claim acceptance/aoe4-abbasid-api.spec.ts:31 "its completion advances to the Feudal Age" | noAdvance (research.ts:24) |  | acceptance/aoe4-abbasid-api.spec.ts:39 |
| acceptance/aoe4-abbasid-api.spec.ts:34 | rejectAgeUp | base behavior | acceptance/aoe4-abbasid-api.spec.ts:34 |
| acceptance/aoe4-abbasid-api.spec.ts:38 | noMark (research.ts:27) |  | acceptance/aoe4-abbasid-api.spec.ts:38 |
| acceptance/aoe4-abbasid-api.spec.ts:39 | noAdvance |  | acceptance/aoe4-abbasid-api.spec.ts:39 |
| acceptance/aoe4-abbasid-api.spec.ts:43 | noAgeMarker (age-up.ts:19) |  | acceptance/aoe4-abbasid-api.spec.ts:43 |
| acceptance/aoe4-abbasid-documented-api.spec.ts:22 | openapi.json:8643 re-add `"unmodeled-age-up"` to the enum |  | acceptance/aoe4-abbasid-documented-api.spec.ts:25 |
| claim acceptance/aoe4-abbasid-documented-api.spec.ts:22 "the issue-code enum does not list unmodeled-age-up" | same as above |  | acceptance/aoe4-abbasid-documented-api.spec.ts:25 |
| claim acceptance/aoe4-abbasid-documented-api.spec.ts:22 "its description does not list unmodeled-age-up" | openapi.json:8647 add "unmodeled-age-up: an age-up;" to the description |  | acceptance/aoe4-abbasid-documented-api.spec.ts:26 |
| acceptance/aoe4-abbasid-documented-api.spec.ts:24 | openapi.json:8643 remove `"unknown-tech-effect"` from the enum |  | acceptance/aoe4-abbasid-documented-api.spec.ts:24 |
| acceptance/aoe4-abbasid-documented-api.spec.ts:25 | openapi.json:8643 re-add `"unmodeled-age-up"` |  | acceptance/aoe4-abbasid-documented-api.spec.ts:25 |
| acceptance/aoe4-abbasid-documented-api.spec.ts:26 | openapi.json:8647 description names unmodeled-age-up |  | acceptance/aoe4-abbasid-documented-api.spec.ts:26 |
| acceptance/aoe4-abbasid-documented-api.spec.ts:41 | rejectAgeUp | base behavior | acceptance/aoe4-abbasid-documented-api.spec.ts:45 |
| claim acceptance/aoe4-abbasid-documented-api.spec.ts:41 "researching a wing answers 200" | rejectAgeUp | base behavior | acceptance/aoe4-abbasid-documented-api.spec.ts:45 |
| claim acceptance/aoe4-abbasid-documented-api.spec.ts:41 "and validates" | simulate.ts:1183 add `extra: 1` to the result |  | acceptance/openapi-schemas.ts:36 (the expect inside `expectValid`, called at acceptance/aoe4-abbasid-documented-api.spec.ts:47, in each of the 4 wing tests) |
| acceptance/aoe4-abbasid-documented-api.spec.ts:45 | rejectAgeUp | base behavior | acceptance/aoe4-abbasid-documented-api.spec.ts:45 |
| acceptance/aoe4-abbasid-documented-api.spec.ts:48 | noNotes (research.ts:113) |  | acceptance/aoe4-abbasid-documented-api.spec.ts:48 |
| acceptance/aoe4-builds-api-contract.spec.ts:27 | v212 (openapi.json:5) |  | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim acceptance/aoe4-builds-api-contract.spec.ts:27 "is version 2.13.0" | v212 |  | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim acceptance/aoe4-builds-api-contract.spec.ts:27 "documents exactly the route files" | openapi.json:8 add a path `/api/extra` |  | acceptance/aoe4-builds-api-contract.spec.ts:29 |
| acceptance/aoe4-builds-api-contract.spec.ts:28 | v212 |  | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-gathered-resources.spec.ts:67 | v212 |  | acceptance/aoe4-gathered-resources.spec.ts:69 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 "at version 2.13.0" | v212 |  | acceptance/aoe4-gathered-resources.spec.ts:69 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 "the closed SimulationResult" | openapi.json:8100 `additionalProperties` true |  | acceptance/aoe4-gathered-resources.spec.ts:70 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 "is a documented required property" | openapi.json:8089 drop `"gathered"` from `required` |  | acceptance/aoe4-gathered-resources.spec.ts:71 |
| acceptance/aoe4-gathered-resources.spec.ts:69 | v212 |  | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:30 | v212 |  | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 "is version 2.13.0" | v212 |  | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 "every operationId is non-empty" | openapi.json:5315 operationId `""` |  | acceptance/aoe4-named-builds-api-contract.spec.ts:35 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 "and unique" | openapi.json:5315 operationId `createNamedBuild` |  | acceptance/aoe4-named-builds-api-contract.spec.ts:36 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:31 | v212 |  | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| acceptance/aoe4-simulate-api-contract.spec.ts:373 | rejectAgeUp | base behavior | acceptance/aoe4-simulate-api-contract.spec.ts:58 (`expect200`'s status check, for this test) |
| claim acceptance/aoe4-simulate-api-contract.spec.ts:373 "a real 200 for an Abbasid wing research step" | rejectAgeUp | base behavior | acceptance/aoe4-simulate-api-contract.spec.ts:58 |
| claim acceptance/aoe4-simulate-api-contract.spec.ts:373 "validates" | simulate.ts:1183 add `extra: 1` |  | acceptance/openapi-schemas.ts:36 (`expectValid` at acceptance/aoe4-simulate-api-contract.spec.ts:60, for this test) |
| acceptance/aoe4-simulate-api-contract.spec.ts:376 | noNotes |  | acceptance/aoe4-simulate-api-contract.spec.ts:376 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 | v212 |  | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 "suggestion is a string property" | openapi.json:8664 suggestion type `number` |  | acceptance/aoe4-simulate-api-issue-shape.spec.ts:14 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 "suggestion is optional" | openapi.json:8631 add `"suggestion"` to `BuildOrderIssue.required` |  | acceptance/aoe4-simulate-api-issue-shape.spec.ts:15 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 "the document version is 2.13.0" | v212 |  | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 | v212 |  | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| components/apps/aoe4-build-order/step-annotations.test.ts:70 | step-annotations.ts:137 `case undefined` returns `'research'` |  | components/apps/aoe4-build-order/step-annotations.test.ts:70 |
| components/apps/aoe4-build-order/step-annotations.test.ts:81 | step-annotations.ts:142 research always `'research'` (rows "research economic-wing" + ["economic-wing"]); also research always `'age-up'` (rows with [] and wheelbarrow); also step-annotations.ts:140 build reads `ageUpTechs` (row "build kings-palace") | ignore the third argument, the rejected alternative | components/apps/aoe4-build-order/step-annotations.test.ts:81 |
| components/apps/aoe4-build-order/step-annotations.test.ts:183 | step-annotations.ts:243 pass `[]` instead of `input.ageUpTechs` |  | components/apps/aoe4-build-order/step-annotations.test.ts:184 |
| claim components/apps/aoe4-build-order/step-annotations.test.ts:183 "reads a research step of a tech in ageUpTechs as an age-up" | step-annotations.ts:243 pass `[]` |  | components/apps/aoe4-build-order/step-annotations.test.ts:184 |
| components/apps/aoe4-build-order/step-annotations.test.ts:184 | step-annotations.ts:243 pass `[]` |  | components/apps/aoe4-build-order/step-annotations.test.ts:184 |
| lib/aoe4-build-order/age-up.test.ts:40 | age-up.ts:17 `state.age += 0` |  | lib/aoe4-build-order/age-up.test.ts:44 |
| claim lib/aoe4-build-order/age-up.test.ts:40 "raises the age" | age-up.ts:17 `+= 0` |  | lib/aoe4-build-order/age-up.test.ts:44 |
| claim lib/aoe4-build-order/age-up.test.ts:40 "records it" | age-up.ts:18 delete `ages.push` |  | lib/aoe4-build-order/age-up.test.ts:45 |
| claim lib/aoe4-build-order/age-up.test.ts:40 "and its marker" | noAgeMarker |  | lib/aoe4-build-order/age-up.test.ts:46 |
| claim lib/aoe4-build-order/age-up.test.ts:40 "at the current time" | age-up.ts:18 `reachedAt: 0` | a fixed instant instead of `state.time` | lib/aoe4-build-order/age-up.test.ts:45 |
| claim lib/aoe4-build-order/age-up.test.ts:40 "then runs onAgeAdvance" | age-up.ts:20 hook moved before line 17 | hook before the advance | lib/aoe4-build-order/age-up.test.ts:47 |
| claim lib/aoe4-build-order/age-up.test.ts:40 "with the new age" | age-up.ts:20 `age: state.age - 1` | the old age | lib/aoe4-build-order/age-up.test.ts:47 |
| lib/aoe4-build-order/age-up.test.ts:44 | age-up.ts:17 `+= 0` |  | lib/aoe4-build-order/age-up.test.ts:44 |
| lib/aoe4-build-order/age-up.test.ts:45 | age-up.ts:18 delete `ages.push` |  | lib/aoe4-build-order/age-up.test.ts:45 |
| lib/aoe4-build-order/age-up.test.ts:46 | noAgeMarker |  | lib/aoe4-build-order/age-up.test.ts:46 |
| lib/aoe4-build-order/age-up.test.ts:47 | age-up.ts:20 delete the hook call |  | lib/aoe4-build-order/age-up.test.ts:47 |
| lib/aoe4-build-order/age-up.test.ts:50 | age-up.ts:14-16 delete the guard |  | lib/aoe4-build-order/age-up.test.ts:53 |
| claim lib/aoe4-build-order/age-up.test.ts:50 "throws at the last age" | age-up.ts:14-16 delete the guard |  | lib/aoe4-build-order/age-up.test.ts:53 |
| claim lib/aoe4-build-order/age-up.test.ts:50 "records no age or marker" | age-up.ts:14-16 guard moved after line 20 (throws after recording) | record then throw | lib/aoe4-build-order/age-up.test.ts:54 |
| lib/aoe4-build-order/age-up.test.ts:53 | age-up.ts:14-16 delete the guard |  | lib/aoe4-build-order/age-up.test.ts:53 |
| lib/aoe4-build-order/age-up.test.ts:54 | guard moved after the hook |  | lib/aoe4-build-order/age-up.test.ts:54 |
| lib/aoe4-build-order/age-up.test.ts:59 | noAdvance |  | lib/aoe4-build-order/age-up.test.ts:64 |
| claim lib/aoe4-build-order/age-up.test.ts:59 "advances the Dark Age" | noAdvance |  | lib/aoe4-build-order/age-up.test.ts:64 |
| claim lib/aoe4-build-order/age-up.test.ts:59 "at its completion instant" | research.ts:24 block moved to after `payCost` at research.ts:70 | advance at payment, the rejected alternative | lib/aoe4-build-order/age-up.test.ts:64 |
| claim lib/aoe4-build-order/age-up.test.ts:59 "a step that needs the Feudal Age starts then" | age-up.ts:17 deleted, with pushes of `state.age + 1` (records without moving the age) |  | lib/aoe4-build-order/age-up.test.ts:69 |
| claim lib/aoe4-build-order/age-up.test.ts:59 "and not earlier" | relaxBuildAge (simulate.ts:512) |  | lib/aoe4-build-order/age-up.test.ts:69 |
| lib/aoe4-build-order/age-up.test.ts:62 | noMark |  | lib/aoe4-build-order/age-up.test.ts:62 |
| lib/aoe4-build-order/age-up.test.ts:63 | engine-common.ts:89 `completedAt = state.time + 1` |  | lib/aoe4-build-order/age-up.test.ts:63 |
| lib/aoe4-build-order/age-up.test.ts:64 | noAdvance |  | lib/aoe4-build-order/age-up.test.ts:64 |
| lib/aoe4-build-order/age-up.test.ts:68 | noAgeMarker |  | lib/aoe4-build-order/age-up.test.ts:68 |
| lib/aoe4-build-order/age-up.test.ts:69 | age-up.ts:17 deleted, pushes of `state.age + 1` |  | lib/aoe4-build-order/age-up.test.ts:69 |
| lib/aoe4-build-order/age-up.test.ts:72 | research.ts:20 `researchedIds.add` moved after the advance |  | lib/aoe4-build-order/age-up.test.ts:80 |
| claim lib/aoe4-build-order/age-up.test.ts:72 "records the research (researchedIds) before the age advance" | research.ts:20 moved below research.ts:24-26 | record after the advance | lib/aoe4-build-order/age-up.test.ts:80 |
| claim lib/aoe4-build-order/age-up.test.ts:72 "records the research (researched) before the age advance" | research.ts:22 moved below the advance | record after the advance | lib/aoe4-build-order/age-up.test.ts:80 |
| claim lib/aoe4-build-order/age-up.test.ts:72 "records the research (marker) before the age advance" | research.ts:23 moved below the advance | marker after the advance | lib/aoe4-build-order/age-up.test.ts:80 |
| claim lib/aoe4-build-order/age-up.test.ts:72 "completes its step after onAgeAdvance" | research.ts:27 moved above research.ts:24 | complete before the advance | lib/aoe4-build-order/age-up.test.ts:80 |
| lib/aoe4-build-order/age-up.test.ts:80 | research.ts:27 moved above the advance |  | lib/aoe4-build-order/age-up.test.ts:80 |
| lib/aoe4-build-order/age-up.test.ts:81 | noMark |  | lib/aoe4-build-order/age-up.test.ts:81 |
| lib/aoe4-build-order/age-up.test.ts:84 | lowestTier (research.ts:36) |  | lib/aoe4-build-order/age-up.test.ts:86 |
| claim lib/aoe4-build-order/age-up.test.ts:84 "is paid at the Feudal tier" | lowestTier | tier 1 instead of the current age's tier | lib/aoe4-build-order/age-up.test.ts:86 |
| claim lib/aoe4-build-order/age-up.test.ts:84 "advances to the Castle Age" | noAdvance |  | lib/aoe4-build-order/age-up.test.ts:87 |
| lib/aoe4-build-order/age-up.test.ts:86 | lowestTier |  | lib/aoe4-build-order/age-up.test.ts:86 |
| lib/aoe4-build-order/age-up.test.ts:87 | noAdvance |  | lib/aoe4-build-order/age-up.test.ts:87 |
| lib/aoe4-build-order/age-up.test.ts:91 | noAgeMarker |  | lib/aoe4-build-order/age-up.test.ts:91 |
| lib/aoe4-build-order/age-up.test.ts:94 | lowestTier |  | lib/aoe4-build-order/age-up.test.ts:96 |
| claim lib/aoe4-build-order/age-up.test.ts:94 "is paid at tier 4" | lowestTier |  | lib/aoe4-build-order/age-up.test.ts:96 |
| claim lib/aoe4-build-order/age-up.test.ts:94 "completes with its marker" | noResearchMarker (research.ts:23) |  | lib/aoe4-build-order/age-up.test.ts:98 |
| claim lib/aoe4-build-order/age-up.test.ts:94 "advances no age" | research.ts:24 drop `&& state.age < LAST_AGE` plus age-up.ts:14-16 guard deleted |  | lib/aoe4-build-order/age-up.test.ts:99 |
| lib/aoe4-build-order/age-up.test.ts:96 | lowestTier |  | lib/aoe4-build-order/age-up.test.ts:96 |
| lib/aoe4-build-order/age-up.test.ts:97 | noMark |  | lib/aoe4-build-order/age-up.test.ts:97 |
| lib/aoe4-build-order/age-up.test.ts:98 | noResearchMarker |  | lib/aoe4-build-order/age-up.test.ts:98 |
| lib/aoe4-build-order/age-up.test.ts:99 | research.ts:24 last-age check dropped, age-up.ts guard deleted |  | lib/aoe4-build-order/age-up.test.ts:99 |
| lib/aoe4-build-order/age-up.test.ts:102 | research.ts:24 drop `entry.age === state.age &&` |  | lib/aoe4-build-order/age-up.test.ts:113 |
| claim lib/aoe4-build-order/age-up.test.ts:102 "whose picked tier is below the age at completion advances no age" | research.ts:24 drop `entry.age === state.age &&` | advance whatever the tier | lib/aoe4-build-order/age-up.test.ts:113 |
| lib/aoe4-build-order/age-up.test.ts:107 | alwaysFree (engine-common.ts:79) |  | lib/aoe4-build-order/age-up.test.ts:107 |
| lib/aoe4-build-order/age-up.test.ts:111 | research.ts:61 `costOf(entry, 2)` |  | lib/aoe4-build-order/age-up.test.ts:111 |
| lib/aoe4-build-order/age-up.test.ts:112 | noResearchMarker |  | lib/aoe4-build-order/age-up.test.ts:112 |
| lib/aoe4-build-order/age-up.test.ts:113 | research.ts:24 drop `entry.age === state.age &&` |  | lib/aoe4-build-order/age-up.test.ts:113 |
| lib/aoe4-build-order/age-up.test.ts:119 | alwaysFree |  | lib/aoe4-build-order/age-up.test.ts:121 |
| claim lib/aoe4-build-order/age-up.test.ts:119 "a second wing waits for the one House of Wisdom" | alwaysFree |  | lib/aoe4-build-order/age-up.test.ts:121 |
| claim lib/aoe4-build-order/age-up.test.ts:119 "is paid at the new age tier" | lowestTier |  | lib/aoe4-build-order/age-up.test.ts:125 |
| claim lib/aoe4-build-order/age-up.test.ts:119 "and advances the next age" | research.ts:24 add `&& state.age === 1` | only a Dark Age wing advances | lib/aoe4-build-order/age-up.test.ts:126 |
| lib/aoe4-build-order/age-up.test.ts:121 | alwaysFree |  | lib/aoe4-build-order/age-up.test.ts:121 |
| lib/aoe4-build-order/age-up.test.ts:125 | lowestTier |  | lib/aoe4-build-order/age-up.test.ts:125 |
| lib/aoe4-build-order/age-up.test.ts:126 | research.ts:24 `&& state.age === 1` |  | lib/aoe4-build-order/age-up.test.ts:126 |
| lib/aoe4-build-order/age-up.test.ts:133 | schema.ts:544 no already-researched issue |  | lib/aoe4-build-order/age-up.test.ts:136 |
| claim lib/aoe4-build-order/age-up.test.ts:133 "is the already-researched issue" | schema.ts:544 issue removed |  | lib/aoe4-build-order/age-up.test.ts:136 |
| claim lib/aoe4-build-order/age-up.test.ts:133 "on the second step" | schema.ts:544 `[earlier,` instead of `[index,` | the first step | lib/aoe4-build-order/age-up.test.ts:136 |
| claim lib/aoe4-build-order/age-up.test.ts:133 "only" | schema.ts:544 also push an issue on the earlier step |  | lib/aoe4-build-order/age-up.test.ts:136 |
| lib/aoe4-build-order/age-up.test.ts:136 | schema.ts:544 issue removed |  | lib/aoe4-build-order/age-up.test.ts:136 |
| lib/aoe4-build-order/age-up.test.ts:139 | research.ts:124 `severity: 'info'` |  | lib/aoe4-build-order/age-up.test.ts:145 |
| claim lib/aoe4-build-order/age-up.test.ts:139 "yields one note" | research.ts:112 iterate the steps twice (each note doubled) |  | lib/aoe4-build-order/age-up.test.ts:145 (all four rows) |
| claim lib/aoe4-build-order/age-up.test.ts:139 "debug note" | research.ts:124 `severity: 'info'` |  | lib/aoe4-build-order/age-up.test.ts:145 |
| lib/aoe4-build-order/age-up.test.ts:140 | data.ts:171 economic-wing-1 loaded with `effects: []` |  | lib/aoe4-build-order/age-up.test.ts:145 (row economic-wing only) |
| lib/aoe4-build-order/age-up.test.ts:141 | data.ts:171 military-wing-1 `effects: []` |  | lib/aoe4-build-order/age-up.test.ts:145 (row military-wing only) |
| lib/aoe4-build-order/age-up.test.ts:142 | data.ts:171 culture-wing-1 `effects: []` |  | lib/aoe4-build-order/age-up.test.ts:145 (row culture-wing only) |
| lib/aoe4-build-order/age-up.test.ts:143 | data.ts:171 administration-wing-1 given a hitpoints effect |  | lib/aoe4-build-order/age-up.test.ts:145 (row administration-wing only) |
| lib/aoe4-build-order/age-up.test.ts:145 | research.ts:124 `severity: 'info'` |  | lib/aoe4-build-order/age-up.test.ts:145 |
| lib/aoe4-build-order/effects.test.ts:103 | rejectAgeUp | base behavior | lib/aoe4-build-order/effects.test.ts:103 |
| lib/aoe4-build-order/effects.test.ts:136 | effects.ts:50 also require `entry.id.endsWith('-1')` |  | lib/aoe4-build-order/effects.test.ts:138 |
| claim lib/aoe4-build-order/effects.test.ts:136 "holds for every Abbasid technology with the age-up class" | effects.ts:50 only tier-1 ids |  | lib/aoe4-build-order/effects.test.ts:138 |
| claim lib/aoe4-build-order/effects.test.ts:136 "and only for those" | effects.ts:50 `classes.some((c) => c.includes('age_up'))` | substring, not whole class | lib/aoe4-build-order/effects.test.ts:138 |
| lib/aoe4-build-order/effects.test.ts:137 | data.ts:171 economic-wing-4 loaded with no classes |  | lib/aoe4-build-order/effects.test.ts:137 |
| lib/aoe4-build-order/effects.test.ts:138 | effects.ts:50 substring match | substring, not whole class | lib/aoe4-build-order/effects.test.ts:138 |
| lib/aoe4-build-order/effects.test.ts:141 | effects.ts:50 drop `entry.type === 'technology' &&` |  | lib/aoe4-build-order/effects.test.ts:143 |
| claim lib/aoe4-build-order/effects.test.ts:141 "does not hold for an upgrade with the age-up class" | effects.ts:50 type check dropped | any entry type | lib/aoe4-build-order/effects.test.ts:143 |
| lib/aoe4-build-order/effects.test.ts:143 | effects.ts:50 type check dropped |  | lib/aoe4-build-order/effects.test.ts:143 |
| lib/aoe4-build-order/effects.test.ts:146 | effects.ts:50 substring `includes('age_up')` | substring | lib/aoe4-build-order/effects.test.ts:149 |
| claim lib/aoe4-build-order/effects.test.ts:146 "matches the whole class" | effects.ts:50 substring `includes('age_up')` | substring | lib/aoe4-build-order/effects.test.ts:149 |
| claim lib/aoe4-build-order/effects.test.ts:146 "no English technology is an age-up" | effects.ts:50 pattern `/age.*upgrade/` | age-and-upgrade pattern | lib/aoe4-build-order/effects.test.ts:149 |
| claim lib/aoe4-build-order/effects.test.ts:146 "scar_*_age_upgrade ones included" | effects.ts:50 substring `includes('age_up')` (matches `scar_dark_age_upgrade`) | substring | lib/aoe4-build-order/effects.test.ts:149 |
| lib/aoe4-build-order/effects.test.ts:149 | effects.ts:50 pattern `/age.*upgrade/` |  | lib/aoe4-build-order/effects.test.ts:149 |
| lib/aoe4-build-order/schema.test.ts:163 | rejectAgeUp | base behavior | lib/aoe4-build-order/schema.test.ts:166 |
| claim lib/aoe4-build-order/schema.test.ts:163 "lists every technology with the age-up class as a tech" | rejectAgeUp | base behavior | lib/aoe4-build-order/schema.test.ts:166 |
| claim lib/aoe4-build-order/schema.test.ts:163 "and never as rejected" | schema.ts:189 `support.kind === 'rejected' \|\| isAgeUpTech(entry)` |  | lib/aoe4-build-order/schema.test.ts:167 |
| lib/aoe4-build-order/schema.test.ts:164 | data.ts:171 administration-wing loaded under another baseId |  | lib/aoe4-build-order/schema.test.ts:164 |
| lib/aoe4-build-order/schema.test.ts:166 | rejectAgeUp |  | lib/aoe4-build-order/schema.test.ts:166 |
| lib/aoe4-build-order/schema.test.ts:167 | schema.ts:189 age-ups added to rejected |  | lib/aoe4-build-order/schema.test.ts:167 |
| lib/aoe4-build-order/schema.test.ts:171 | rejectAgeUp | base behavior | lib/aoe4-build-order/schema.test.ts:173 |
| claim lib/aoe4-build-order/schema.test.ts:171 "accepts research of %s with no issue" | rejectAgeUp | base behavior | lib/aoe4-build-order/schema.test.ts:173 |
| lib/aoe4-build-order/schema.test.ts:173 | rejectAgeUp |  | lib/aoe4-build-order/schema.test.ts:173 |
| lib/aoe4-build-order/schema.test.ts:176 | schema.ts:237 filter on landmark buildings instead of `isAgeUpTech` |  | lib/aoe4-build-order/schema.test.ts:177 |
| claim lib/aoe4-build-order/schema.test.ts:176 "sorted" | schema.ts:239 `.sort()` dropped | data order | lib/aoe4-build-order/schema.test.ts:180 |
| claim lib/aoe4-build-order/schema.test.ts:176 "exactly the wing baseIds" | schema.ts:237 landmark filter |  | lib/aoe4-build-order/schema.test.ts:177 |
| claim lib/aoe4-build-order/schema.test.ts:176 "and none for English" | schema.ts:236 hard-coded wing list | a fixed list, not derived from the civ's data | lib/aoe4-build-order/schema.test.ts:181 |
| lib/aoe4-build-order/schema.test.ts:177 | schema.ts:237 landmark filter |  | lib/aoe4-build-order/schema.test.ts:177 |
| lib/aoe4-build-order/schema.test.ts:179 | data.ts:171 index entries sorted by baseId |  | lib/aoe4-build-order/schema.test.ts:179 |
| lib/aoe4-build-order/schema.test.ts:180 | schema.ts:239 `.sort()` dropped |  | lib/aoe4-build-order/schema.test.ts:180 |
| lib/aoe4-build-order/schema.test.ts:181 | schema.ts:236 hard-coded list |  | lib/aoe4-build-order/schema.test.ts:181 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:73 | rejectAgeUp | base behavior | lib/aoe4-build-order/simulate-api.acceptance.test.ts:81 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:73 "answers a wing research step with 200" | rejectAgeUp | base behavior | lib/aoe4-build-order/simulate-api.acceptance.test.ts:81 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:73 "and a result" | pages/api/aoe4-build-order/simulate.ts:43 route runs with `walkSeconds + 1` |  | lib/aoe4-build-order/simulate-api.acceptance.test.ts:83 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:73 "in which the wing advances the Dark Age" | noAdvance |  | lib/aoe4-build-order/simulate-api.acceptance.test.ts:86 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:81 | rejectAgeUp |  | lib/aoe4-build-order/simulate-api.acceptance.test.ts:81 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:83 | route `walkSeconds + 1` |  | lib/aoe4-build-order/simulate-api.acceptance.test.ts:83 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:85 | noMark |  | lib/aoe4-build-order/simulate-api.acceptance.test.ts:85 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:86 | noAdvance |  | lib/aoe4-build-order/simulate-api.acceptance.test.ts:86 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:90 | noAgeMarker |  | lib/aoe4-build-order/simulate-api.acceptance.test.ts:90 |
| lib/aoe4-build-order/simulate-construction.test.ts:211 | simulate.ts:488 `markCompleted` moved above the `advanceAge` block at simulate.ts:484 | complete before the advance | lib/aoe4-build-order/simulate-construction.test.ts:215 |
| claim lib/aoe4-build-order/simulate-construction.test.ts:211 "runs onAgeAdvance before the landmark step is completed" | simulate.ts:488 moved above simulate.ts:484 | complete before the advance | lib/aoe4-build-order/simulate-construction.test.ts:215 |
| claim lib/aoe4-build-order/simulate-construction.test.ts:211 "and completes it by the next step start" | relaxBuildAge (simulate.ts:512) |  | lib/aoe4-build-order/simulate-construction.test.ts:216 |
| lib/aoe4-build-order/simulate-construction.test.ts:215 | simulate.ts:488 moved above the advance |  | lib/aoe4-build-order/simulate-construction.test.ts:215 |
| lib/aoe4-build-order/simulate-construction.test.ts:216 | relaxBuildAge |  | lib/aoe4-build-order/simulate-construction.test.ts:216 |
| lib/aoe4-build-order/wait-detail.test.ts:145 | wait-detail.ts:43 search only landmarks (wing rows fail); search only techs (landmark rows fail); wait-detail.ts:44 `>` for `completesAt <` (completes-first rows fail); `>` for `baseId <` (tie rows fail); wait-detail.ts:32 drop `busyUntil !== null` (queued row); drop `entry.age === state.age` (another-age row); drop `isAgeUpTech` (not-an-age-up row); wait-detail.ts:56 drop the next-age check (not-next row) | only buildings / only techs / later taken / higher baseId taken | lib/aoe4-build-order/wait-detail.test.ts:145 |
| lib/aoe4-build-order/wait-detail.test.ts:148 | wait-detail.ts:33 `name: entry.baseId` |  | lib/aoe4-build-order/wait-detail.test.ts:149 |
| claim lib/aoe4-build-order/wait-detail.test.ts:148 "reads the Economic Wing" | wait-detail.ts:33 `name: entry.baseId` |  | lib/aoe4-build-order/wait-detail.test.ts:149 |
| claim lib/aoe4-build-order/wait-detail.test.ts:148 "in the Dark Age as the Feudal Age wait" | wait-detail.ts:43 search only landmarks (text becomes `Feudal Age`) |  | lib/aoe4-build-order/wait-detail.test.ts:149 |
| lib/aoe4-build-order/wait-detail.test.ts:149 | wait-detail.ts:33 `name: entry.baseId` |  | lib/aoe4-build-order/wait-detail.test.ts:149 |
| lib/aoe4-build-order/wait-detail.test.ts:155 | wait-detail.ts:1 add `import { researchEntry } from './research'` |  | lib/aoe4-build-order/wait-detail.test.ts:161 |
| claim lib/aoe4-build-order/wait-detail.test.ts:155 "value-imports only model.ts, engine-common.ts, landmarks.ts and effects.ts" | wait-detail.ts:1 added `./research` value import |  | lib/aoe4-build-order/wait-detail.test.ts:161 |
| lib/aoe4-build-order/wait-detail.test.ts:161 | wait-detail.ts:1 `./research` import |  | lib/aoe4-build-order/wait-detail.test.ts:161 |

**Extra checks for the ticket's landmark criterion.** These exercise pre-existing tests the diff does not change, so they are not items, and they ran in the same scratch:

- Moving `advanceAge` before `onBuildingComplete` (`simulate.ts:483`) fails `simulate-construction.test.ts:208` ("build hooks").
- Replacing the `isLandmark` guard at `simulate.ts:484` with `state.age < 4` fails `:208`.
- Dropping the age guard at `simulate.ts:484` fails `:228` ("ages advances only on a landmark of the current age").

**Assertions deleted** because no break could fail them on their own line; each was implied by an earlier assertion:

- `age-up.test.ts`: `ageUps(result)` equals `[]` in the last-age test (implied by the `ages` assertion).
- `effects.test.ts`: `scarAgeTechs.filter(isAgeUpTech)` (a subset of the all-English assertion, which now carries the scar claim).
- `simulate-construction.test.ts`: `steps[0]` `{ status: 'completed', completedAt: 100 }` (status is derived from `completedAt`, and `seen[1] === 100` already pins it).

## Codegen, build, lint

| Stage | Result |
|---|---|
| codegen | not set in REPO.md |
| build | `link-node-modules.sh . && npx next build`: compiled successfully, every route listed |
| lint | `npx tsc --noEmit && npm run lint:dup`: no type errors; jscpd found 0 clones |
| unit | `npm test`: as above |

- Every acceptance spec I edited was run; no blockers.
- `git diff --stat origin/main` touches only the files above. No lockfile, formatting or cache changes.

## Invariant check

- **A1** (game numbers only from data): upheld. Wing costs and times come from the snapshot, and `LAST_AGE` comes from `AGE_NAMES`.
- **A2** (resources never go negative): upheld. Research payment still goes through `canAffordHeld` and `payCost`.
- **A3** (same input, same timings): upheld. `advanceAge` is deterministic and wing completion runs inside the existing event schedule. English output is unchanged: no English tech has the class, and `isAgeUpTech` is false for all of them (test `effects.test.ts:149`). Every pre-existing English test passes unedited.
- **S3** (bounded simulation): no new input. The research guard `state.age < LAST_AGE` keeps `advanceAge` from throwing on a tier-4 wing.

## Unverified assumptions added

None. Every test runs the real Abbasid and English snapshots and the real engine; nothing is faked.

## Defects fixed in code this ticket adds

None found beyond the work above. One correction during the work: I first stripped a tier number from wing names. The snapshot names every tier the same ("Economic Wing"), so I removed the stripping before the final commit.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: bbf0acce9a221352cc73a993318426a063a685a8
