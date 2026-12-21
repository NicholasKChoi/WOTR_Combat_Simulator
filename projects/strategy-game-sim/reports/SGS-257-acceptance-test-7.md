# SGS-257 acceptance-test 7

Branch sgs-257-search-hole-labels, tip c4749c3562a1312005341257b5527aef89ba49c3, base main.

## Tests written

None. The diff already adds `acceptance/aoe4-page-search.spec.ts:338` ("the Holes section is visible with no rows, and Add hole swaps the empty-state line for the row labels"). It covers criteria 1 and 2 through the real page: heading, hint text and visibility, empty-state line, a nonzero `search-holes` bounding box, then after Add hole the Name, Values and Start labels, the `(e.g. 6..25)` example, and the empty-state line gone. The diff also adds unit cases in `search-panel.test.ts` for criterion 3. Criterion 4 (accessible names, `aria-invalid`, Tab order) is covered by existing tests that are unedited. I wrote nothing that duplicates them.

## Run

Harness provisioned and run in one `run.sh` command: link-node-modules, `npm run acceptance:setup`, then Playwright.
- `npx playwright test acceptance/aoe4-page-search.spec.ts`: 27 passed, 0 failed, 0 skipped. This includes the new test at line 338 and the existing Search-view tests (Tab order and hole-marking tests among them).
- `npx vitest run components/apps/aoe4-build-order/search-panel.test.ts`: 21 passed.
- Commit SHA: none made. Tip stays c4749c3562a1312005341257b5527aef89ba49c3, and the task checkout is clean.

## Skipped tests

None.

## Mutation checks

I added no tests, rows, or assertions, so no break was needed for this gate. The implementer's report (SGS-257-implementer-5) records the breaks for the spec's assertions, and review 6 accepted them. No scratch checkout was created. The task checkout was not edited, so the `tree-record.sh` before and after comparison does not apply.

## Failures

None.

## Criteria not expressible in this harness

None. The doc criterion (5) is read by review, not tested.

## Verdict

verdict: PASS
tip: c4749c3562a1312005341257b5527aef89ba49c3
