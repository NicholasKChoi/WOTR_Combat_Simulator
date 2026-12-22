# SGS-269 acceptance-test 12

Branch `sgs-269-berries-no-boar`, tip `83332b251f57d3c5cb913003df6beb26dc579db8` (the merge of main into the branch). This is a re-run after the merge. I wrote no tests and changed no code, and I made no commit.

## Tests written

None. The earlier spec `acceptance/aoe4-abbasid-no-boar-api.spec.ts` (committed at e9473f4) is unchanged by the merge. The only change since that commit is the merge of main (SGS-267).

## Results

I ran the following specs in one `run.sh` command, with `link-node-modules.sh .` and `npm run acceptance:setup` first:

- `acceptance/aoe4-abbasid*`, which includes the no-boar spec, `aoe4-abbasid-api`, `aoe4-abbasid-documented-api`, `aoe4-abbasid-cost-effects`, `aoe4-abbasid-shipped-build` and `aoe4-abbasid-wing-age-up`.
- `acceptance/aoe4-civ*`.
- Every `acceptance/aoe4-simulate-api*` spec.

Result: 575 passed, 0 failed, and 0 skipped (the Playwright summary lists none). The Playwright config started `next dev`, so the harness ran for real.

## Skipped tests

None in this run.

## Mutation checks

None were needed. I added no tests, rows or assertions. The earlier report (acceptance-test-9) holds the 11 breaks, each of which failed its own check at e9473f4. The task checkout stayed clean: `git status --short` is empty and HEAD is `83332b251f57d3c5cb913003df6beb26dc579db8`. I made no scratch checkout.

## Failures

None.

## Criteria not expressible

Unchanged from acceptance-test-9. The berry rate and capacity criteria stay with the implementer's trip-model unit tests. The pasted-text criterion stays with `forbidden-nodes.test.ts`.

## Verdict
verdict: PASS
tip: 83332b251f57d3c5cb913003df6beb26dc579db8
