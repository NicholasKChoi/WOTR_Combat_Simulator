# SGS-270 implementer report 5

- Ticket: SGS-270 (Feature, risk high), Abbasid CivRules: Golden Age tiers, Administration Wing boost, orchard, `constructionModifier`
- Branch: `sgs-270-golden-age-orchard`, one commit on `origin/main` (51814b3, which includes SGS-266)
- Tip: 664fa5d0e9ae5c95d0d633688f55252ae7a4ba1e
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-270-golden-age-orchard
- Prerequisites: node v24.22.2 via `commands.shellSetup`, which matches `engines` 24.x. Playwright Chromium was installed by `acceptance:setup`.

## Files touched

- `lib/aoe4-build-order/abbasid-rules.ts` (new): `ABBASID_RULES` (frozen) with `gatherRateModifier`, `constructionModifier` and `onBuildingComplete`. Golden Age points, the reached rate per kind and the boost. Every number comes from `ctx.data.civData`, and the only baseIds in the code are `house-of-wisdom` and `mill` (plus the `berry` node ref).
- `lib/aoe4-build-order/civ-rules.ts`: adds `constructionModifier?` (ctx `baseId`, `state: EffectState`) and `state: EffectState` on the `gatherRateModifier` context. `CIV_RULES` maps `abbasid` to `ABBASID_RULES`. The doc comments on `CivRuleContext` and `NO_CIV_RULES` are updated. It still has four exports and no numeric literal.
- `lib/aoe4-build-order/construction.ts`: new `modifiedConstructionSeconds(state, baseId, seconds)`. When the hook is unset it returns the input unchanged. When the hook returns anything but a positive finite number it throws `construction time for "<baseId>" must be a positive finite number, got <v>`.
- `lib/aoe4-build-order/simulate.ts`: `startConstruction` passes `constructionSeconds(...)` through `modifiedConstructionSeconds` and adds the walk outside it, still fixed at the start. The `nodeRate` context now carries `state: engine`.
- `lib/aoe4-build-order/houses.ts`: the `planAutoHouse` horizon uses `modifiedConstructionSeconds(state, HOUSE_ID, constructionSeconds(..., data))`.
- `lib/aoe4-build-order/data.ts`: `CivData.goldenAge?` and `orchardFood?`, plus the `checkGoldenAge` load errors `goldenAge.boostedBy: unknown technology "<v>"` and `goldenAge.countClass: unknown class "<v>"`. Doc comments updated.
- `lib/aoe4-build-order/data-schema.ts`: zod `goldenAgeSchema` (strictly ascending refinement, `buildings` an integer of at least 1, positive rates and boost, `source` and `unverified` on the object) and `orchardFood: handValue(z.number().min(0))`, both optional.
- `lib/aoe4-build-order/effects.ts`: in `classifyTechnology`, a tech with no effects that is `civData.goldenAge.boostedBy` counts as overlaid, so it is `supported`.
- `data/aoe4-build-order/rules/abbasid.json`: adds `goldenAge` (count class, tiers 10/x1.15 gather and 20/x1.2 construction, `administration-wing`, boost 1.5) and `orchardFood` 800, both `unverified: true`.
- `lib/aoe4-build-order/golden-age.test.ts` (new): points, tiers, share, House of Wisdom condition, Administration Wing, construction times, planner, the hooks' `state`, the share through `simulateBuildOrder`.
- `lib/aoe4-build-order/abbasid-rules.test.ts` (new): orchard cases, English builds inert, classification.
- `lib/aoe4-build-order/abbasid-data.test.ts`: schema and load-error cases, the hand-value count and the registration test (edited).
- `lib/aoe4-build-order/age-up.test.ts`: the administration-wing note row (edited).
- `acceptance/aoe4-abbasid-wing-age-up.spec.ts`: the administration-wing note test (edited).
- `docs/aoe4-build-order.md`, `docs/api/openapi.json`, `data/aoe4-build-order/README.md`, `lib/aoe4-build-order/README.md`: the doc fixes listed under Doc claims.

## Tests run

- `npm test` (full unit suite, `commands.unit`): 138 files passed, 1 skipped; 4503 tests passed, 2 skipped. The 2 skips are the pre-existing `blob-build-store.live.test.ts` skips listed in REPO.md Tooling gaps.
- New and edited unit files: golden-age 25, abbasid-rules 7, abbasid-data 32, age-up 13, houses 23. All pass.
- Invariants these tests encode:
  - The Golden Age applies from the completion instant that reaches a tier and never before.
  - The starting capital town center counts, and houses and farms do not.
  - Points are `floor(n x share)`; an absent share counts as 1; a share of 0 gives no tier.
  - Nothing applies without a completed House of Wisdom.
  - The boost scales only the bonus part, and only from the research completion.
  - The construction divisor applies to builds started after a tier, never to the walk and never to a build already started.
  - The planner horizon follows the hook.
  - The hooks' `state` is live at the call.
  - The orchard fires once, only on a finite stock that has not run out, and is safe with no berry stock.
  - English results with `ABBASID_RULES` deep-equal those with `NO_CIV_RULES`.
  - Classification is supported only for the `boostedBy` tech, and only with a Golden Age.
