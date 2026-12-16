# SGS-246 acceptance-test 9

Branch `sgs-246-skip-after-step-marker`, input tip 54deb7e1e20533171941ebfa32f8e7b0bd1aa961, base `origin/main`. Task checkout: `worktrees/sgs-246-skip-after-step-marker`.

## Tests written

One new spec, `acceptance/aoe4-simulate-api-skip.spec.ts` (54 tests), driven through `POST /api/aoe4-build-order/simulate` and `buildOrderFrom` (the paste converter). The existing `aoe4-simulate-api-contract.spec.ts` edit already covers the OpenAPI schema and one real skipped response, so I did not duplicate it. `aoe4-step-cap-saves.spec.ts` was not edited by the diff, and I ran it unchanged.

- Validation: for each of the six actions (produce, rally, pause, build, research, move), a test that 1 and 3600 are accepted (6 tests). Also six rows per action (36 tests): 0, 3601 and 2.5 give one `out-of-range` issue; `"30"`, `true` and `null` give one `syntax` issue. Each issue is on step 0 and its message names `skipAfterSeconds`.
- Paste text: a `start` line with the suffix gives the message `'start' takes no 'skip after'`. A `skip after 13s` suffix is read into the step that the API then simulates.
- A move off gold is skipped at exactly `armedAt + N` (armed 20, N 13, skipped 33, `waitingOn` villagers), and the next step starts in that instant.
- Wait accounting stops at the skip: `waitSeconds` is 13, and `waitBreakdown` and `waitDetails` each sum to 13. There is one `info` `step-skipped` warning with `step`, `at` and `waitingOn`, and its exact message, and no `step-stuck`.
- Starting wins: a walk arrival at exactly `armedAt + N` lets the step start, so it is not skipped and has no skip warning.
- A smaller N is skipped while a larger N, or none, keeps waiting.
- A step whose `armedAt + N` is after the run end stays `waiting` with `step-stuck` and no `step-skipped`.
- Copies (`x3 skip after 10s`) are timed from their own `armedAt` (0, 10, 20), and the message names `copy 2 of 3`.
- A started step with `skip after 1s` is never skipped.
- A step whose trigger never holds stays `not-reached`.
- A reaction is skipped N seconds after it armed.
- Warnings are in time order and by step index at one instant (reaction and cursor skipping together at 10). `skippedAt` is non-null only on skipped timings.

## Results

- Harness ran: `acceptance:setup` and Playwright (Chromium) in the task checkout.
- New spec: 54 passed. Run together with `aoe4-simulate-api-contract.spec.ts`, `aoe4-step-cap-saves.spec.ts`, `aoe4-simulate-api-waits.spec.ts` and `aoe4-simulate-api-repeat.spec.ts`: 172 passed, 0 failed.
- `commands.lint`: `tsc --noEmit` clean. `npm run lint:dup` exits 0. The first version of the spec had a 12-line clone of the waits spec, which I rewrote.
- The full acceptance suite was not run; the manager's scope here was the touched component's specs.
- Commit: 9fa62fb3b0520716b52f3fbc9bb4065bdb479939 (the spec file only). Tip after my work: 9fa62fb3b0520716b52f3fbc9bb4065bdb479939.

## Skipped tests

None in the specs I ran.

## Mutation checks

All breaks ran in the scratch `mutate-sgs-246`, never in the task checkout. I committed the spec to the scratch and ran `link-node-modules.sh .` and `npm run acceptance:setup` there. After each break I ran `git checkout -- <file>` and `git diff --exit-code`, which was clean every time. Each break was run against `acceptance/aoe4-simulate-api-skip.spec.ts` alone. Tests below fail on their own check unless noted.

