# SGS-267 acceptance-test 9

Branch `sgs-267-cost-effects`, base tip reviewed `68dc7d1dc670c30a8069f0a4e0999bf4e0176352`. Tests committed to the branch; tip after my work `fc8d83d75001fc74b1cc5a73fd152dd01c0108e4`.

The diff adds no acceptance spec, so every test below is new. File: `acceptance/aoe4-abbasid-cost-effects.spec.ts`. It drives `POST /api/aoe4-build-order/simulate` with an Abbasid order, reuses `postSimulate`, `INFINITE_NODES` and `expectValid`, and reads each payment from the rise of the `spent` series at the step's start sample (payments are spaced so none share a sample).

## Tests written

1. `after Fresh Foodstuffs a villager costs 30 food, and 50 before it`: pins the villager row of the cost-tech criterion, 50 before the tech completes and 30 after.
2. `after Fertile Crescent the economy buildings cost 70% of their wood, and the farm stays at its full 75`: table over house 35, mill 35, lumber-camp 35, mining-camp 35, dock 52.5, town-center 280 wood + 300 stone, farm 75, each a separate build paid through the engine.
3. `Agriculture raises the food rate of the farmers by less than 15% and leaves the sheep rate where it was`: four runs (sheep only and with five farmers, each with and without Agriculture). The sheep-only food rate is equal, and the farmers' own share rises but by less than 15% (the trip formula's walk and drop-off terms).
4. `after Preservation of Knowledge technologies, a wing included, cost 80% and a villager and a house cost what they did`: a control run gives 50 / 50 / 100 / 1800 for villager, house, an ordinary tech (Fertile Crescent) and the second wing. After the tech they are 50 / 50 / 80 / 1440.
5. `a step waiting on wood starts when Fertile Crescent completes if the bank covers the new price but not the old`: wood gatherers leave, houses drain the bank to about 43.7 wood, and the next house starts exactly at the tech's `completedAt`. It also asserts `waitSeconds`, `waitBreakdown.resources` and the `waitDetails` resources entry equal that wait, and that no further house starts.
6. `the three cost techs are accepted in a build order, and improved-processing is still rejected as an unknown effect`: 200 for all three, 400 with one `unknown-tech-effect` issue for `improved-processing`.

## Results

- Harness ran: `acceptanceSetup` (link-node-modules, `playwright install chromium`) and then `npx playwright test` in the task checkout, which starts its own `next dev`.
- The 6 new tests pass. A run of them together with the existing `aoe4-abbasid-api`, `aoe4-abbasid-wing-age-up`, `aoe4-abbasid-shipped-build`, `aoe4-abbasid-documented-api` and `aoe4-simulate-api` specs passed: 74 passed, 0 failed.
- `npx tsc --noEmit` and `npm run lint:dup`: clean (0 clones).
- Commits on the branch: 8334270, e74d45e, 3657b70, 657aa93, 0c422fc, fc8d83d (tip). Only the one spec file changed.

## Skipped tests

None in the run.

## Mutation checks

All breaks ran in the `mutate-sgs-267` scratch checkout, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup` through `run.sh`. Each break was reset with `git checkout -- <file>` and `git diff --exit-code` returned 0 every time. The scratch was removed with `checkout.sh remove`.

- `tree-record.sh` on the task checkout before the scratch and after its removal: status listing empty both times, content hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.
- Test 1:
  - `simulate.ts` `payUnit` (`modifiedCostOf` with `researchedIds` empty): the 30 row failed (received 50).
  - `effects.ts` `forEachActiveEffect` iterating every technology instead of the researched ones: the 50 row failed (received 30).
- Test 2:
  - `rules/abbasid.json` select, removing each of `house`, `mill`, `lumber-camp`, `mining-camp` and `dock` in turn: that row failed (50 for 35, 75 for 52.5).
  - Removing `town-center`: the 580 row failed (700).
  - Adding `farm`: the farm row failed (52.5 for 75).
  - `woodCost` changed to `foodCost`: all wood rows failed.
  - `simulate.ts` `startConstruction` reading the raw cost: all rows failed.
- Test 3:
  - `farmGatherRate` changed to `foodGatherRate`, the base behavior: `sheepWith.rate` differs from `sheepWithout.rate`.
  - Value 1.15 changed to 1: `boosted > plain` failed.
  - Value changed to 2, the rejected alternative of a boost beyond 15%: ratio 1.69 failed `< 1.15`.
- Test 4:
  - `engine-common.ts` target classes without the entry type: tech and wing rows failed.
  - Type added only for wings: the tech row failed.
  - Type added only for non-wings: the wing row failed.
  - `technology` class added for units: the villager row failed.
  - `technology` class added for buildings: the house row failed.
  - All technologies active before research (`effects.ts`): the control run's `before` assertion failed.
- Test 5:
  - `simulate.ts` `build` handler checking the raw cost: `stuck.startedAt` undefined versus the completion time.
  - `waitSeconds = 0` at `simulate.ts:588`: the `waitSeconds` assertion failed.
  - `accrueWait` adding `seconds / 2` to the breakdown: the `waitBreakdown.resources` assertion failed.
  - `accrueDetail` adding `seconds / 2`: the `waitDetails` assertion failed.
  - `rules/base.json` wood rate 0.75 changed to 0.8: the bank >= 35 precondition failed.
  - Fertile Crescent multiplier 0.7 changed to 0.1: the one-extra-house length assertion failed.
- Test 6:
  - Dropping `foodCost`, `woodCost` or `goldCost` from `SUPPORTED_EFFECT_PROPERTIES`: Fresh Foodstuffs, Fertile Crescent and Preservation of Knowledge each came back 400, so the status 200 failed.
  - The `unknown-tech-effect` code changed to `unsupported-tech`: the issue-code assertion failed.
- Assertions deleted because no break could fail them: Fertile Crescent and Fresh Foodstuffs `completedAt` ordering, the `startedAt` null guard, `at > 0`, `startedBefore > 0`, the `bank < 50` bound, the `farmsWith.gatherers` equality, the three step statuses of test 6, and the "at the producing building" claim in test 1's name.

## Failures

None.

## Criteria not expressed in this harness

- The `reserve`, `need`, `houseHold` and `planAutoHouse` reads, and the per-path charge for `produce`, `build`, auto-house and `research` as separate paths: the API shows only banks and timings, not those internals. The charge of `produce`, `build` and `research` is covered above, as is the wait re-check. The unit tests (`simulate-cost-effects.test.ts`, `simulate-house-hold.test.ts`, `houses.test.ts`) cover the rest.
- The `upgrade` entry not discounted by Preservation of Knowledge: every Abbasid upgrade is rejected as `unsupported-tech`, so none can be researched through the API.
- English output unchanged, the `modifiedCostOf` unit loop, the `techEffectOverrides` loader errors and schema, and the data-only criteria: the unit tests cover them, and the existing English acceptance specs in the run above pass.
- The 10% performance criterion: a measurement, not an acceptance spec.

## Verdict
verdict: PASS
tip: fc8d83d75001fc74b1cc5a73fd152dd01c0108e4
