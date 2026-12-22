# SGS-270 review 6

- Ticket: SGS-270 (Feature, risk high), Abbasid CivRules: Golden Age tiers, Administration Wing boost, orchard, `constructionModifier`
- Branch: `sgs-270-golden-age-orchard`, tip 664fa5d0e9ae5c95d0d633688f55252ae7a4ba1e, one commit on `origin/main`
- Mode: full review (first review of this ticket); diff `git diff origin/main...HEAD`
- Scratch: `worktrees/review-sgs-270-golden-age-orchard` (removed after this report)

## Blocking findings

1. `docs/aoe4-build-order.md:603-607` - checklist(AoE4 build order) (text) - Classification rule 4 says a tech with empty effects and no `OverlayEffect` naming it is `effects-unmodeled`, and is `supported` only "With such an overlay row". `effects.ts:68-70` now also makes the civ's `goldenAge.boostedBy` tech `supported`. The administration wing has empty effects and no overlay row, yet it classifies `supported` (`abbasid-rules.test.ts:96`). A reader of the rule would predict `effects-unmodeled` and a `tech-effect-unmodeled` note for it. REPO.md's AoE4 checklist says a doc sentence the diff leaves contradicted by the code is blocking. Facts kept: the `admiralty` example, cost and queue time, one `tech-effect-unmodeled` note per research step with empty `properties`, the worded note example, and `supported` with an overlay row. Direction: replace the item with:
   "4. Empty or absent `effects` (`admiralty`), no `OverlayEffect` with `grantedBy` equal to its `baseId`, and not the civ's `goldenAge.boostedBy`: `effects-unmodeled`. It costs resources and queue time like any technology, and each research step of it gets one `tech-effect-unmodeled` note with empty `properties`, worded with the tech's `baseId` so an API client sees its effect is not simulated (`admiralty: its effect is not simulated; it still costs resources and queue time.`). With such an overlay row, or as the civ's `goldenAge.boostedBy`, it is `supported`."
2. `docs/aoe4-build-order.md:610-613` - checklist(AoE4 build order) (text) - The doc says "the administration wing has no effects, so it is `effects-unmodeled` and gets a `tech-effect-unmodeled` note." The code contradicts this: on Abbasid data it is `supported` and produces no note (`abbasid-rules.test.ts:96`, `age-up.test.ts:148`, `acceptance/aoe4-abbasid-wing-age-up.spec.ts:106`). Facts kept: age-up techs use these same rules, the age-up class rejects nothing, and the three other wings are `effects-ignored` with one `tech-effect-ignored` note naming `hitpoints`. Direction: replace the paragraph with:
   "An age-up technology is classified by these same rules; its age-up class rejects nothing. The economic, military and culture wings carry a `hitpoints` effect, so they are `effects-ignored` and each research step of one gets a `tech-effect-ignored` note naming `hitpoints`; the administration wing has no effects but is the Abbasid `goldenAge.boostedBy`, so it is `supported` and gets no note."
3. `lib/aoe4-build-order/README.md:79` - contract (text) - The new `abbasid-rules.ts` bullet has no line break before the `landmarks.ts` bullet. Line 79 reads `[CivRules seams](../../docs/aoe4-build-order.md#civrules-seams).- \`landmarks.ts\`: the class-name rule that identifies a landmark.`, so the `landmarks.ts` module entry is gone from the module map's list and renders as stray text inside the Abbasid bullet. Facts kept: the link, and the `landmarks.ts` text unchanged. Direction: replace line 79 with these two lines:
   "  [CivRules seams](../../docs/aoe4-build-order.md#civrules-seams).
   - `landmarks.ts`: the class-name rule that identifies a landmark."
