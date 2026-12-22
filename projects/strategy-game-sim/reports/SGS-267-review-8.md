# SGS-267 review 8

- Ticket: SGS-267 (Feature, risk high), branch `sgs-267-cost-effects`, tip 68dc7d1dc670c30a8069f0a4e0999bf4e0176352, base `origin/main` 51814b3.
- Mode: re-review after Rework 1. Review 6 (this gate) bounced tip 61e2766, and the rework was not text-only.
  - The rework delta (`git diff 61e2766..HEAD`: `effects.ts`, `engine-common.ts`, `modified-value.test.ts`, `docs/aoe4-build-order.md`, `lib/aoe4-build-order/README.md`) was read line by line.
  - The full branch (`git diff origin/main...HEAD`, 17 files) was re-checked against every criterion. Tests and docs outside the delta are unchanged since review 6.
- Scratch: `worktrees/review-sgs-267-cost-effects` (removed after this report).

## Blocking findings

None.

### Required fixes from review 6

1. `engine-common.ts:42`, one evaluation per call: landed.
   - `modifiedCostOf` (`engine-common.ts:44-53`) now makes one `modifiedValues` call over `COST_PROPERTIES`.
   - `modifiedValues` (`effects.ts:186-204`) and `modifiedValue` (`effects.ts:175-183`) both go through `forEachActiveEffect` (`effects.ts:126-141`), which allocates no arrays, and through `addEffect` (`effects.ts:211-221`).
   - I traced the result against the base code and it is the same:
     - Effects are visited in the same order as the old `activeEffects`: researched technologies in `researchedIds` order (non-technology ids skipped, as the old `filter` did), then granted overlay rows.
     - The type, select and condition-weight checks match the old code.
     - The result is still `(base + change) * multiplier`.
     - Change sums and multiplier products build up in the same order, so the floats are bit-identical. The English loop test (`engine-common.test.ts:75`) and the golden tests pass unchanged.
   - The clamp and the per-unit order are unchanged (`engine-common.ts:51`).
2. `docs/aoe4-build-order.md:498` `(text)`: landed word for word. The line reads "- `producer`: holds only when the modified value is a production time at an instance of that building, or the cost of a unit paid at that building." The fact it had to keep (production time at an instance of that building) is still there.

## Acceptance criteria

1. Pass. `abbasid-data.test.ts:237-253` is unchanged since review 6. The EF_NO*COST breaks were re-run at the new lines (implementer 7).
2. Pass. `engine-common.test.ts:75-87` is unchanged and passes at the tip, with the one-pass evaluation underneath.
3. Pass. `engine-common.test.ts:90-110`. EF_ORDER now breaks `modifiedValues` (`effects.ts:200`), and EC_UNITS_FIRST and EC_PRODUCER were re-run.
4. Pass. `engine-common.test.ts:112-116` and `simulate-cost-effects.test.ts:110-115`. `payCost` still floors the bank at 0.
5. Pass. `engine-common.test.ts:118-149`.
6. Pass. `engine-common.test.ts:151-157`.
7. Pass. `engine-common.test.ts:159-188`. EC_STONEWOOD was redefined for the one-pass map and fails its own row at `:178`.
8. Pass. `simulate-cost-effects.test.ts:165-180`.
9. Pass. `simulate-cost-effects.test.ts:58-108`.
10. Pass. Reserve table `simulate-cost-effects.test.ts:121-134`, need `:138-148`, house hold `simulate-house-hold.test.ts:83-87`, `planAutoHouse` `houses.test.ts:132-139`.
11. Pass. `simulate-cost-effects.test.ts:151-163`.
12. Pass. `abbasid-data.test.ts:176-229`.
13. Pass. Full `npm test` in the review scratch: 137 files passed, 1 skipped (the accepted `BLOB_LIVE` skip), 4516 tests passed and 2 skipped. The diff edits no English expected value.
14. Pass. The docs and READMEs describe the cost properties, the type-as-class rule, the clamp and `techEffectOverrides`. The two README sentences this pass changed are true: `effects.ts` exports both `modifiedValue` and `modifiedValues`, and `modifiedCostOf` calls `modifiedValues` (`engine-common.ts:47`) while `gather.ts` and the production time calculation call `modifiedValue`.
15. Pass (rework 1).
    - Implementer 7 records both measurements:
      - English shipped-build bench: base 14454/13687/13787 ms, tip 7979/7694/7544 ms.
      - The two search tests, run alone and alternating base and tip: 1TC 27415/27045 ms at base, 17766/16967 ms at tip; 2TC 32611/32356 ms at base, 20351/20280 ms at tip.
    - My own run at the tip backs this up. With both tests in one call, 1TC Council Hall took 19401 ms and 2TC Abbey of Kings took 22840 ms, against the 27123 ms and 32648 ms I measured at base in review 6 on this machine.
    - Both are well inside the 10% bound.
