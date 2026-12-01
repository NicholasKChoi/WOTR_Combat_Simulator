# SGS-223 review 7

- Ticket: SGS-223 (charts take 1-3 runs). Type Feature, risk standard, milestone M14.
- Branch `sgs-223-charts-take-runs`, tip `4f12ed84ac68ffa5e60026922d5b379335a73b55`, base `origin/main` (not stacked). Full review.
- Scratch: `worktrees/review-sgs-223-charts-take-runs`.

## Blocking findings

1. `docs/aoe4-build-order-ui.md:130` - contract (text) - "On both charts each drawn run that reached the cap has one mark" says the mark depends on the run being drawn. "Drawn" is defined later in the same doc (a line shown or an age-up drawn), but `timeMarksToDraw` (`line-chart.tsx:90-96`) draws a mark for every run whose `populationCapReachedAt` is not null, drawn or not. That matches the ticket and `design/M14.md:204` ("drawn for every run that reached 200"). Why it matters: the doc says more than the code does, and `docs/` is the authority for page behavior. Direction: replace "On both charts each drawn run that reached the cap has one mark," with "On both charts each run that reached the cap has one mark,". The rest of the sentence stays word for word. Facts kept: one mark per run, `data-run` set to the run's position, drawn in the run's dash, only the run being edited carries the label, the others have the `Population cap <m:ss> (<position>. <name>)` hover title.
2. `docs/aoe4-build-order-ui.md:204` - contract (text) - "when a run or a pin changes the game's length the window is cut to the new length". The ticket lists "a pin or unpin" in the Zoom window rules as text this change makes untrue. After this diff a pin never reaches a chart (`pages/apps/aoe4-build-order.tsx` passes one run, so `end` in `line-chart.tsx:133` comes from the shown result only), so a pin cannot change a chart's length. Why it matters: a doc sentence the code no longer makes true, which the ticket's docs scope asked to fix. Direction: replace "when a run or a pin changes the game's length the window is cut to the new length" with "when a new run changes the game's length the window is cut to the new length". Facts kept: the window survives collapsing and expanding, reordering, the view toggle, a new run, and a pin or unpin (still true, since a pin touches no chart); it is cut on a length change; the unzoom rule after the cut is unchanged.
3. `components/apps/aoe4-build-order/chart-rows.ts:27` - contract - `const RUN_KEY_PREFIX = /^m[23]:/` hard-codes the positions 2 and 3 a second time. `design/M14.md:227` (the "bigger sets" extension seam) says `BUILD_SET_MAX_MEMBERS` and `RunPosition`/`RUN_STROKE_DASH` are the only places the 3 lives. Widening `RunPosition` to 4 type-checks, but `seriesKeyOf` would then leave `m4:` keys unstripped. Hidden `m4:` lines would still count in `wholeNumberAxis` and take no offset in `toOffsetChartRows`, and nothing would fail. Why it matters: the diff closes a seam the design names. Direction: match any run prefix that `runKey` can produce, without listing positions, e.g. `const RUN_KEY_PREFIX = /^m\d+:/` (no series key contains a colon).
4. `acceptance/aoe4-chart-views.spec.ts:246` - contract - the rewritten test "a hidden series stays hidden across the Rate and Villagers switch" deleted `expect(current).not.toEqual(ratePaths.current)` (base line 293). That assertion checks that the current run's own food path changes from Rate to Villagers. It is not pinned chart output, and the ticket's deletion rule says a test "that also checks something else ... keeps that part". No other rule allows the deletion. Why it matters: it removes a check of the view toggle's effect on the drawn line, which no remaining assertion in that test makes (it only counts paths and reads the y label). Direction: keep the check on the current run only. Read `path[data-series="food"]`'s `d` with `readLayout(chart(page, RATES), { food: 'path[data-series="food"]' })` before clicking Villagers and again after, then assert the two differ. Before is the Rate path of `PLAIN_PASTE` (food rate per minute, y domain in the hundreds). After is the Villagers path (4 food villagers, y domain about 0-5), so the `d` strings differ. It fails when `results.tsx` draws Gather rates with `gatherRatesSeries('rate', ...)` whatever the view, because the path then stays the same.
5. Implementer mutation record (`reports/SGS-223-implementer-6.md`, Unit items) - test - two rows give a failing line that belongs to a different test:
   - `C/chart-rows.test.ts:280` ("gives a hidden key no slot in any run", lines 280-286) gives `chart-rows.test.ts:296`, which is in the `it.each` at :288.
   - `C/line-chart.test.ts:136` ("lists only the drawn runs", lines 136-138) gives `line-chart.test.ts:141`, which is in "draws no marker legend inside the chart" at :140.
   
   The `at` hashes match (`23e93a98af5ca297`, see Coverage), so the rows are checked one by one. A row whose failing `file:line` is not the item's own does not count as a failing break for that item. Direction: re-record both rows with a break that fails inside the test. For example, the implementer's own B12 (`chart-rows.ts:82`, drop the hidden filter) fails `chart-rows.test.ts:285`, and T5 (`line-chart.tsx:401`, `runs={runs}`) fails `line-chart.test.ts:137`. Quote the new `mutation-items.sh` `at` line with them.

