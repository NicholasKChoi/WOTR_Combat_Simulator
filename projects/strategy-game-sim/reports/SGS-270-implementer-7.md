# SGS-270 implementer report 7 (Rework 1, text-only)

- Ticket: SGS-270 (Feature, risk high), Abbasid CivRules: Golden Age tiers, Administration Wing boost, orchard, `constructionModifier`
- Branch: `sgs-270-golden-age-orchard`, two commits on `origin/main`: 664fa5d (the reviewed tip) plus the doc commit c02a0a8
- Tip: c02a0a894037979c38802e1b76faaa431909d143
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-270-golden-age-orchard
- Checkout call: `checkout.sh task` printed `reused ... 664fa5d0e9ae5c95d0d633688f55252ae7a4ba1e`. The checkout had no `origin/sgs-270-golden-age-orchard` ref before the call, so the own-commit check was skipped (common.md Checkouts, Skips). The tip did not move.
- Prerequisites: same as report 5 (node 24 via `commands.shellSetup`, matching `engines`).

## Rework 1 Required fixes (all applied verbatim)

- [x] docs/aoe4-build-order.md:603 - classification rule 4 replaced with the given text (re-wrapped to the file's line width; wording unchanged).
- [x] docs/aoe4-build-order.md:610 - the age-up classification paragraph replaced with the given text.
- [x] lib/aoe4-build-order/README.md:79 - split into the `[CivRules seams](...)` line and a separate `- \`landmarks.ts\`: ...` bullet.
- [x] docs/aoe4-build-order.md:124 - the two sentences from "Every hand-entered value" through "are labeled unverified." replaced with the given text.

## Files touched

- `docs/aoe4-build-order.md`: the hand-value label sentences, classification rule 4, and the age-up classification paragraph.
- `lib/aoe4-build-order/README.md`: the module map line break before the `landmarks.ts` bullet.

## Tests run

- `npm test` (full unit suite) at c02a0a8: 138 files passed, 1 skipped; 4503 tests passed, 2 skipped. The 2 skips are the pre-existing `blob-build-store.live.test.ts` skips listed in REPO.md Tooling gaps.
- No test reads either edited doc (grep for `aoe4-build-order.md` and `lib/aoe4-build-order/README` under `lib/` and `acceptance/` found nothing).
- No acceptance spec was added or edited in this pass. The edited spec `acceptance/aoe4-abbasid-wing-age-up.spec.ts` is unchanged since report 5 (9 passed there).
- The invariants these tests encode are unchanged from report 5.

## Pre-existing tests edited

None in this pass. The edits from report 5 stand.

## Doc claims

- `docs/aoe4-build-order.md` rule 4: "Empty or absent `effects` (`admiralty`), no `OverlayEffect` with `grantedBy` equal to its `baseId`, and not the civ's `goldenAge.boostedBy`: `effects-unmodeled`. ... With such an overlay row, or as the civ's `goldenAge.boostedBy`, it is `supported`."
  - True per `lib/aoe4-build-order/effects.ts:classifyTechnology`. The `overlaid` expression is true for an overlay row naming the tech, or for `data.civData.goldenAge?.boostedBy === entry.baseId`.
  - Shown by `abbasid-rules.test.ts:96-97`.
- `docs/aoe4-build-order.md` age-up paragraph: "the administration wing has no effects but is the Abbasid `goldenAge.boostedBy`, so it is `supported` and gets no note."
  - True per `rules/abbasid.json` `goldenAge.boostedBy: "administration-wing"` and the same `classifyTechnology` clause.
  - Shown by `abbasid-rules.test.ts:95-96`, `age-up.test.ts:148` and `acceptance/aoe4-abbasid-wing-age-up.spec.ts:106`.
- `docs/aoe4-build-order.md` hand-value labels: "... and for the Abbasid `goldenAge`, one pair on that object for all its fields. ... and the Abbasid `goldenAge` and `orchardFood` are labeled unverified."
  - True per `data-schema.ts` `goldenAgeSchema`, which has `source` and `unverified` on the object and none on the tiers.
  - Also true per `rules/abbasid.json`, where both `goldenAge` and `orchardFood` have `unverified: true`.
- `lib/aoe4-build-order/README.md`: the `landmarks.ts` bullet text is unchanged and is again its own list item.
- All four texts are the review's exact replacements.

## Pinned outputs

None added in this pass. The pin from report 5 (`golden-age.test.ts:keeps the out-of-range input issue for a share above 1`) stands.

## Mutation checks

Item list from the run `at c02a0a894037979c38802e1b76faaa431909d143 3cfcb0588dd451d0` (`mutation-items.sh <task checkout> origin/main`).

The item list and the hash are identical to report 5's run at 664fa5d (`3cfcb0588dd451d0`). This pass changed only two Markdown files and no test or production code, so every break below still exercises the same code and assertion lines. I created no new scratch and re-ran no breaks in this pass. The rows are carried from report 5. Those breaks ran in the `mutate-SGS-270` scratch at 664fa5d.

Task checkout records from report 5 (both sessions): status listing empty before and after, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` all four times. They match.

Provisioning in that scratch: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .` and `npm run acceptance:setup`. `codegen` is unset. Each acceptance break ran as one `run.sh` command with the setup first.

Break key (file, change; a stated alternative is marked "alt"):
- schema-eq: `data-schema.ts` refine `tier.buildings > tiers[i - 1].buildings` changed to `>=` (alt: non-strict ascending)
- schema-norefine: refine predicate changed to `true`
- schema-int: drop `.int()` on `buildings`
- schema-min1: `.min(1)` changed to `.min(0)`
- schema-gather: gatherRate `.positive()` changed to `.nonnegative()`
- schema-construction: drop `.positive()` on constructionRate
- schema-boost: boost `.positive()` changed to `.nonnegative()`
- schema-source: goldenAge `source: text` changed to `text.optional()`
- schema-orchard: `handValue(z.number().min(0))` changed to `handValue(z.number())`
- schema-nogoldenage: remove `goldenAge` from `civRulesFileSchema` (zod strips the key)
- schema-orchard-required: drop `.optional()` on `orchardFood`
- english-orchard: `rules/english.json` gains an `orchardFood` row
- load-anybase: `data.ts` boostedBy check changed to `!byBaseId.has(...)` (alt: any baseId, not a technology)
- load-noboosted: boostedBy check changed to `if (false)`
- load-noclass: countClass check changed to `if (false)`
- load-novalue: boostedBy message drops the quoted value
- handcount: `rules/abbasid.json` orchardFood `value` key renamed `amount`
- reg-abbasid: `civ-rules.ts` `['abbasid', NO_CIV_RULES]`
- reg-english: `['english', ABBASID_RULES]`
- orchard-zero: `rules/abbasid.json` orchardFood value set to 0
- only-first-hook: `simulate.ts:completeConstruction` calls `onBuildingComplete` only for instance 1
- berry-empty: `rules/base.json` berry amount set to 0
- no-amount: `abbasid-rules.ts` drop `berry.amount += food`
- no-remaining: drop `berry.remaining += food`
- every-mill: drop `|| ctx.instance !== 1` (alt: every mill adds the food)
- orchard-second-mill: `ctx.instance !== 1` changed to `!== 2`
- unlimited-to-finite: null amounts treated as 0, so an unlimited stock becomes finite (alt)
- slow-berry: `rules/base.json` berry rate set to 0.0001
- top-up: drop `|| berry.remaining === 0` (alt: a run-out stock is topped up)
- untiered-factor: `goldenAgeFactor` returns 1.01 with no tier reached
- no-berry-guard: drop `|| !berry`
- create-berry: create a berry stock entry when none exists (alt)
- no-english-builds: `builds.ts` drops the four English builds from `BUILDS`
- no-english-mill: `builds/english-1tc.json:85` mill changed to lumber-camp
- no-goldenage-factor: `goldenAgeFactor` returns 1.01 when `goldenAge` is absent
- no-food-guard: drop `food === undefined ||`
- admin-effects: `aoe4world/abbasid.json:6223` administration-wing-1 gains a hitpoints effect
- classify-no-boostedby: `effects.ts` drop the `goldenAge?.boostedBy` clause
- classify-hardcoded: clause changed to `entry.baseId === 'administration-wing'` (alt: by name, not by data)
- classify-every: clause changed to `data.civData.goldenAge !== undefined` (alt: every effect-less tech)
- agewing-note: same change as classify-no-boostedby
- early-tier: `reachedRate` `points >= tier.buildings - 1`
- skip-capital: count loop skips `capital-town-center` (alt: starting buildings left out)
- count-house: count loop also counts `house`
- count-farm: count loop also counts `farm`
- engine-ignores-gather: `nodeRate` returns the unmodified rate
- tier2-gather-data: `rules/abbasid.json` tier 2 gains `gatherRate: 1.3`
- slow-builds: `constructionSeconds` times 10
- re-evaluate: `startConstruction` re-times the rest of the build at its midpoint with the modifier current then (alt: duration re-evaluated after the start)
- engine-ignores-construction: `startConstruction` uses `constructionSeconds` with no modifier
- walk-divided: modifier applied to walk plus build (alt: walk divided too)
- rate-ignores-kind: `reachedRate` takes the highest reached tier's value of the kind even when undefined (alt: no fall back to a lower tier)
- no-how-check: House of Wisdom check changed to `if (false)`
- how-never: check changed to `state.researched.has('house-of-wisdom')` (never true)
- boost-always: boost changed to `goldenAge.boost` unconditionally (alt: before completion)
- boost-whole: `return rate * boost` (alt: boost multiplies the whole rate)
- construction-uses-gather: `constructionModifier` reads `'gatherRate'`
- share-absent-0: `?? 1` changed to `?? 0` (alt: absent share counts as 0)
- round: `Math.floor` changed to `Math.round` (alt: rounding instead of flooring)
- share-ignored: share dropped from the product
- share-0-as-absent: `?? 1` changed to `|| 1` (alt: 0 treated as absent)
- boost-without-tier: with no tier, return boost when researched (alt: boost on the whole rate)
- boost-gather-only: boost applied to the gather kind only
- unset-changes: unset hook returns `seconds + 1`
- allow-zero: `modified > 0` changed to `>= 0`
- allow-negative: `modified > 0` changed to `!== 0`
- allow-nan: check changed to `modified <= 0 || modified === Infinity`
- allow-infinity: check changed to `!(modified > 0)`
- message-no-building: the message drops `for "<baseId>"`
- house-ignores-hook: `houses.ts` uses `constructionSeconds` with no modifier
- house-entry-id: passes `house.id` instead of `HOUSE_ID` (alt: entry id, not baseId)
- house-all-pending: `arriving` counts every pending item
- construction-stale: construction ctx `state` gets empty `buildings`
- gather-stale-buildings: gather ctx `state` gets empty `buildings`
- gather-early-buildings: gather ctx `state` buildings preset with lumber-camp 1
- gather-stale-research: gather ctx `state` gets empty `researched`
- gather-early-research: gather ctx `state` researched preset with wheelbarrow
- starting-state-gets-state: `CivRuleContext` gains `state?: EffectState` (run with `npx tsc --noEmit`)
- share-bound: `schema.ts` `influenceCoverage: bound(0, 2, false)`
- acc-note-properties: `research.ts` ignored note `properties: []`
- acc-note-code: ignored note code changed to `tech-effect-unmodeled`
- acc-two-notes: `else if (effects-unmodeled)` changed to `if (ignored || unmodeled)` (an ignored tech gets a second note)
- acc-admin-note: same change as classify-no-boostedby

| item | break | failing assertion |
|---|---|---|
| acceptance/aoe4-abbasid-wing-age-up.spec.ts:96 | acc-note-code | acceptance/aoe4-abbasid-wing-age-up.spec.ts:100 |
| claim acceptance/aoe4-abbasid-wing-age-up.spec.ts:96 exactly one note | acc-two-notes | acceptance/aoe4-abbasid-wing-age-up.spec.ts:99 |
| claim acceptance/aoe4-abbasid-wing-age-up.spec.ts:96 a tech-effect-ignored note | acc-note-code | acceptance/aoe4-abbasid-wing-age-up.spec.ts:100 |
| acceptance/aoe4-abbasid-wing-age-up.spec.ts:100 | acc-note-properties | acceptance/aoe4-abbasid-wing-age-up.spec.ts:100 |
| acceptance/aoe4-abbasid-wing-age-up.spec.ts:104 | acc-admin-note | acceptance/aoe4-abbasid-wing-age-up.spec.ts:106 |
| claim acceptance/aoe4-abbasid-wing-age-up.spec.ts:104 administration-wing yields no note | acc-admin-note | acceptance/aoe4-abbasid-wing-age-up.spec.ts:106 |
| claim acceptance/aoe4-abbasid-wing-age-up.spec.ts:104 since the Golden Age models it | acc-admin-note (the Golden Age clause removed) | acceptance/aoe4-abbasid-wing-age-up.spec.ts:106 |
| acceptance/aoe4-abbasid-wing-age-up.spec.ts:106 | acc-admin-note | acceptance/aoe4-abbasid-wing-age-up.spec.ts:106 |
| lib/aoe4-build-order/abbasid-data.test.ts:70 | handcount | lib/aoe4-build-order/abbasid-data.test.ts:70 |
| lib/aoe4-build-order/abbasid-data.test.ts:163 | schema-orchard-required | lib/aoe4-build-order/abbasid-data.test.ts:165 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:163 absent from the English rules file | english-orchard | lib/aoe4-build-order/abbasid-data.test.ts:164 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:163 which the schema accepts | schema-orchard-required | lib/aoe4-build-order/abbasid-data.test.ts:165 |
| lib/aoe4-build-order/abbasid-data.test.ts:164 | english-orchard | lib/aoe4-build-order/abbasid-data.test.ts:164 |
| lib/aoe4-build-order/abbasid-data.test.ts:165 | schema-orchard-required | lib/aoe4-build-order/abbasid-data.test.ts:165 |
| lib/aoe4-build-order/abbasid-data.test.ts:168 | schema-nogoldenage | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:168 rejected by the rules schema | schema-nogoldenage | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:169 | schema-eq (alt: non-strict ascending) | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:170 | schema-norefine | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:171 | schema-int | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:172 | schema-min1 | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:173 | schema-gather | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:174 | schema-construction | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:175 | schema-boost | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:176 | schema-source | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:177 | schema-orchard | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:179 | schema-eq | lib/aoe4-build-order/abbasid-data.test.ts:179 |
| lib/aoe4-build-order/abbasid-data.test.ts:182 | load-noboosted | lib/aoe4-build-order/abbasid-data.test.ts:189 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:182 make buildGameData throw | load-noboosted | lib/aoe4-build-order/abbasid-data.test.ts:189 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:182 for an unknown %s (boostedBy, countClass) | load-noclass | lib/aoe4-build-order/abbasid-data.test.ts:189 |
| lib/aoe4-build-order/abbasid-data.test.ts:183 | load-anybase (alt: any baseId, not a technology) | lib/aoe4-build-order/abbasid-data.test.ts:189 |
| lib/aoe4-build-order/abbasid-data.test.ts:184 | load-noboosted | lib/aoe4-build-order/abbasid-data.test.ts:189 |
| lib/aoe4-build-order/abbasid-data.test.ts:185 | load-noclass | lib/aoe4-build-order/abbasid-data.test.ts:189 |
| lib/aoe4-build-order/abbasid-data.test.ts:189 | load-novalue | lib/aoe4-build-order/abbasid-data.test.ts:189 |
| lib/aoe4-build-order/abbasid-data.test.ts:194 | reg-abbasid | lib/aoe4-build-order/abbasid-data.test.ts:195 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:194 Abbasid rule set for Abbasid | reg-abbasid | lib/aoe4-build-order/abbasid-data.test.ts:195 |
| claim lib/aoe4-build-order/abbasid-data.test.ts:194 empty rule set for English | reg-english | lib/aoe4-build-order/abbasid-data.test.ts:196 |
| lib/aoe4-build-order/abbasid-data.test.ts:195 | reg-abbasid | lib/aoe4-build-order/abbasid-data.test.ts:195 |
| lib/aoe4-build-order/abbasid-rules.test.ts:44 | no-amount | lib/aoe4-build-order/abbasid-rules.test.ts:51 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:44 adds orchardFood to the berry amount | no-amount | lib/aoe4-build-order/abbasid-rules.test.ts:51 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:44 and remaining | no-remaining | lib/aoe4-build-order/abbasid-rules.test.ts:51 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:44 at the first mill | orchard-second-mill | lib/aoe4-build-order/abbasid-rules.test.ts:51 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:44 nothing at the second | every-mill (alt: every mill adds) | lib/aoe4-build-order/abbasid-rules.test.ts:52 |
| lib/aoe4-build-order/abbasid-rules.test.ts:45 | orchard-zero | lib/aoe4-build-order/abbasid-rules.test.ts:45 |
| lib/aoe4-build-order/abbasid-rules.test.ts:49 | only-first-hook | lib/aoe4-build-order/abbasid-rules.test.ts:49 |
| lib/aoe4-build-order/abbasid-rules.test.ts:50 | berry-empty | lib/aoe4-build-order/abbasid-rules.test.ts:50 |
| lib/aoe4-build-order/abbasid-rules.test.ts:51 | no-amount | lib/aoe4-build-order/abbasid-rules.test.ts:51 |
| lib/aoe4-build-order/abbasid-rules.test.ts:52 | every-mill | lib/aoe4-build-order/abbasid-rules.test.ts:52 |
| lib/aoe4-build-order/abbasid-rules.test.ts:55 | unlimited-to-finite | lib/aoe4-build-order/abbasid-rules.test.ts:58 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:55 leaves an unlimited berry stock unlimited | unlimited-to-finite (alt: null read as 0) | lib/aoe4-build-order/abbasid-rules.test.ts:58 |
| lib/aoe4-build-order/abbasid-rules.test.ts:58 | unlimited-to-finite | lib/aoe4-build-order/abbasid-rules.test.ts:58 |
| lib/aoe4-build-order/abbasid-rules.test.ts:61 | top-up | lib/aoe4-build-order/abbasid-rules.test.ts:67 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:61 adds nothing to a berry stock that ran out before the first mill | top-up (alt: a run-out stock is topped up) | lib/aoe4-build-order/abbasid-rules.test.ts:67 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:61 the run-out record stays as it was | untiered-factor | lib/aoe4-build-order/abbasid-rules.test.ts:68 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:61 and warnings stay as they were | untiered-factor (moves the node-depleted warning's time) | lib/aoe4-build-order/abbasid-rules.test.ts:68 |
| lib/aoe4-build-order/abbasid-rules.test.ts:66 | slow-berry | lib/aoe4-build-order/abbasid-rules.test.ts:66 |
| lib/aoe4-build-order/abbasid-rules.test.ts:67 | top-up | lib/aoe4-build-order/abbasid-rules.test.ts:67 |
| lib/aoe4-build-order/abbasid-rules.test.ts:68 | untiered-factor | lib/aoe4-build-order/abbasid-rules.test.ts:68 |
| lib/aoe4-build-order/abbasid-rules.test.ts:71 | create-berry | lib/aoe4-build-order/abbasid-rules.test.ts:74 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:71 completes the first mill with no berry stock entry | no-berry-guard | lib/aoe4-build-order/abbasid-rules.test.ts:73 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:71 and adds none | create-berry (alt: creates a stock) | lib/aoe4-build-order/abbasid-rules.test.ts:74 |
| lib/aoe4-build-order/abbasid-rules.test.ts:73 | no-berry-guard | lib/aoe4-build-order/abbasid-rules.test.ts:73 |
| lib/aoe4-build-order/abbasid-rules.test.ts:74 | create-berry | lib/aoe4-build-order/abbasid-rules.test.ts:74 |
| lib/aoe4-build-order/abbasid-rules.test.ts:79 | no-goldenage-factor | lib/aoe4-build-order/abbasid-rules.test.ts:85 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:79 every shipped English build gets the empty rule set's result | no-food-guard | lib/aoe4-build-order/abbasid-rules.test.ts:85 |
| lib/aoe4-build-order/abbasid-rules.test.ts:81 | no-english-builds | lib/aoe4-build-order/abbasid-rules.test.ts:81 |
| lib/aoe4-build-order/abbasid-rules.test.ts:83 | no-english-mill | lib/aoe4-build-order/abbasid-rules.test.ts:83 |
| lib/aoe4-build-order/abbasid-rules.test.ts:85 | no-food-guard | lib/aoe4-build-order/abbasid-rules.test.ts:85 |
| lib/aoe4-build-order/abbasid-rules.test.ts:94 | classify-no-boostedby | lib/aoe4-build-order/abbasid-rules.test.ts:96 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:94 supports the boostedBy tech | classify-no-boostedby | lib/aoe4-build-order/abbasid-rules.test.ts:96 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:94 only while the civ data has a Golden Age | classify-hardcoded (alt: by name, not by data) | lib/aoe4-build-order/abbasid-rules.test.ts:97 |
| lib/aoe4-build-order/abbasid-rules.test.ts:95 | admin-effects | lib/aoe4-build-order/abbasid-rules.test.ts:95 |
| lib/aoe4-build-order/abbasid-rules.test.ts:96 | classify-no-boostedby | lib/aoe4-build-order/abbasid-rules.test.ts:96 |
| lib/aoe4-build-order/abbasid-rules.test.ts:97 | classify-hardcoded | lib/aoe4-build-order/abbasid-rules.test.ts:97 |
| lib/aoe4-build-order/abbasid-rules.test.ts:100 | classify-every | lib/aoe4-build-order/abbasid-rules.test.ts:102 |
| claim lib/aoe4-build-order/abbasid-rules.test.ts:100 another tech with no effects stays unmodeled | classify-every (alt: every effect-less tech supported) | lib/aoe4-build-order/abbasid-rules.test.ts:102 |
| lib/aoe4-build-order/abbasid-rules.test.ts:102 | classify-every | lib/aoe4-build-order/abbasid-rules.test.ts:102 |
| lib/aoe4-build-order/age-up.test.ts:147 | agewing-note | lib/aoe4-build-order/age-up.test.ts:148 |
| claim lib/aoe4-build-order/age-up.test.ts:147 administration-wing yields no note | agewing-note | lib/aoe4-build-order/age-up.test.ts:148 |
| lib/aoe4-build-order/age-up.test.ts:148 | agewing-note | lib/aoe4-build-order/age-up.test.ts:148 |
| lib/aoe4-build-order/golden-age.test.ts:94 | early-tier | lib/aoe4-build-order/golden-age.test.ts:101 |
| claim lib/aoe4-build-order/golden-age.test.ts:94 reach tier 1 at the completion instant of the building that makes the count | early-tier | lib/aoe4-build-order/golden-age.test.ts:101 |
| claim lib/aoe4-build-order/golden-age.test.ts:94 counting the starting capital town center | skip-capital | lib/aoe4-build-order/golden-age.test.ts:101 |
| claim lib/aoe4-build-order/golden-age.test.ts:94 no house | count-house | lib/aoe4-build-order/golden-age.test.ts:101 |
| claim lib/aoe4-build-order/golden-age.test.ts:94 or farm | count-farm | lib/aoe4-build-order/golden-age.test.ts:101 |
| lib/aoe4-build-order/golden-age.test.ts:101 | early-tier | lib/aoe4-build-order/golden-age.test.ts:101 |
| lib/aoe4-build-order/golden-age.test.ts:104 | engine-ignores-gather | lib/aoe4-build-order/golden-age.test.ts:104 |
| lib/aoe4-build-order/golden-age.test.ts:107 | engine-ignores-construction | lib/aoe4-build-order/golden-age.test.ts:117 |
| claim lib/aoe4-build-order/golden-age.test.ts:107 at tier 2 divide the build time of a construction started afterwards | engine-ignores-construction | lib/aoe4-build-order/golden-age.test.ts:117 |
| claim lib/aoe4-build-order/golden-age.test.ts:107 but not its walk | walk-divided (alt: walk divided too) | lib/aoe4-build-order/golden-age.test.ts:117 |
| claim lib/aoe4-build-order/golden-age.test.ts:107 keep the tier 1 gather rate | rate-ignores-kind | lib/aoe4-build-order/golden-age.test.ts:118 |
| claim lib/aoe4-build-order/golden-age.test.ts:107 leave a construction already started as it was | re-evaluate (alt: re-evaluated after start) | lib/aoe4-build-order/golden-age.test.ts:116 |
| lib/aoe4-build-order/golden-age.test.ts:108 | tier2-gather-data | lib/aoe4-build-order/golden-age.test.ts:108 |
| lib/aoe4-build-order/golden-age.test.ts:115 | slow-builds | lib/aoe4-build-order/golden-age.test.ts:115 |
| lib/aoe4-build-order/golden-age.test.ts:116 | re-evaluate | lib/aoe4-build-order/golden-age.test.ts:116 |
| lib/aoe4-build-order/golden-age.test.ts:117 | engine-ignores-construction | lib/aoe4-build-order/golden-age.test.ts:117 |
| lib/aoe4-build-order/golden-age.test.ts:118 | rate-ignores-kind | lib/aoe4-build-order/golden-age.test.ts:118 |
| lib/aoe4-build-order/golden-age.test.ts:121 | no-how-check | lib/aoe4-build-order/golden-age.test.ts:126 |
| claim lib/aoe4-build-order/golden-age.test.ts:121 apply from the instant a House of Wisdom completes | how-never | lib/aoe4-build-order/golden-age.test.ts:126 |
| claim lib/aoe4-build-order/golden-age.test.ts:121 not while none is complete | no-how-check | lib/aoe4-build-order/golden-age.test.ts:126 |
| lib/aoe4-build-order/golden-age.test.ts:126 | no-how-check | lib/aoe4-build-order/golden-age.test.ts:126 |
| lib/aoe4-build-order/golden-age.test.ts:129 | boost-always | lib/aoe4-build-order/golden-age.test.ts:134 |
| claim lib/aoe4-build-order/golden-age.test.ts:129 take the Administration Wing boost | boost-whole (alt: boost on the whole rate) | lib/aoe4-build-order/golden-age.test.ts:134 |
| claim lib/aoe4-build-order/golden-age.test.ts:129 from its completion instant | boost-always (alt: applies before completion) | lib/aoe4-build-order/golden-age.test.ts:134 |
| lib/aoe4-build-order/golden-age.test.ts:134 | boost-always | lib/aoe4-build-order/golden-age.test.ts:134 |
| lib/aoe4-build-order/golden-age.test.ts:139 | early-tier | lib/aoe4-build-order/golden-age.test.ts:152 |
| claim lib/aoe4-build-order/golden-age.test.ts:139 %s (each row's name, rows below) | early-tier | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:140 | no-how-check | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:141 | early-tier | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:142 | construction-uses-gather | lib/aoe4-build-order/golden-age.test.ts:153 |
| lib/aoe4-build-order/golden-age.test.ts:143 | rate-ignores-kind | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:144 | share-absent-0 (alt: absent counts as 0) | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:145 | round (alt: rounding, not flooring) | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:146 | share-ignored | lib/aoe4-build-order/golden-age.test.ts:153 |
| lib/aoe4-build-order/golden-age.test.ts:147 | share-0-as-absent (alt: 0 read as absent) | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:148 | boost-without-tier | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:149 | boost-whole (alt: whole rate) | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:150 | boost-gather-only | lib/aoe4-build-order/golden-age.test.ts:153 |
| lib/aoe4-build-order/golden-age.test.ts:152 | early-tier | lib/aoe4-build-order/golden-age.test.ts:152 |
| lib/aoe4-build-order/golden-age.test.ts:153 | construction-uses-gather | lib/aoe4-build-order/golden-age.test.ts:153 |
| lib/aoe4-build-order/golden-age.test.ts:165 | engine-ignores-construction | lib/aoe4-build-order/golden-age.test.ts:166 |
| claim lib/aoe4-build-order/golden-age.test.ts:165 sets the engine build time | engine-ignores-construction | lib/aoe4-build-order/golden-age.test.ts:166 |
| claim lib/aoe4-build-order/golden-age.test.ts:165 walk added after | walk-divided (alt: walk passed through the hook) | lib/aoe4-build-order/golden-age.test.ts:166 |
| claim lib/aoe4-build-order/golden-age.test.ts:165 the unmodified one when unset | unset-changes | lib/aoe4-build-order/golden-age.test.ts:167 |
| lib/aoe4-build-order/golden-age.test.ts:166 | engine-ignores-construction | lib/aoe4-build-order/golden-age.test.ts:166 |
| lib/aoe4-build-order/golden-age.test.ts:167 | unset-changes | lib/aoe4-build-order/golden-age.test.ts:167 |
| lib/aoe4-build-order/golden-age.test.ts:170 | allow-zero | lib/aoe4-build-order/golden-age.test.ts:171 |
| claim lib/aoe4-build-order/golden-age.test.ts:170 returning 0 makes the run throw | allow-zero | lib/aoe4-build-order/golden-age.test.ts:171 |
| claim lib/aoe4-build-order/golden-age.test.ts:170 returning -1 makes the run throw | allow-negative | lib/aoe4-build-order/golden-age.test.ts:171 |
| claim lib/aoe4-build-order/golden-age.test.ts:170 returning NaN makes the run throw | allow-nan | lib/aoe4-build-order/golden-age.test.ts:171 |
| claim lib/aoe4-build-order/golden-age.test.ts:170 returning Infinity makes the run throw | allow-infinity | lib/aoe4-build-order/golden-age.test.ts:171 |
| claim lib/aoe4-build-order/golden-age.test.ts:170 naming the building | message-no-building | lib/aoe4-build-order/golden-age.test.ts:171 |
| lib/aoe4-build-order/golden-age.test.ts:171 | allow-zero | lib/aoe4-build-order/golden-age.test.ts:171 |
| lib/aoe4-build-order/golden-age.test.ts:174 | house-ignores-hook | lib/aoe4-build-order/golden-age.test.ts:190 |
| claim lib/aoe4-build-order/golden-age.test.ts:174 moves the auto-house horizon past an arriving building | house-ignores-hook | lib/aoe4-build-order/golden-age.test.ts:190 |
| claim lib/aoe4-build-order/golden-age.test.ts:174 which changes the house count | house-all-pending | lib/aoe4-build-order/golden-age.test.ts:189 |
| lib/aoe4-build-order/golden-age.test.ts:189 | house-all-pending | lib/aoe4-build-order/golden-age.test.ts:189 |
| lib/aoe4-build-order/golden-age.test.ts:190 | house-ignores-hook | lib/aoe4-build-order/golden-age.test.ts:190 |
| lib/aoe4-build-order/golden-age.test.ts:191 | house-entry-id (alt: entry id, not baseId) | lib/aoe4-build-order/golden-age.test.ts:191 |
| lib/aoe4-build-order/golden-age.test.ts:196 | gather-stale-buildings | lib/aoe4-build-order/golden-age.test.ts:221 |
| claim lib/aoe4-build-order/golden-age.test.ts:196 shows the buildings (construction hook) | construction-stale | lib/aoe4-build-order/golden-age.test.ts:217 |
| claim lib/aoe4-build-order/golden-age.test.ts:196 shows the buildings (gather hook) | gather-stale-buildings | lib/aoe4-build-order/golden-age.test.ts:221 |
| claim lib/aoe4-build-order/golden-age.test.ts:196 and research | gather-stale-research | lib/aoe4-build-order/golden-age.test.ts:223 |
| claim lib/aoe4-build-order/golden-age.test.ts:196 completed at the instant of the call (not earlier) | gather-early-buildings | lib/aoe4-build-order/golden-age.test.ts:222 |
| lib/aoe4-build-order/golden-age.test.ts:217 | construction-stale | lib/aoe4-build-order/golden-age.test.ts:217 |
| lib/aoe4-build-order/golden-age.test.ts:221 | gather-stale-buildings | lib/aoe4-build-order/golden-age.test.ts:221 |
| lib/aoe4-build-order/golden-age.test.ts:222 | gather-early-buildings | lib/aoe4-build-order/golden-age.test.ts:222 |
| lib/aoe4-build-order/golden-age.test.ts:223 | gather-stale-research | lib/aoe4-build-order/golden-age.test.ts:223 |
| lib/aoe4-build-order/golden-age.test.ts:224 | gather-early-research | lib/aoe4-build-order/golden-age.test.ts:224 |
| lib/aoe4-build-order/golden-age.test.ts:228 | starting-state-gets-state | lib/aoe4-build-order/golden-age.test.ts:231 |
| claim lib/aoe4-build-order/golden-age.test.ts:228 is not part of the startingState context | starting-state-gets-state (`npx tsc --noEmit`: TS2578 unused `@ts-expect-error`) | lib/aoe4-build-order/golden-age.test.ts:231 |
| lib/aoe4-build-order/golden-age.test.ts:245 | share-absent-0 | lib/aoe4-build-order/golden-age.test.ts:250 |
| claim lib/aoe4-build-order/golden-age.test.ts:245 gives the tier 1 gather bonus by default | share-absent-0 | lib/aoe4-build-order/golden-age.test.ts:250 |
| claim lib/aoe4-build-order/golden-age.test.ts:245 and none at a share of 0 | share-0-as-absent | lib/aoe4-build-order/golden-age.test.ts:249 |
| lib/aoe4-build-order/golden-age.test.ts:249 | share-0-as-absent | lib/aoe4-build-order/golden-age.test.ts:249 |
| lib/aoe4-build-order/golden-age.test.ts:250 | share-absent-0 | lib/aoe4-build-order/golden-age.test.ts:250 |
| lib/aoe4-build-order/golden-age.test.ts:253 | share-bound | lib/aoe4-build-order/golden-age.test.ts:255 |
| claim lib/aoe4-build-order/golden-age.test.ts:253 keeps the out-of-range input issue for a share above 1 | share-bound | lib/aoe4-build-order/golden-age.test.ts:255 |
| lib/aoe4-build-order/golden-age.test.ts:255 | share-bound | lib/aoe4-build-order/golden-age.test.ts:255 |

Some breaks also fail other rows or tests, for example early-tier and tier2-gather-data. Each row's failing line above is that item's own check, as seen in the vitest or Playwright output for that break in report 5.

## Codegen, build, lint

- codegen: unset in REPO.md.
- build: not re-run in this pass. This pass changes only two Markdown files that no build step reads. `next build` passed at 664fa5d (report 5 and review 6).
- lint at c02a0a8: `npx tsc --noEmit` is clean. `npm run lint:dup` found 0 clones.
- `git diff --stat 664fa5d`: `docs/aoe4-build-order.md` and `lib/aoe4-build-order/README.md` only. The working tree is clean after the commit.

## Invariant check

- A1, A2 and A3 hold unchanged: this pass touches no code or data.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None in this pass. The four doc defects review found are fixed as listed above.

## Out-of-scope findings

None new. Report 5's findings stand: the ticket says `invalid` where the code is `out-of-range`, and the floating-point flooring of `n x share`.

## Verdict
verdict: needs_review
tip: c02a0a894037979c38802e1b76faaa431909d143