16. Pass. The literal check in `simulate.test.ts` passes unchanged. The only literals this pass adds to `engine-common.ts` are a string template and a `0` already present.

## Invariants

- A1 holds: no new numeric literal in engine code. The Abbasid override values are in `rules/abbasid.json` with `source` and `unverified`.
- A2 holds:
  - `modifiedCostOf` still floors each resource at 0.
  - Every check, reserve, need and hold reads the same `modifiedCostOf` result.
  - No engine `costOf` payment read remains (grep).
- A3 holds: effects are visited in a fixed order (an insertion-ordered `Set`, then an array), with no time or randomness. Overrides are applied to copies before `deepFreeze`.
- S1-S3 (site-wide) are not in the diff's paths.

## Contract and checklist

- The `modifiedCostOf(entry, units, producer, state)` signature still matches the design contract.
- The `modifiedValue` signature and result are unchanged for every existing caller (`gather.ts`, `simulate.ts` production time, `engine-common.ts` villager move speed).
- Pre-existing test edits: none this pass. The earlier ones (`abbasid-data.test.ts:72` from 9 to 11, and the `simulate-house-hold.test.ts` helper) are allowed by the ticket's Existing tests rule, as review 6 found.
- Mutation record:
  - `mutation-items.sh check <task checkout> origin/main implementer-5 implementer-7` printed nothing (exit 0). No acceptance-test report of this ticket exists, so no `--skip-hash` or `--skip-item`.
  - On reading, the new test's item and claim rows (`modified-value.test.ts:145`, `:155`, `:156`) point at the assertion that checks each claim:
    - MV_ALLPROPS and MV_FIRSTONLY fail the pinned map at `:155`.
    - MV_SINGLE_ORDER fails the per-property equality at `:156`.
  - Every break was re-run against the code this pass changed, at its new lines (break lines checked: `effects.ts:182`, `:200`).
- New test `modified-value.test.ts:145` can fail:
  - Wood is (10+5)x2 = 30, not 25 if the multiplier came first.
  - The food row selects `scout`, which checks the select rule inside `modifiedValues`.
  - Stone has no row and keeps its base.
- Scope: no UI, OpenAPI, `techRequires`, Golden Age or rounding work. No open question is answered with an invented constant.
- Naming (`modifiedValues`, `forEachActiveEffect`, `EffectTotal`, `COST_PROPERTIES`) states intent.

## Bot reconciliation

No `reviewBot.cli` or `rulesFile` is configured, so there is nothing to reconcile.

## Non-blocking notes

- `lib/aoe4-build-order/README.md:67` and `:209`: the two edited lines run past the wrap width of the bullets around them (about 110 columns). This is cosmetic.
- `effects.ts:175-183` and `:186-204` each keep their own accumulate loop. `modifiedValue` could be `modifiedValues` over a one-entry map, but that would bring back a per-call `Map` allocation on the gather hot path. The two loops share `addEffect`, and jscpd finds no clone. Fine as is.
- From review 6, still open: the Agriculture farm formula (`simulate-cost-effects.test.ts:173`) leaves out the `walk / moveSpeed` division. That is correct only while no move-speed effect is active in that test's state, which holds today.

## Coverage

- Read the full rework delta and re-read the changed functions in context: `effects.ts:95-221` and `engine-common.ts:30-60`.
- Grep:
  - No `activeEffects` reference remains.
  - Every `modifiedValues` caller is accounted for: `engine-common.ts:47` only.
- Ran in the review scratch:
  - lint (`tsc --noEmit` and `lint:dup`): 0 errors, 0 clones
  - `npx next build`: passed
  - full `npm test`: passed
  - the two `search/examples.test.ts` "starts below the hand-best point" tests, verbose
  - `mutation-items.sh check`
- UI inspection did not run: the diff changes no component, page or style file.
- Review checklist:
  - "Every diff": the build passed. No page changed, so there was no page to load.
  - "AoE4 build order": no helper or tolerance is copied, and the engine rule docs match the code.
- The LSP tool is not available; callers were found with grep.

## Verdict
verdict: APPROVE
tip: 68dc7d1dc670c30a8069f0a4e0999bf4e0176352
