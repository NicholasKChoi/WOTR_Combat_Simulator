# SGS-292: Search view: reference controls, Behind and Gain columns, least-behind table, curve chart

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M22
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: recharts `LineChart` inside `ResponsiveContainer` renders an SVG with one path per `Line` in Chromium at the widths the page uses (unit tests cannot render recharts; only the acceptance spec sees it); a `<select>` `selectOption` and Tab order in Chromium follow DOM order
- **LOC estimate**: 300 (`search-table-model.ts` Behind/Gain cells, least-behind model, ~60; `search-panel.tsx` reference controls, columns, least-behind table, selection state, ~130; new `search-curves.tsx` `SearchCurves`, `curveChartData`, selection helper, ~110; CSS small; business logic only, tests and the Playwright spec excluded)
- **Depends on**: SGS-291, SGS-290
- **On merge**: none
- **Source**: design/M22.md (Behavior rules "page view", "no reference"; Layouts "Page test ids"; Types "page view"); criterion M22.5

## Context

The form model, page run and worker (SGS-289, SGS-291) already carry the reference, each row's curves, the least-behind rows and the reference curves, but the Search view shows none of it. This ticket adds the reference, grid, tolerance and protect controls, the `Behind` and `Gain` columns, the least-behind table for a search where nothing is accepted, and a chart of the selected row's military spend and villagers alive against the reference. A search with no reference must look and behave as it does today.

## Scope

Paths are under `components/apps/aoe4-build-order/` unless given in full. The end states of SGS-289 (`SearchForm` reference, grid, tolerance and protect fields, `FIELD_NAMES` entries for them, `SearchRunController.start(form, body, currentText)`), SGS-288 (`BehindMeasure`, the exported behind-text helper SGS-288 adds beside `rejectionText`, `REJECTION_NAMES.behind`) and SGS-291 (`SearchProgress.reference`, `.leastBehind`, `BestRow.curves`) are assumed. Names are the design's.

- `search-panel.tsx`, `SearchPanelView`:
  - Controls, added after the Name field in DOM order (source, then the build field or the text area when shown, grid, tolerance resources, tolerance seconds, protect from, protect to), with the design's test ids: select `search-reference-source` (options `none`, `current`, `build`, `text`, with readable labels), `search-reference-build` (input), `search-reference-text` (textarea), `search-gridSeconds`, `search-toleranceResources`, `search-toleranceSeconds`, `search-protectFrom`, `search-protectTo` (inputs, the `textField` pattern with `id`, label and `aria-invalid`). Labels state the unit (m:ss, seconds, resources); the build field's label says it takes an id or a page link.
  - Visibility by `form.reference.source`: `none` hides the build field, text area, grid, tolerance and protect fields (not the source select); `build` shows the build field; `text` shows the text area; `current` shows neither. Hidden means not in the DOM.
  - The category select gains the `gain` option, shown whatever the source (the parser rejects it without a reference).
  - `aria-invalid="true"` on a control when an issue is located at its field (`reference`: on the build field or text area when shown, else on the source select; `gridSeconds`, `toleranceResources`, `toleranceSeconds`, `protectFrom`), as the existing fields; a `protectTo` control is marked with `protectFrom`. Issue text for the new fields comes from the existing `FIELD_NAMES` entries.
  - `SearchPanelView` props gain the selected candidate index (`null` for none) and `onSelectCandidate`; `SearchPanel` holds that state, clears it when Run is pressed, and passes `text` as `currentText` as SGS-289 already does.
- `search-table-model.ts` `searchTableModel(progress, form, stoppedBy)`:
  - When `progress.reference` is non-null, each row gains a Behind cell and a Gain cell: the Behind cell's text is the behind-text helper's text for the row's `breakdown.behind` (`ahead` when there is no shortfall), the Gain cell is `breakdown.gain`. A row without a reference has neither, and the model's rows, headers and empty text are otherwise as at the base.
  - A row whose breakdown has no score (a least-behind row) shows `—` in the Score cell, not `0`.
  - The model gains the least-behind part: present only when `progress.reference` is non-null, `progress.best` is empty and `progress.leastBehind` is non-empty; it holds a note (that no candidate is never behind the reference) and rows built like best rows, in the order given.
