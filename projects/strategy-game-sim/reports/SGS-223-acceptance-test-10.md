# SGS-223 acceptance-test report 10

Branch `sgs-223-charts-take-runs`, reviewed tip 95b9efe. Task checkout reused.

## Tests written

`acceptance/aoe4-charts-ignore-pin.spec.ts` (new, 2 tests). The set page does not exist yet, so the
only boundary that drives the charts is the single-run page; the multi-run rules are covered by the
implementer's unit tests, and the set-fixture tickets write the multi-run specs.

- a pin fills the compare table and adds nothing to any chart: after pinning a barracks build and
  running a plain build, no chart of `CHART_IDS` has a `path[data-series*=":"]` or a dashed line, and
  in the Buildings view `barracks` (pinned run only) has no line while the town center has one.
  Pins criterion "a pin no longer reaches the charts" and "one run at position 1 draws today's output".
- the shown run keeps its one undashed population cap mark with `data-run` 1, and a pinned run that
  reached the cap adds none: pins the `data-run` attribute on the mark and the pin's absence from the
  Population chart.

## Results

- New spec plus `aoe4-chart-views`, `aoe4-chart-zoom`, `aoe4-population-cap-mark`,
  `aoe4-units-chart-upgrade-dots`, `aoe4-marker-labels` (the edited specs for the component): 78 passed,
  0 failed, 0 skipped. `npx tsc --noEmit` and `npm run lint:dup` clean (0 clones).
- Harness ran: Playwright Chromium via `commands.acceptanceSetup` then `npx playwright test`, one run.sh call.
- Commits: 81a4b0f (spec), 7ab6c2e (dropped assertions no break could fail). Tip 7ab6c2efead7a107ea8c67a3e1ae6768f4813910.

## Skipped tests

None.

## Mutation checks

Run in scratch `mutate-sgs223` (task branch), provisioned with `link-node-modules.sh .` and
`npm run acceptance:setup`. Each break reset with `git checkout -- <file>` and `git diff --exit-code`.

- `pages/apps/aoe4-build-order.tsx` (chartRuns): pin added as position 2 run. Test 1 failed on
  `path[data-series*=":"]` count 2 vs 0 (and earlier run on the legend count 1 vs 0); test 2 failed
  `toHaveCount(0)` received 1 (pinned mark drawn).
- same site: pin result replaces the shown run at position 1 (rejected alternative: pin drawn under bare keys).
  Test 1 failed on the Buildings `barracks` line count 1 vs 0; test 2 failed on mark count 1 vs 0.
- `chart-rows.ts:19` `RUN_STROKE_DASH[1]` set to `6 4`: test 1 failed on the dashed-lines count 1 vs 0;
  test 2 failed `not.toHaveAttribute('stroke-dasharray')`, received `6 4`.
- `line-chart.tsx:300` mark `data-run={position + 1}`: test 2 failed expected `1`, received `2`.
- `chart-rows.ts:23` `runKey` returning the bare key for every position, stacked with the pin as run 2:
  test 1 failed on the town center count 2 vs 1 (the stacked break is the realistic "run 2 under bare keys" wrong
  implementation).
- Assertions `compare-key-numbers` visible, and the preconditions (`productionBuildings` has/lacks barracks,
  `populationCapReachedAt` null or not null) are data guards, not behavior assertions. The legend,
  run-marker, run-upgrade and `chart-pinned*` selectors I first wrote were deleted: no break failed them on their own.
- tree-record on the task checkout before scratch (after committing the spec) and after removal: no status
  lines, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; match. Scratch removed.

## Criteria not expressible in this harness

Everything needing two or three runs on a chart (run keys, per-position dash, run legend, non-active
age-ups, rings, per-run cap marks, union x axis, `activePosition` 2) has no page route until the set page lands.
Covered by unit tests only.

## Verdict
verdict: PASS
tip: 7ab6c2efead7a107ea8c67a3e1ae6768f4813910
