# SGS-276 acceptance-test 9

Branch `sgs-276-hole-best-scores`, tip 887ba3fbcf88d61d83d59569dd5226e81e5e481b, task checkout reused.

## Tests written

None. The diff already adds the acceptance spec for the one Playwright criterion, at `acceptance/aoe4-page-search.spec.ts:269`. It covers that criterion through the real worker:
- two hole rows;
- a score for each scored value;
- `—` for an unscored value;
- the emphasised value has a larger computed `font-weight` than a plain value;
- every table row's V and W values read a number, and the rank-1 row's items are top and equal its Score;
- a new Run clears the scores, then refills them.

The other criteria are unit and render tests, which this gate does not cover. I added no test and edited no file, so there was no commit and nothing to mutation-check.

## Run

One `run-command.py` command in the task checkout: `link-node-modules.sh . && npm run acceptance:setup && npm run acceptance -- acceptance/aoe4-page-search.spec.ts`.
- The harness ran: Playwright with Chromium, a real `next dev` web server, and the real worker.
- 28 passed, 0 failed, 0 skipped.
- This includes the new test (`aoe4-page-search.spec.ts:269`) and every existing test for the Search view.

## Skipped tests

None.

## Mutation checks

None to record, since I added no test, row or assertion. The implementer's own spec was judged by reading it against the criterion, and it asserts each claimed state as rendered (computed `font-weight`, text) after checking the opposite state.

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict
verdict: PASS
tip: 887ba3fbcf88d61d83d59569dd5226e81e5e481b