- Acceptance spec edited: `acceptance/aoe4-abbasid-wing-age-up.spec.ts`. It was run alone in the task checkout with `bash /home/choin/git/code-factory/scripts/run.sh <checkout> "bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup && timeout 500 npx playwright test acceptance/aoe4-abbasid-wing-age-up.spec.ts"`: 9 passed (run again at the final tip, 9 passed).

## Pre-existing tests edited

- `lib/aoe4-build-order/abbasid-data.test.ts:gives every hand value a source and a verified flag`: count 9 changed to 10. `orchardFood` adds one `value` object. Ticket rule: a test of the changed behavior takes the new value (the ticket names this test).
- `lib/aoe4-build-order/abbasid-data.test.ts:returns the empty rule set for both civs`: renamed to "returns the Abbasid rule set for Abbasid and the empty rule set for English". The Abbasid assertion is now `toBe(ABBASID_RULES)` and the English one is unchanged. Same rule; the ticket names it.
- `lib/aoe4-build-order/age-up.test.ts:of %s yields one debug note`: the `administration-wing` row is removed and a new test "of administration-wing yields no note, since the Golden Age models it" expects `[]`. The three other rows are unchanged. Same rule; the ticket names the SGS-266 wing note tests.
- `acceptance/aoe4-abbasid-wing-age-up.spec.ts:wing research notes`:
  - The loop now covers only the three ignored wings. Their two `toMatchObject` checks are merged into one with the same fields (`code`, `tech`, `severity`, `properties`), since the `if` existed only for the administration row.
  - The administration wing is a separate test that expects no note at the wing step. Same rule.
- No other pre-existing test changed. `houses.test.ts` "takes the lead from the walk..." failed on my first cut, because the helper read builder scaling from `state.data` instead of `planAutoHouse`'s `data` argument. I fixed the code (the caller now computes `constructionSeconds` with its own `data`), not the test.

## Doc claims

- `lib/aoe4-build-order/civ-rules.ts:CivRuleContext`: "What every CivRules hook receives besides its own arguments: the data, the inputs and the current time; the gather and construction hooks also get the engine state, which startingState runs before". True per `CivRules.gatherRateModifier` and `constructionModifier` ctx types, and `createEngine` calling `startingState` with `{ data, inputs, time: 0 }`.
- `civ-rules.ts:constructionModifier` comment: "Receives the build time with builders applied and the walk excluded; the result is fixed when the build starts." True per `simulate.ts:startConstruction`, which computes `done` once and adds `villagerWalkSeconds` outside the call.
- `civ-rules.ts:NO_CIV_RULES`: "The frozen empty rule set that English uses". True per `CIV_RULES`.
- `abbasid-rules.ts`:
  - On `goldenAgePoints`: "floor(n x share), n the completed instances of buildings with the count class; 0 until a House of Wisdom completes".
  - On `reachedRate`: "The rate of the highest reached tier that sets one, so a tier without a rate of this kind keeps the lower tier's".
  - On `goldenAgeFactor`: "1 + (rate - 1) x boost: the boostedBy research scales the bonus part only".
  - On `ABBASID_RULES`: "the Golden Age gather and construction bonuses and the first mill's orchard, each read from the civ data and inert without its field".
  - On `onBuildingComplete`: "A berry stock that is unlimited or already ran out is left as it is."
  - Each matches the function it sits on.
- `construction.ts:modifiedConstructionSeconds`: "Passes a build time from constructionSeconds, walk time not included, through the civ's constructionModifier; throws when the modifier returns anything but a positive finite number". True per its body.
- `data.ts`:
  - `CivData` doc: "...entry age fixes, and the Golden Age and orchard of a civ that has them".
  - `goldenAge` comment: "Tiers ascend by buildings, the Golden Age points (completed buildings with countClass) that reach them." Enforced by the schema refinement; points as in `goldenAgePoints`.
  - `boostedBy` comment: "Technology baseId whose research multiplies each tier's bonus part by boost." True per `checkGoldenAge` and `goldenAgeFactor`.
  - `orchardFood` comment: "Food the first completed mill adds to the berry stock." True per `onBuildingComplete`.
  - `buildGameData` doc: "...and a Golden Age whose boostedBy is no technology or whose countClass no entry has". True per `checkGoldenAge`.
