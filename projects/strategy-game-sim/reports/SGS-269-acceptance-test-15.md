# SGS-269 acceptance-test 15

Branch `sgs-269-berries-no-boar`, tip `a8575d8b` (merge of main into the branch). Re-run after the merge. I wrote no tests, changed no code, and made no commit. The task checkout was clean (`git status --short` empty).

## Tests written

None. `acceptance/aoe4-abbasid-no-boar-api.spec.ts` is unchanged. The only change since the last pass is the merge of main (the Abbasid wing gating and age-up work).

## Results

One `run.sh` command ran `link-node-modules.sh .` and `npm run acceptance:setup`, then `npx playwright test` on `acceptance/aoe4-abbasid`, `acceptance/aoe4-civ` and `acceptance/aoe4-simulate-api`. That covers every Abbasid spec, including the no-boar spec and the new `aoe4-abbasid-wing-gating`. Playwright started `next dev`, so the harness ran for real.

Result: 577 passed, 0 failed, 0 skipped.

## Skipped tests

None.

## Mutation checks

None needed, since I added no tests, rows or assertions. The 11 breaks for the no-boar spec are in acceptance-test-9. No scratch checkout was made, and the task checkout is unchanged.

## Failures

None.

## Criteria not expressible

Unchanged from acceptance-test-9. The berry rate and capacity criteria stay with the implementer's trip-model unit tests. The pasted-text criterion stays with `forbidden-nodes.test.ts`.

## Verdict
verdict: PASS
tip: a8575d8b67080684bfc903c834c0064e9e2ff10c
