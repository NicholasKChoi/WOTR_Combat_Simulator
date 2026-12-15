# SGS-245 acceptance-test report

Branch `sgs-245-council-hall-unit-discount`, tested at `4786608`, tip after my commit `3a537ac86db842c7f5b215c0eecb8a1cd1e3c805`.

## Tests written

- `acceptance/aoe4-simulate-api-council-hall-cost.spec.ts` (committed, 1 test): "pays the Council Hall variation, not the entry cost, for each longbowman made at the Council Hall". It posts `ENG 1TC Council Hall` to `/api/aoe4-build-order/simulate` with `durationSeconds: 380`. That horizon ends after the build's two opening Council Hall longbowmen and before any spearman or later longbowman starts. It asserts `spent.military` equals 2 x the snapshot's council-hall row cost (162), not the entry cost (180). Preconditions: 2 longbowmen and 0 spearmen produced, and the row is cheaper than the entry. Pins criteria 1 and 7 at the API boundary. The existing spec files in the diff cover nothing at this boundary.
- The unit-level criteria (data-read cost, held/reserved/paid amount, multi-count, time and popcap, schema) are already covered by the implementer's `simulate-venue-cost.test.ts`, `engine-common.test.ts` and `data.test.ts`, so I did not duplicate them.

## Run

Harness ran: `link-node-modules.sh && npm run acceptance:setup && npx playwright test ...`, one `run.sh` command per run.

- Run A: new spec plus `aoe4-simulate-api-house-plan-ahead`, `-prebuilt-plans`, `-prebuilt-farms`, `-house-rule`, `-production-buildings`, `-busy-buildings`, `-house-gate`. Before I fixed the new spec's horizon it failed once (my own test, 4 longbowmen expected but the build repeats production, so the count was wrong). The other 60 tests passed.
- Run B (final): new spec plus `aoe4-marker-labels.spec.ts` plus `aoe4-chart-zoom.spec.ts`: 44 passed. The new spec passed in run B and in the mutation runs; the Run A full-set pass came before the horizon fix.
- Every spec that reads the Council Hall build passes: house-plan-ahead, prebuilt-plans, prebuilt-farms, house-rule, marker-labels and chart-zoom, with no edits needed.
- `commands.lint` (`npx tsc --noEmit && npm run lint:dup`): clean, 0 clones.
- Skipped tests: none in the runs.

## Mutation checks

Run in scratch `mutate-sgs-245` (provisioned with `link-node-modules.sh . && npm run acceptance:setup`). Each break was reset with `git checkout -- <file>` and `git diff --exit-code` before the next.

- `lib/aoe4-build-order/simulate.ts:392` (`payUnit` drops the producer): the spec failed on `spent.military` (expected 162, received 180).
- `lib/aoe4-build-order/engine-common.ts:27` (`costOf` ignores the variation row): the same assertion failed (expected 162, received 180).
- Rejected alternative, a 0.9 multiplier at `engine-common.ts:27`: the spec still passes. Both the multiplier and the data row give 36/45 here, and the spec's name claims only the variation cost, not a data read. The unit test "spends the row read from the data, not a fixed fraction of the entry cost" covers that choice, so I kept this test.
- The test's other assertions (precondition counts and the "discount is real" check) are preconditions, not claimed behavior, and the mutation breaks do not target them.
- `tree-record.sh` on the task checkout before and after (the new spec as the only untracked file): `?? acceptance/aoe4-simulate-api-council-hall-cost.spec.ts`, hash `86b3179c179fb2fd3574b2ae34198b5317ff48d0` both times. They match. The scratch was removed.

## Failures

None.

## Criteria not expressible here

None. The ticket's criteria 2-6 (data-read cost, one amount for check, reserve and pay, multi-count, time and popcap, schema rejection) need edited game data, which the API cannot supply, so they stay with the unit tests.

## Verdict
verdict: PASS
tip: 3a537ac86db842c7f5b215c0eecb8a1cd1e3c805
