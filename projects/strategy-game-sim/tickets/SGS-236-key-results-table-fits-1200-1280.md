# SGS-236: Key results table fits its column at 1200 and 1280 px

- **Type**: Bug
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: medium
- **Risk**: low
- **Invariants**: AoE4 Build Order Simulator (A1-A3; none affected, a CSS change)
- **Unverified assumptions**: none
- **LOC estimate**: 3 (one CSS rule in `results.module.css`; a few lines of acceptance spec, not business logic)
- **Depends on**: SGS-230
- **On merge**: none
- **Source**: BACKLOG.md item "AoE4 results column overflows by 6 px at 1200 and 1280 px" (follow-up of SGS-227)

## Context

The Key results table (`compare-key-numbers`) carries `.scrolledTable { min-width: 30rem }` (540 px) in `components/apps/aoe4-build-order/results.module.css`. The Results column is 534 px wide at 1200 and 1280 px, so the table is wider than its `compare-scroll` wrapper (`overflow-x: auto`) and the wrapper scrolls sideways on the default page; the only test of this (`acceptance/aoe4-build-sets-compare.spec.ts`, "sits in a scroll wrapper and fits its box at 1800 px wide") runs at 1800 px only, so the gap went unseen. `.scrolledTable` is used only by `ComparePanel` in `components/apps/aoe4-build-order/compare-panel.tsx`, so no other table is affected.

Docs: `docs/aoe4-build-order-ui.md` Results (key results table paragraph); the doc does not state a no-overflow rule at 1200 or 1280 px, and matches the intended behavior except for that gap.

## Scope

- `components/apps/aoe4-build-order/results.module.css`: stop `.scrolledTable` forcing a width wider than the column at the supported widths (remove or lower `min-width` so the table can shrink to the column). Keep `.scrollBox` `overflow-x: auto` and the `compare-scroll` wrapper as the fallback for a table that cannot shrink (docs state the wrapper scrolls). The table keeps all columns and its header and cell text; cells may wrap.
- New spec `acceptance/aoe4-compare-table-fit.spec.ts` (a new file, so it does not overlap open tickets that edit the compare spec; follow the helpers and fixtures that spec uses): the fit test runs at `MIN_SUPPORTED_VIEWPORT` and `SPLIT_VIEWPORT` from `acceptance/helpers.ts`, with the default page (one run) and with the three-column case a set of three members gives (`createSetFixture` builds the set). The wrapper-fit assertion becomes the same rule at every width.
- Tests: existing tests unaffected, since none asserts the table's `min-width` or width (searched `acceptance/` and `components/` for `scrolledTable`, `30rem`, `compare-scroll`, `compare-key-numbers`; only the spec above reads the wrapper).
- Docs and comments made untrue: none. Searched the docs, the READMEs, the help text and the CSS module for `30rem`, `min-width` and the wrapper; the UI design doc still says the table sits in a horizontally scrolling wrapper, which stays true.

**Out of scope:** the chart table and workbench column widths (`workbench.module.css`), the 1200 px page width floor, other results tables.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] At 1200 px and at 1280 px wide, on the default page with its result shown, `compare-scroll` has `scrollWidth <= clientWidth` and the page has no horizontal overflow; the acceptance test fails at the base (the 540 px minimum exceeds the 534 px column).
- [ ] The same holds at 1200 and 1280 px with a set of three members open (a table of four columns); the test fails at the base.
- [ ] At 1800 px the table still fits its wrapper, and `compare-scroll` still computes `overflow-x: auto` (existing assertions kept).
- [ ] Every run column header and value cell is still rendered and readable (not clipped: no cell has `scrollWidth > clientWidth`) at 1200 px.
- [ ] No INVARIANTS.md regressions

## Open questions

none