- `search-panel.tsx` `ResultTable`:
  - With a reference, the best table has `Behind` and `Gain` columns after `Float penalty` (before the age columns); with category `gain` there are no spend columns. Without a reference: no new columns.
  - The least-behind part renders `search-least-behind-note` and a `search-least-behind` table with the same columns, beside the existing `search-empty` text. Apply and Add to set stay disabled then (they read accepted `best` only; no change to `bestApplication`).
  - Each row of the best table and of the least-behind table, when `progress.reference` is non-null and the row has curves, has a `search-row-curves` button, `aria-pressed` true on the selected row only.
  - `search-curves` (one per results block, with the selected row) renders below the table of the rows shown.
- New `search-curves.tsx`:
  - `curveChartData(row, reference)`: the chart rows for a kept row and the reference `BuildCurves`, for the military series and the villagers series (`null` when the row has no curves); times are the grid times, each row holds the time, the candidate's value and the reference's value.
  - `selectedRow(rows, selectedIndex)` (or equivalent pure helper): the row whose candidate index is `selectedIndex`, else the first row; `null` for no rows. The selection follows the candidate index across progress posts and falls back to rank 1 when its candidate leaves the rows; rank 1 is selected when rows first appear and after each new run.
  - `SearchCurves`: two charts, `search-curve-military` and `search-curve-villagers`, each with time on x (m:ss as elsewhere), the candidate and the reference as two distinguishable lines, axis labels, and a legend or title that names which line is which. Use recharts (`ResponsiveContainer` + `LineChart`); `line-chart.tsx` `SeriesChart` renders a `<tbody>` of the results table and cannot sit in the panel, so do not wrap it. Reuse `chart-rows.ts` helpers (`formatChartValue`, `PALETTE`, `formatMinSec`) and do not copy them (REPO.md: a copied helper is blocking). Chart height is fixed and the width follows the container.
- `search-panel.module.css`: styles for the reference field group, the chart block and the selected row; no horizontal overflow of the panel at 1200, 1280 and 1800 px; the text editor keeps at least 50% of the content width.
- Tests that depend on the change:
  - `search-table-model.test.ts`, `search-panel.test.ts` build `SearchProgress` and `SearchPanelViewProps` literals: add the new props and fields; a test of the changed behavior gets the new expected value; any other keeps its assertions. The implementer lists every test it edits.
  - `acceptance/aoe4-page-search.spec.ts` and any other acceptance spec that runs a search and expects accepted rows: `DEFAULT_SEARCH_FORM` now sources the reference from the current build, so such a run applies the behind check. Each such test pins source `none` through `search-reference-source` in its setup (examples: `fillTemplate` in `aoe4-page-search.spec.ts`), keeps its assertions, and a stored template seeded by a test keeps the source it wrote. The implementer runs the existing Search specs to find the rest.
- New unit tests in `search-table-model.test.ts` and new `search-curves.test.ts` (table style; static-render tests with `renderToStaticMarkup` for the controls and columns, following `search-panel.test.ts`).
- New `acceptance/aoe4-search-reference.spec.ts` (exemplars `aoe4-chart-views.spec.ts` for layout values read in one evaluate under `toPass`, `aoe4-build-order-step-band.spec.ts` for state read under `expect.poll`; `gatedTest`, `openPage`, `showView` and `createNamedFixture` from `acceptance/helpers.ts`; a saved build created through `createNamedBuild` against the local store). Cases below.
- Docs and comments this makes untrue: none in the source files beyond those this ticket edits (their doc comments are updated here). `docs/aoe4-build-order-ui.md` (Search view), the search design doc, `lib/aoe4-build-order/README.md` (module map row for `search-table-model`) and `page-help.tsx` do not describe the new controls yet and state nothing false; the M22 docs ticket rewrites them.

**Out of scope:** the form model, page run, loader and worker (SGS-289, SGS-291); the optimizer, scoring and CLI; docs and help text; applying or adding a least-behind row; a picker over saved builds; chart zoom, markers and legends beyond the two lines. An `age`-late row's Behind wording beyond the behind-text helper's output.

## Diagrams

```mermaid
flowchart LR
  P[SearchProgress: best, leastBehind, reference] --> M[searchTableModel: Behind, Gain, least-behind part]
  M --> V[ResultTable: tables, row-curves buttons]
  P --> D[curveChartData row + reference]
  S[selected candidate index] --> R[selectedRow]
  V -->|select| S
  R --> D --> C[SearchCurves: military and villagers charts]
  F[form reference source] --> K[reference controls shown or hidden]
```

