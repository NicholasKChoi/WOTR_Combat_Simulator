# SGS-230 acceptance-test 4

Branch `sgs-230-set-lines-legend-specs`, base `main`. Tip reviewed `6ff7dc63ca51ff49679966af8a086f27300de709`; tip after my work `95cd26603e29b0349f44a01ac369d506b77eaa00`.

## Tests written

The diff already adds the acceptance specs for every criterion, so I wrote no new case. I reviewed each against its criterion and mutation-checked it. I made one change to the specs: I deleted four assertions that no page change can fail (see Mutation checks). That is the one commit, `95cd266`, which touches `acceptance/aoe4-build-sets-compare.spec.ts` only.

The specs cover these contracts:
- `aoe4-build-sets-compare.spec.ts`:
  - Dash and one stroke across the three runs in every resource chart and the Units chart.
  - A key listed once with a bare `data-series`, hidden and restored in all members and no other key.
  - A key only member 2 or 3 has: one item, dashed or dotted swatch in the line's colour, click removes the line.
  - Run legend: one item per member with its position, style and swatch dash, placed after the series legend. A 2-member set gives two items, a 1-member set none, and a collapsed chart none until expanded.
  - Tooltip entries named `Food (n. name)` with no bare entry, and the bare entry for a 1-member set.
  - The x axis reaches the longest member (`20:00`) and the shorter line is narrower, read in one `readLayout` under `expect.poll`.
  - At 1280 px, one axis label per chart and no overlap with a number tick.
- `aoe4-chart-views.spec.ts`:
  - Buildings: a shared building's `m2:` line ends at the bare height and distinct buildings end at distinct heights. A building only member 2 has draws only `m2:`.
  - Villagers: the three food paths differ from each other and from Rate, and a hidden series stays hidden across Rate, Villagers and Rate.
- `aoe4-chart-layout.spec.ts`: after a collapse and two reorders, `m2:` lines and the step band show on expanded charts and the collapsed chart has no step band.
- `aoe4-gathered-resources.spec.ts`: the member line differs from the bare line and carries `6 4`, and the bare line carries none.
- `aoe4-help-modal.spec.ts`: both tests open the set fixture and assert the run legend, the ring beside the active dot, and the Charts section terms for the dashed and dotted lines and the ring.

## Run

Command: `run.sh <task checkout>` with `npx tsc --noEmit && npm run lint:dup && npx playwright test <the five files> --reporter=line`. Setup (`link-node-modules.sh . && npm run acceptance:setup`) ran first in the first run.
- Before my edit, at `6ff7dc6`: 93 passed, 0 failed, 0 skipped (49.5 s).
- After my edit, at `95cd266`: `tsc` and `lint:dup` clean, and the same 93 passed, 0 skipped.
- The 4 `a key only member` cases passed on a `--repeat-each=4` run (8 passed), so they are not flaky.
- The five files contain the touched component's existing specs, and all of them ran. The Playwright harness ran for real, with a dev server per checkout.

## Skipped tests

None.

## Mutation checks

