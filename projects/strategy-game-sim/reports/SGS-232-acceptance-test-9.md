# SGS-232 acceptance-test, report 9

Branch `sgs-232-eng-1tc-sheep-run-out-idle-villagers`, tip `4e7bfd2eaba8f972562515102d76f537f4b7b473`, task checkout reused (clean, no changes).

## Tests written

None. The diff already adds or edits the acceptance specs for the ticket's boundary (`aoe4-simulate-api-triggers.spec.ts`, `aoe4-simulate-api-spend-population.spec.ts`, `aoe4-population-cap-mark.spec.ts`). The one remaining criterion (8) asks only that the m3-flow, m4-flow and smoke-preview specs pass at the tip. No commit was made, so the tip is unchanged.

## Run

One `run.sh` command in the task checkout: `link-node-modules.sh . && npm run acceptance:setup && npm run acceptance -- <specs>`. The specs were:
- `acceptance/aoe4-build-order-m3-flow.spec.ts`
- `acceptance/aoe4-build-order-m4-flow.spec.ts`
- `acceptance/smoke-preview.spec.ts`
- the three diff-edited specs listed above

Result: 115 passed, 0 failed, 0 skipped. The Playwright harness (Chromium, its own next dev) ran. The m3-flow gold-reaction test, the m4-flow tests, the smoke-preview tests and the diff-edited specs all passed. This includes `the ENG 1TC gold reaction shows in the step table, and its depletion is not a warning` and the triggers spec run-out at 3305.17 s.

## Skipped tests

None.

## Mutation checks

None run, because no test was added and no assertion was added or changed by this gate. The implementer's record (implementer-7 and implementer-3, accepted by review-8) covers the diff-edited spec lines. The `mutate-<id>` scratch was not created, so there is no tree-record output.

## Failures

None.

## Criteria not expressible

None. Criterion 8 is verified as passing.

## Verdict
verdict: PASS
tip: 4e7bfd2eaba8f972562515102d76f537f4b7b473
