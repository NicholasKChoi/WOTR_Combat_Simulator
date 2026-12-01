# SGS-223 spec-gate report 3

Ticket: `tickets/SGS-223-charts-take-runs.md` (risk standard, base `main`, no dependencies). Read at `origin/main`.

## Lint

`ticket-lint.py` reports no errors and three warnings.

- Two `sibling-overlap` warnings, with SGS-221 and SGS-224. Both tickets only name `design/M14.md` in Scope. SGS-221 and SGS-224 touch the build-set API and the browser set client. SGS-223 touches only `components/apps/aoe4-build-order/*`, `docs/aoe4-build-order-ui.md`, the page and acceptance specs. No file overlaps, so they can run in parallel. SGS-222 adds a new file. SGS-225 and later depend on SGS-223.
- One `review-only` warning, on the docs criterion (line 78). That criterion is on doc text, which a reviewer may confirm. The Charts text in the page help is also covered by a `page-help.test.ts` assertion. It is fine as written.

## Checks that passed

- Grounded scope: every file and function the Scope names exists at the base. This covers `pinnedKey`, `PinnedSeries`, `pinnedColor`, `legendItems`, `trueCount`, `wholeNumberAxis`, `visibleUpgradeDots`, `timeMarkDrawn`, `pinnedLegendShown`, `PinnedLegend` and the `chart-pinned-*` testids. The quoted code facts match: `tooltipType="none"` on the pinned lines, the `6 4` dash, the pinned marker title `(pinned)` and the pinned ring radius. recharts is pinned at 3.10.1.
- Docs: the paragraphs the ticket lists in `docs/aoe4-build-order-ui.md` match the grep at the base, at lines 127-128, 129, 131, 133, 135, 148-149, 155-156, 171-173, 196-197, 206 and 244-248. No other doc names pinned chart behaviour. `docs/aoe4-build-order.md` and `chart-markers.ts` only use "pinned" in an unrelated sense.
- Acceptance specs: every spec that asserts a drawn pinned chart element is named in the deletion rule. I checked `aoe4-auto-run*`, `m4-flow`, `chart-row-feedback`, `key-results-collapse` and `my-builds`. They only use the pin control and `pinned-label`, which the ticket keeps.
- Unit tests: the old-shape tests in `chart-rows.test.ts`, `chart-legend.test.ts`, `line-chart.test.ts`, `result-series.test.ts` and `page-help.test.ts` are covered by the rule for existing tests.
- Contracts: `ChartRun`, `RunPosition`, `runKey`, `RUN_STROKE_DASH`, `RunLegend` and the `Results` props match `design/M14.md`. The line-name rule, the marker title, the main-run rule and the unlabelled pop-cap mark are all in the design Behavior table.
- Open questions: none. Risk `standard` fits a UI-only change with no `criticalPaths` symbol. `On merge: none` is valid. Diagrams are not triggered. Unverified assumptions list the recharts behaviours the unit layer cannot render.
- Items 14 and 17: no other open ticket rewrites the same chart code. SGS-227 removes the pin control and storage, not the chart paths. The Age-up toggle exception repeats today's pinned rule, and the Marker control paragraph that states it is in the docs list.

## Notes

- With `activePosition` 2, the run at position 1 is non-active and draws unlabelled. This follows from the design. A test of the draw-order and age-up functions with the active run at position 2 or 3 would exercise it.

## Spec gaps

- Scope `chart-rows.ts` and Acceptance criteria 2 and 16 - a single run at a position other than 1 is undefined. The ticket says "One run gives exactly the rows the no-pin path gives today (bare keys)" and "fewer than two runs: bare line names". The same ticket says every run's data key is `runKey(position, key)`, with the dash by position. `design/M14.md` says a member that is unavailable or failed gets no lines, and `runs` is "1 to 3, in position order". A set whose member 1 failed gives `runs` with only position 2. An implementer must guess whether its data key is `m2:<key>` or the bare key, and whether it draws dashed. The same applies to the colour rule and to the hidden-key and `data-series` rules. Proposed fix: state that data keys, dash and `data-series` always come from `runKey` and `RUN_STROKE_DASH` of the run's own position, and that only the line name and the run legend depend on the number of drawn runs. Restate "one run gives today's rows" and "no second run" as "one run at position 1". Add a criterion for a single run at position 2 holding `m2:` keys in the rows.
- Scope `line-chart.tsx` Population cap mark - the hover title `<label> <m:ss> (<position>. <name>)` for a non-active run's mark has no source. `design/M14.md` only says "unlabelled with a hover title", and no code today has such a title, so the ticket author guessed the wording and word order. Fix: in the Scope bullet and the population-cap-marks criterion, replace the quoted string with the rule that the title names the mark's label, its time as m:ss, and the run's position and name. The criterion then asserts those pieces are present, not one exact string. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
