# SGS-248 acceptance-test report

Branch `sgs-248-search-score-optimizer`, tip `dfdf337a3b8798fcc4338693f54864bbc6aa2c26`.

## Scope finding

The diff adds six files, all under `lib/aoe4-build-order/search/`: `random.ts`, `score.ts`, `optimize.ts` and their three test files. No existing file changes. The modules are browser-safe library code. Nothing imports them yet, because the runner and examples come in a later ticket.

The configured harness is Playwright. It drives the page, the HTTP API and the CLI. This ticket touches none of those, so Playwright cannot reach it. The ticket requires its criteria to be pinned in `random.test.ts`, `score.test.ts` and `optimize.test.ts`. Those files already exist on the branch and cover every acceptance criterion, including the real-run score test and the engine-throw propagation test. A Playwright spec would duplicate them without a real boundary, so I wrote no tests and made no commit.

## Tests written

None. The reason is above.

## Run

I ran the following in the task checkout through `run.sh`:

- `npx vitest run lib/aoe4-build-order/search` ran 4 test files and 223 tests. All 223 passed. This is the harness that holds this ticket's tests.
- `npx tsc --noEmit && npm run lint:dup` passed. jscpd found 0 clones.
- The checkout is clean and the tip is unchanged.

I did not run the Playwright suite. The diff adds only unreferenced library files, so no page, API or CLI behavior changes.

## Skipped tests

None. The run had 0 skipped tests.

## Mutation checks

None run. I added no passing test, table row or assertion, so no unit needs a break. I created no `mutate-<id>` scratch, so no `tree-record.sh` records exist. I made no edits to the task checkout.

## Failures

None.

## Criteria not expressible in this harness

Every criterion concerns library functions with no UI, HTTP or CLI surface. All of them are covered by the existing Vitest files, not by Playwright.

## Verdict

verdict: PASS
tip: dfdf337a3b8798fcc4338693f54864bbc6aa2c26
