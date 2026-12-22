# SGS-272 acceptance-test report 5

Branch sgs-272-fertile-crescent-stone-cost, tip 9b5a09ee52ea05c7ea160fae3cdbad36c246139f (base origin/main, not stacked).

## Tests written

None added, no commit. The diff already edits `acceptance/aoe4-abbasid-cost-effects.spec.ts` (page-free simulate API spec): "after Fertile Crescent the economy buildings cost 70% of their wood, a town center 70% of its stone too, and the farm stays at its full 75". It drives research of Fertile Crescent and then builds each building through the real API. The town center is asserted at 280 + 210 and the farm at 75. That covers criterion 4 and the API side of criterion 2, so there was nothing left uncovered for me to write.

## Run

One `run.sh` command in the task checkout: `link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-abbasid-cost-effects.spec.ts`.
- Playwright ran: 6 passed, 0 failed, 0 skipped.
- `npx vitest run lib/aoe4-build-order data/aoe4-build-order`: 85 files passed, 1 skipped; 3109 tests passed, 2 skipped, 0 failed. This includes `builds.test.ts` (Eco Wing 2TC reference check) and the edited `engine-common.test.ts` and `abbasid-data.test.ts`.
- `npx tsc --noEmit && npm run lint:dup`: clean (no errors, no files written).

## Skipped tests

2 tests in `lib/aoe4-build-order/blob-build-store.live.test.ts`. They need `BLOB_LIVE=1` and a real Vercel Blob store (`BUILDS_STORE_ID`). REPO.md `## Tooling gaps` names this as unavailable in the factory environment (accepted pre-existing skip). Permitted, not a blocker.

## Mutation checks

Run in scratch `mutate-SGS-272`, created with `checkout.sh scratch` at the tip. Provisioned with `link-node-modules.sh . && npm run acceptance:setup`. Each break was reset with `git checkout -- <file>` and `git diff --exit-code`.

1. `data/aoe4-build-order/rules/abbasid.json:137`, stoneCost `value` 0.7 changed to 1. This reproduces the base behavior: stone stays 300.
   - Acceptance spec town-center row failed on its own check: the charged payments no longer matched the expected 490 for the town center (`Expected - 1 / Received + 1`).
   - `engine-common.test.ts` failed on the "town-center" row ("expected 300 to be close to 210").
   - `engine-common.test.ts` failed on "makes a town center cost 280 wood and 210 stone, and 400 wood and 300 stone before it" (stone expected 210).
   - `abbasid-data.test.ts` failed on "carries the Fertile Crescent and Agriculture rows" (the row pin).
2. `abbasid.json:137`, value 0.7 changed to 0.8. This is the rejected alternative: a wrong discount factor.
   - The acceptance spec failed with `-490 / +520`.
   - `builds.test.ts` passed (78 of 78), so the shipped build and reference check do not depend on the stone factor.

Unmatched item: the "discount selected only on the town center, not other buildings" assertion (the non-town-center rows keep their stone). No break can fail it, because house, mill, lumber camp, mining camp, dock and farm have no stone cost, so selecting them for a stone discount changes nothing observable. I did not add or change that assertion. It is the implementer's table (`stoneFactor` 1 for those rows), and each of those rows still fails under break 1 only through the town-center row. I flag it as a limit of the data (the criterion is not observable), not a failure.

Tree record of the task checkout before and after: the status listing was empty both times and the hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (identical). The scratch was removed with `checkout.sh remove`.

## Failures

None.

## Criteria not expressible in this harness

Criterion 2's "fails if the stone discount is selected onto any building other than the town center" cannot be observed through any boundary, since only the town center has a stone cost (see above).

## Verdict
verdict: PASS
tip: 9b5a09ee52ea05c7ea160fae3cdbad36c246139f
