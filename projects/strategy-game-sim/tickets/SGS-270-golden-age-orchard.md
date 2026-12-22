# SGS-270: Abbasid CivRules: Golden Age tiers, the Administration Wing boost, the orchard, and `constructionModifier`

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M19
- **Priority**: high
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3
- **Unverified assumptions**: none (the engine, the snapshot and the hooks run for real in every test; the Golden Age tier sizes and multipliers, the Administration Wing boost and the 800 orchard food are hand values in `rules/abbasid.json` labeled `unverified`, not behaviors of an external service)
- **LOC estimate**: 220 (business logic: `abbasid-rules.ts` about 90, `civ-rules.ts` about 10, `simulate.ts` hook contexts, the construction call and its result check about 14, `houses.ts` about 5, `data.ts` types and load checks about 40, `data-schema.ts` about 30, `effects.ts` `classifyTechnology` about 5, `CIV_RULES` registration about 3; tests, docs, OpenAPI text and `rules/abbasid.json` data excluded)
- **Depends on**: SGS-266
- **On merge**: none
- **Source**: M19.3 of `MILESTONES.md` (M19.2 for the orchard, M19.5 for docs and tests); the M19 design doc (Abbasid CivRules, Construction modifier, Overlay fields `goldenAge` and `orchardFood`, Behavior rules "orchard" and "Golden Age", Defaults); outline E of the M19 plan (2026-12-21) with its design questions 13 to 16

## Context

Abbasid has no CivRules today (`civRules('abbasid')` is `NO_CIV_RULES`), so its Golden Age (gather and construction bonuses that grow with the number of completed buildings of the Golden Age count class, economic and military, boosted by the Administration Wing), and the free berry stock a first mill brings, are missing from every Abbasid result. This ticket adds `ABBASID_RULES` and the one new hook the Golden Age needs (`constructionModifier`), driven by two new overlay fields in `rules/abbasid.json`; it changes gather and construction times inside the event loop, hence `high`. English has no such fields and no hook, so its results must not change.

## Scope