4. `docs/aoe4-build-order.md:124-127` - checklist(AoE4 build order) (text) - "Every hand-entered value carries its own `source` and its own `unverified` label: as a `HandValue`, or, for an overlay effect row, as fields of the `OverlayEffect` itself." is now false for `goldenAge`. Its `countClass`, `boostedBy`, `boost` and tier values share one `source`/`unverified` pair on the object (`data-schema.ts` `goldenAgeSchema`, `rules/abbasid.json`). The next sentence's list of unverified values also leaves out the new `goldenAge` and `orchardFood`, which are both `unverified: true`. Facts kept: the `HandValue` and `OverlayEffect` forms, and every item of the unverified list. Direction: replace the two sentences (from "Every hand-entered value" through "are labeled unverified.") with:
   "Every hand-entered value carries a `source` and an `unverified` label: its own as a `HandValue`; for an overlay effect row, as fields of the `OverlayEffect` itself; and for the Abbasid `goldenAge`, one pair on that object for all its fields. The overlay effect rows, the trip walk and drop-off defaults, the six starting node amounts, the English upgrade targets, the English starting age, resources and villagers, and the Abbasid `goldenAge` and `orchardFood` are labeled unverified."

## Acceptance criteria

1. pass: `abbasid-data.test.ts:194-196` pins `civRules('abbasid')` to `ABBASID_RULES` and English to `NO_CIV_RULES`. `abbasid-rules.test.ts:79-87` deep-equals every shipped English build under both rule sets, and line 83 first checks that each build builds a mill. No English simulation test assertion was edited.
2. pass: `golden-age.test.ts:94-105`. It starts from 9 counted buildings plus 10 houses and 10 farms, and the 10th counted building is the mill. The factor is 1 before the completion instant and `g` from it, and the run's wood gather rate ratio against `NO_CIV_RULES` is `g`. The capital TC is part of the 9, so skipping it or counting houses/farms fails the test.
3. pass: `golden-age.test.ts:107-119`. The TC started at 0 keeps its unmodified duration. The camp started after tier 2 takes `WALK + seconds/c`, so dividing the walk too fails. The tier 1 gather factor is kept.
4. pass: rows `golden-age.test.ts:144-147`. 19 × 0.5 = 9.5 floors to 9 (rounding would reach tier 1). An absent key counts in full, and a share of 0 gives no tier.
5. pass: `golden-age.test.ts:121-127` (no tier before the House of Wisdom completes, tier from that instant) and row 140.
6. pass: `golden-age.test.ts:129-135` (boost from the research completion instant, `1 + (g-1) × boost`, not `g × boost`). Rows 148-150 cover no tier with the wing, and the construction divisor with the boost.
7. pass: `abbasid-rules.test.ts:44-75` covers first mill only, unlimited stock, run-out stock with depletions and warnings equal to `NO_CIV_RULES`, and no berry entry. The no-entry case is a direct hook call, not a full run; see notes.
8. pass: `golden-age.test.ts:165-192` covers the engine time with the walk added after, unset meaning unchanged, 0/-1/NaN/Infinity throwing with the building named, and the planner horizon moving past an arriving building (1 house to 0). `seen` is `['house']`.
9. pass: `golden-age.test.ts:196-225` (same-instant buildings and research seen by both hooks, and nothing earlier). Line 231's `@ts-expect-error` makes the typecheck fail if `startingState` gains `state`.
10. pass: `abbasid-data.test.ts:163-192` covers the English file accepted, an equal pair, a descending pair, non-integer and 0 `buildings`, `gatherRate` 0, negative `constructionRate`, `boost` 0, no `source`, and negative `orchardFood`. It also covers the load errors for `boostedBy` (a building baseId and an unknown id) and `countClass`, each naming the field and the value. The Abbasid file is accepted through `loadGameData('abbasid')` in every test.
11. pass: `abbasid-rules.test.ts:94-103`, `age-up.test.ts:147-149` and `acceptance/aoe4-abbasid-wing-age-up.spec.ts:104-107`. The acceptance spec was judged from the implementer's single-file run (9 passed) and its mutation rows.
12. pass: `golden-age.test.ts:245-256`. With a share of 0 the gather rates equal `NO_CIV_RULES`, and by default the ratio is `g`. A share of 1.5 keeps the `out-of-range` issue (the ticket's "invalid" is the `out-of-range` code, as the implementer notes).
13. pass: `simulate.test.ts` is unchanged and passes. `civ-rules.ts` keeps four exports and no numeric literal.
14. pass, but see blocking findings 1-4. No section says Abbasid has no CivRules, returns `NO_CIV_RULES`, or that the Golden Age is not modeled. The seams table lists `constructionModifier` and `state`. The OpenAPI `influenceCoverage` description names `house-of-wisdom` with its default. The `abbasid-rules.ts` bullet exists, but it is malformed (finding 3). Other doc sentences this change makes untrue remain (findings 1, 2, 4).
15. pass: see Invariants.

## Invariants touched

- A1 holds. `abbasid-rules.ts` reads every number from `ctx.data.civData`. The only literal is the identity `1` (the default share). The tier sizes, rates, boost and orchard come from `rules/abbasid.json` with `source`/`unverified`.
- A2 holds. Payments are unchanged. The orchard only adds to `amount` and `remaining` of a finite, unexhausted stock, and the construction hook changes only time.
- A3 holds. The hooks are pure functions of engine state and inputs. `ABBASID_RULES` is frozen, there is no randomness or clock, and the build time is fixed at `startConstruction` (`simulate.ts:472`). The next run-out is recomputed each wake from `remaining` (`simulate.ts:870`), so the orchard top-up moves the run-out time.
- The spec-checklist Contracts, Scope, Naming and A1-A3 items hold. Names match the M19 design (`constructionModifier`, `ABBASID_RULES`, `goldenAge`, `orchardFood`). Nothing out of scope is implemented (no page control, no combat tiers), and no open question was answered.

## Pre-existing tests edited

The ticket rule covers each edit ("a test of the changed behavior gets the new expected value"), and the ticket names each test:
- the `abbasid-data.test.ts` hand-value count (9 to 10) and the registration test
- the administration-wing row of the `age-up.test.ts` wing note table (moved to its own test expecting `[]`)
- the administration-wing case of `acceptance/aoe4-abbasid-wing-age-up.spec.ts` (split out, and the other three rows' checks merged with the same fields)

No other pre-existing assertion changed.

## Mutation record

`mutation-items.sh check <task checkout> origin/main SGS-270-implementer-5.md` printed nothing (exit 0). Every item has a row with a real failing line, and the hash is current. No acceptance-test report exists, so there is no `--skip-hash` or `--skip-item`. I read the claim rows against the test names. Each named claim has a row, and the failing assertion checks that claim. Examples: `count-farm` fails `golden-age.test.ts:101`, `walk-divided` fails `:117`, `top-up` fails `abbasid-rules.test.ts:67`, `create-berry` fails `:74`, and `classify-hardcoded` fails `:97`. The stated alternatives (round vs floor, absent share as 0, whole-rate boost, re-evaluation, every mill, top-up, by-name classification) are written as working implementations. No break was recorded against code that changed later (one commit).

## Linter and build

- `npx tsc --noEmit`: clean. `npm run lint:dup`: 0 clones (257 files).
- `npx next build`: passed.
- Unit files run as a check (not a mutation): golden-age, abbasid-rules, abbasid-data, age-up, houses, simulate and builds. 7 files, 262 tests passed.
- Probe, written in the scratch and since deleted: the shipped `abbasid-dark-age` build at default inputs. The first mill completes at 25 s with berry 1500/1500, then 2300/2300. Counted buildings never reach a tier, and the gather factor is never above 1. This confirms the new `data/aoe4-build-order/README.md:214-215` sentences.

## Bot reconciliation

No `reviewBot` CLI or rules file is configured in REPO.md. Skipped.

## UI inspection

Not run. The diff changes no component, style or page.

## Non-blocking notes

- `lib/aoe4-build-order/houses.ts:48`: `modifiedConstructionSeconds` builds the hook context from `state.data` and `state.inputs`, while its sibling `supplyProvider` call at `houses.ts:39` uses `planAutoHouse`'s `data` and `inputs` arguments. Both production callers (`simulate.ts:728,741`) pass `engine.data` and `engine.inputs`, so there is no production difference.
- `golden-age.test.ts:143-144`: the two rows have identical inputs (`ctxOf(tier2.buildings)` with the share absent). Row 144's name claims the absent share, which row 143 already exercises. Not dead, since it fails under `share-absent-0`, but redundant.
- `golden-age.test.ts:240-251`: criterion 12 says "default inputs". The test overrides `autoHouses`, `nodeAmounts` and `durationSeconds`, but keeps the default `influenceCoverage`, which is the input the criterion is about.
- `abbasid-rules.test.ts:71-75`: the "no berry stock entry" case calls the hook on a hand-made state rather than running a full simulation. It covers the guard, but not whether such a run is reachable.
- Schema rows cover a negative `constructionRate` but not 0. A `.nonnegative()` regression on `constructionRate` alone would pass. The criterion ("non-positive") is still met by the negative row.
- Implementer's out-of-scope note: `Math.floor(n × share)` floors float products such as `100 × 0.29`. This follows the rule as written.

## Coverage

- Files reviewed: every file in the diff (18). Also the code around the changes in `simulate.ts` (`startConstruction`, `completeConstruction`, `nodeRate`, `productionSeconds`, `nextWake`), `houses.ts` in full, `effects.ts` (`EffectState`, `hasBuilding`, `classifyTechnology`), `engine-common.ts` `ruleContext`, `test-helpers.ts` exports, the Abbasid acceptance specs (for figures that depend on the orchard: none), and the M19 design sections on the Abbasid rules.
- Review checklist: the "Every diff" and "AoE4 build order" sections were applied. I ran `next build`. Pages were not loaded with `npm run dev`: no page changed, and the sandbox gives each command its own network, so a dev server started in one call cannot be reached from the next. Screenshot widths do not apply (no UI change).
- LSP was not available. Callers were found by grep: `constructionSeconds`, `planAutoHouse` and the hook names.

## Required fixes

- [ ] docs/aoe4-build-order.md:603 - (text) replace classification rule 4 with: "4. Empty or absent `effects` (`admiralty`), no `OverlayEffect` with `grantedBy` equal to its `baseId`, and not the civ's `goldenAge.boostedBy`: `effects-unmodeled`. It costs resources and queue time like any technology, and each research step of it gets one `tech-effect-unmodeled` note with empty `properties`, worded with the tech's `baseId` so an API client sees its effect is not simulated (`admiralty: its effect is not simulated; it still costs resources and queue time.`). With such an overlay row, or as the civ's `goldenAge.boostedBy`, it is `supported`."
- [ ] docs/aoe4-build-order.md:610 - (text) replace the paragraph "An age-up technology is classified ... gets a `tech-effect-unmodeled` note." with: "An age-up technology is classified by these same rules; its age-up class rejects nothing. The economic, military and culture wings carry a `hitpoints` effect, so they are `effects-ignored` and each research step of one gets a `tech-effect-ignored` note naming `hitpoints`; the administration wing has no effects but is the Abbasid `goldenAge.boostedBy`, so it is `supported` and gets no note."
- [ ] lib/aoe4-build-order/README.md:79 - (text) split the line into two lines:
  "  [CivRules seams](../../docs/aoe4-build-order.md#civrules-seams).
  - `landmarks.ts`: the class-name rule that identifies a landmark."
- [ ] docs/aoe4-build-order.md:124 - (text) replace the two sentences from "Every hand-entered value" through "are labeled unverified." with: "Every hand-entered value carries a `source` and an `unverified` label: its own as a `HandValue`; for an overlay effect row, as fields of the `OverlayEffect` itself; and for the Abbasid `goldenAge`, one pair on that object for all its fields. The overlay effect rows, the trip walk and drop-off defaults, the six starting node amounts, the English upgrade targets, the English starting age, resources and villagers, and the Abbasid `goldenAge` and `orchardFood` are labeled unverified."

## Verdict
verdict: REQUEST_CHANGES
tip: 664fa5d0e9ae5c95d0d633688f55252ae7a4ba1e
text-only: yes