- `data-schema.ts`: "source and unverified sit on the object itself: it has no value key to hang them on." True per `goldenAgeSchema`.
- `effects.ts:classifyTechnology`: "The Golden Age boost tech is modeled by the civ rules, as an overlay row naming it would be." True per the `overlaid` expression.
- `docs/aoe4-build-order.md`:
  - Loader paragraph: lists the optional `goldenAge` and `orchardFood` fields, the schema rejections and the two load errors, and says English has neither. True per `data-schema.ts`, `data.ts:checkGoldenAge` and `rules/english.json`.
  - Construction paragraph: the build time is "then passed through the civ's `constructionModifier` (CivRules seams; the Abbasid Golden Age divides it). The walk to the site is added after and never modified, and the build time is fixed when the construction starts". True per `simulate.ts:startConstruction`.
  - Auto-house window: "(after `constructionModifier`, as the engine builds it)". True per `houses.ts:planAutoHouse`.
  - `influenceCoverage` paragraph: "The Abbasid Golden Age reads `house-of-wisdom` separately, as the share of its counted buildings, and takes 1 when the key is absent". The `nearBuilding` paragraph adds "(the Golden Age's `house-of-wisdom` share is not a `nearBuilding` and defaults to 1)". True per `goldenAgePoints`.
  - Coverage list: "the Abbasid Golden Age gather and construction tiers with the Administration Wing boost, and the first mill's orchard".
  - CivRules seams: the hook table now has a context column (`gatherRateModifier` node and state, `constructionModifier` baseId and state, the others as typed in `civ-rules.ts`).
  - CivRules seams: the paragraph says `state` is the engine state read as an `EffectState` and that `startingState` gets none. True per `nodeRate`, `modifiedConstructionSeconds` and `EffectState`.
  - CivRules seams: "`civRules('english')` returns `NO_CIV_RULES`" and "`civRules('abbasid')` returns `ABBASID_RULES`".
  - Golden Age bullet: points `floor(n x f)`, starting buildings included; no house or farm has the class (checked against the snapshot class list); 0 until a `house-of-wisdom` is complete; tiers apply from the instant of the completion that reaches them and never drop; the gather and construction formulas; a tier without a rate keeps the lower tier's; the boost applies once researched at any tier (`researched` holds the baseId); with no tier reached the boost changes nothing.
  - Orchard bullet: the first mill (instance 1) adds to amount and remaining; an unlimited or run-out stock is left as it is; later mills add nothing.
  - "`constructionModifier` must return a positive finite number; otherwise the engine throws an `Error` naming the building." True per `modifiedConstructionSeconds`.
  - The Extension points "Other civilizations" row still names `CIV_RULES`, so it stays true.
- `docs/api/openapi.json` `influenceCoverage` description: "For Abbasid, house-of-wisdom is the Golden Age share, 0..1: the share of the counted buildings that makes the Golden Age points, 1 when the key is absent."
- `data/aoe4-build-order/README.md`:
  - File table row for `rules/abbasid.json`: gains `goldenAge` and `orchardFood`.
  - `abbasid-dark-age` entry: "The mill is the first, so its orchard adds `orchardFood` to the berry stock. The build stays below the first Golden Age tier." Checked with a throwaway run, since deleted: at default inputs its first mill completes at 25 s with berry remaining 1500, its result's berry amount is 2300 against 1500 under `NO_CIV_RULES`, and its counted buildings never exceed 4 (capital-town-center, mill, house-of-wisdom, lumber-camp).
  - Overlay section paragraph: meaning of the fields, the schema rejections, the load errors, and "Every value in both is a hand value no page was read to confirm, so both are labeled unverified". True per `rules/abbasid.json`.
- `lib/aoe4-build-order/README.md`:
  - `construction.ts` bullet: now names `modifiedConstructionSeconds` "for the engine and the auto-house planner".
  - New `abbasid-rules.ts` bullet: "`ABBASID_RULES`, the Abbasid Golden Age (`gatherRateModifier`, `constructionModifier`) and the first mill's orchard (`onBuildingComplete`), with every number read from `rules/abbasid.json`".
  - The event-loop "Effects and rates" bullet still says hooks are called through the engine's rules, so it stays true.
- `golden-age.test.ts` comment: "A type check: the typecheck fails here once startingState's context gains a state." Shown by the `starting-state-gets-state` break (TS2578 at line 231).
- Hand-value sources: I had no web access in this run (no fetch tool; `curl` is not allowed), so no wiki page was read. Both `source` strings say that no page was read to confirm the values, and both are `unverified: true`.

## Pinned outputs