## Acceptance criteria

1. runKey / RUN_STROKE_DASH: pass. `chart-rows.test.ts:9-17` table over positions 1-3. The record holds failing breaks N1, B3b and B4.
2. (respec 2) Rows: pass. `chart-rows.test.ts:32-75` covers one run at position 1, a lone run at position 2 (`m2:` keys, no bare key), the union with run 3 longer, and a shared time. The offset builder is covered in `chart-rows.test.ts:262-297`. B6 and B6b fail.
3. Colour index from the union: pass. `chart-rows.test.ts:81-91`. B18 (numbered from the run's own list) fails.
4. legendItems: pass. `chart-rows.test.ts:132-149` covers union order, names from the lowest position, line style, all solid at position 1 and all dashed at position 2.
5. Line-listing function: pass at the function level. `chart-rows.test.ts:160-184` covers data keys, dash, colour, hidden flag, names by drawn count, hiding by bare key with B25 as the rejected alternative, and a lone run at position 2. The wiring at `line-chart.tsx:157` has no test (see notes).
6. Offset view, `trueCount`, `wholeNumberAxis`: pass. `chart-rows.test.ts:262-297`, `:314-322` (the hidden key's `m2:`/`m3:` value is the highest) and `:333-337`.
7. Run-legend rule and static render: pass. `chart-runs.test.ts:62-103` covers every listed case. `line-chart.test.ts:103-138` covers two and three runs, order after the series legend, `data-run`/`data-line-style`, none for one run or a collapsed chart, and no `chart-pinned-legend`.
8. Non-active age-up rule: pass. `chart-runs.test.ts:18-56`. C2 drops the exception and C5 lets other kinds through; both fail.
9. Upgrade dots: pass. `result-series.test.ts:156-160` places a dot from its own run's times and values; hidden-key and window drops are covered by the existing tests. Draw order is covered at `result-series.test.ts:174-186`, including rings at 1 and 3 against an active dot at 2. R2 and R4 fail.
10. Population cap marks: pass. `line-chart.test.ts:154-174` covers the run-1 mark at 0 s, a run that never reached the cap, run 3 outside and then inside the window, labelled only when active, and a title holding label, m:ss, position and name, each asserted separately. Dash and `data-run` are wired in `line-chart.tsx:298-300`.
11. `Results` active run and typecheck: pass. `results.test.ts:65-74` uses `activePosition` 2 for warnings and Markers kinds. Labelled markers and info messages come from the same `activeRun(...).result` (`results.tsx:41`). `npx tsc --noEmit` is clean, and the only remaining reference to a removed name is the negative assertion `line-chart.test.ts:122`.
12. (respec 2) One run at position 1 draws today's output: pass. The inspection below found bare `data-series`, no `chart-run-legend`, `chart-time-mark` with `data-run="1"` and no dash, and solid swatches. The acceptance edits keep every non-pinned assertion except the one in finding 4, so this part fails until that is fixed.
13. A pin no longer reaches the charts: pass. `pages/apps/aoe4-build-order.tsx:159,440-443` passes one run at position 1, `activePosition` 1 and no pin. `ComparePanel`, the pin state and the storage are untouched.
14. Docs and page help: fail. The doc is rewritten for runs by position and matches the code except findings 1 and 2. The page help Charts and Pin and compare sections no longer say the charts draw a pin, and `page-help.test.ts:54-57` asserts the new text.
15. No INVARIANTS.md regressions: pass (below).

## Invariants touched

- A1 (game numbers from data files): holds. No game number is added; the diff only adds chart styling constants (dash, radius, z-index).
- A2 (resources never negative): holds. No simulation or payment code changed.
- A3 (deterministic timings): holds. No randomness or clock in the diff; the simulation path is untouched.
- S1 to S3: not touched. No shared code, no cross-app import, no new input.

## spec-checklist

- Contracts: `ChartRun`, `RunPosition`, `runKey`, `RUN_STROKE_DASH`, `RunLegend`, `runs`/`activePosition`, `chart-run-legend(-item)`, `chart-run-marker`, `chart-run-upgrade-dot`/`-tier` and `data-run` all match `design/M14.md:116-127,199-204`. `visibleUpgradeDots(dots, run, shown, hidden)` keeps the CONTEXT.md Key surfaces signature. The seam finding is number 3.
- Scope: no set page, compare table, pin control, API or `golang/` change. No open question was answered with a constant: the pop-cap title wording was left to the implementer, and the 0.6 ring tier opacity and the ring radius are today's pinned values.
- Naming: no pinned-era names remain.
- A1 to A3: hold.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md; nothing to reconcile.

## UI inspection

The inspection served the task checkout with `npx next dev -p 3871` and loaded `/apps/aoe4-build-order` (default build, one run) at 1200, 1280 and 1800 px wide, 900 px high, through `inspect.cjs`. Chromium was the headless shell 1255 from `~/.cache/ms-playwright`, as in the implementer's runs. The server was stopped and port 3871 is free.

- No horizontal page scroll at any width. No clipped series or run legend element, and no overlapping series legend items.
- `chart-run-legend` count 0. 16 bare `path[data-series]` and no `m2:`, `m3:` or `pinned:` path. Two `chart-time-mark`s (Units, Population), each `data-run="1"` with no `stroke-dasharray`. No `chart-run-marker` or `chart-run-upgrade-dot`. Every series swatch is solid.
- I read the screenshot `units-1280.png`: solid lines, the labelled "Population cap 18:15" mark and the "Feudal 4:23" label, matching today's chart.
- The 2- and 3-run states cannot be put on screen: the page passes one run until the set page ticket, so nothing in the browser shows them. They are judged from the code and the static-render unit tests.

## Non-blocking notes

- `chart-runs.ts:18` `drawnIn` is the same window filter as the existing `drawn` closure at `line-chart.tsx:150`. Exporting `drawnIn` and using it in `line-chart.tsx` would leave one rule.
- `chart-runs.ts:23` and `:39` look up the active run with `runs.find`, while `results.tsx` and `line-chart.tsx` use `activeRun`, which falls back to `runs[0]`. They disagree only when `activePosition` names no run, which the contract rules out.
- `line-chart.tsx:157` passes `drawnRuns.length` to `runLines` and no test pins it (the implementer reports this too). Swapping in `runs.length` passes the suite. The set-fixture acceptance tickets should assert the line names with a hidden run.
- In the record, row `chart-runs.test.ts:63-65` (N15) shows a break text identical to the source line (`.map((run) => run.position)`), so it does not show what was broken. The tests can clearly fail (for example C8 fails :69), but N15 should be recorded as written.
- `upgrade-tier-text.tsx:21` types `run?: number`. `RunPosition` would match the other `data-run` producers.
- The pin steps kept in `aoe4-chart-zoom.spec.ts` (window survives a pin) and `aoe4-marker-labels.spec.ts` (hidden kinds survive pinning) were named in the ticket's examples. Their remaining assertions are not pinned chart output, so keeping them follows the rule's "keeps that part".
- The titles of `aoe4-population-cap-mark.spec.ts` "a pinned run that reached the cap ... draws no mark / adds no mark" now pass trivially because no pin reaches a chart. They still guard criterion 13.
- I confirm the implementer's out-of-scope finding: `acceptance/aoe4-gathered-resources.spec.ts:94` compares the chart order with `CHART_IDS`, which comes from production code.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD` (28 files): the production files `chart-rows.ts`, `chart-runs.ts`, `chart-zoom.ts`, `chart-legend.tsx`, `line-chart.tsx` (read in full against the base), `result-series.ts`, `results.tsx`, `upgrade-tier-text.tsx`, `page-help.tsx` and `pages/apps/aoe4-build-order.tsx`; all seven unit test files; all ten acceptance spec diffs; and `docs/aoe4-build-order-ui.md`.
- `commands.lint` (`npx tsc --noEmit && npm run lint:dup`): clean, 0 type errors and 0 jscpd clones. `npx vitest run components/apps/aoe4-build-order`: 38 files, 1120 tests passed. `npx next build`: passed.
- `mutation-items.sh <task checkout> origin/main`: `at 4f12ed84ac68ffa5e60026922d5b379335a73b55 23e93a98af5ca297`, equal to the newest implementer report's quote. No acceptance-test report of SGS-223 exists. Every printed item has a row; the two rows with a foreign failing line are finding 5.
- REPO.md Review checklist: Every diff (build run, page loaded) and AoE4 build order (no copied `lib/` helper, docs read against the code, screenshots at 1200, 1280 and 1800, no `d-*` utilities mixed with module CSS added, `cn` kept in `chart-legend.tsx`). The other sections' paths are not touched.
- LESSONS.md: the one `acceptance/**` entry was checked. The edited specs add no new layout reads.
- No acceptance or end-to-end tests were run (the review gate's rule). The tooltip contents and recharts' `zIndex` layering with 2+ runs could not be observed, since the page draws one run.

## Required fixes

- [ ] docs/aoe4-build-order-ui.md:130 - (text) replace "On both charts each drawn run that reached the cap has one mark," with "On both charts each run that reached the cap has one mark,"; leave the rest of the sentence as is.
- [ ] docs/aoe4-build-order-ui.md:204 - (text) replace "when a run or a pin changes the game's length the window is cut to the new length" with "when a new run changes the game's length the window is cut to the new length"
- [ ] components/apps/aoe4-build-order/chart-rows.ts:27 - make `RUN_KEY_PREFIX` match any run prefix `runKey` can produce without listing positions, e.g. `/^m\d+:/`, so `RunPosition`/`RUN_STROKE_DASH` stay the only places the run count lives.
- [ ] acceptance/aoe4-chart-views.spec.ts:246 - restore the current-run check deleted from this test: read `path[data-series="food"]`'s `d` (one `readLayout` on `chart(page, RATES)`) in Rate before clicking Villagers and again after, and assert they differ. It fails when `results.tsx` draws Gather rates with the `rate` view whatever the toggle.
- [ ] reports/SGS-223-implementer-<n>.md Mutation checks - re-record the rows for `chart-rows.test.ts:280` (now cites :296) and `line-chart.test.ts:136` (now cites :141) with a break that fails inside that test, e.g. B12 `chart-rows.ts:82` failing :285 and T5 `line-chart.tsx:401` failing :137, and quote the new `mutation-items.sh` `at` line.

## Verdict

verdict: REQUEST_CHANGES
tip: 4f12ed84ac68ffa5e60026922d5b379335a73b55
text-only: no
