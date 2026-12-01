# SGS-223 implementer report (rework 1)

Rework 1 required fixes: all five done, each ticked in the list below.

- [x] `docs/aoe4-build-order-ui.md:130` now reads "On both charts each run that reached the cap has one mark,".
- [x] `docs/aoe4-build-order-ui.md:204` now reads "when a new run changes the game's length the window is cut to the new length".
- [x] `C/chart-rows.ts:27` `RUN_KEY_PREFIX = /^m\d+:/`.
- [x] `acceptance/aoe4-chart-views.spec.ts:248` reads `path[data-series="food"]`'s `d` with one `readLayout` in Rate (`foodPathData`) before clicking Villagers and asserts it differs after (:257).
- [x] Mutation rows for `chart-rows.test.ts:280` and `line-chart.test.ts:136` re-recorded below.

- Ticket: SGS-223 (charts take 1-3 runs: run keys, per-position dash, run legend; pinned chart paths removed)
- Branch: `sgs-223-charts-take-runs`, base `main`
- Tip: `95b9efe269de2e5164bb0ac52eee1285e47d66c8` (the earlier three commits plus 95b9efe, the rework commit; own-commit check skipped, the checkout has no `origin/sgs-223-charts-take-runs`)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-223-charts-take-runs`
- Diff vs `origin/main`: 28 files, +910/-950. `C/` below is `components/apps/aoe4-build-order/`.

## Files touched

- `C/chart-rows.ts`: run model (`ChartRun`, `RunPosition`, `RUN_STROKE_DASH`, `RUN_LINE_STYLE`, `runKey`, `activeRun`), `toChartRows`, `unionKeys`, `toOffsetChartRows`, `keyColors`, `legendItems`, `runLines`, `wholeNumberAxis`, `trueCount`, `isLineHidden`.
- `C/chart-runs.ts` (new): `otherRunAgeUps`, `drawnRunPositions`.
- `C/chart-zoom.ts`: exports `inWindow`.
- `C/result-series.ts`: `visibleUpgradeDots` takes the run, `upgradeDotsInDrawOrder` (rings 3, 2, 1 then the active run's filled dots).
- `C/chart-legend.tsx`: `SeriesLegend({runs, hidden, onToggle})`, `RunLegend`.
- `C/line-chart.tsx`: draws one to three runs, run legend when two or more are drawn, other runs' age-up lines and rings, per-run population cap marks (`timeMarksToDraw`, `timeMarkDrawn`).
- `C/upgrade-tier-text.tsx`: optional `run` prop.
- `C/results.tsx`: takes `runs` and `activePosition`.
- `C/page-help.tsx`: help prose for runs, dash, rings.
- `pages/apps/aoe4-build-order.tsx`: passes the shown result as one run at position 1.
- `docs/aoe4-build-order-ui.md`: chart section rewritten for runs by position; pinned chart paths removed.
- Unit tests: `chart-rows.test.ts`, `chart-runs.test.ts` (new), `chart-legend.test.ts`, `line-chart.test.ts`, `result-series.test.ts`, `results.test.ts` (new), `page-help.test.ts`.
- Acceptance specs (pinned-chart assertions and tests deleted or de-pinned): `aoe4-build-order-pin-compare`, `aoe4-chart-layout`, `aoe4-build-order-m3-flow`, `aoe4-gathered-resources`, `aoe4-marker-labels`, `aoe4-population-cap-mark`, `aoe4-chart-views`, `aoe4-chart-zoom`, `aoe4-help-modal`, `aoe4-units-chart-upgrade-dots`.

## Tests run

- `npm test` at the tip: 98 files passed, 1 skipped; 3201 tests passed, 15 skipped, 0 failed.
- Invariants encoded: run key is the bare key at position 1 and `m<position>:<key>` otherwise, by position and never by run count; dash and line style come from position; colour comes from a key's place in the union of keys; hidden keys are bare keys and hide that key in every run; a run is drawn when a line is visible or one of its age-ups is drawn; other runs' age-ups follow the Age-up toggle unless the active run has none; names carry the run only when two or more runs are drawn; run legend lists only drawn runs; ring draw order 3, 2, 1 then the active filled dots; window edges are inclusive; a population cap mark at 0 s counts.

## Acceptance specs run

Each ran as a single file in a scratch checkout of the tip with `npx playwright test -c playwright.local.config.ts acceptance/<spec>.spec.ts --reporter=line --workers=1`. The baseline (no break) results:

- `aoe4-chart-layout`: 31 passed. `aoe4-chart-views`: 11 passed (rework: rerun in the task checkout as `npm run acceptance:setup` then `npx playwright test acceptance/aoe4-chart-views.spec.ts` with the repo's own config, 11 passed). `aoe4-gathered-resources`: 5 passed. `aoe4-units-chart-upgrade-dots`: 13 passed. `aoe4-chart-zoom`: 29 passed. `aoe4-marker-labels`: 8 passed. `aoe4-population-cap-mark`: 15 passed. `aoe4-help-modal`: 15 passed. `aoe4-build-order-m3-flow`: 3 passed. `aoe4-build-order-pin-compare`: 35 passed.
- Deviation: the sandbox blocks the Chromium download and the full Chromium build crashes in the sandbox, so the scratch used a scratch-only `playwright.local.config.ts` pointing at the installed `chromium_headless_shell-1255` executable. The file is not in the task checkout and was removed with the scratch. The repo's own `commands.acceptance` config was not run.

## Pre-existing tests edited

- Unit tests were edited for the changed signatures (`toChartRows`, `toOffsetChartRows`, `wholeNumberAxis`, `visibleUpgradeDots`, `SeriesLegend`, `LineChart` props, `Results` props) in `chart-rows.test.ts`, `chart-legend.test.ts`, `line-chart.test.ts`, `result-series.test.ts`, `page-help.test.ts`; pinned-run cases were deleted. Allowed by the ticket's scope (pinned chart paths removed, signatures change).
- Acceptance: `aoe4-build-order-pin-compare` (seven tests deleted, chart parts trimmed from four), `aoe4-chart-layout:521` (renamed "after a reorder the step band shows on expanded charts and not on a collapsed one", pin step removed), `aoe4-gathered-resources:94` (renamed "is the third chart after a run", pin part removed), `aoe4-marker-labels` (pinned age-ups test deleted), `aoe4-population-cap-mark` (pinned-line assertions and `PINNED_LINE` removed), `aoe4-chart-views` (two tests deleted, "with a pin, Villagers..." rewritten as "a hidden series stays hidden across the Rate and Villagers switch"), `aoe4-chart-zoom` (legend test deleted, markers test renamed), `aoe4-help-modal` (pinned ring and legend asserts and the `dashed` term removed), `aoe4-units-chart-upgrade-dots` (pinned tests and constants removed, remaining tests use `load()`), `aoe4-build-order-m3-flow` (unused import removed). All allowed by the ticket's Scope: the pinned run is no longer drawn on charts.
- Kept deliberately: the pin steps in `aoe4-marker-labels` (hidden kinds survive pinning), `aoe4-chart-zoom` (the window survives a pin) and `aoe4-population-cap-mark` (Key results `pop-cap` row), because the doc still states those.

## Doc claims

- `docs/aoe4-build-order-ui.md`: "A run's line for a series has the data key `runKey(position, key)`: the bare key at position 1, and `m<position>:<key>` at 2 and 3" (`chart-rows.ts:runKey`). "Position 1 draws solid, position 2 dashed `6 4` and position 3 dotted `2 3`" (`RUN_STROKE_DASH`, `RUN_LINE_STYLE`).
- "A series' colour is the palette colour at its place in the union of the runs' keys (the first run's keys in order, then each later run's new keys)" (`chart-rows.ts:keyColors` over `unionKeys`).
- "its swatch takes the line style of the lowest position that has the key" (`chart-rows.ts:legendItems`, `UnionKey.position` is the first run in list order that has the key; the page passes runs in position order).
- "A line's name is the series name alone when fewer than two runs are drawn and `<series name> (<position>. <run name>)` when two or more are" (`chart-rows.ts:runLines`, wired in `line-chart.tsx` with `drawnRuns.length`).
- "A run is drawn while one of its lines is shown or one of its age-up markers is drawn inside the window" (`chart-runs.ts:drawnRunPositions`). "A chart with one drawn run has no run legend" (`line-chart.tsx`, `drawnRuns.length >= 2`).
- "The tooltip lists every drawn run's series" (line-chart tooltip over `runLines`; not covered by a unit or acceptance test, see Unverified assumptions).
- "Each other drawn run's `age-up` markers ... follow the `Age-up` toggle ... unless the run being edited has no age-up marker, when they always show" (`chart-runs.ts:otherRunAgeUps`).
- "the population cap mark is drawn on a chart only while its time is inside that chart's window (both edges included)" (`line-chart.tsx:timeMarkDrawn` via `inWindow`); "an `at` of 0 counts as reached" (`timeMarksToDraw` tests `mark !== null`).
- Ring order: "a filled upgrade dot belongs to the build you are editing, and a dashed or dotted ring belongs to another build" (`result-series.ts:upgradeDotsInDrawOrder`).
- "The page draws only the shown result, so the pinned run is not drawn on the charts and pinning changes no chart." (`pages/apps/aoe4-build-order.tsx` passes one run at position 1; `results.tsx` takes `runs`).
- `page-help.tsx`: "a dashed line belongs to the second build and a dotted line to the third" (`RUN_STROKE_DASH`, `RUN_LINE_STYLE`); "Every other build of a set that reached the cap gets its own dashed or dotted line, with its time on hover" (`line-chart.tsx:timeMarksToDraw` title).

## Pinned outputs

None beyond values the unit tests state (dash `6 4` and `2 3`, line styles, key format).

## Mutation checks

`mutation-items.sh` line: `at 95b9efe269de2e5164bb0ac52eee1285e47d66c8 911fcbbaf06ed6cc`, re-run at the final tip with the same sha and hash. The only test file changed since the earlier table is `acceptance/aoe4-chart-views.spec.ts` (items :248 test and :257 assertion, both re-broken below); the unit test files are unchanged, so every other row stands, and the two flagged unit rows were re-broken in `mutate-sgs-223r`.

The breaks ran in the `mutate-sgs-223u` scratch (unit tests, with `expect(` turned into `expect.soft(` in the scratch copies so each failing assertion line is reported) and the `mutate-sgs-223` scratch (acceptance, with the scratch-only config). Provisioning: `checkout.sh scratch "$PROJECT_DIR" <name> sgs-223-charts-take-runs sgs-223-charts-take-runs`, `link-node-modules.sh` in each, `npm run acceptance:setup` for the acceptance scratch. 110 unit breaks and 21 acceptance breaks. Both scratches are removed; `tree-record.sh` on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, clean status listing.

Test gaps the breaks found and the fix: `chart-runs.test.ts` gained three tests (active-run age-up outside the window, exception judged at the active position, drawn position of the active run), `line-chart.test.ts` gained "lists only the drawn runs"; one assertion no break could fail (`hiddenRows[0].a` toBe 1, a first key always has offset 0) was deleted.

Breaks with no failing test, so not rows: `runLines(runs, hidden, drawnRuns.length)` to `runs.length` at `line-chart.tsx:157` (the wiring is not covered by a unit or acceptance test, the function itself is; `B22c` below pins the function), and equivalent edits (`B5b`, `B8`, `B8b`, `B27b`, `R1b`, `T3c`) that change no behaviour.

### Rejected alternatives and stated choices

| Choice | Alternative break | Failing assertion |
| --- | --- | --- |
| hidden keys are bare keys | B25 `chart-rows.ts:173` hide by `runKey(position, key)` | chart-rows.test.ts:178 |
| names by drawn count | B22c `chart-rows.ts:170` `runs.length >= 2` | chart-rows.test.ts:171, 173 |
| colours by place in union | B18 `chart-rows.ts:138` numbered from a run's own list; B26 `chart-rows.ts:171` | chart-rows.test.ts:82, 86, 161 |
| ring order 3, 2, 1 | R2 `result-series.ts:57` ascending sort; R4 `result-series.ts:58` active dots below rings | result-series.test.ts:175, 180; 175, 176, 185 |
| age-up exception when the active run has none | C2 `chart-runs.ts:24` always hide when the kind is hidden | chart-runs.test.ts:45, 50, 87 |
| mark at 0 s counts | T3 `line-chart.tsx:74` `mark.at > 0` | line-chart.test.ts:156, 161 |
| window edges inclusive | C3 `chart-runs.ts:18` exclusive; T3b `line-chart.tsx:74` exclusive | chart-runs.test.ts:33; line-chart.test.ts:156, 225 |
| position rule for keys, dash, `data-run` | B6 `chart-rows.ts:51` key by run count; B23 `chart-rows.ts:169` bare data key; T1 `line-chart.tsx:93` label run 1 | chart-rows.test.ts:47, 48; 161, 178, 183; line-chart.test.ts:165 |

### Acceptance items

| Item | Break | Failing line |
| --- | --- | --- |
| aoe4-chart-layout.spec.ts:521 | A1 `line-chart.tsx:243` step band `false &&` | aoe4-chart-layout.spec.ts:534 |
| aoe4-chart-views.spec.ts:248 | R1 `results.tsx:78` `gatherRatesSeries(gatherRatesView, run)` -> `gatherRatesSeries('rate', run)` (Gather rates ignores the toggle) | aoe4-chart-views.spec.ts:257 |
| aoe4-chart-views.spec.ts:257 | R1 (same break) | aoe4-chart-views.spec.ts:257 |
| aoe4-chart-zoom.spec.ts:389 | A3 `line-chart.tsx:194` `data-label-rows={rows + 1}` | aoe4-chart-zoom.spec.ts:413 |
| aoe4-gathered-resources.spec.ts:94 | A4b `results.tsx:82` y label `Resource` | aoe4-gathered-resources.spec.ts:102 |
| aoe4-units-chart-upgrade-dots.spec.ts:232 | A5 `result-series.ts:43` dot `value: 0` | aoe4-units-chart-upgrade-dots.spec.ts:245 |
| ...upgrade-dots.spec.ts:255 | D257 `result-series.ts:40` return no dots | ...upgrade-dots.spec.ts:257 |
| ...upgrade-dots.spec.ts:257 | D257 (same) | ...upgrade-dots.spec.ts:257 |
| ...upgrade-dots.spec.ts:263 | D263 `result-series.ts:42` hidden line's dots kept under another series key | ...upgrade-dots.spec.ts:263 |
| ...upgrade-dots.spec.ts:267 | D267 `result-series.ts:42` once hidden, LINE dots stay gone (module flag) | ...upgrade-dots.spec.ts:267 |
| ...upgrade-dots.spec.ts:273 | D273 `line-chart.tsx:151` drop unit-tier markers | ...upgrade-dots.spec.ts:273 |
| ...upgrade-dots.spec.ts:277 | D277 `line-chart.tsx:159` no dots when unit-tier kind hidden | ...upgrade-dots.spec.ts:277 |
| ...upgrade-dots.spec.ts:282 | D282 `result-series.ts:40` return no dots | ...upgrade-dots.spec.ts:282 |
| ...upgrade-dots.spec.ts:291 | D291 `results.tsx:129` dots stay off after the Buildings view (module flag) | ...upgrade-dots.spec.ts:291 |
| ...upgrade-dots.spec.ts:294 | D294 `result-series.ts:40` return no dots (the window filter in `visibleUpgradeDots` is redundant in the browser because recharts does not draw a ReferenceDot outside the domain; the unit test `result-series.test.ts` covers it) | ...upgrade-dots.spec.ts:311 |
| ...upgrade-dots.spec.ts:447 | D447 `result-series.ts:42` as D263 | ...upgrade-dots.spec.ts:447 |

A3 note: a break of the window filter on markers at `line-chart.tsx:151` (`drawn` returning the list) does not fail `aoe4-chart-zoom.spec.ts:389` because recharts does not draw out-of-domain ReferenceLines; the unit test for `timeMarkDrawn` covers that filter, and the acceptance item is failed on its label-rows check instead.

### Unit items (item, break, failing assertion)

| Item | Break | Rejected alternative | Failing assertion |
| --- | --- | --- | --- |
| C/chart-legend.test.ts:19 | L1 `chart-legend.tsx:50` `{`${run.position}. ${run.name}`}` -> `{run.name}` |  | chart-legend.test.ts:20 |
| C/chart-legend.test.ts:20 | L1 `chart-legend.tsx:50` `{`${run.position}. ${run.name}`}` -> `{run.name}` |  | chart-legend.test.ts:20 |
| C/chart-legend.test.ts:27 | L4 `chart-legend.tsx:48` `data-run={run.position} data-line-style` -> `data-run={1} data-line-style` |  | chart-legend.test.ts:28 |
| C/chart-legend.test.ts:28 | L4 `chart-legend.tsx:48` `data-run={run.position} data-line-style` -> `data-run={1} data-line-style` |  | chart-legend.test.ts:28 |
| C/chart-legend.test.ts:99 | L10 `chart-legend.tsx:21` `{legendItems(runs).map((item) => (` -> `{legendItems(runs.slice(0, 1)).map((item) => (` |  | chart-legend.test.ts:105 |
| C/chart-legend.test.ts:112 | L5 `chart-legend.tsx:34` `borderTop: `2px ${item.lineStyle} ${item.color}`` -> `borderTop: `2px solid ${item.color}`` |  | chart-legend.test.ts:114 |
| C/chart-legend.test.ts:113 | L5 `chart-legend.tsx:34` `borderTop: `2px ${item.lineStyle} ${item.color}`` -> `borderTop: `2px solid ${item.color}`` |  | chart-legend.test.ts:113 |
| C/chart-legend.test.ts:114 | L5 `chart-legend.tsx:34` `borderTop: `2px ${item.lineStyle} ${item.color}`` -> `borderTop: `2px solid ${item.color}`` |  | chart-legend.test.ts:114 |
| C/chart-legend.test.ts:117 | L10 `chart-legend.tsx:21` `{legendItems(runs).map((item) => (` -> `{legendItems(runs.slice(0, 1)).map((item) => (` |  | chart-legend.test.ts:118 |
| C/chart-legend.test.ts:118 | L10 `chart-legend.tsx:21` `{legendItems(runs).map((item) => (` -> `{legendItems(runs.slice(0, 1)).map((item) => (` |  | chart-legend.test.ts:118 |
| C/chart-rows.test.ts:14 | N1 `chart-rows.ts:23` `position === 1 ? key : `m${position}:${key}`` -> `position === 1 ? key : `p${position}:${key}`` |  | chart-rows.test.ts:14 |
| C/chart-rows.test.ts:15 | B3b `chart-rows.ts:19` `{ 1: undefined, 2: '6 4', 3: '2 3' }` -> `{ 1: undefined, 2: '6 4', 3: '6 4' }` |  | chart-rows.test.ts:15 |
| C/chart-rows.test.ts:16 | B4 `chart-rows.ts:21` `{ 1: 'solid', 2: 'dashed', 3: 'dotted' }` -> `{ 1: 'solid', 2: 'dashed', 3: 'dashed' }` |  | chart-rows.test.ts:16 |
| C/chart-rows.test.ts:22 | N2 `chart-rows.ts:25` `runs.find((run) => run.position === activePosition) ?? ` -> `runs[0]` |  | chart-rows.test.ts:23 |
| C/chart-rows.test.ts:23 | N2 `chart-rows.ts:25` `runs.find((run) => run.position === activePosition) ?? ` -> `runs[0]` |  | chart-rows.test.ts:23 |
| C/chart-rows.test.ts:25 | B5 `chart-rows.ts:25` `run.position === activePosition) ?? runs[0]` -> `run.position === activePosition) ?? runs[runs.length - ` |  | chart-rows.test.ts:26 |
| C/chart-rows.test.ts:26 | B5 `chart-rows.ts:25` `run.position === activePosition) ?? runs[0]` -> `run.position === activePosition) ?? runs[runs.length - ` |  | chart-rows.test.ts:26 |
| C/chart-rows.test.ts:32 | N5 `chart-rows.ts:54` `return [...rows.values()]` -> `return rows.size ? [...rows.values()] : [{ t: 0 }]` |  | chart-rows.test.ts:42 |
| C/chart-rows.test.ts:38 | N4 `chart-rows.ts:46` `rows.set(t, { t })` -> `rows.set(t, { t, x: 0 })` |  | chart-rows.test.ts:38 |
| C/chart-rows.test.ts:42 | N5 `chart-rows.ts:54` `return [...rows.values()]` -> `return rows.size ? [...rows.values()] : [{ t: 0 }]` |  | chart-rows.test.ts:42 |
| C/chart-rows.test.ts:45 | B6b `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[runKey(runs.length === 1 ? 1 : run.position, s.key)` |  | chart-rows.test.ts:48 |
| C/chart-rows.test.ts:47 | B6b `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[runKey(runs.length === 1 ? 1 : run.position, s.key)` |  | chart-rows.test.ts:47 |
| C/chart-rows.test.ts:48 | B6b `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[runKey(runs.length === 1 ? 1 : run.position, s.key)` |  | chart-rows.test.ts:48 |
| C/chart-rows.test.ts:51 | N6 `chart-rows.ts:54` `return [...rows.values()]` -> `for (const row of rows.values()) for (const run of runs` |  | chart-rows.test.ts:64 |
| C/chart-rows.test.ts:64 | N6 `chart-rows.ts:54` `return [...rows.values()]` -> `for (const row of rows.values()) for (const run of runs` |  | chart-rows.test.ts:64 |
| C/chart-rows.test.ts:67 | B7 `chart-rows.ts:45` `flatMap((run) => run.times).sort((a, b) => a - b)` -> `flatMap((run) => run.times)` |  | chart-rows.test.ts:69 |
| C/chart-rows.test.ts:69 | B7 `chart-rows.ts:45` `flatMap((run) => run.times).sort((a, b) => a - b)` -> `flatMap((run) => run.times)` |  | chart-rows.test.ts:69 |
| C/chart-rows.test.ts:72 | N4 `chart-rows.ts:46` `rows.set(t, { t })` -> `rows.set(t, { t, x: 0 })` |  | chart-rows.test.ts:74 |
| C/chart-rows.test.ts:74 | N4 `chart-rows.ts:46` `rows.set(t, { t })` -> `rows.set(t, { t, x: 0 })` |  | chart-rows.test.ts:74 |
| C/chart-rows.test.ts:81 | B18 `chart-rows.ts:138` `new Map(unionKeys(runs).map((u, i) => [u.key, seriesCol` -> `new Map(runs.flatMap((r) => r.series.map((s, i) => [s.k` | colours numbered from a run's own list | chart-rows.test.ts:82 |
| C/chart-rows.test.ts:82 | B18 `chart-rows.ts:138` `new Map(unionKeys(runs).map((u, i) => [u.key, seriesCol` -> `new Map(runs.flatMap((r) => r.series.map((s, i) => [s.k` | colours numbered from a run's own list | chart-rows.test.ts:82 |
| C/chart-rows.test.ts:85 | B18 `chart-rows.ts:138` `new Map(unionKeys(runs).map((u, i) => [u.key, seriesCol` -> `new Map(runs.flatMap((r) => r.series.map((s, i) => [s.k` | colours numbered from a run's own list | chart-rows.test.ts:86 |
| C/chart-rows.test.ts:86 | B18 `chart-rows.ts:138` `new Map(unionKeys(runs).map((u, i) => [u.key, seriesCol` -> `new Map(runs.flatMap((r) => r.series.map((s, i) => [s.k` | colours numbered from a run's own list | chart-rows.test.ts:86 |
| C/chart-rows.test.ts:89 | B28 `chart-rows.ts:138` `[u.key, seriesColor(i)]` -> `[u.key, seriesColor(0)]` |  | chart-rows.test.ts:90 |
| C/chart-rows.test.ts:90 | B28 `chart-rows.ts:138` `[u.key, seriesColor(i)]` -> `[u.key, seriesColor(0)]` |  | chart-rows.test.ts:90 |
| C/chart-rows.test.ts:132 | B21 `chart-rows.ts:149` `name: u.name, color` -> `name: 'x', color` |  | chart-rows.test.ts:133 |
| C/chart-rows.test.ts:133 | B21 `chart-rows.ts:149` `name: u.name, color` -> `name: 'x', color` |  | chart-rows.test.ts:133 |
| C/chart-rows.test.ts:142 | B19 `chart-rows.ts:149` `color: seriesColor(i), lineStyle` -> `color: seriesColor(0), lineStyle` |  | chart-rows.test.ts:143 |
| C/chart-rows.test.ts:143 | B19 `chart-rows.ts:149` `color: seriesColor(i), lineStyle` -> `color: seriesColor(0), lineStyle` |  | chart-rows.test.ts:143 |
| C/chart-rows.test.ts:146 | B20 `chart-rows.ts:149` `lineStyle: RUN_LINE_STYLE[u.position]` -> `lineStyle: RUN_LINE_STYLE[1]` |  | chart-rows.test.ts:148 |
| C/chart-rows.test.ts:147 | B4c `chart-rows.ts:21` `{ 1: 'solid', 2: 'dashed', 3: 'dotted' }` -> `{ 1: 'dashed', 2: 'dashed', 3: 'dotted' }` |  | chart-rows.test.ts:147 |
| C/chart-rows.test.ts:148 | B20 `chart-rows.ts:149` `lineStyle: RUN_LINE_STYLE[u.position]` -> `lineStyle: RUN_LINE_STYLE[1]` |  | chart-rows.test.ts:148 |
| C/chart-rows.test.ts:160 | B26 `chart-rows.ts:171` `color: colors.get(s.key)!,` -> `color: seriesColor(run.series.indexOf(s)),` | colours numbered from a run's own list | chart-rows.test.ts:161 |
| C/chart-rows.test.ts:161 | B26 `chart-rows.ts:171` `color: colors.get(s.key)!,` -> `color: seriesColor(run.series.indexOf(s)),` | colours numbered from a run's own list | chart-rows.test.ts:161 |
| C/chart-rows.test.ts:170 | B22b `chart-rows.ts:170` `drawnRunCount >= 2 ?` -> `drawnRunCount > 2 ?` |  | chart-rows.test.ts:172 |
| C/chart-rows.test.ts:171 | B22c `chart-rows.ts:170` `drawnRunCount >= 2 ?` -> `runs.length >= 2 ?` | names chosen by run count, not drawn count | chart-rows.test.ts:171 |
| C/chart-rows.test.ts:172 | B22b `chart-rows.ts:170` `drawnRunCount >= 2 ?` -> `drawnRunCount > 2 ?` |  | chart-rows.test.ts:172 |
| C/chart-rows.test.ts:173 | B22c `chart-rows.ts:170` `drawnRunCount >= 2 ?` -> `runs.length >= 2 ?` | names chosen by run count, not drawn count | chart-rows.test.ts:173 |
| C/chart-rows.test.ts:176 | B25 `chart-rows.ts:173` `hidden: isLineHidden(hidden, s.key),` -> `hidden: isLineHidden(hidden, runKey(run.position, s.key` | hide by runKey (position-prefixed hidden key) | chart-rows.test.ts:178 |
| C/chart-rows.test.ts:178 | B25 `chart-rows.ts:173` `hidden: isLineHidden(hidden, s.key),` -> `hidden: isLineHidden(hidden, runKey(run.position, s.key` | hide by runKey (position-prefixed hidden key) | chart-rows.test.ts:178 |
| C/chart-rows.test.ts:181 | B22 `chart-rows.ts:170` `drawnRunCount >= 2 ?` -> `drawnRunCount >= 1 ?` |  | chart-rows.test.ts:183 |
| C/chart-rows.test.ts:183 | B22 `chart-rows.ts:170` `drawnRunCount >= 2 ?` -> `drawnRunCount >= 1 ?` |  | chart-rows.test.ts:183 |
| C/chart-rows.test.ts:188 | N7 `chart-rows.ts:179` `return hidden.has(seriesKey)` -> `return !hidden.has(seriesKey)` |  | chart-rows.test.ts:190 |
| C/chart-rows.test.ts:194 | B27 `chart-rows.ts:179` `return hidden.has(seriesKey)` -> `return hidden.has(seriesKey.replace(RUN_KEY_PREFIX, '')` |  | chart-rows.test.ts:196 |
| C/chart-rows.test.ts:195 | B27 `chart-rows.ts:179` `return hidden.has(seriesKey)` -> `return hidden.has(seriesKey.replace(RUN_KEY_PREFIX, '')` |  | chart-rows.test.ts:195 |
| C/chart-rows.test.ts:196 | B27 `chart-rows.ts:179` `return hidden.has(seriesKey)` -> `return hidden.has(seriesKey.replace(RUN_KEY_PREFIX, '')` |  | chart-rows.test.ts:196 |
| C/chart-rows.test.ts:262 | B14 `chart-rows.ts:82` `lineOffsets(unionKeys(runs).map` -> `lineOffsets(unionKeys(runs.slice(0, 1)).map` |  | chart-rows.test.ts:272 |
| C/chart-rows.test.ts:269 | B13 `chart-rows.ts:87` `offsets[seriesKeyOf(key)]` -> `offsets[key]` |  | chart-rows.test.ts:269 |
| C/chart-rows.test.ts:270 | B6 `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[s.key] = s.values[i]` | key by run count, not position | chart-rows.test.ts:270 |
| C/chart-rows.test.ts:272 | B14 `chart-rows.ts:82` `lineOffsets(unionKeys(runs).map` -> `lineOffsets(unionKeys(runs.slice(0, 1)).map` |  | chart-rows.test.ts:272 |
| C/chart-rows.test.ts:274 | B6 `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[s.key] = s.values[i]` | key by run count, not position | chart-rows.test.ts:274 |
| C/chart-rows.test.ts:275 | B6 `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[s.key] = s.values[i]` | key by run count, not position | chart-rows.test.ts:275 |
| C/chart-rows.test.ts:277 | B14 `chart-rows.ts:82` `lineOffsets(unionKeys(runs).map` -> `lineOffsets(unionKeys(runs.slice(0, 1)).map` |  | chart-rows.test.ts:277 |
| C/chart-rows.test.ts:280 | B12 `chart-rows.ts:82` `.map((u) => u.key).filter((key) => !hidden.has(key)))` -> `.map((u) => u.key))` (hidden keys keep a slot) |  | chart-rows.test.ts:285 |
| C/chart-rows.test.ts:283 | B6 `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[s.key] = s.values[i]` | key by run count, not position | chart-rows.test.ts:283 |
| C/chart-rows.test.ts:285 | B12 `chart-rows.ts:82` `.map((u) => u.key).filter((key) => !hidden.has(key)))` -> `.map((u) => u.key))` |  | chart-rows.test.ts:285 |
| C/chart-rows.test.ts:289 | B14b `chart-rows.ts:82` `lineOffsets(unionKeys(runs).map((u) => u.key).filter((k` -> `lineOffsets(runs.flatMap((r) => r.series.map((s) => s.k` |  | chart-rows.test.ts:295 |
| C/chart-rows.test.ts:290 | N9 `chart-rows.ts:88` `lifted[key] = offset === undefined \|\| typeof value !== ` -> `lifted[key] = offset === undefined ? value : value + of` |  | chart-rows.test.ts:296 |
| C/chart-rows.test.ts:295 | B14b `chart-rows.ts:82` `lineOffsets(unionKeys(runs).map((u) => u.key).filter((k` -> `lineOffsets(runs.flatMap((r) => r.series.map((s) => s.k` |  | chart-rows.test.ts:295 |
| C/chart-rows.test.ts:314 | B15 `chart-rows.ts:109` `!hidden.has(seriesKeyOf(key))),` -> `!hidden.has(key)),` |  | chart-rows.test.ts:317 |
| C/chart-rows.test.ts:316 | B16 `chart-rows.ts:109` `Number.isFinite(value) && !hidden.has(seriesKeyOf(key))` -> `Number.isFinite(value) && !RUN_KEY_PREFIX.test(key) && ` |  | chart-rows.test.ts:316 |
| C/chart-rows.test.ts:320 | B16 `chart-rows.ts:109` `Number.isFinite(value) && !hidden.has(seriesKeyOf(key))` -> `Number.isFinite(value) && !RUN_KEY_PREFIX.test(key) && ` |  | chart-rows.test.ts:321 |
| C/chart-rows.test.ts:321 | B16 `chart-rows.ts:109` `Number.isFinite(value) && !hidden.has(seriesKeyOf(key))` -> `Number.isFinite(value) && !RUN_KEY_PREFIX.test(key) && ` |  | chart-rows.test.ts:321 |
| C/chart-rows.test.ts:333 | B13 `chart-rows.ts:87` `offsets[seriesKeyOf(key)]` -> `offsets[key]` |  | chart-rows.test.ts:335 |
| C/chart-rows.test.ts:335 | B13 `chart-rows.ts:87` `offsets[seriesKeyOf(key)]` -> `offsets[key]` |  | chart-rows.test.ts:335 |
| C/chart-rows.test.ts:336 | B17 `chart-rows.ts:96` `Math.round(row[key])` -> `Math.ceil(row[key])` |  | chart-rows.test.ts:336 |
| C/chart-runs.test.ts:18 | C5 `chart-runs.ts:27` `drawnIn(ageUpMarkers(run.markers), shown).map((marker) ` -> `drawnIn(run.markers, shown).map((marker) => ({ position` |  | chart-runs.test.ts:20 |
| C/chart-runs.test.ts:20 | C5 `chart-runs.ts:27` `drawnIn(ageUpMarkers(run.markers), shown).map((marker) ` -> `drawnIn(run.markers, shown).map((marker) => ({ position` |  | chart-runs.test.ts:20 |
| C/chart-runs.test.ts:26 | C1 `chart-runs.ts:26` `.filter((run) => run.position !== activePosition)` -> `.filter((run) => run.position !== 1)` |  | chart-runs.test.ts:28 |
| C/chart-runs.test.ts:28 | C1 `chart-runs.ts:26` `.filter((run) => run.position !== activePosition)` -> `.filter((run) => run.position !== 1)` |  | chart-runs.test.ts:28 |
| C/chart-runs.test.ts:31 | C3 `chart-runs.ts:18` `markers.filter((m) => inWindow(m.at, shown))` -> `markers.filter((m) => m.at > shown.from && m.at < shown` | window edge exclusive | chart-runs.test.ts:33 |
| C/chart-runs.test.ts:33 | C3 `chart-runs.ts:18` `markers.filter((m) => inWindow(m.at, shown))` -> `markers.filter((m) => m.at > shown.from && m.at < shown` | window edge exclusive | chart-runs.test.ts:33 |
| C/chart-runs.test.ts:34 | N11 `chart-runs.ts:18` `(shown ? markers.filter((m) => inWindow(m.at, shown)) :` -> `(shown ? markers.filter((m) => inWindow(m.at, shown)) :` |  | chart-runs.test.ts:34 |
| C/chart-runs.test.ts:37 | N13 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers` -> `if (hiddenKinds.size > 0 && ageUpMarkers` |  | chart-runs.test.ts:40 |
| C/chart-runs.test.ts:39 | N12 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers(active?.m` -> `if (false) return []` |  | chart-runs.test.ts:39 |
| C/chart-runs.test.ts:40 | N13 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers` -> `if (hiddenKinds.size > 0 && ageUpMarkers` |  | chart-runs.test.ts:40 |
| C/chart-runs.test.ts:43 | C2 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers(active?.m` -> `if (hiddenKinds.has('age-up')) return []` | drop the age-up exception | chart-runs.test.ts:45 |
| C/chart-runs.test.ts:45 | C2 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers(active?.m` -> `if (hiddenKinds.has('age-up')) return []` | drop the age-up exception | chart-runs.test.ts:45 |
| C/chart-runs.test.ts:48 | C11 `chart-runs.ts:23` `const active = runs.find((run) => run.position === acti` -> `const active = runs[0]` |  | chart-runs.test.ts:50 |
| C/chart-runs.test.ts:50 | C11 `chart-runs.ts:23` `const active = runs.find((run) => run.position === acti` -> `const active = runs[0]` |  | chart-runs.test.ts:50 |
| C/chart-runs.test.ts:53 | N14 `chart-runs.ts:24` `ageUpMarkers(active?.markers ?? []).length > 0) return ` -> `drawnIn(ageUpMarkers(active?.markers ?? []), shown).len` |  | chart-runs.test.ts:55 |
| C/chart-runs.test.ts:55 | N14 `chart-runs.ts:24` `ageUpMarkers(active?.markers ?? []).length > 0) return ` -> `drawnIn(ageUpMarkers(active?.markers ?? []), shown).len` |  | chart-runs.test.ts:55 |
| C/chart-runs.test.ts:63 | N15 `chart-runs.ts:42` `.map((run) => run.position)` -> `.map((run) => run.position)` |  | chart-runs.test.ts:64 |
| C/chart-runs.test.ts:64 | N15 `chart-runs.ts:42` `.map((run) => run.position)` -> `.map((run) => run.position)` |  | chart-runs.test.ts:64 |
| C/chart-runs.test.ts:65 | N15 `chart-runs.ts:42` `.map((run) => run.position)` -> `.map((run) => run.position)` |  | chart-runs.test.ts:65 |
| C/chart-runs.test.ts:68 | C8 `chart-runs.ts:41` `run.series.some((s) => !isLineHidden(hidden, s.key))` -> `run.series.length > 0` |  | chart-runs.test.ts:69 |
| C/chart-runs.test.ts:69 | C8 `chart-runs.ts:41` `run.series.some((s) => !isLineHidden(hidden, s.key))` -> `run.series.length > 0` |  | chart-runs.test.ts:69 |
| C/chart-runs.test.ts:72 | C6 `chart-runs.ts:41` `\|\| others.has(run.position) \|\|` -> `\|\|` |  | chart-runs.test.ts:73 |
| C/chart-runs.test.ts:73 | C6 `chart-runs.ts:41` `\|\| others.has(run.position) \|\|` -> `\|\|` |  | chart-runs.test.ts:73 |
| C/chart-runs.test.ts:76 | C4 `chart-runs.ts:18` `(shown ? markers.filter((m) => inWindow(m.at, shown)) :` -> `[...markers]` |  | chart-runs.test.ts:77 |
| C/chart-runs.test.ts:77 | C4 `chart-runs.ts:18` `(shown ? markers.filter((m) => inWindow(m.at, shown)) :` -> `[...markers]` |  | chart-runs.test.ts:77 |
| C/chart-runs.test.ts:80 | N12 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers(active?.m` -> `if (false) return []` |  | chart-runs.test.ts:82 |
| C/chart-runs.test.ts:82 | N12 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers(active?.m` -> `if (false) return []` |  | chart-runs.test.ts:82 |
| C/chart-runs.test.ts:85 | C2 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers(active?.m` -> `if (hiddenKinds.has('age-up')) return []` | drop the age-up exception | chart-runs.test.ts:87 |
| C/chart-runs.test.ts:87 | C2 `chart-runs.ts:24` `if (hiddenKinds.has('age-up') && ageUpMarkers(active?.m` -> `if (hiddenKinds.has('age-up')) return []` | drop the age-up exception | chart-runs.test.ts:87 |
| C/chart-runs.test.ts:90 | C12 `chart-runs.ts:39` `runs.some((run) => run.position === activePosition && d` -> `runs.some((run) => run.position === 1 && drawnIn` |  | chart-runs.test.ts:92 |
| C/chart-runs.test.ts:92 | C12 `chart-runs.ts:39` `runs.some((run) => run.position === activePosition && d` -> `runs.some((run) => run.position === 1 && drawnIn` |  | chart-runs.test.ts:92 |
| C/chart-runs.test.ts:95 | C9 `chart-runs.ts:39` `drawnIn(ageUpMarkers(run.markers), shown).length > 0)` -> `ageUpMarkers(run.markers).length > 0)` |  | chart-runs.test.ts:96 |
| C/chart-runs.test.ts:96 | C9 `chart-runs.ts:39` `drawnIn(ageUpMarkers(run.markers), shown).length > 0)` -> `ageUpMarkers(run.markers).length > 0)` |  | chart-runs.test.ts:96 |
| C/chart-runs.test.ts:99 | C7 `chart-runs.ts:39` `const activeAgeUp = !hiddenKinds.has('age-up') && runs` -> `const activeAgeUp = runs` |  | chart-runs.test.ts:102 |
| C/chart-runs.test.ts:101 | C10 `chart-runs.ts:41` `(run.position === activePosition && activeAgeUp)` -> `activeAgeUp` |  | chart-runs.test.ts:101 |
| C/chart-runs.test.ts:102 | C7 `chart-runs.ts:39` `const activeAgeUp = !hiddenKinds.has('age-up') && runs` -> `const activeAgeUp = runs` |  | chart-runs.test.ts:102 |
| C/line-chart.test.ts:103 | T6 `line-chart.tsx:400` `<SeriesLegend runs={runs} hidden={hidden} onToggle={(ke` -> `{drawnRuns.length >= 2 && <RunLegend runs={runs.filter(` |  | line-chart.test.ts:107 |
| C/line-chart.test.ts:105 | L8 `chart-legend.tsx:46` `data-testid="chart-run-legend">` -> `data-testid="chart-pinned-legend">` |  | line-chart.test.ts:105 |
| C/line-chart.test.ts:106 | L2 `chart-legend.tsx:48` `data-line-style={RUN_LINE_STYLE[run.position]}>` -> `data-line-style="solid">` |  | line-chart.test.ts:106 |
| C/line-chart.test.ts:107 | T6 `line-chart.tsx:400` `<SeriesLegend runs={runs} hidden={hidden} onToggle={(ke` -> `{drawnRuns.length >= 2 && <RunLegend runs={runs.filter(` |  | line-chart.test.ts:107 |
| C/line-chart.test.ts:108 | L7 `chart-legend.tsx:47` `{runs.map((run) => (` -> `{runs.slice(0, 2).map((run) => (` |  | line-chart.test.ts:108 |
| C/line-chart.test.ts:111 | L2 `chart-legend.tsx:48` `data-line-style={RUN_LINE_STYLE[run.position]}>` -> `data-line-style="solid">` |  | line-chart.test.ts:112 |
| C/line-chart.test.ts:112 | L2 `chart-legend.tsx:48` `data-line-style={RUN_LINE_STYLE[run.position]}>` -> `data-line-style="solid">` |  | line-chart.test.ts:112 |
| C/line-chart.test.ts:115 | N16 `line-chart.tsx:205` `{collapsed ? null : (` -> `{false ? null : (` |  | line-chart.test.ts:118 |
| C/line-chart.test.ts:116 | T4 `line-chart.tsx:401` `{drawnRuns.length >= 2 && <RunLegend` -> `{drawnRuns.length >= 1 && <RunLegend` |  | line-chart.test.ts:116 |
| C/line-chart.test.ts:117 | T4 `line-chart.tsx:401` `{drawnRuns.length >= 2 && <RunLegend` -> `{drawnRuns.length >= 1 && <RunLegend` |  | line-chart.test.ts:117 |
| C/line-chart.test.ts:118 | N16 `line-chart.tsx:205` `{collapsed ? null : (` -> `{false ? null : (` |  | line-chart.test.ts:118 |
| C/line-chart.test.ts:121 | L8 `chart-legend.tsx:46` `data-testid="chart-run-legend">` -> `data-testid="chart-pinned-legend">` |  | line-chart.test.ts:122 |
| C/line-chart.test.ts:122 | L8 `chart-legend.tsx:46` `data-testid="chart-run-legend">` -> `data-testid="chart-pinned-legend">` |  | line-chart.test.ts:122 |
| C/line-chart.test.ts:125 | N17 `chart-legend.tsx:21` `{legendItems(runs).map((item) => (` -> `{runs.flatMap((r) => legendItems([r])).map((item) => (` |  | line-chart.test.ts:126 |
| C/line-chart.test.ts:126 | N17 `chart-legend.tsx:21` `{legendItems(runs).map((item) => (` -> `{runs.flatMap((r) => legendItems([r])).map((item) => (` |  | line-chart.test.ts:126 |
| C/line-chart.test.ts:129 | T4c `line-chart.tsx:401` `{drawnRuns.length >= 2 && <RunLegend` -> `{runs.length >= 2 && <RunLegend` |  | line-chart.test.ts:133 |
| C/line-chart.test.ts:131 | C6 `chart-runs.ts:41` `\|\| others.has(run.position) \|\|` -> `\|\|` |  | line-chart.test.ts:131 |
| C/line-chart.test.ts:132 | T4c `line-chart.tsx:401` `{drawnRuns.length >= 2 && <RunLegend` -> `{runs.length >= 2 && <RunLegend` |  | line-chart.test.ts:132 |
| C/line-chart.test.ts:133 | T4c `line-chart.tsx:401` `{drawnRuns.length >= 2 && <RunLegend` -> `{runs.length >= 2 && <RunLegend` |  | line-chart.test.ts:133 |
| C/line-chart.test.ts:136 | T5 `line-chart.tsx:401` `runs={runs.filter((run) => drawnRuns.includes(run.position))}` -> `runs={runs}` |  | line-chart.test.ts:137 |
| C/line-chart.test.ts:137 | T5 `line-chart.tsx:401` `runs={runs.filter((run) => drawnRuns.includes(run.posit` -> `runs={runs}` |  | line-chart.test.ts:137 |
| C/line-chart.test.ts:141 | L9 `chart-legend.tsx:18` `<div className={cn(styles.legend, 'small mb-2')} data-t` -> `<div className={cn(styles.legend, 'small mb-2')} data-t` |  | line-chart.test.ts:141 |
| C/line-chart.test.ts:154 | T3 `line-chart.tsx:74` `mark !== null && (!zoomed \|\| inWindow(mark.at, shown))` -> `mark !== null && mark.at > 0 && (!zoomed \|\| inWindow(ma` | pop-cap mark at 0 dropped | line-chart.test.ts:156 |
| C/line-chart.test.ts:156 | T3 `line-chart.tsx:74` `mark !== null && (!zoomed \|\| inWindow(mark.at, shown))` -> `mark !== null && mark.at > 0 && (!zoomed \|\| inWindow(ma` | pop-cap mark at 0 dropped | line-chart.test.ts:156 |
| C/line-chart.test.ts:159 | T3 `line-chart.tsx:74` `mark !== null && (!zoomed \|\| inWindow(mark.at, shown))` -> `mark !== null && mark.at > 0 && (!zoomed \|\| inWindow(ma` | pop-cap mark at 0 dropped | line-chart.test.ts:161 |
| C/line-chart.test.ts:160 | T3d `line-chart.tsx:74` `mark !== null && (!zoomed \|\| inWindow(mark.at, shown))` -> `mark !== null` |  | line-chart.test.ts:160 |
| C/line-chart.test.ts:161 | T3 `line-chart.tsx:74` `mark !== null && (!zoomed \|\| inWindow(mark.at, shown))` -> `mark !== null && mark.at > 0 && (!zoomed \|\| inWindow(ma` | pop-cap mark at 0 dropped | line-chart.test.ts:161 |
| C/line-chart.test.ts:164 | T1 `line-chart.tsx:93` `labelled: run.position === activePosition,` -> `labelled: run.position === 1,` | data-run by run count, not position | line-chart.test.ts:165 |
| C/line-chart.test.ts:165 | T1 `line-chart.tsx:93` `labelled: run.position === activePosition,` -> `labelled: run.position === 1,` | data-run by run count, not position | line-chart.test.ts:165 |
| C/line-chart.test.ts:168 | T2 `line-chart.tsx:93` `(${run.position}. ${run.name})` }]` -> `(${run.position})` }]` |  | line-chart.test.ts:173 |
| C/line-chart.test.ts:170 | T9 `line-chart.tsx:93` `timeMarkLabel(run.timeMark)` -> `timeMarkLabel(run.timeMark).toUpperCase()` |  | line-chart.test.ts:170 |
| C/line-chart.test.ts:171 | T2c `line-chart.tsx:93` `title: `${timeMarkLabel(run.timeMark)} (` -> `title: `${run.timeMark.label} (` |  | line-chart.test.ts:171 |
| C/line-chart.test.ts:172 | T2b `line-chart.tsx:93` `(${run.position}. ${run.name})` }]` -> `(${run.name})` }]` |  | line-chart.test.ts:172 |
| C/line-chart.test.ts:173 | T2 `line-chart.tsx:93` `(${run.position}. ${run.name})` }]` -> `(${run.position})` }]` |  | line-chart.test.ts:173 |
| C/page-help.test.ts:54 | P1 `page-help.tsx:98` `belongs to the second build and a dotted line to the th` -> `belongs to the second build and a dashed line to the th` |  | page-help.test.ts:54 |
| C/page-help.test.ts:55 | P2 `page-help.tsx:102` `a dashed or dotted ring belongs to another build of a s` -> `a solid ring belongs to another build of a set` |  | page-help.test.ts:55 |
| C/page-help.test.ts:56 | P3 `page-help.tsx:107` `gets its own dashed or dotted line, with its time` -> `gets its own solid line, with its time` |  | page-help.test.ts:56 |
| C/page-help.test.ts:57 | P4 `page-help.tsx:107` `Every other build of a set` -> `Every other pinned build of a set` |  | page-help.test.ts:57 |
| C/result-series.test.ts:55 | N4 `chart-rows.ts:46` `rows.set(t, { t })` -> `rows.set(t, { t, x: 0 })` |  | result-series.test.ts:55 |
| C/result-series.test.ts:156 | R1 `result-series.ts:43` `valueAt(run.times, line.values, dot.at)` -> `valueAt(run.times, line.values, shown.to)` |  | result-series.test.ts:158 |
| C/result-series.test.ts:158 | R1 `result-series.ts:43` `valueAt(run.times, line.values, dot.at)` -> `valueAt(run.times, line.values, shown.to)` |  | result-series.test.ts:158 |
| C/result-series.test.ts:159 | R1 `result-series.ts:43` `valueAt(run.times, line.values, dot.at)` -> `valueAt(run.times, line.values, shown.to)` |  | result-series.test.ts:159 |
| C/result-series.test.ts:174 | R2 `result-series.ts:57` `.sort((a, b) => b.position - a.position)` -> `.sort((a, b) => a.position - b.position)` | ring order: lower position first | result-series.test.ts:175 |
| C/result-series.test.ts:175 | R2 `result-series.ts:57` `.sort((a, b) => b.position - a.position)` -> `.sort((a, b) => a.position - b.position)` | ring order: lower position first | result-series.test.ts:175 |
| C/result-series.test.ts:176 | R5 `result-series.ts:57` `const rings = runs.filter((run) => run.position !== act` -> `const rings = runs.filter((run) => run.position !== 1)` |  | result-series.test.ts:176 |
| C/result-series.test.ts:179 | R2 `result-series.ts:57` `.sort((a, b) => b.position - a.position)` -> `.sort((a, b) => a.position - b.position)` | ring order: lower position first | result-series.test.ts:180 |
| C/result-series.test.ts:180 | R2 `result-series.ts:57` `.sort((a, b) => b.position - a.position)` -> `.sort((a, b) => a.position - b.position)` | ring order: lower position first | result-series.test.ts:180 |
| C/result-series.test.ts:183 | R7 `result-series.ts:56` `const drawn = (run: { position: RunPosition; dots: read` -> `const drawn = (run: { position: RunPosition; dots: read` |  | result-series.test.ts:185 |
| C/result-series.test.ts:185 | R7 `result-series.ts:56` `const drawn = (run: { position: RunPosition; dots: read` -> `const drawn = (run: { position: RunPosition; dots: read` |  | result-series.test.ts:185 |
| C/result-series.test.ts:335 | B6 `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[s.key] = s.values[i]` | key by run count, not position | result-series.test.ts:342 |
| C/result-series.test.ts:342 | B6 `chart-rows.ts:51` `row[runKey(run.position, s.key)] = s.values[i]` -> `row[s.key] = s.values[i]` | key by run count, not position | result-series.test.ts:342 |
| C/results.test.ts:65 | S1 `results.tsx:41` `const { result } = activeRun(runs, activePosition)` -> `const { result } = runs[0]` |  | results.test.ts:71 |
| C/results.test.ts:67 | S3 `results.tsx:41` `const { result } = activeRun(runs, activePosition)` -> `const { result } = runs[runs.length - 1]` |  | results.test.ts:67 |
| C/results.test.ts:68 | S3 `results.tsx:41` `const { result } = activeRun(runs, activePosition)` -> `const { result } = runs[runs.length - 1]` |  | results.test.ts:68 |
| C/results.test.ts:69 | S3 `results.tsx:41` `const { result } = activeRun(runs, activePosition)` -> `const { result } = runs[runs.length - 1]` |  | results.test.ts:69 |
| C/results.test.ts:71 | S1 `results.tsx:41` `const { result } = activeRun(runs, activePosition)` -> `const { result } = runs[0]` |  | results.test.ts:71 |
| C/results.test.ts:72 | S1 `results.tsx:41` `const { result } = activeRun(runs, activePosition)` -> `const { result } = runs[0]` |  | results.test.ts:72 |
| C/results.test.ts:73 | S1 `results.tsx:41` `const { result } = activeRun(runs, activePosition)` -> `const { result } = runs[0]` |  | results.test.ts:73 |

## Rework mutation environment

Breaks ran in the `mutate-sgs-223r` scratch (removed after), provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`; the acceptance break ran `npx playwright test acceptance/aoe4-chart-views.spec.ts -g 'hidden series stays hidden'` with the repo's config. `tree-record.sh` on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, clean listing. Every scratch break was reset with `git checkout -- .` and `git diff --exit-code`.

## Codegen, build, lint

- Codegen: none set for this change. Build (`link-node-modules.sh` then `npx next build`): passed. Lint (`npx tsc --noEmit && npm run lint:dup`): zero type errors, zero duplicate-code findings. Unit: `npm test` 3201 passed, 15 skipped. Rework rerun: tsc and lint:dup clean (0 clones), `npm test` 3201 passed, `next build` passed.
- Working tree clean at the tip; `git diff --stat origin/main` shows only ticket files, no lockfile or tool noise.
- Acceptance: ten single-file spec runs listed above, all passed at baseline. The whole `commands.acceptance` suite was not run (acceptance-test's). The scratch used the headless-shell stand-in described above.

## Invariant check

- Run key, dash and `data-run` come from position, never from the run count: upheld (B6, B23, T1 breaks fail).
- Hidden keys are bare keys and hide that key in every run: upheld (B25).
- One colour per key in every run: upheld (B18, B26).
- Drawn-run, age-up exception and window rules: upheld (C2, C3, C4, N12 to N15).
- Pinned runs are no longer drawn on charts; pin steps stay only where the doc still states a pin effect.
- No ticket ids, invariant numbers or process history in code, comments, tests or commit messages.

## Unverified assumptions

- recharts 3.10.1 behaviours the ticket lists (dash on `Line`, `strokeDasharray` on `ReferenceLine` and `ReferenceDot`, `zIndex` ordering of reference dots, line gaps for missing keys): the unit tests render statically and fake these; the acceptance specs for dots, tiers and markers pass against real recharts.
- recharts renders a `<title>` child inside `ReferenceLine` and `ReferenceDot` as the hover title (already used by the old code); only checked in the browser through the passing specs.
- The tooltip listing every drawn run's series is not asserted by any unit or acceptance test I ran.
- Chromium 1255 headless shell stands in for the repo's configured browser in the scratch.

## Out-of-scope findings

- `acceptance/aoe4-gathered-resources.spec.ts:94` compares the page's chart order with `CHART_IDS`, which is itself `RESULT_CHART_IDS` from production code, so reordering the production list cannot fail it (pre-existing).
- `runLines(runs, hidden, drawnRuns.length)` wiring in `line-chart.tsx:157` has no test; a `runs.length` slip there would pass the suite.

## Verdict

verdict: needs_review
tip: 95b9efe269de2e5164bb0ac52eee1285e47d66c8
