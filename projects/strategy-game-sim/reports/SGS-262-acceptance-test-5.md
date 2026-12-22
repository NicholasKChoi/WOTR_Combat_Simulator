# SGS-262 acceptance-test report (5)

Branch `sgs-262-abbasid-dark-age-build`, input tip a2eb9e3, tip after my work `19eb2b5172c74a4daa2aa00185d85fa8cbb871e4`.

The implementer's unit tests already cover the ticket's criteria through the engine and the handler: `builds.test.ts`, `test-helpers.test.ts` and `simulate-api.acceptance.test.ts`. I wrote no duplicate. The one gap was the shipped Abbasid build through the real HTTP boundary (`next dev` plus Playwright). I added a spec for it.

## Tests written

`acceptance/aoe4-abbasid-shipped-build.spec.ts` (4 tests, committed):
- Exactly one Abbasid build is shipped, and it is the last of `listBuilds()`.
- The shipped build simulates through POST simulate to 150 s with `autoHouses` on: 200, schema-valid, `civ` abbasid, House of Wisdom `completed` by 150 s, no `waiting` step, no `step-stuck` warning, `ages` equal to `[{age:1, reachedAt:0}]`.
- The same checks with `autoHouses` off.
- The same build with `civ: english` gets a 400 with an `unknown-id` issue naming `house-of-wisdom`.

## Run

Setup (`link-node-modules.sh` and `npm run acceptance:setup`) and the tests ran in one `run.sh` command. The harness ran.
- `aoe4-abbasid-shipped-build.spec.ts`, `aoe4-abbasid-api.spec.ts` and `aoe4-build-order-from.spec.ts` together: 15 passed, 0 failed, 0 skipped.
- `npx tsc --noEmit`: clean. `npm run lint:dup`: 0 clones.
- `npx vitest run` on `builds.test.ts`, `test-helpers.test.ts` and `simulate-api.acceptance.test.ts`: 88 passed.
- I did not rerun the other looping specs (client-check, save-open, my-builds, auto-run, step-annotations). The implementer's report records them passing at the same code tip, and I changed no non-test file.

## Skipped tests

None in the runs above.

## Mutation checks

All breaks ran in the `mutate-SGS-262` scratch. Provisioning: `link-node-modules.sh .` and `npm run acceptance:setup`, run through `run.sh`. The scratch got the new spec as a committed file. Each break was reset with `git checkout -- .` and `git diff --exit-code` before the next.

| break | test | failing assertion |
|---|---|---|
| `lib/aoe4-build-order/landmarks.ts:7`, `isLandmark` also accepts class `landmark` (the rejected alternative) | both 150 s tests, autoHouses on and off | `expect(body.ages).toEqual([{age:1,reachedAt:0}])`: received 4 extra lines (an age-up entry) |
| `lib/aoe4-build-order/builds.ts:14`, Abbasid entry removed | one-Abbasid-build test; both 150 s tests; english-rejection test | `toHaveLength(1)` received 0. The other three failed on 400 "missing buildOrder" because `ABBASID_BUILD` is undefined. |
| `pages/api/aoe4-build-order/simulate.ts:39`, `loadGameData('english')` instead of `catalog.civ` | both 150 s tests | the House of Wisdom step `status` expected `completed`, received `waiting` |
| `lib/aoe4-build-order/civ-catalog.ts:24`, `catalogForRequest` always returns the Abbasid catalog | english-rejection test | `toContainEqual` unknown-id naming `house-of-wisdom`: received only `civ: unknown civ "english"` |
| `lib/aoe4-build-order/simulate.ts:~730`, `runHousePass` throws when `autoHouses` is off | autoHouses-off test only | status expected 200, received 500; the autoHouses-on test passed |

Every added test and claimed case is matched by a break that failed it on its own check.

Isolation: `tree-record.sh` on the task checkout before the scratch gave `?? acceptance/aoe4-abbasid-shipped-build.spec.ts`, `hash 1d067c81d1a6940d2b1b370c95e2bc88512096c7`. After `checkout.sh remove` it gave the identical output. I ran the breaks only in the scratch.

## Criteria not expressible in this harness

None. The doc criteria are review-checked.

## Failures

None.

## Verdict
verdict: PASS
tip: 19eb2b5172c74a4daa2aa00185d85fa8cbb871e4
