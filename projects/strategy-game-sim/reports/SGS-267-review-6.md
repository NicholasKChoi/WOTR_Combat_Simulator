# SGS-267 review 6

- Ticket: SGS-267 (Feature, risk high), branch `sgs-267-cost-effects`, tip 61e27668ca117e94bc3b4457ea3abca86b69ca81, base `origin/main` 51814b3.
- Mode: first review, full branch (`git diff origin/main...HEAD`, 16 files). No earlier review or acceptance-test report of this ticket.
- Scratch: `worktrees/review-sgs-267-cost-effects`.

## Blocking findings

1. `lib/aoe4-build-order/engine-common.ts:42-49` (`modifiedCostOf`), called from `simulate.ts:389,420,470,519,642,727`, `research.ts:61`, `houses.ts:44` - correctness - Every simulation is about 38% slower, English included, though English has no cost effect. Each call runs `modifiedValue` once per resource kind (4 times). Each `modifiedValue` call rebuilds `activeEffects(state)` (`effects.ts:126-133`: spreads `researchedIds`, maps, filters, flatMaps, then filters the overlay rows). `payOrder` and `runHousePass`/`planAutoHouse` make these calls at every engine instant.
   - Reproduced in the review scratch on the four English shipped builds (`english-1tc-council-hall`, `english-1tc`, `english-knight-longbow`, `english-spear-longbow-maa-crossbow`), 60 `simulateBuildOrder` runs of each: 13616 ms and 13821 ms at base 51814b3, 18687 ms and 19076 ms at the tip.
   - `search/examples.test.ts`, verbose, same machine: "1TC Council Hall template > starts below the hand-best point ..." took 27123 ms at base and 36389 ms at the tip. "2TC Abbey of Kings template > starts below the hand-best point ..." took 32648 ms at base and 43813 ms at the tip. Both tests have a 60000 ms timeout (`SEARCH_TIMEOUT_MS`, `examples.test.ts:14`). These are the two tests that timed out in the implementer's loaded full `npm test` run (implementer-5 "Out-of-scope findings"). That failure comes from this diff; it is not unrelated load.
   - Why it matters: a slower `/simulate` route, a slower search worker (budgets count iterations, so each search takes about a third longer), and a suite that flakes under load on criterion 13's search tests.
   - A check in the scratch, since reverted: one `activeEffects` pass per call that returns `costOf(entry, units, producer)` when no active effect has a cost property cut the tip to 15318 ms. So the cost comes from the repeated evaluation.
   - Direction: evaluate the active effects once per `modifiedCostOf` call. Either collect each `<kind>Cost`'s change sum and multiplier product in one pass over the active effects (an exported helper in `effects.ts` beside `modifiedValue`, keeping the same select, condition and weight rules), or skip `modifiedValue` when no active effect has a cost property. The result must stay equal (the English loop test at `engine-common.test.ts:75` still holds), and the clamp and per-unit order stay as they are. Record the bench and the two search-test durations at base and tip in the implementer report.
   - criterion: new: With no cost effect active, simulating the four English shipped builds takes at most 10% longer at the tip than at the base, measured in the same environment over repeated runs, and the two "starts below the hand-best point and searches to at least its score" tests in `lib/aoe4-build-order/search/examples.test.ts` each run within 10% of their base duration; the implementer report records both measurements.

2. `docs/aoe4-build-order.md:498` - contract (text) - The sentence "`producer`: holds only when the modified value is a production time at an instance of that building." is now false.
   - `modifiedCostOf` passes `producer` into the cost target (`engine-common.ts:44`), and `conditionWeight` (`effects.ts:165`) tests `condition.producer` against `target.producer`. A cost row conditioned on `producer: 'council-hall'` therefore applies to a unit paid at a Council Hall (`payUnit`, `simulate.ts:389`, and `payOrder`, `simulate.ts:642`, pass `instance.baseId`; the `produce` total, `simulate.ts:420`, passes `step.producer`).
   - The repo checklist (AoE4 build order) makes a doc sentence that the code contradicts blocking.
   - Facts to keep: the condition holds for a production time at an instance of that building.
   - Replacement text: "- `producer`: holds only when the modified value is a production time at an instance of that building, or the cost of a unit paid at that building."

