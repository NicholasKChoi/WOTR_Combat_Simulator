# SGS-275 acceptance-test 9

Branch `sgs-275-hole-uses-combinations`, tip `40ea45bc02c16aa61ddae85420c03be85dc362d4`, task checkout `worktrees/sgs-275-hole-uses-combinations` (clean status before and after).

## Tests written

None. The implementer's spec additions in `acceptance/aoe4-page-search.spec.ts` (hole uses, combination count, narrowest-viewport layout) already cover every Playwright criterion of the ticket through the page: gutter marks by focus (values, name, start inputs, other row, body textarea, Remove, body edit), distinct computed background colours for use/issue/unmarked lines, per-row counts (duplicate name, 0 uses, empty name), the combination count with `data-fits`, budget value in text, the `—` case, and no sideways scroll at the minimum viewport. The remaining criteria (unit tables, exponent form and fit function, Tab order unit tests, the rework's stray-text check) are unit-level and belong to the implementer's test files. Nothing is left uncovered at the boundary, so I added no file and made no commit.

## Run

One `run-command.py` command in the task checkout: `link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-page-search.spec.ts`. Harness ran (Playwright, Chromium, Next dev server started by the config).

- `acceptance/aoe4-page-search.spec.ts`: 32 passed, 0 failed, 0 skipped. This includes the 5 new hole-use and combination-count tests, and the existing `layout` cases at 1200, 1280 and 1800 px and the Holes-section case, which keep passing.

## Skipped tests

None.

## Mutation checks

No test, table row, claimed case or assertion was added or changed by me, so there is no unit to break. The implementer's mutation record for the spec additions is in `SGS-275-implementer-7.md` and was checked by review 8 with `mutation-items.sh`. The task checkout was not edited (no scratch was created; `git status --short` was empty).

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict
verdict: PASS
tip: 40ea45bc02c16aa61ddae85420c03be85dc362d4