- `schema.ts:44` `bound(1,3600)` changed to `bound(0,3600)`: the 6 `0` rows fail.
- Changed to `bound(1,3601)`: the 6 `3601` rows fail.
- Changed to `bound(2,3600)`: the 6 "accepts 1 and 3600" tests fail, and so does "never skips a started step" (its N is 1).
- Changed to `bound(1,3599)`: the 6 "accepts 1 and 3600" tests fail.
- Changed to `bound(1,3600,false)` (non-integer allowed): the 6 `2.5` rows fail.
- `schema.ts:417`, field dropped from `common`: all rejection rows and all behavior tests fail (43 failures).
- `schema.ts:417`, typed check removed (`field<number>(inRange(...))`): the 18 syntax rows (`"30"`, `true`, `null`) fail.
- `parse-text.ts:241`, suffix value plus 1: "the suffix is read into the step", the exact-time test and 5 more fail.
- `parse-text.ts:301`, message changed: the start-line message test fails.
- `simulate.ts:559` `skipDueAt` plus 1: 7 tests fail, including exact-time and the suffix test.
- `skipDueAt` as an absolute time from run start, the rejected alternative to "from arm time": 5 tests fail, including the copies timing test.
- `skipDueAt` with a default of 10 s for a missing N: "keeps waiting with a larger N or none" fails.
- `skipDueAt` capped at `min(N, 10)`: 6 tests fail, including the end-of-run `step-stuck` test.
- `simulate.ts:872` `nextWake` no longer adds `skipAt` (the skip waits for the next event): the exact-time test, the suffix test and the wait-accounting test fail.
- `simulate.ts:~585` skip decided in every offer pass (not only the last): "is not skipped when an event due at armedAt + N makes it startable" fails.
- `waitingSteps` keeps skipped steps: the wait-accounting test and the time-order test fail.
- Detail accrual doubled (`entry.seconds += seconds * 2`): only the wait-accounting test fails, on the `waitDetails` sum.
- Warning severity `info` changed to `warning`: the wait-accounting test fails.
- `finalStatus` returns `waiting` for a skipped step: 7 tests fail.
- A started step also gets `skippedAt`: "never skips a step that started" and the starting-wins test fail.
- A step with the field arms without its trigger: "leaves a step whose trigger never holds as not-reached" fails, plus 3 others.
- Copy label `copy + 1`: the copies test fails on the message.
- `offerSteps` never decides reaction skips: "skips a reaction N seconds after it armed" and the same-instant warning test fail.
- `tieRank` step index negated: the same-instant warning ordering assertion fails.
- Skip clears `waitingOn`: the exact-time test and the wait-accounting test fail.
- `step-stuck` also built for skipped steps: the wait-accounting test fails.
- `step-skipped` also built for waiting steps: the end-of-run test fails.
- A skip-time check of `engine.time >= skipAt - 100` (early skip): only 2 copies/ordering tests failed. This is not a distinct item, because the loop's `skipPassDue` guards the same condition, so it is equivalent for the tests that matter.
- Deleted for having no break that could fail them: the "later non-reaction step is not delayed" comparison against the same build without the field. No break I could make through the engine failed it, so I removed it and renamed the reaction test to the claim it can pin.

Before and after `tree-record.sh` on the task checkout:

- Before (taken once the first run was green, with the spec as it was then): `?? acceptance/aoe4-simulate-api-skip.spec.ts`, hash `4f4b15343451273e9991d17f316d9b1281f92f03`.
- After (the spec as committed): the same status listing (the single untracked spec), hash `f771d15dc62e99151c9633f9e92235996c7bf68d`.
- The hashes differ because I edited the spec after the first record: I deleted the unbreakable assertion and refactored helper names to clear the lint duplication check. No other file in the task checkout changed.
- I re-ran the breaks whose assertions the refactor touched (wait accounting, reaction, ordering) in a fresh scratch commit, and they still fail as listed.

## Failures

None. No impl-defect or spec-gap found.

## Criteria not expressed in this harness

- Acceptance criteria 7 (rework 1) and 8 (rework 2) are rework criteria, tied to the instant's re-run for a `walk 0s` arrival. They are unit-only (`simulate-skip.test.ts`) and already covered there, so I added no acceptance test for them.
- Preset deep-equality, annotations, `changeAction` and the saved-record caps are unit-level. `aoe4-step-cap-saves.spec.ts` ran unchanged and passes against the worst case with the field.
- The visual state of a skipped step (no warning tone) was inspected by review 8 in the browser. I wrote no browser test for it.

## Verdict

verdict: PASS
tip: 9fa62fb3b0520716b52f3fbc9bb4065bdb479939