## Acceptance criteria

1. Pass. `abbasid-data.test.ts:237-253`: the three techs are `supported`, in `catalog.techs` and not in `rejectedTechs`; no cost-property rejection; `improved-processing` is still `unknown-tech-effect`. Each cost property is pinned by its row (EF_NO*COST breaks).
2. Pass. `engine-common.test.ts:75-87` loops every English entry at `undefined`, `producedBy` and every `productionVariations` venue (Council Hall rows included), with everything researched and built.
3. Pass. `engine-common.test.ts:90-110`: (50+10) x 0.7 x 3 against a count-first break, and the Council Hall longbowman row is the base.
4. Pass. `engine-common.test.ts:112-116`, `simulate-cost-effects.test.ts:110-115`. `payCost` still floors the bank.
5. Pass. `engine-common.test.ts:118-149`: wing and tech rows at 0.8; upgrade, unit and building at 1; the moveSpeed check on the `unit` class shows no type class for non-cost properties.
6. Pass. `engine-common.test.ts:151-157`.
7. Pass. `engine-common.test.ts:159-188`: house 35, town center 280, farm 75; the other resources are unchanged.
8. Pass. `simulate-cost-effects.test.ts:165-180`: the farm uses the trip-cycle formula with rate x1.15 (move speed is 1, since no tech is active), and berry and sheep are unchanged. At the base the berry and sheep rows fail, because the snapshot's `foodGatherRate` boosts them.
9. Pass. `simulate-cost-effects.test.ts:58-108`: produce, villager order, build, auto-house, and research after Preservation of Knowledge.
10. Pass. Reserve table `simulate-cost-effects.test.ts:121-134` (one row each for produce, build and research); need `:138-148`; house hold `simulate-house-hold.test.ts:83-87`; `planAutoHouse` `houses.test.ts:132-139`.
11. Pass. `simulate-cost-effects.test.ts:151-163`: start equals completion, and the wait and breakdown equal the completion time.
12. Pass. `abbasid-data.test.ts:176-229`: both indexes, the snapshot keeps its effects, a copy is made, named entry only, classification and cost read the override, both load errors, schema rejects a missing `select`/`source`/`unverified`, English is absent and unchanged. `abbasid.json` passes the schema at `abbasid-data.test.ts:54`.
13. Pass, with a qualification. The full `npm test` passed in the review scratch (137 files, 4515 tests, 1 skipped file), and the diff edits no English expected value. The two search tests named in finding 1 now take about 34% longer and have failed under load (finding 1).
14. Pass. The docs and READMEs say what the criterion requires; there is no stale "no overlay effects", "pays that row's", or old property list. One untrue sentence outside the criterion's list is finding 2.
15. Pass. The literal check in `simulate.test.ts` passes unchanged; `Math.max(0, ...)` uses only 0.

## Invariants

- A1 holds. The Fertile Crescent and Agriculture values are in `rules/abbasid.json` with `source` and `unverified`. No new numeric literal is in engine code.
- A2 holds. `modifiedCostOf` floors each resource at 0. Every reserve, need, hold and check reads the same modified cost the payment charges. No engine `costOf` call remains (checked with grep).
- A3 holds. Nothing reads wall time or randomness, and the overrides are applied to copies before `deepFreeze`.
- S3 (site-wide) is not among the diff's paths. Its bounded-time rule still holds; finding 1 is a slowdown, not an unbounded loop.

## Contract and checklist

