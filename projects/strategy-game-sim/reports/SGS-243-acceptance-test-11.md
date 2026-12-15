# SGS-243 acceptance-test report 11

- Branch: sgs-243-raise-build-step-limit-to-1000, tip 9fc4b7dfcd271aae19feefede1d58ef2a92a178b (unchanged; I committed nothing).
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-243-raise-build-step-limit-to-1000 (existing, clean status).

## Coverage assessment

The diff already adds the acceptance specs for every criterion observable through the boundary, so I wrote no new tests:

- `acceptance/aoe4-step-cap-saves.spec.ts`: the worst-case build through POST builds and POST named-builds (201, GET returns it equal), the JSON 413 over the byte cap, and the plain-text 413 over the body limit, on all three save routes.
- `acceptance/aoe4-simulate-step-cap.spec.ts`: the costly 1000-step build at max duration answers 200 within 5 s, and the spec first asserts the build is that build.
- `acceptance/aoe4-request-caps-contract.spec.ts`: every OpenAPI step-cap, byte-cap and body-limit statement and 413 example equals the code's constant, and the `repeat` descriptions are counted.
- `aoe4-simulate-api.spec.ts`, `aoe4-simulate-api-edges.spec.ts` and `aoe4-simulate-api-repeat-checks.spec.ts` cover the exact-cap accept and the one-over reject (written and after repeats). The client-check spec covers one character over the paste cap.
- The version pins are updated in the specs that pin them.

I found no uncovered criterion. The scaling-factor criterion is a unit test (`simulate-step-cap.test.ts`), which is outside my scope.

## Run

One `run.sh` command: link-node-modules, `npm run acceptance:setup`, then `npx playwright test` on these specs. They are the new specs, every edited spec, and the neighbouring builds, named-builds and simulate-api contract specs.

Result: 313 passed (35.4 s), 0 failed. The tail of the output shows no skipped or flaky tests. The harness ran for real on `next dev`.

## Skipped tests

None.

## Mutation checks

I added no test, row or assertion, so there is nothing for me to break. The implementer's own record (implementer report 7) covers the added items, and review approved it. I made no `mutate-<id>` scratch and no `tree-record.sh` call. The task checkout was not edited, and its status was clean before and after.

## Lint and commit

I wrote no files, so I ran no lint and made no commit.

## Criteria not expressible

None.

## Verdict

verdict: PASS
tip: 9fc4b7dfcd271aae19feefede1d58ef2a92a178b
