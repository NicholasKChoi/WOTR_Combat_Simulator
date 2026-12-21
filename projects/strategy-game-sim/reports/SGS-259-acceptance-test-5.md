# SGS-259 acceptance-test report

Branch `sgs-259-civ-catalog-api`, implementer tip `e47412d`, tip after my work `cdc68f144149ff90b5475f9f8b1ff32ce493925f`.

## Coverage already in the diff (not duplicated)

The implementer's specs cover `civCatalog` and `catalogForRequest`, the three save route files (`french`, `constructor`, an English-only landmark, an Abbasid-only building), the build-sets patch stamp, `classifyTech` and the catalog `rejectedTechs`, the simulate handler on Abbasid data, `aoe4-abbasid-api.spec.ts` (an Abbasid Dark Age order simulates, and a wing step answers 400), `CivId` equals `CIV_IDS`, and the `2.12.0` pins. I wrote tests only for what they leave open.

## Tests written

New file `acceptance/aoe4-abbasid-documented-api.spec.ts`, 7 tests, all passing.

- The `BuildOrderIssue` code enum in `openapi.json` lists `unmodeled-age-up`.
- The `abbasid` request example has `buildOrder.civ` `abbasid`, and its 200 example has `civ` `abbasid`.
- The data holds at least one `age_up_upgrade` technology (guard).
- 4 tests, one per Abbasid age-up base id read from `abbasid.json` (administration, culture, economic and military wing). Each is a research step appended to the documented Abbasid example. The route answers 400 with exactly one issue, `unmodeled-age-up`, the text `technology "<id>" is an age-up the simulator does not model yet`, and the right step index.

## Run

- Playwright, with setup in the same `run.sh` command: the new spec plus `aoe4-abbasid-api`, `aoe4-simulate-api-contract`, `-edges` and `-issue-shape`, `aoe4-builds-api-contract`, `aoe4-named-builds-api-contract`, `aoe4-gathered-resources` and `aoe4-step-cap-saves`. Result: 171 passed, 0 failed.
- Vitest: `civ-catalog`, `civ-save-routes`, `effects`, `schema`, `simulate-api.acceptance`, `build-sets-api` and `data.acceptance`. Result: 513 passed in 7 files.
- `npx tsc --noEmit` and `npm run lint:dup` are clean.
- Commit `cdc68f1` (test file only).
- The harness ran: Chromium is provisioned by `acceptance:setup`, and `next dev` is started by the Playwright config.

## Skipped tests

None. Neither run reported a skip.

## Mutation checks

All breaks ran in the `mutate-sgs-259` scratch. I reset each with `git checkout -- <file>` followed by `git diff --exit-code`. The scratch was provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`, each run through `run.sh`.

| Break | Test it was run against | Failing assertion |
|---|---|---|
| `docs/api/openapi.json` `BuildOrderIssue` code enum: dropped `unmodeled-age-up` | issue-code enum test | Expected the array to contain `"unmodeled-age-up"`; the received array lacks it. |
| `openapi.json` abbasid request example `buildOrder.civ` changed to `english` | the example-civ test, plus the 4 wing tests that use the example | `Expected "abbasid", Received "english"`. |
| `openapi.json` abbasid 200 example `civ` changed to `english` | the example-civ test (its second assertion) | `Expected "abbasid", Received "english"`. Only this test failed. |
| `lib/aoe4-build-order/effects.ts` `classifyTechnology` (the `AGE_UP_CLASS` check) skipped `culture-wing` | the `culture-wing` row | `Expected 400, Received 200`. Only that row failed. |
| `schema.ts` `knownId` (the `unmodeled-age-up` text, line ~330) named `property` instead of `id` (a realistic wrong implementation) | the 4 wing rows | `toEqual` message mismatch. |
| `abbasid.json` `age_up_upgrade` renamed to `age_up_x` | "data holds age-up technologies" | `Expected > 0, Received 0`. |

Every item of the checked unit matches a break that failed it on its own check. Each of the 7 tests is matched by at least one break, and each of the 4 table-style rows by the break above. The breaks were not stacked.

Scratch removed with `checkout.sh remove`. `tree-record.sh` on the task checkout before and after:

- Status: `?? acceptance/aoe4-abbasid-documented-api.spec.ts` in both.
- Hash: `de3ff8e4c32380dab57bde6710ed97e2f602bc80` in both. The two outputs are identical.

## Failures

None.

## Criteria not expressible in this harness

None. "No source or test file imports `englishCatalog`" is proven by `tsc --noEmit` passing, and I did not add a test for it.

## Verdict

verdict: PASS
tip: cdc68f144149ff90b5475f9f8b1ff32ce493925f
