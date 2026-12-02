# SGS-229 acceptance-test report

Branch `sgs-229-set-marker-zoom-specs`, tip `8f67d6e14a6c5c28adcf116773754d2d95ba7b1a`. No tests written and no commit: the diff's own spec files (Load item 4) already cover every ticket criterion through the real page, so I added none.

## Tests written

None added. Coverage judged from the diff's specs against the ticket's criteria:
- `aoe4-chart-zoom.spec.ts` set-members describe (3 tests): non-active markers follow the window; run legend with series hidden; window survives a member switch.
- `aoe4-marker-labels.spec.ts` set describe (3 tests): Age-up toggle reaches non-active members; active member with no age-up; hidden kind survives a switch.
- `aoe4-population-cap-mark.spec.ts` set describe: one mark per capped member, labelling, hide/hover/switch stability (both charts), per-mark zoom, active member without a cap.

## Run

`npx playwright test` on the three spec files, in one `run.sh` command with `commands.acceptanceSetup` first, in the task checkout: 62 passed, 0 failed, 0 skipped. The harness ran (Chromium, per-checkout dev server). The existing tests of the three files are included in the 62.

Lint: `npx tsc --noEmit && npm run lint:dup` passed (0 clones); task checkout clean.

## Skipped tests

None.

## Mutation checks

Ran in scratch `mutate-SGS-229` (created with `checkout.sh scratch`, provisioned with `link-node-modules.sh . && npm run acceptance:setup` through `run.sh`). Each break reset with `git checkout -- .` and `git diff --exit-code` (clean). Scratch removed. `tree-record.sh` on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (empty status listing), they match. These are an independent spot check of the implementer's table, which covers every item.

| Break | Test | Result |
|---|---|---|
| `line-chart.tsx:93` `labelled: run.position === activePosition` -> `run.position !== 99` (every mark labelled) | cap-mark "only the active member mark is labelled..." | failed at spec:372 "only the active member mark is labelled" |
| `line-chart.tsx:401` legend `drawnRuns.length >= 2` -> `>= 1` (legend for one run) | zoom "run legend with every series line hidden..." | failed at spec:812 (legend count) |
| `chart-runs.ts:26` `run.position !== activePosition` -> `run.position !== 1` (roles do not follow a switch) | zoom "window survives a switch of the active member..." | failed at spec:848 |
| `chart-runs.ts:27` `drawnIn(ageUpMarkers(...), shown)` -> `ageUpMarkers(...)` (window ignored for the age-up decision) | zoom "markers of the members that are not active follow the window..." | still passed: Recharts drops out-of-domain reference lines itself, so this break has no observable effect. The implementer's `if (shown) return []` break fails that test (zoom:794), so the window assertion is live. Not a test defect. |

Choice stated by a name (the label belongs to the active member, not run 1): alternative substituted was every mark labelled (row 1); the implementer's `run.position === 1` variant is in their table.

## Criteria not expressible

None.

## Verdict

verdict: PASS
tip: 8f67d6e14a6c5c28adcf116773754d2d95ba7b1a
