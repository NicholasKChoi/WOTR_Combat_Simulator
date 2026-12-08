# SGS-236 acceptance-test report 4

## Tests written

None. The implementer's `acceptance/aoe4-compare-table-fit.spec.ts` already covers every criterion through the page: 1200, 1280 and 1800 px, each on the default page (2 columns) and a three-member set (4 columns). Each row asserts the `compare-scroll` wrapper computes `overflow-x: auto`, the `th` count, and in one `evaluate` under `expect.poll` that wrapper overflow, page overflow and clipped cells are all 0. Nothing is left uncovered, so I added no duplicate tests and committed nothing.

## Run

Harness ran in the task checkout: `acceptanceSetup` then `npx playwright test` on `aoe4-compare-table-fit.spec.ts` and `aoe4-build-sets-compare.spec.ts` (the existing spec for the touched component) in one `run.sh` command. 32 passed, 0 failed, 0 skipped. Tip `8345d508b98fb2fd0f0a602c9fd3d43a203716b7`, no new commit.

## Skipped tests

None.

## Mutation checks

Run in the `mutate-sgs-236` scratch, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup` (setup first in each run). Every break was reset with `git checkout -- .` and `git diff --exit-code`.

- Base behavior (a 30rem min-width on `.scrollBox table`, `results.module.css`): the 1200 and 1280 rows on both cases failed (`wrapperOverflow: 6`, expected 0). The 1800 rows passed, as the criteria say.
- Cells clipped (`table-layout: fixed`, `white-space: nowrap`, `overflow: hidden` on cells): the `clippedCells` check failed (`clippedCells` 5 at 1200 and 1280, 4 at 1800 on the three-member rows) while wrapper and page overflow stayed 0.
- Page overflow (`:global(body) { min-width: 1500px }` in `results.module.css`): `pageOverflow` failed (300 at 1200, 220 at 1280) with wrapper overflow 0. Two earlier attempts to widen `.scrollBox` (`min-width: 700px`; `position: absolute; width: 2000px`) did not move the page's `scrollWidth`, since an ancestor clips it. They were discarded as non-breaks and the `body` break above is the one that fails the assertion.
- Wrapper style (`.scrollBox { overflow-x: visible }`): `toHaveCSS('overflow-x', 'auto')` failed (expected `auto`, received `visible`) on all rows.
- Column count (`compare-panel.tsx` header `runs.map` changed to `runs.slice(0, 1).map`): `toHaveCount(4)` failed on the three-member rows (received 2). The default-page rows still pass, as expected.

Tree record of the task checkout before and after (status listing empty, hash identical): `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. Scratch removed with `checkout.sh remove`.

## Criteria not expressible

None.

## Verdict

verdict: PASS
tip: 8345d508b98fb2fd0f0a602c9fd3d43a203716b7