All paths are under the repo root; code is read at `origin/main` (af59624), plus what SGS-266 adds (`isAgeUpTech`, `advanceAge`, a wing's research completion advancing the age, `EngineState.ages`). Contract names are those of the M19 design doc (state dir, not in the code repo).

**Hook contexts and the new hook** (`lib/aoe4-build-order/civ-rules.ts`, `simulate.ts`, `houses.ts`):
- Add `constructionModifier?(seconds: number, ctx: CivRuleContext & { baseId: string; state: EffectState }): number` to `CivRules`, unset meaning unchanged, and add `state: EffectState` (type import from `effects.ts`) to the context of `gatherRateModifier` (now `CivRuleContext & { node: GatherNodeId; state: EffectState }`). `CivRuleContext` itself does not change, because `startingState` runs before any state exists (plan Q13). The state passed is the engine state, as `EffectState`, so a hook reads `buildings`, `researched`, `data` and `age`.
- `simulate.ts`: `nodeRate` builds its context with `state: engine`. `startConstruction` passes `constructionSeconds(...)`'s result through `state.rules.constructionModifier` (the baseId of `job.entry`, `state` the engine state); the walk time (`villagerWalkSeconds`) is added after, never modified. The modified duration is fixed when the construction starts, as `constructionSeconds` is today. A hook result that is not a positive finite number throws an error naming the building and the value, as `productionSeconds` does for `productionModifier`.
- `houses.ts`: `planAutoHouse`'s `horizon` takes the same modified construction time for the house, so the planner's lead matches the build the engine will start.
- `civ-rules.ts` stays free of numeric literals beyond what `simulate.test.ts` "has no numeric literal beyond..." allows, and keeps exactly the four exports that "exports exactly the seam names" pins; `ABBASID_RULES` is exported from `lib/aoe4-build-order/abbasid-rules.ts` (new) only and `CIV_RULES` registers it for `abbasid` (English keeps `NO_CIV_RULES`).

**Overlay fields** (`data.ts` `CivData`, `data-schema.ts` `civRulesFileSchema`; both optional, absent for English; validated with zod, `REPO.md` `schemaLibrary`):
- `orchardFood?: HandValue<number>`: a hand number with `source` and `unverified` (the existing `handNumber` helper's shape), negative values rejected.
- `goldenAge?`: `{ countClass: string; tiers: { buildings: number; gatherRate?: number; constructionRate?: number }[]; boostedBy: string; boost: number; source: string; unverified: boolean }`. `source` and `unverified` sit on the object itself, since it holds no `value` key (the hand-value test walks objects with a `value` key). A `tiers` list that is not strictly ascending by `buildings` is rejected by a schema refinement; `buildings` is an integer of at least 1; rates and `boost` are positive. `buildGameData` rejects a `boostedBy` that is not a technology baseId of the snapshot, and a `countClass` that no snapshot entry's `classes` include (it would silently give 0 points), each with an error naming the field and the value, in the style of the existing `entryAgeOverrides` load errors in `data.ts` (`entryAgeOverrides: unknown entry "<id>"`).
- A hand-rolled validator is not used; both fields extend `civRulesFileSchema`, which already is zod.

**Abbasid data** (`data/aoe4-build-order/rules/abbasid.json`): add `goldenAge` with `countClass` `golden_age_tier_1_building_abb`, tiers `[{ buildings: 10, gatherRate: 1.15 }, { buildings: 20, constructionRate: 1.20 }]`, `boostedBy` `administration-wing`, `boost` 1.5, and `orchardFood` 800 (8 bushes of 100), each with a `source` string naming where the value comes from and `unverified: true` where no page was read (the implementer reads the game wiki for the tier sizes and rates and states in `source` what was and was not confirmed; the design gives these as hand values, not verified ones).

**Abbasid rules** (`lib/aoe4-build-order/abbasid-rules.ts`, new): `ABBASID_RULES: CivRules` with three hooks. It holds no game number; every number comes from `ctx.data.civData` (A1). Only the baseIds `house-of-wisdom` and `mill` are named in code.
- Golden Age points = `floor(n × f)`, `n` the completed building instances (`state.buildings`, the starting capital town center included, plan Q14) whose snapshot entries' `classes` include `goldenAge.countClass`, `f` = `inputs.influenceCoverage['house-of-wisdom'] ?? 1`. Points count only while at least one `house-of-wisdom` is completed. A tier is reached when points are at least its `buildings`; reached tiers never drop (buildings are not destroyed in the sim).
- `m` = `goldenAge.boost` once `goldenAge.boostedBy` is in `state.researched` (any tier of it), else 1.
- `gatherRateModifier`: the rate times `1 + (g − 1) × m`, `g` the `gatherRate` of the highest reached tier that has one, for every node; unchanged when none.
- `constructionModifier`: the seconds divided by `1 + (c − 1) × m`, `c` the `constructionRate` of the highest reached tier that has one; unchanged when none. A tier that has no rate of one kind keeps the lower tier's rate of that kind (tier 2 keeps the tier 1 gather rate).
- `onBuildingComplete`: when `instance` is 1 of baseId `mill`, adds `orchardFood` to the berry stock's `amount` and `remaining`, only when the berry stock is finite and has not run out (`remaining` neither `null` nor 0); an unlimited or run-out berry stock is left untouched (plan Q15), a run with no berry stock entry gets none added, and later mills add nothing. Absent `orchardFood` or `goldenAge` makes the rule inert.
- Every hook is inert for a civ data set without the field it reads, so tests may run `ABBASID_RULES` on English data without change.

**Classification** (`effects.ts` `classifyTechnology`, plan Q16): the branch for an entry with no effects treats `civData.goldenAge.boostedBy` like an overlay row that names the tech, so the administration wing becomes `supported` and its `tech-effect-unmodeled` research note goes away (SGS-266 left it `effects-unmodeled`). It stays `effects-unmodeled` for civ data with no `goldenAge`.

**Tests to add**: `lib/aoe4-build-order/golden-age.test.ts` (points, tiers, the share, the House of Wisdom condition, the Administration Wing, construction times and the planner) and `lib/aoe4-build-order/abbasid-rules.test.ts` (the orchard cases, the registration, the inert cases), plus schema and load-error cases beside the existing data tests (`abbasid-data.test.ts`, `data.test.ts` style).

**Existing tests** (rule: a test of the changed behavior gets the new expected value; any other test keeps its assertion and, where it ran Abbasid data under the old empty rule set, pins `NO_CIV_RULES` in its setup). Found by search, as examples, not a closed list; the implementer lists every test it edits:
- `lib/aoe4-build-order/abbasid-data.test.ts` "returns the empty rule set for both civs" (line 158 pins `civRules('abbasid')` to `NO_CIV_RULES`): Abbasid is now `ABBASID_RULES`; English stays `NO_CIV_RULES`. Its "gives every hand value a source and a verified flag" pins the number of `value`-key objects; `orchardFood` adds one, and sibling M19 tickets add rows too, so a rebase conflict on that number is mechanical.
- The wing research-note and classification tests SGS-266 adds (the administration wing's `tech-effect-unmodeled` note, `effects-unmodeled` on Abbasid data): the administration wing becomes `supported` with no note; the synthetic-entry tests there keep their assertions.
- Tests that simulate Abbasid data with the default rules (`builds.test.ts` "Abbasid Dark Age build", `simulate-api.acceptance.test.ts` and the Abbasid acceptance specs under `acceptance/aoe4-abbasid-*.spec.ts`): the shipped Dark Age build builds a mill, so its berry stock grows by the orchard; a test asserting a figure that depends on it takes the engine's new value. No test that simulates English data depends on this change.
- `simulate.test.ts` "exports exactly the seam names" and "has no numeric literal beyond..." keep their assertions (see above).

**Docs and comments this makes untrue** (each fixed here; the implementer writes the replacement against the code, no measured numbers):
- `docs/aoe4-build-order.md`: the CivRules seams hook table and its sentence "English and Abbasid need none: `civRules('english')` and `civRules('abbasid')` return `NO_CIV_RULES`" (add `constructionModifier`, the `state` field of the two value hooks' contexts, the Abbasid rule set, the Golden Age rule and the orchard); the loader paragraph's list of the optional overlay fields in `rules/<civ>.json` (gains `goldenAge` and `orchardFood`); the Construction paragraph (build time is also passed through `constructionModifier`, walk excluded) and the auto-house window sentence that gives the house build time; the `influenceCoverage` text (the table row and the `nearBuilding` paragraph say a missing entry counts as 0; `house-of-wisdom` is read separately by the Golden Age and defaults to 1); the Extension points row "Other civilizations" (names `CIV_RULES`; stays true, check). SGS-266 and the other M19 tickets edit nearby sentences of this file, so conflicts are mechanical.
- `docs/api/openapi.json`: the `influenceCoverage` property description of the simulate request's inputs (says keys left out keep their default `{ mill: 1 }`; add that `house-of-wisdom` is the Abbasid Golden Age share, 0 to 1, default 1 when absent). `info.version` is bumped by SGS-266 and not touched here.
- `data/aoe4-build-order/README.md`: the `data/aoe4-build-order/rules/abbasid.json` row of the file table (lists its fields; gains `goldenAge`, `orchardFood`), the `abbasid-dark-age` entry's "Omitted: any wing, research and the Golden Age (not modeled)" (the Golden Age is now modeled and the first mill's orchard applies), and the overlay-field section next to `entryAgeOverrides` (a short paragraph for `goldenAge` and `orchardFood`: meaning, load errors).
- `lib/aoe4-build-order/README.md`: add a `lib/aoe4-build-order/abbasid-rules.ts` bullet beside `civ-rules.ts`, and the `civ-rules.ts` bullet if it lists hooks; the event-loop "Effects and rates" bullet names `civ-rules.ts` hooks generally (check; stays true). `ARCHITECTURE.md` has no `civ-rules.ts` row, so no row is added there.
- Comments at the seam: the doc comment on `NO_CIV_RULES` in `civ-rules.ts` ("that English and Abbasid use") and the one on `CivRuleContext`; `data.ts`'s doc comment on `CivData` (lists its parts).
- No page text, help dialog or other doc names the Golden Age or the orchard (searched `docs/`, `README.md`, `components/`, `pages/`, `ARCHITECTURE.md`).

**Out of scope:** a page control for the Golden Age share (API and CLI input only; the page runs at 100%); combat Golden Age tiers, Algebra, City Planning; the other M19 tickets' work (cost effects, wing gating and grants, berry rate and carry bonuses, `forbiddenNodes`, the Eco Wing 2TC build); rounding of construction times; OpenAPI version changes.

## Diagrams

Changes a core control loop (what the gather and construction path computes), shown by phase.

```mermaid
flowchart TD
  subgraph read
    S[engine state: completed buildings, researched, age] --> P[Golden Age points = floor of n times share; needs a House of Wisdom]
    I[inputs.influenceCoverage house-of-wisdom, default 1] --> P
    D[civData.goldenAge, civData.orchardFood] --> P
  end
  subgraph act
    P --> T[highest reached tier per kind; m = boost once boostedBy researched]
    T --> G[gatherRateModifier: rate x 1 + g-1 x m]
    T --> C[constructionModifier: seconds / 1 + c-1 x m, walk excluded]
    B[onBuildingComplete: first mill adds orchardFood to a finite berry stock]
  end
  subgraph record
    G --> R[income and wake times at the next engine instant]
    C --> Q[construction completion time, auto-house horizon]
    B --> K[berry amount and remaining, run-out time]
  end
```

## Acceptance criteria

- [ ] (respec 1) `civRules('abbasid')` is the Abbasid rule set (not `NO_CIV_RULES`) and `civRules('english')` is still `NO_CIV_RULES`; a test simulates each shipped English build on English data once with `ABBASID_RULES` and once with `NO_CIV_RULES` and finds the results deep-equal (the rule set is inert without the overlay fields), and the existing English simulation tests pass without edits to their assertions.
- [ ] Golden Age points count completed instances whose snapshot entries have `goldenAge.countClass`, the starting capital town center included, and never houses or farms: with 9 counted buildings a gatherer's rate is the unmodified rate, and from the completion instant of the 10th the rate is the unmodified rate times the tier's `gatherRate` (the tier size and rate are read from the data). A test fails if the bonus applies before that instant, if houses or farms are counted, or if the starting town center is left out.
- [ ] At the second tier, a construction started afterwards takes its base time (builders applied, walk time excluded) divided by the tier's `constructionRate`, and the gather bonus of the first tier still applies; a construction started before the tier was reached keeps its duration. A test fails if the walk time is divided too, or if the duration is re-evaluated after the start.
- [ ] The share: `inputs.influenceCoverage['house-of-wisdom']` of 0.5 gives `floor(n × 0.5)` points, with a counted-building total chosen so the product is not a whole number (a test fails under rounding instead of flooring); an absent key behaves as 1 (the default `{ mill: 1 }` inputs give the full count); a share of 0 gives no tier.
- [ ] No tier applies while no `house-of-wisdom` is completed, even with more counted buildings than a tier needs, and it applies from the instant one completes.
- [ ] The Administration Wing: before the `administration-wing` research completes the rates are as above; from its completion instant (any tier of it) the gather multiplier is `1 + (g − 1) × boost` and the construction divisor `1 + (c − 1) × boost`, and with no tier reached it changes nothing (the boost is on the bonus part only). A test fails if the boost multiplies the whole rate or applies before completion.
- [ ] (respec 1) The orchard: the first completed `mill` adds `orchardFood` to the berry stock's `amount` and `remaining`; a second mill adds nothing; with `nodeAmounts.berry` unlimited the stock stays unlimited and no food is added; with the berry stock already run out when the first mill completes nothing is added and the run-out record and warnings are unchanged; a run with no berry stock entry completes its first mill without error and gains no berry stock. A test fails if every mill adds the food, or if a run-out stock is topped up.
- [ ] (respec 1) `constructionModifier` is applied to both the engine's construction time and `planAutoHouse`'s horizon: with a rule set whose `constructionModifier` lengthens builds, a house is planned for a build that finishes later (a test where the modifier moves the horizon across an arriving building's `completesAt` changes the returned house count, and fails if `houses.ts` ignores the hook); with the hook unset every construction time and `planAutoHouse` result equals the unmodified one; a hook returning 0, a negative number or `NaN` makes the simulation throw an error naming the building.
- [ ] Both value hooks receive `state` showing the engine's current completed buildings and research at the instant of the call (a test hook that records `state.buildings` and `state.researched` sees a building completed at the same instant), and `startingState`'s context has no `state` (the typecheck fails if a hook reads it).
- [ ] (respec 1) The schema accepts the Abbasid rules file and the English file unchanged (`goldenAge` and `orchardFood` absent); it rejects tiers that are not strictly ascending (an equal pair as well as a descending pair), a tier with a non-integer or non-positive `buildings`, a non-positive `gatherRate`, `constructionRate` or `boost`, a missing `source` on `goldenAge`, and a negative `orchardFood`; `buildGameData` throws for a `boostedBy` that is not a technology baseId of the snapshot and for a `countClass` that no snapshot entry's classes include, each error naming the field and the value.
- [ ] On Abbasid data the administration wing classifies `supported` and a research step naming it yields no `tech-effect-unmodeled` note; with civ data that has no `goldenAge` the same entry classifies `effects-unmodeled`; a tech that is not `boostedBy` and has no effects stays `effects-unmodeled` (a test fails if every effect-less tech becomes supported).
- [ ] Through `simulateBuildOrder` with default inputs on Abbasid data, an input of `influenceCoverage: { 'house-of-wisdom': 0 }` gives a result without the Golden Age gather bonus for a build whose counted buildings otherwise reach the first tier, and the default inputs give it; the existing out-of-range `invalid` input issue is unchanged for a share above 1.
- [ ] `lib/aoe4-build-order/simulate.test.ts` "exports exactly the seam names" and "has no numeric literal beyond..." pass without a change to their expected lists: `civ-rules.ts` keeps its four exports and `ABBASID_RULES` is exported from `lib/aoe4-build-order/abbasid-rules.ts` only.
- [ ] Docs: no section of `docs/aoe4-build-order.md` or `data/aoe4-build-order/README.md` says Abbasid has no CivRules, returns `NO_CIV_RULES`, or that the Golden Age is not modeled; the CivRules seams table lists `constructionModifier` and the `state` context field; `docs/api/openapi.json`'s `influenceCoverage` description names `house-of-wisdom` as the Golden Age share with its default; `lib/aoe4-build-order/README.md` has a `lib/aoe4-build-order/abbasid-rules.ts` bullet (reviewer checks the listed sites).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-21

- Underspecified: criterion 1 relied on a report comparing base and head instead of a test; the schema criterion left out the non-positive rate and boost rejections Scope requires; Scope pointed at a `techRequires` load-error style that is not in the base code.
- Changed: criterion 1 is a test comparing `ABBASID_RULES` with `NO_CIV_RULES` on English builds; the schema criterion lists non-positive `gatherRate`, `constructionRate` and `boost`; Scope names the `entryAgeOverrides` load errors as the style; cheap spec-gate notes folded in (a `countClass` load check, a positive-finite check on the `constructionModifier` result, no orchard without a berry stock entry, Context wording on the count class).
- No branch exists yet; nothing to keep.

## Rework 1 - 2026-12-21 (review, text)
Source: reports/SGS-270-review-6.md; passed tips: none; bounced tip: 664fa5d0e9ae5c95d0d633688f55252ae7a4ba1e

### Required fixes
- [ ] docs/aoe4-build-order.md:603 - (text) replace classification rule 4 with: "4. Empty or absent `effects` (`admiralty`), no `OverlayEffect` with `grantedBy` equal to its `baseId`, and not the civ's `goldenAge.boostedBy`: `effects-unmodeled`. It costs resources and queue time like any technology, and each research step of it gets one `tech-effect-unmodeled` note with empty `properties`, worded with the tech's `baseId` so an API client sees its effect is not simulated (`admiralty: its effect is not simulated; it still costs resources and queue time.`). With such an overlay row, or as the civ's `goldenAge.boostedBy`, it is `supported`."
- [ ] docs/aoe4-build-order.md:610 - (text) replace the paragraph "An age-up technology is classified ... gets a `tech-effect-unmodeled` note." with: "An age-up technology is classified by these same rules; its age-up class rejects nothing. The economic, military and culture wings carry a `hitpoints` effect, so they are `effects-ignored` and each research step of one gets a `tech-effect-ignored` note naming `hitpoints`; the administration wing has no effects but is the Abbasid `goldenAge.boostedBy`, so it is `supported` and gets no note."
- [ ] lib/aoe4-build-order/README.md:79 - (text) split the line into two lines:
  "  [CivRules seams](../../docs/aoe4-build-order.md#civrules-seams).
  - `landmarks.ts`: the class-name rule that identifies a landmark."
- [ ] docs/aoe4-build-order.md:124 - (text) replace the two sentences from "Every hand-entered value" through "are labeled unverified." with: "Every hand-entered value carries a `source` and an `unverified` label: its own as a `HandValue`; for an overlay effect row, as fields of the `OverlayEffect` itself; and for the Abbasid `goldenAge`, one pair on that object for all its fields. The overlay effect rows, the trip walk and drop-off defaults, the six starting node amounts, the English upgrade targets, the English starting age, resources and villagers, and the Abbasid `goldenAge` and `orchardFood` are labeled unverified."

## Rework 2 - 2026-12-22 (acceptance-test)
Source: reports/SGS-270-acceptance-test-9.md; passed tips: review=c02a0a894037979c38802e1b76faaa431909d143; bounced tip: f0b170bc139562546ca61078c3b44e494a8565b9

### Required fixes
- [x] acceptance/aoe4-abbasid-documented-api.spec.ts:48 - the loop over `WING_IDS` requires a research note for every age-up tech; the administration wing now yields none. Exclude it from the note assertion (assert `notes` has no entry for its step) and keep the 200 and schema validation for it.

## Rework 3 - 2026-12-22 (rebase)
Source: reports/rebase-behind-sgs-270-golden-age-orchard-1.md; passed tips: none; bounced tip: 5fd8a639ace0abe64073eb5c4694cdb0640b124c

### Required fixes
- [x] Merge `origin/main` into `sgs-270-golden-age-orchard` as a merge commit, resolve the conflicts, fix what the base change broke, and run the tests. The PR is open: never rebase or force-push the branch.