All checks ran in the scratch `mutate-sgs-230` (`checkout.sh scratch`, then removed).
- Provisioning: `link-node-modules.sh .` and `npm run acceptance:setup`.
- Each break's test run was `run.sh <scratch> "npx playwright test <file> -g <title>"`. The setup ran once in the scratch, since it exports nothing a later call needs.
- `tree-record.sh` of the task checkout before the scratch and after its removal gave the same output, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` and an empty status listing (the tree was clean). The record was taken before my one commit.
- Each break was reset with `git checkout -- <file>` and `git diff --exit-code`, which printed `RESET OK`.

`C` is `aoe4-build-sets-compare.spec.ts`, `V` is `aoe4-chart-views.spec.ts`, `L` is `aoe4-chart-layout.spec.ts`, `G` is `aoe4-gathered-resources.spec.ts`, `H` is `aoe4-help-modal.spec.ts`. `rows` is `components/apps/aoe4-build-order/chart-rows.ts`, `lc` is `line-chart.tsx` in the same directory, `legend` is `chart-legend.tsx`, `rs` is `result-series.ts`, `res` is `results.tsx`, `help` is `page-help.tsx`.

| Break (file:symbol) | Item | Failing assertion |
|---|---|---|
| rows:19 `RUN_STROKE_DASH[3]` = `6 4` | C:347 `m3:` is `2 3` | C:347 expected `2 3`, got `6 4` |
| rows:19 `RUN_STROKE_DASH[2]` undefined | C:346 `m2:` is `6 4` | C:346 |
| rows:19 `RUN_STROKE_DASH[1]` = `1 0` | C:345 bare has no dash and G:119 | C:345 and G:119 |
| rows `runLines` colour of run 2, then run 3, differs | C:350, C:351 one stroke | C:350, C:351 |
| rows `runLines` draws only run 1 | C:344 one line per member, G:115 | C:344, G:115 |
| rows `legendItems` adds `m2:` items | C:361 no run-keyed item | C:361 |
| rows `legendItems` duplicates keys | C:360 key listed once, C:392 one item | C:360, C:392 |
| rows `runLines` hidden only for run 1 | C:368 hide in every member, V:94 | C:368, V:94 |
| rows `isLineHidden` returns `hidden.size > 0` | C:369 other keys stay, V:95 | C:369, V:95 |
| rows `toggleHidden` add-only | C:377 restore | C:377 |
| legend `aria-pressed` inverted | C:374, C:400, V:399 | each at its own line |
| rows `legendItems` swatch style solid | C:394 | C:394 |
| rows `legendItems` colour black | C:396 | C:396 |
| rows `runLines` hidden false | C:399 click removes the line | C:399 |
| rows `RUN_LINE_STYLE[3]` dashed | C:423 item style | C:423 |
| legend `RunLegend` swatch solid | C:423 swatch | C:423 |
| legend `RunLegend` `data-run` fixed to 1 | C:423 `data-run` | C:423 |
| lc `RunLegend` placed before `SeriesLegend` | C:422 follows | C:422 |
| lc `RunLegend` never rendered | C:408 | C:408 |
| lc `drawnRuns.length >= 1` (legend with one run), the rejected alternative | C:437 | C:437 |
| lc `drawnRuns.length >= 3` | C:433 two-member set | C:433 |
| lc `SeriesLegend` only with 2+ runs | C:436 drawn precondition | C:436 |
| lc `collapsed` always false | C:445 body hidden | C:445 |
| lc chart drawn while collapsed | C:446 | C:446 |
| lc legend lost after a collapse (global flag, which hides the lines after a collapse) | C:448 returns on expand | C:448 |
| lc legend lost after expand (`layout?.collapsed !== false`) | C:443 | C:443, so the 448 break above was needed |
| rows `runLines` name without suffix | C:455 | C:455 |
| rows `runLines` suffix names member 1 | C:455 | C:455 |
| rows `runLines` suffix always (rejected: suffix by count) | C:463 | C:463 |
| lc `Tooltip active={false}` | C:332 | C:332 |
| lc `Tooltip` empty content | C:334 | C:334 |
| lc `XAxis` domain ends at 600 | C:476 `20:00` tick | C:476 |
| rows `toChartRows` pads short lines to the axis end | C:478 narrower | poll value false |
| lc `YAxis` extra label | C:495 one label | C:495 |
| lc `Y_AXIS_WIDTH = 30` | C:501 no overlap | C:501 |
| lc `YAxis tick={false}` | C:498 number ticks | C:498 |
| rows `toChartRows` m2 + 1 | V:366 same end height | V:366 |
| rows `lineOffsets` returns 0 | V:368 distinct heights | V:368 |
| rows `toOffsetChartRows` offsets by full key | V:367 later run offset | V:367 |
| rs `buildingSeries` returns [] | V:376 | V:376 |
| lc extra bare line for run 2 | V:377 | V:377 |
| rows `runKey` position 2 bare | V:376 | V:376 |
| res Buildings `yLabel` | V:375 | V:375 |
| rs `gatherRatesSeries` ignores `villagers` | V:389 poll differs from Rate | poll false |
| rs `gatherRatesSeries` later members use the first run | V:385 three paths differ | V:385 |
| res Villagers `yLabel` | V:389 | V:389 |
| res key resets hidden on view switch | V:92 | V:92 |
| simulate.ts `productionBuildings` adds barracks | V:350 | V:350 |
| simulate.ts `gatherers.food` zero | V:352 | V:352 |
| lc step-band `ReferenceArea` removed | L:556 | L:556 |
| lc member lines removed on hover | L:557 | L:557 |
| lc collapsed chart renders a band | L:559 | L:559 |
| rows `toChartRows` m2 uses first run's data | G:117 | G:117 |
| rows `RUN_STROKE_DASH[2]` undefined | G:118 | G:118 |
| help text: "belongs to the second build" reworded, then "dotted line to the third", then "dashed or dotted ring" | H term rows second build, third build, ring | each row at H:383 with its own label |
| lc `RunLegend` never rendered | H:366, H:406 | H:366, H:406 |
| lc ring testid renamed | H:365, H:407 | H:365, H:407 |
| lc active dot testid renamed | H:364 | H:364 |
| simulate.ts `markers` drops unit markers | H:94 | H:94 |

Four assertions were deleted: no production break can fail them, because they only restate test constants or the harness's own viewport call.
- C `expectDifferentDurations` (its definition and both calls, at 472 and 487).
- C:473 `indexOf(max) > 0`.
- C:490 `innerWidth` is 1280.

The real data condition is still pinned by the rendered `20:00` tick and the line-width ordering. After the deletion the five files pass with the same 93 results.

## Failures

None.

## Criteria I could not express

None. The "asserted first" fixture conditions on durations are now pinned by the rendered axis tick and the line widths, since asserts over the spec's own constants could not fail.

## Non-blocking notes

- The review's note on `aoe4-chart-layout.spec.ts:557` stands: member lines are asserted with `toBeAttached()`. The "member lines vanish on hover" break failed it, so the case can fail.

## Verdict

verdict: PASS
tip: 95cd26603e29b0349f44a01ac369d506b77eaa00
