# SGS-270 acceptance-test 12

Branch `sgs-270-golden-age-orchard`, tip 5fd8a639ace0abe64073eb5c4694cdb0640b124c (unchanged; I committed nothing). Harness: Playwright through the task checkout, one `run.sh` command: `link-node-modules.sh . && npm run acceptance:setup && timeout 540 npx playwright test acceptance/aoe4-abbasid --reporter=line`.

## Tests

No new tests written. My earlier spec `acceptance/aoe4-abbasid-golden-age.spec.ts` (10 tests, items 1-10 in report 9) stands, with the implementer's two edits: `:73` renamed to "houses are not counted", and an issue-code assertion at `:96`. The implementer also rewrote the note assertion in `acceptance/aoe4-abbasid-documented-api.spec.ts`, the fix for report 9's failure.

## Results

- All Abbasid acceptance specs (`acceptance/aoe4-abbasid-*.spec.ts`: api, documented-api, golden-age, shipped-build, wing-age-up): 32 passed, 0 failed, 0 skipped.
- The earlier failure, "researching administration-wing answers 200 and validates", now passes.
- `commands.lint` (`npx tsc --noEmit && npm run lint:dup`): clean.
- Skipped tests: none.
- No server or browser is left running.

## Mutation checks

I re-checked only the items changed since report 9, because the other items were mutation-checked there and their files are unchanged. Both breaks ran in scratch `mutate-270b`, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`. After each break I ran `git checkout -- <file>` and `git diff --exit-code`, which was clean.

| Break | Item | Failing assertion |
|---|---|---|
| `lib/aoe4-build-order/schema.ts:672` (`inputNumber`), code `out-of-range` changed to `invalid` | golden-age spec :90, the issue-code assertion at :96 | `acceptance/aoe4-abbasid-golden-age.spec.ts:96` (the only failure) |
| `lib/aoe4-build-order/effects.ts:69`, the `boostedBy` clause dropped, so the boost tech is noted as before (the rejected alternative) | documented-api spec's note assertion at :53 | `acceptance/aoe4-abbasid-documented-api.spec.ts:53` (1 failed, 6 passed) |

The implementer's report 10 carries the remaining rows for both specs (g- and d-prefixed breaks); I did not repeat them.

Tree record (`tree-record.sh`) of the task checkout before the scratch was created and after it was removed: empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.

## Criteria not expressed in this harness

- Tier 2 construction time and the planner horizon: no API output exposes construction durations, and the unit tests in `golden-age.test.ts` cover them.
- `civ-rules.ts` exports, schema rejections of the rules file, `buildGameData` load errors, and hook `state` contents: not reachable through the HTTP boundary.

## Verdict
verdict: PASS
tip: 5fd8a639ace0abe64073eb5c4694cdb0640b124c
