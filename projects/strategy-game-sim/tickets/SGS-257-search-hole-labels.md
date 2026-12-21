# SGS-257: Label the Search view's Holes section and its rows

- **Type**: Bug
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: high
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator: A1, A2, A3 (Paths match `components/apps/aoe4-build-order/**` and `data/aoe4-build-order/**`; the change is markup only and touches no simulation or data)
- **Unverified assumptions**: none
- **LOC estimate**: 40 (`search-panel.tsx` `HoleRows` markup, `search-panel.module.css` additions; tests and docs excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md standalone bug "AoE4 page Search (M17): hole rows have no visible labels and the holes section is invisible until Add hole" (owner production check 2026-12-20; blocks M17.3)

## Context

On the AoE4 page's Search view the Holes group (`search-holes`) renders as an empty `div` with `role="group"` and an `aria-label`, so it is 0 px tall and shows no heading until Add hole is pressed. Add hole then appends a row of three bare inputs (name, values, start) whose only names are `aria-label`s, and nothing on screen says a hole is used in the template as `{NAME}`, so a user cannot tell what to type or what a hole is for.

### Cause

`HoleRows` in `components/apps/aoe4-build-order/search-panel.tsx` renders the heading only as the group's `aria-label`, no visible heading, hint, empty-state text or row labels, while every other form field in `SearchPanelView` uses a visible `<label>`. The group has no content with zero rows, hence its 0 px height. The spec (`design/M17.md` behavior rules: "`Add hole` appends a row (disabled at 16); each row has a remove button") and `acceptance/aoe4-page-search.spec.ts` (which finds the inputs only by test id) never required visible text, so nothing failed. The same pattern exists nowhere else in the panel: the other fields all use `<label htmlFor>`.

Docs: `docs/aoe4-build-order-ui.md` Searching from the page; `docs/aoe4-build-order-search.md` Holes and expressions

## Scope

- `components/apps/aoe4-build-order/search-panel.tsx`, `HoleRows` (and `search-panel.module.css` for layout):
  - Show a visible Holes heading above the group at all times, including with zero rows.
  - Show a one-line hint under it saying a hole is written as `{NAME}` (its name in braces) in the template body, and that Copy build into the template does not add holes.
  - With zero rows, show an empty-state line instead of the rows; with one or more rows, show visible labels Name, Values and Start aligned with the row's three inputs, and an example of the values format (such as `6..25`) visible in the labels or as a placeholder. Labels must not add tab stops: the documented Tab order (name, values, start, remove per row, then Add hole) is unchanged.
  - Keep `data-testid`s (`search-holes`, `search-hole`, `search-hole-name`, `search-hole-values`, `search-hole-start`, `search-hole-remove`, `search-add-hole`), the `aria-invalid` marking, and an accessible name on each input.
- Docs made untrue or incomplete: `docs/aoe4-build-order-ui.md` section "Searching from the page" says "no hole rows" at start and describes the hole rows only in the Tab order sentence; it must state the visible Holes heading, the `{NAME}` hint, the empty-state line and the row labels. `docs/aoe4-build-order-search.md` needs no change (it describes the grammar, not the page).
- Tests: add unit cases to `components/apps/aoe4-build-order/search-panel.test.ts` (rendered markup of `SearchPanelView` with zero and with several rows) and extend `acceptance/aoe4-page-search.spec.ts`. Existing tests keep their assertions; ones that read `aria-label` text (the hole-issue marking test) stay valid because accessible names are kept.

**Out of scope:** making Copy build into the template add holes or `{NAME}` markers; changing the template grammar, `searchFormLines`, hole validation, the 16-hole cap, or the Tab order; editing `design/M17.md`.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] With zero hole rows, the Search view shows a visible Holes heading, the `{NAME}` hint and an empty-state line, and `search-holes` has a bounding box taller than 0 px; a Playwright test asserts this (fails at the base, where the group is 0 px tall and no such text is visible).
- [ ] After Add hole, visible text Name, Values and Start labels the row's three inputs and the values format example is visible; the empty-state line is no longer shown. A Playwright test asserts the labels' visibility (fails at the base, where no such text exists).
- [ ] The hint names the `{NAME}` marking; a unit test on the rendered markup asserts the hint, the heading and the empty-state line appear at zero rows and the column labels appear at one or more rows (fails at the base).
- [ ] Each hole input keeps an accessible name, `aria-invalid` marking still lands on the group and on the issue row's inputs, and the Tab order of the Search view is unchanged (existing hole-marking and order tests pass with their assertions unedited).
- [ ] `docs/aoe4-build-order-ui.md` "Searching from the page" states the Holes heading, the `{NAME}` hint, the empty-state line and the row labels, and no longer implies hole rows are the only on-screen trace of holes (review reads it against the code).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-12-20 (review)
Source: reports/SGS-257-review-4.md; passed tips: none; bounced tip: f32dc478355a43bc1e438652849f7175bc536002

### Required fixes
- [ ] docs/aoe4-build-order-ui.md:275 - (text) Replace `a visible \`Holes\` heading and a one-line hint show at all times:` with `a visible \`Holes\` heading and a short hint show at all times:`. Change nothing else in the paragraph.
- [ ] acceptance/aoe4-page-search.spec.ts:343 - Before this line, add `await expect(byId(page, 'search-holes-hint')).toBeVisible()`. It must fail when `d-none` is added to the hint `<p>` at `components/apps/aoe4-build-order/search-panel.tsx:214` (visible before the break, hidden after). Record that break in the mutation checks.