- `golden-age.test.ts:keeps the out-of-range input issue for a share above 1` pins what the engine returns for `resolveSimInputs({ influenceCoverage: { 'house-of-wisdom': 1.5 } }, ABBASID-based game)`: `[['out-of-range', 'inputs.influenceCoverage.house-of-wisdom: 1.5 is outside 0..1']]`. The ticket's criterion says "invalid"; the existing code is `out-of-range`, and the ticket asks that it stay unchanged.

## Mutation checks

Items come from the run `at 664fa5d0e9ae5c95d0d633688f55252ae7a4ba1e 3cfcb0588dd451d0` (`mutation-items.sh <task checkout> origin/main`).

Where the checks ran: in the `mutate-SGS-270` scratch (`checkout.sh scratch ... mutate-SGS-270 sgs-270-golden-age-orchard sgs-270-golden-age-orchard`) at 664fa5d, in two sessions. The second session added two claim breaks (`orchard-second-mill`, `acc-note-code`).

Task checkout record:
- Before the first session: status listing empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After it: status listing empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- Before the second session: same listing and hash.
- After it: same listing and hash.
- All four records match.
- Earlier in this run a scratch at 01d566a was removed without being used for breaks, because the tip moved.

Provisioning in the scratch:
- `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .`, the repo's dependency install (lockfile-hashed cache that replaces `npm ci`).
- `npm run acceptance:setup`.
- `codegen` is unset.
- Each acceptance break ran as one `run.sh` command: `link-node-modules.sh . && npm run acceptance:setup && timeout 300 npx playwright test acceptance/aoe4-abbasid-wing-age-up.spec.ts -g 'wing research notes'`.
- Every break was reset with `git checkout -- <file>` and checked with `git diff --exit-code` before the next one.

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

Some breaks also fail other rows or tests, for example early-tier and tier2-gather-data. Each row's failing line above is that item's own check, seen in the vitest or Playwright output for that break.

Before the final table, I deleted the assertions no break could fail or that only repeated a later check:
- the `done > 0` checks
- `camp.completedAt > 0`
- `other` `toBeDefined`
- `remaining toBe(0)`
- the `run([]).steps` check
- the redundant depletion-amount check
- the acceptance `status completed` check

## Codegen, build, lint

- codegen: unset in REPO.md.
- build: `link-node-modules.sh . && npx next build` passed (route list printed, no errors).
- lint: `npx tsc --noEmit` is clean, including the test files. `npm run lint:dup` found 0 clones.
- `git diff --stat origin/main` touches only the files listed above. No lockfile, formatting or cache changes; the tree is clean after the commit.
- Every stage ran.

## Invariant check

- A1 (game numbers only from versioned data files): upheld. `abbasid-rules.ts` holds no game number; tiers, rates, boost, count class and orchard food come from `rules/abbasid.json`. The only literal is 1 (the identity factor and the default share). `civ-rules.ts` and `simulate.ts` keep the literal allow-list, so "has no numeric literal beyond..." passes unchanged.
- A2 (resources never go negative): upheld. Payments are untouched. The orchard only adds food to a stock, and the construction hook changes only time.
- A3 (same input, same timings): upheld. The hooks are pure functions of the engine state and the inputs. `ABBASID_RULES` is frozen. No randomness or clock is used, and the modified build time is fixed at start.
- English is unchanged: `abbasid-rules.test.ts` deep-equals every shipped English build under `ABBASID_RULES` and `NO_CIV_RULES`. The full suite, with every English simulation test, passes without assertion edits.

## Unverified assumptions added

None. The engine, the snapshot and the hooks run for real in every test. No external behavior is faked. The ticket's field already covers the hand values.

## Defects fixed in code this ticket adds or changes

- `houses.ts`/`construction.ts`: my first cut computed the house build time from `state.data` and not from `planAutoHouse`'s `data` argument. That broke the existing `houses.test.ts` "takes the lead from the walk, the house builders and builderScaling". Fixed by having each caller compute `constructionSeconds` with its own data and pass it to `modifiedConstructionSeconds(state, baseId, seconds)`. Covered by that existing test, which passes unchanged.

## Out-of-scope findings

- The ticket text (criterion 11 and Scope) calls the share-above-1 issue "the existing out-of-range `invalid` input issue". The code is `out-of-range`, not `invalid` (`schema.ts` `influenceCoverage: bound(0, 1, false)`). The test pins `out-of-range`. Wording only; no code change.
- `Math.floor(n x share)` floors floating-point products such as `100 x 0.29 = 28.999...` to 28. This follows the rule as written; no shipped input hits it.

## Verdict
verdict: needs_review
tip: 664fa5d0e9ae5c95d0d633688f55252ae7a4ba1e
