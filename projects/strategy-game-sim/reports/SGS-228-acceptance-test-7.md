# SGS-228 acceptance-test 7

Branch `sgs-228-set-upgrade-dot-specs`, tip 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b, base main. Task checkout reused: `$FACTORY_DIR/worktrees/sgs-228-set-upgrade-dot-specs` (clean, no uncommitted changes).

## Tests written

None. The diff's own spec (`acceptance/aoe4-units-chart-upgrade-dots.spec.ts`, 12 added set cases plus helper edits) already covers every ticket criterion through the browser boundary, so I added no test, committed nothing, and made no change to the tip. I reviewed it for coverage of the criteria: rings on the `m2:` line, active-member switch, member ending before the upgrade, rising line, legend and unit-tier hide, Buildings and other charts, zoom, same-point ordering and size, and ring tier texts with their undo steps.

## Run

One `run.sh` command in the task checkout: `link-node-modules.sh . && npm run acceptance:setup && npx playwright test` on three files: the edited spec, plus the touched component's existing chart specs `aoe4-charts-ignore-pin.spec.ts` and `aoe4-chart-views.spec.ts`. The harness ran (Chromium, its own next dev server).

Result: 38 passed, 0 failed, 0 skipped (50.4 s). The edited spec's 25 cases passed, including the 12 set cases (lines 580 to 750) and the pre-existing non-pin cases (231 to 508).

## Skipped tests

None.

## Mutation checks

No item for me to check: I added no test, row, claimed case or assertion, and changed none in an existing test. The spec's own per-item mutation record is the implementer's (implementer-5), which review 6 checked line by line against `mutation-items.sh` (71 items, all matched). No scratch was created, so no `tree-record.sh` pair applies; the task checkout was not edited.

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict

verdict: PASS
tip: 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b
