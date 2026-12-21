# SGS-264 acceptance-test report 7

## Tests written

None. No commit was made, so the tip is unchanged. The diff changes only labels, `source` strings, two vitest pins and one doc paragraph. The `unverified` field is read by no route, page or Playwright-reachable output. The repo's `acceptanceHarness` is Playwright, and no boundary exposes the field.

The criteria that can be observed are already covered by the implementer's spec files:
- `lib/aoe4-build-order/data.acceptance.test.ts`: the nine-path `false` set, via `falseAt`.
- `lib/aoe4-build-order/data.test.ts`: the nine-path `false` set, the six page titles with a read date after 2026-10-30, and the unchanged capacity-source assertion.

I did not duplicate them.

The "no simulation result or route response changes" criterion is covered by existing tests. I ran two simulate-API Playwright specs that read the English supply values through the real route.

## Run

All commands ran in one `run.sh` call in the task checkout, with `link-node-modules.sh` and `npm run acceptance:setup` first.

- Vitest: `data.test.ts`, `data.acceptance.test.ts` and `abbasid-data.test.ts`. 3 files and 86 tests passed.
- Playwright: `aoe4-simulate-api-population-limit.spec.ts` and `aoe4-simulate-api-house-rule.spec.ts`. 13 passed.
- The harness ran. Chromium was provisioned and the Next dev server was started by Playwright.
- Tip: 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae. The task checkout was not modified.

## Skipped tests

None.

## Mutation checks

None were run, because I added no tests, rows or assertions. The implementer's assertions in `data.test.ts` and `data.acceptance.test.ts` are the implementer's own to mutation-check. I did not run or judge them beyond passing. No scratch was created, so there is no `tree-record.sh` output.

## Failures

None.

## Criteria not expressible in this harness

- The docs criterion (`docs/aoe4-build-order.md` Data sources) is review-checked. I read the diff paragraph and it names the English page-confirmed values as verified.
- No Playwright test can observe the labels, because no boundary exposes `unverified`.

## Verdict
verdict: PASS
tip: 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae
