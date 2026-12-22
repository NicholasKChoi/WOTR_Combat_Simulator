# SGS-266: Researching a House of Wisdom wing advances the age, and the `unmodeled-age-up` rejection is removed

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M19
- **Priority**: high
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none (the Abbasid snapshot's wing entries, the House of Wisdom, and the engine run for real in every test here; no test fakes an external service or library)
- **LOC estimate**: 120 (business logic: `age-up.ts` about 15, `effects.ts` `isAgeUpTech` and the removed rejection about 5, `research.ts` completion about 15, `wait-detail.ts` `nextLandmark` about 30, `simulate.ts` `completeConstruction` and `EngineState` about 10, `schema.ts` catalog and message about 15, `model.ts` types about 5, `step-annotations.ts` and the page about 8; tests, docs and OpenAPI excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: M19.1 and M19.5 of `MILESTONES.md`; the M19 design doc (Age-up techs, `advanceAge`, Wait detail, Catalog, Page, OpenAPI 2.13.0, Behavior rules "research wing" and "age wait", Defaults); outline A of the M19 plan (2026-12-21) with its design questions 1 to 5

## Context

Today every `age_up_upgrade` technology (the 16 Abbasid wing entries) is rejected as `unmodeled-age-up`, so an Abbasid build cannot leave the Dark Age. This ticket makes a wing a supported research whose completion advances the age through the same step a landmark's completion takes (`completeConstruction`, `simulate.ts`), so ages, chart markers, age waits, step kinds and age-up times need no second path; English has no age-up tech, so its results must not change. The stake is the engine's event loop and the public issue-code enum, hence `high`.

## Scope

All paths are under the repo root; code is read at `origin/main` (af59624 and later). Contract names are those of the M19 design doc (state dir, not in the code repo).

**Classification** (`lib/aoe4-build-order/effects.ts`):
- Add and export `isAgeUpTech(entry: SnapshotEntry): boolean`: true for an entry whose `type` is `technology` and whose `classes` include `age_up_upgrade` (the whole class, as `AGE_UP_CLASS` matches today), false for any other entry.
- Delete the age-up rejection at the top of `classifyTechnology` and its comment. An age-up tech falls through to the normal effect rules: the economic, military and culture wing entries (a `hitpoints` effect) become `effects-ignored`; the administration wing entries (no effects) become `effects-unmodeled`. Neither is a rejection, so `step-options.ts` lists every wing as a tech. Fix the `classifyTech` doc comment that says a technology is "rejected as an unmodeled age-up".
- Remove the code `unmodeled-age-up` everywhere it is a type or a value: `TechSupport` and `BuildOrderIssue.code` (`model.ts`), `RejectedTech` and the message branch in `knownId` (`schema.ts`), the error text "is an age-up the simulator does not model yet".

**One age advance** (`lib/aoe4-build-order/age-up.ts`, new): export `advanceAge(state: EngineState, ctx: CivRuleContext): void`. It raises `state.age` by one, appends `{ age, reachedAt: state.time }` to `state.ages`, appends `ageMarker(age, state.time)` to `state.markers`, then calls `state.rules.onAgeAdvance?.(state, { ...ctx, age: state.age })`; it throws when `state.age` is already the last age. There is no `source` parameter (plan Q1: `ageMarker` takes none and nothing would read it). The last age comes from the data's own ages (`AGE_NAMES` in `model.ts` or the highest entry age), not a new literal.
- `ages` moves from the private `Engine` interface to `EngineState` in `simulate.ts` (`readonly ages`, plan Q2); `completeConstruction` stops casting `state as Engine` and calls `advanceAge` in place of its four inline lines, in the same position (after `onBuildingComplete`, before `markCompleted`) and under the same guard (`entry.age === state.age && isLandmark(entry)`), so English output is identical.
- `research.ts` cannot import `simulate.ts` at runtime (`simulate.ts` builds `stepHandlers` from `researchHandler` at load). The context argument is the one `ruleContext` (`simulate.ts`) builds; a second hand-written copy is not allowed. `simulate.test.ts` "exports exactly the seam names" pins `simulate.ts` to 16 exports, so the shared builder lives in a module both import (for example `engine-common.ts`, whose numeric literals that test limits to 0, 1 and `1e-9`, or in the new `lib/aoe4-build-order/age-up.ts`), or `advanceAge` builds the context from `state` itself. The implementer picks one and records it.

**Research completion** (`research.ts`, `researchItem`'s `complete`): after `researchedIds`, `convertUnits`, `researched` and the research marker, and before `markCompleted`, call `advanceAge` when `isAgeUpTech(entry) && entry.age === state.age` and the age is below the last. Nothing else about research changes: `researchEntry` already picks the tier of the current age (wing tier N is paid in age N), and a wing researched in the last age only unlocks its techs.

**Age waits name a wing** (`wait-detail.ts`, `nextLandmark`): besides buildings under construction that `isLandmark`, a building instance whose in-production paid item (`paid[0]` with `busyUntil` set) is an age-up tech with `entry.age === state.age` counts, its completion time being `busyUntil` and its name that of the tech's `baseId` (plan Q3). The earliest completion wins across both sources, ties by `baseId` in code-unit order, as today. `ageWait` keeps its name and the `{ kind: 'age', age, landmark }` shape, so the text reads `Feudal Age (Economic Wing)`. `wait-detail.ts` takes `isAgeUpTech` from `effects.ts`, which holds only type imports, so it stays browser-safe.

**Catalog** (`schema.ts`, `BuildOrderCatalog` and `buildOrderCatalog`): add `ageUpTechs: string[]`, the sorted baseIds of every tech entry for which `isAgeUpTech` holds (`[]` for English), with a doc comment in the style of `landmarks`. `rejectedTechs` no longer carries age-up techs.

**Step kind** (`components/apps/aoe4-build-order/step-annotations.ts`): `stepKind(step, landmarks, ageUpTechs)` returns `age-up` for a `research` step whose `tech` is in `ageUpTechs`, besides the landmark `build` case; `AnnotationInput` gains `ageUpTechs: readonly string[]` and `buildAnnotations` passes it on. `pages/apps/aoe4-build-order.tsx` passes `activeCatalog.ageUpTechs` and adds it to the `useMemo` dependency list beside `activeCatalog.landmarks`. Chart age markers already come from `result.markers`; no other UI change.

**Notes** (plan Q5): wing research steps now get `researchNotes`: `tech-effect-ignored` (hitpoints) for the economic, military and culture wings and `tech-effect-unmodeled` for the administration wing. Accepted as debug notes; a test pins them.

**OpenAPI 2.13.0** (`docs/api/openapi.json`, plan Q4: this ticket owns the version bump): `info.version` becomes `2.13.0`; `BuildOrderIssue.code` drops `unmodeled-age-up` from its enum and its description; the `tech` property description of the research step stops naming `unmodeled-age-up` and says a wing is an age-up; the `age` variant of `StepWaitDetail` describes `landmark` as the landmark or age-up tech that completes first; add an Abbasid wing example (a request example under the simulate route's `examples`, beside `abbasid`, and its `200` example, generated from a real run of that request, not written by hand). The `RejectedTech` type is catalog-only and is not in the document. Update the four specs that pin the version: `acceptance/aoe4-gathered-resources.spec.ts`, `aoe4-builds-api-contract.spec.ts`, `aoe4-named-builds-api-contract.spec.ts`, `aoe4-simulate-api-issue-shape.spec.ts` (titles and `toBe` values).

**Tests that pin the rejection or what it blocks** (rule: every test whose assertion is the `unmodeled-age-up` code, the rejection of a wing, or the absence of a wing from the catalog's techs gets the new expected value; any other test keeps its assertions). Found by search, as examples, not a closed list (the implementer lists every test it edits):
- `lib/aoe4-build-order/effects.test.ts` "a technology with the age-up class" (the `it.each` becomes classification equal to `without` for each effect set, and the whole-class test is rewritten to what can still fail, see criteria);
- `lib/aoe4-build-order/schema.test.ts` "on Abbasid data" (the two wing tests);
- `lib/aoe4-build-order/simulate-api.acceptance.test.ts` ("answers a wing research step with the unmodeled-age-up issue and no result" becomes a 200 with a result);
- `acceptance/aoe4-abbasid-api.spec.ts` (the wing test), `acceptance/aoe4-abbasid-documented-api.spec.ts` (the enum test; the per-wing loop becomes "answers 200 and validates"), `acceptance/aoe4-simulate-api-contract.spec.ts` ("a real 400 for an Abbasid wing research step");
- `lib/aoe4-build-order/wait-detail.test.ts`: its `stateOf` helper gets the field `nextLandmark` now reads (the instances map) with every assertion unchanged, and "value-imports only model.ts, engine-common.ts and landmarks.ts" gains `./effects` in its allowed list;
- every test that calls `stepKind` or builds an `AnnotationInput` (`step-annotations.test.ts`, its `runInput` helper) passes `[]` for the new argument and keeps its assertion.
Search found no test of an English result that depends on this change.

**Docs and comments this makes untrue** (each fixed here; the implementer writes the replacement against the code, no measured numbers):
- `docs/aoe4-build-order.md`: the intro sentence that says the Abbasid wing age-up "is not modeled yet"; the model rule "An age-up is a landmark build. There is no separate age-up action."; "Ages and landmarks" (an age-up tech's completion advances the age by the same rule, the completion order: record research, marker, age advance, and that a wing in the last age only unlocks); the Technologies classify list item 1 (the age-up rejection, and the list numbering after it) and the sentence at the end of that section on the `unmodeled-age-up` issue; the supported-feature list line "age-ups to all four ages via any landmark"; the CivRules seams sentence "`onAgeAdvance` after a landmark moves the age"; the note rule for research steps (wings).
- `docs/aoe4-build-order-format.md`: the `unmodeled-age-up` row of the issue-code table; the `markers` bullet "`age-up` comes only from a landmark"; the `age` row of the wait-detail table and the sentence after it about the `landmark` an `age` entry takes (a landmark or an age-up tech).
- `docs/aoe4-build-order-ui.md`: the step-kind sentence "a `build` of a landmark is Age up" (a `research` of an age-up tech is too).
- `data/aoe4-build-order/README.md`: the `abbasid-dark-age` entry's "Omitted: any wing, research and the Golden Age (not modeled)", which reads as the wings being unmodeled.
- `ARCHITECTURE.md` (the AoE4 wait wording row's list of the value imports `wait-detail.ts` may take; it has no engine module row, so no `age-up.ts` row there) and `lib/aoe4-build-order/README.md` (the `wait-detail.ts` bullet's list of value imports; add an `age-up.ts` bullet beside `landmarks.ts`; its event loop section names no age advance, so it stays).
- Comments at the seam: `classifyTech`'s doc comment (above) and the comment at the top of `classifyTechnology` that justifies the check (removed with it); `landmarks.ts`'s doc comment stays true.

**Out of scope:** cost effects, wing gating (`techRequires`), Military Wing grants, berry bonuses, `forbiddenNodes`, Golden Age, the Eco Wing 2TC build and its Playwright spec (all other M19 tickets); any UI change beyond the step kind; the browser proof of the wing step reading as an age-up (the Playwright ticket).

## Diagrams

Changes a core control loop (the order of events at an age advance). Both completions below end in the same `advanceAge`.

```mermaid
flowchart TD
  subgraph read
    L[construction completes: entry.age == state.age and isLandmark] 
    R[research completes: isAgeUpTech and entry.age == state.age and age below last]
  end
  subgraph act
    L --> A[advanceAge: age + 1, onAgeAdvance]
    R --> RR[record research: researchedIds, convertUnits, researched, research marker] --> A
  end
  subgraph record
    A --> AG[state.ages push, age-up marker]
    AG --> M[markCompleted for the step]
  end
```

## Acceptance criteria

- [ ] `isAgeUpTech` is true for every Abbasid technology entry that has the `age_up_upgrade` class and false for an `upgrade`-type entry with that class and for every English technology, in particular for the English `scar_*_age_upgrade` technologies (a test over the data fails under a substring or `age`-and-`upgrade` pattern match); a test over `buildOrderCatalog` shows `ageUpTechs` is `[]` for English and, for Abbasid, is exactly the sorted wing baseIds.
- [ ] `classifyTech` no longer rejects an entry for having the age-up class: with only a `hitpoints` effect it is `effects-ignored`, with no effects `effects-unmodeled`, with an `unknown` effect it is rejected as `unknown-tech-effect`, each equal to the classification of the same entry without the class. On Abbasid data every wing baseId is in `catalog.techs`, none is in `catalog.rejectedTechs`, and `checkBuildOrder` raises no issue for a `research` step naming one. Removing `unmodeled-age-up` from the model's types is proven by the typecheck: a leftover use is a type error.
- [ ] A Dark Age wing research on Abbasid data advances the age at its completion instant, not before: `ages` gains age 2 at that instant, `markers` gains an `age-up` marker labelled with the new age at that instant, and a step that needs an age-2 entry starts at that instant and not earlier.
- [ ] A wing researched in age 2 is paid at the age-2 tier's price and advances to age 3; a wing researched in the last age (tier 4) advances nothing, and `ages` never gains a fifth age. A test fails if the guard `entry.age === state.age` is dropped (a wing whose tier is not the current age advances nothing) or if the age is advanced before the research marker and `researchedIds` are recorded (a hook that reads them in `onAgeAdvance` sees them).
- [ ] Two different wings in one age run one after the other on the one House of Wisdom: the second starts at the first's completion, is paid at the new age's tier, and advances the next age. The same wing twice is rejected by the existing already-researched `invalid` issue on the second step, and no other issue.
- [ ] A step that waits on an age while a wing of the current age is in research reports the wing as the awaited landmark: the wait detail is `{ kind: 'age', age, landmark: { baseId, name } }` and `waitDetailText` of it reads `Feudal Age (Economic Wing)` for the Economic Wing in the Dark Age; with no wing in research and nothing under construction `landmark` is `null`; for an age that is not the next one it is `null`. When a landmark under construction and a wing in research both qualify, the one that completes first is named, and on a tie the lower `baseId`; a test fails if only buildings, or only techs, are searched, or if the later one is taken.
- [ ] `stepKind` returns `age-up` for a `research` step whose tech is in the third argument and `research` for the same step when that argument is `[]`; a `build` of a landmark is still `age-up`, and a `research` of a tech not in the list is still `research`.
- [ ] Research notes: a wing step of the economic, military or culture wing yields one `tech-effect-ignored` note with `properties` `['hitpoints']` and severity `debug`; an administration wing step yields one `tech-effect-unmodeled` note.
- [ ] English is unchanged: every pre-existing test of an English result keeps its assertion, and the implementer's report records, for each shipped English build, that its simulation result at the base and at the head are deep-equal (no English tech has the class, so the new paths never run).
- [ ] `docs/api/openapi.json` has `info.version` `2.13.0`; the `BuildOrderIssue.code` enum and its description do not list `unmodeled-age-up`; the Abbasid wing example validates against the request and response schemas, and posting the request example returns a 200 body equal to the `200` example. The four specs that pinned `2.12.0` assert `2.13.0`.
- [ ] Over the real route, researching each Abbasid wing baseId after the Abbasid example's steps answers 200 and a body that validates against `SimulationResult`; a build that completes a Dark Age wing before the horizon returns an `age-up` marker and an `ages` entry for the new age.
- [ ] No section of `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md`, `docs/aoe4-build-order-ui.md`, `data/aoe4-build-order/README.md` or `docs/api/openapi.json` names `unmodeled-age-up` or says a wing is not modeled, and the docs state each rule above: that a wing's completion advances the age by the landmark's rule, that a wing in the last age only unlocks its techs, and that an age wait can name a wing (reviewer checks the listed sites).
- [ ] No INVARIANTS.md regressions

## Open questions

none