## Acceptance criteria

- [ ] For each source (`none`, `current`, `build`, `text`) a static render of the view contains exactly the controls the design's rule gives: `none` has the source select and none of the build field, text area, grid, tolerance or protect fields; `build` adds the build field; `text` adds the text area; `current` adds neither; grid, tolerance (two) and protect (two) are present for every source but `none`. The category select offers `gain` for every source. The base has none of these test ids.
- [ ] A located issue marks the right control: issues at `reference`, `gridSeconds`, `toleranceResources`, `toleranceSeconds` and `protectFrom` each give `aria-invalid="true"` on the control the rule names and on no other new control; a form with no such issue marks none of them.
- [ ] With a reference in the progress, the table model gives every row a Behind text and a Gain value from its breakdown (`ahead` for a measure with no shortfall; a measure with a shortfall gives the behind-text helper's text), and the best table has `Behind` and `Gain` columns after `Float penalty` with the age columns after them. Without a reference the model and the rendered table equal their base output (no such cells, headers or buttons). A test fails if a reference-less progress gains a column.
- [ ] With category `gain` the rows have no spend columns; with a spend category they keep theirs.
- [ ] When `best` is empty and `leastBehind` has rows (reference present), the model has the least-behind part with the rows in the order given and the note, and the view renders `search-least-behind-note` and `search-least-behind` (same columns) beside `search-empty`, with Apply and Add to set disabled. A test fails if the part appears while `best` has rows, while `leastBehind` is empty, or without a reference. A row with no score shows `—` in Score.
- [ ] `curveChartData(row, reference)` gives, for the military and the villagers series, rows on the grid times whose candidate values come from the row's curves and whose reference values come from the reference curves (a test uses rows and a reference whose values differ, so a swap or a reference copied from the candidate fails), and `null` for a row without curves.
- [ ] `selectedRow` picks by candidate index, falls back to the first row when that index is not in the rows, and gives `null` for no rows; the page clears the selection on Run (so rank 1 is selected again on the next run). A test fails if the fallback is missing or if selection is by rank position instead of candidate index.
- [ ] Acceptance, source `current` on a template whose holes include the editor's own values (so at least one candidate is accepted): the table has `Behind` and `Gain` headers and every row has a non-empty Behind and Gain cell; `search-curves` is visible with `search-curve-military` and `search-curve-villagers` each holding an SVG with two plotted lines of non-zero size; the first row's `search-row-curves` has `aria-pressed="true"`.
- [ ] Acceptance: pressing another row's `search-row-curves` (mouse, and Enter and Space on the focused button) moves `aria-pressed` to it and changes what the charts plot (the candidate line's path differs from before); a new Run selects rank 1 again.
- [ ] Acceptance, source `build` with a saved build created through `createNamedBuild` (id typed, and the page link with `?n=` pasted) and source `text` with pasted paste lines: each runs to a stop with rows or least-behind rows and the chart shows that reference; a build id that does not exist ends with an issue in `search-issues` naming the reference and `search-reference-build` `aria-invalid="true"`.
- [ ] Acceptance, a reference no template point can match (the test first asserts, through the UI, that `search-table` is absent): `search-least-behind-note` and `search-least-behind` show rows, Apply and Add to set are disabled, and a least-behind row can be charted.
- [ ] Acceptance: with source `none` a run shows no `Behind` or `Gain` header, no `search-row-curves`, no `search-curves`, no `search-least-behind`; and the existing Search specs pass with their assertions unchanged.
- [ ] Acceptance, keyboard: Tab from the Name field reaches, in order, the source select, the build field (source `build`) or text area (`text`), grid, tolerance resources, tolerance seconds, protect from, protect to; the `search-row-curves` buttons are reached in row order.
- [ ] Acceptance, layout at 1200, 1280 and 1800 px with the chart shown: the panel has no horizontal overflow (scroll width at most client width), both charts sit inside the panel, and the text editor keeps at least 50% of the content width at 1200 and 1280 (values read in one evaluate under `toPass`).
- [ ] `tsc` passes with the new view props, and no INVARIANTS.md regressions

## Open questions

none