- `modifiedCostOf(entry, units, producer, state)` matches the design contract. The load error text matches it: `techEffectOverrides: unknown entry "<id>"`, plus a not-a-technology error that names the id. The schema uses zod (object with nested `select`).
- Pre-existing test edits: `abbasid-data.test.ts:72` (9 to 11) is allowed by the ticket's Existing tests rule. In `simulate-house-hold.test.ts` only the helper (setup) changed; no assertion did.
- Mutation record: `mutation-items.sh check` over origin/main and implementer-5 printed nothing (exit 0), so every item has a row and the hash is current. On reading, the claim rows point at assertions that check their claims, and the failing lines are each item's own.
- Scope: no UI, OpenAPI, `techRequires`, Golden Age or rounding work. No open question is answered with an invented constant.

## Bot reconciliation

No `reviewBot.cli` or `rulesFile` is configured, so there was nothing to reconcile.

## Non-blocking notes

- `lib/aoe4-build-order/effects.ts:108` and `:112` (untouched by the diff). `ModifierTarget`'s doc says "The unit or building a modifier is evaluated for", and `producer` says "for production-time properties". Cost targets are now also technologies and upgrades, and `producer` is set for unit costs. Suggested text: "The entry a modifier is evaluated for: its baseId, classes and producing building." and "// baseId of the producing building, for production-time and unit-cost properties."
- `effectOverrideSchema` (`data-schema.ts:98`) is one line where its sibling `overlayEffectSchema` is multi-line. Cosmetic.
- The Agriculture farm formula (`simulate-cost-effects.test.ts:173`) leaves out the `walk / moveSpeed` division. That is correct only while no move-speed effect is active in the test state, which holds today.

## Coverage

- Read the full diff:
  - production: `effects.ts`, `engine-common.ts`, `simulate.ts`, `research.ts`, `houses.ts`, `data.ts`, `data-schema.ts`, `rules/abbasid.json`
  - docs: `docs/aoe4-build-order.md`, `lib/aoe4-build-order/README.md`, `data/aoe4-build-order/README.md`
  - tests: all five test files
- Also read `gather.ts`, `effects.ts` `modifiedValue`/`activeEffects`/`conditionWeight`, the snapshot cost effects of both civs, and the farm and berry nodes in `rules/base.json`.
- Ran:
  - lint (`tsc --noEmit` and `lint:dup`): 0 errors, 0 clones
  - `npx next build`: passed
  - the five touched test files: 129 passed
  - full `npm test`: passed
  - `search/examples.test.ts` at base and at tip
  - a throwaway bench at base and at tip (removed)
- UI inspection did not run: the diff changes no UI (no component, page or style file). No page was loaded, because no page changed.
- Review checklist "Every diff" and "AoE4 build order": applied. No helper or tolerance is copied, and the docs were checked against engine rules (finding 2).
- The LSP tool is not available; callers were found with grep.

## Required fixes

- [ ] lib/aoe4-build-order/engine-common.ts:42 - Evaluate the active effects once per `modifiedCostOf` call. Either collect each `<kind>Cost` change sum and multiplier product in one pass over the active effects (an exported helper in `effects.ts` beside `modifiedValue`, with the same select, condition and weight rules), or return `costOf(entry, units, producer)` when no active effect has a cost property. Results stay identical, and the clamp and per-unit order are unchanged. Record the English shipped-build bench and the two search-test durations at base and tip.
  criterion: new: With no cost effect active, simulating the four English shipped builds takes at most 10% longer at the tip than at the base, measured in the same environment over repeated runs, and the two "starts below the hand-best point and searches to at least its score" tests in `lib/aoe4-build-order/search/examples.test.ts` each run within 10% of their base duration; the implementer report records both measurements.
- [ ] docs/aoe4-build-order.md:498 - (text) Replace the line with: "- `producer`: holds only when the modified value is a production time at an instance of that building, or the cost of a unit paid at that building."

## Verdict
verdict: REQUEST_CHANGES
tip: 61e27668ca117e94bc3b4457ea3abca86b69ca81
text-only: no
