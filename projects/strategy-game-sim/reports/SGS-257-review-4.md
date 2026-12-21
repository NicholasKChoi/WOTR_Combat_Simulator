# SGS-257 review 4

- Ticket: SGS-257 (Bug, standard). Branch `sgs-257-search-hole-labels`, tip f32dc478355a43bc1e438652849f7175bc536002, base `origin/main`. Full review.
- Scratch: `worktrees/review-sgs-257-search-hole-labels`. Diff: 5 files, +59/-1 (`search-panel.tsx`, `search-panel.module.css`, `search-panel.test.ts`, `acceptance/aoe4-page-search.spec.ts`, `docs/aoe4-build-order-ui.md`).

## Blocking findings

1. `docs/aoe4-build-order-ui.md:275` - contract (text) - the new paragraph says "a visible `Holes` heading and a one-line hint show at all times", but the hint renders on three lines at every width checked. The UI inspection measured `search-holes-hint` at 3 line boxes at 375, 1200, 1280 and 1800 px (panel 534 px wide, 624 px at 1800), and you can see it in `section-1280-zero.png`. The hint holds three sentences (`search-panel.tsx:215`), and the two facts the ticket requires already need more than one line in a 534 px column. A doc sentence the code contradicts is always blocking. Direction: replace `a visible \`Holes\` heading and a one-line hint show at all times:` with `a visible \`Holes\` heading and a short hint show at all times:`. Facts to keep, which the replacement keeps: the heading and hint sit under the form; the heading is visible and reads `Holes`; both show at all times; the rest of the sentence after the colon is unchanged (`{NAME}` in braces in the template body, and Copy build does not add holes).
2. `acceptance/aoe4-page-search.spec.ts:343` - test - criterion 1 asks for a Playwright test that the `{NAME}` hint is *visible* at zero rows. The only hint assertion is `toContainText('{NAME}')`, which passes on a hidden element, so this part of criterion 1 has no test. The unit test at `search-panel.test.ts:127` checks only that the markup is present, so it cannot see visibility either. Here is a break no test catches: add `d-none` to the hint `<p>` at `components/apps/aoe4-build-order/search-panel.tsx:214`. Every assertion in the spec and the unit file still passes. Direction: before line 343, add `await expect(byId(page, 'search-holes-hint')).toBeVisible()`. Precondition: Search view open with zero rows and the hint rendered. Today the assertion passes (hint visible). With `d-none` added at `search-panel.tsx:214` it fails (hint hidden). Record that break as the row for the new assertion.

## Acceptance criteria

1. Zero rows show the visible heading, the `{NAME}` hint and the empty-state line, `search-holes` is taller than 0 px, and a Playwright test asserts this (fails at the base). **fail**. The code is right: the inspection measured `search-holes` at 32.4 px with zero rows, and the heading, hint and empty-state line are on screen in `section-1280-zero.png`. The base failure is recorded at `aoe4-page-search.spec.ts:342` (heading not found). The Playwright test does not assert the hint is visible (Blocking 2).
2. After Add hole, Name, Values and Start labels and the example are visible, and the empty-state line is gone. **pass**. Assertions at spec:349-352 use exact text scoped to `search-holes`. The inspection found the label columns left-aligned with the input columns at every width: label and input left edges and widths are identical, for example 1280 px gives [97,210,428,541] for both. The base has no such text.
3. The hint names `{NAME}`; unit tests cover the heading, hint and empty-state line at zero rows and the labels at 1 and 3 rows. **pass**. `search-panel.test.ts:124-139`. The mutation record has a failing break for each assertion.
4. Accessible names, `aria-invalid` marking and Tab order are unchanged, and the existing tests are unedited. **pass**. The diff edits no existing assertion, and the implementer report lists no pre-existing tests edited. Each input keeps its `aria-label` (`search-panel.tsx:239`), and the group and row `aria-invalid` lines are untouched. The labels are `aria-hidden` spans, so they add no tab stops. The inspection's Tab walk was name, values, start, remove, next name at all four widths.
5. The doc states the heading, hint, empty-state line and labels. **fail**. The paragraph covers all four and no longer implies the rows are the only on-screen trace, but "one-line hint" is untrue (Blocking 1). The other sentences hold: "Under the form" (HoleRows follows the fields grid, `search-panel.tsx:184`), the empty-state text (`:220`), the labels and example (`:224-228`), "not focusable" (plain spans, `aria-hidden`), and each input's own accessible name (`:239`).
6. No INVARIANTS.md regressions. **pass**. See below.

## Invariants touched

- A1, A2, A3 (paths match `components/apps/aoe4-build-order/**`): hold. The diff changes only markup and CSS, adds no cost, time or rate literal, and touches no simulation, spend or randomness code.
- S1-S3: no paths touched. Nothing imports across apps.

## Contract checks

- spec-checklist Contracts: the diff adds no new API, field or metric names. The new test ids (`search-holes-hint`, `search-holes-empty`, `search-holes-labels`) do not collide with the Key surfaces. Scope: nothing out of scope is implemented (no Copy build change, no grammar, validation, cap or Tab-order change, no `design/M17.md` edit, no `golang/`). No open question was answered with a constant. Naming is fine.
- Bug record: the regression test fails at base 11e8a80 on `aoe4-page-search.spec.ts:342`, the missing-heading assertion, which names the bug. The fix is in `HoleRows`, where the ticket's Cause puts it.
- `mutation-items.sh check` ran over the task checkout, `origin/main` and `SGS-257-implementer-3.md`: no output, exit 0, so every item has a row and the hash is current. Reading the claim rows: each failing `file:line` is the assertion that checks its claim. Claim rows cover the test names' claims for heading, hint, empty-state line, no labels, labels, example, the 1 and 3 row cases, and the swap. The record's `d-none` break is on the empty-state line (`:219`), not the hint, which is how the gap in Blocking 2 got past it.

## Linter

`npx tsc --noEmit && npm run lint:dup`: no type errors, 0 clones. `npx next build` passed. `vitest run components/apps/aoe4-build-order/search-panel.test.ts`: 21 passed.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so no bot ran.

## UI inspection

I served the task checkout with `npx next dev`, inside one sandboxed command that also ran `inspect.cjs` and then stopped the server (port free afterwards). Loaded `/apps/aoe4-build-order`, Search view, at 375, 1200, 1280 and 1800 px, in three states each: zero rows, one row, three rows.

- Overflow (clipped content, and button, span or input content wider than its box): none. Remove is 88/88 px (scroll/client) inside the new fixed 5rem column.
- Sibling overlap in the label row and the hole rows: none.
- Mid-word wraps: none.
- Label and input alignment: identical left edges and widths in every row state at every width.
- Hint height: 3 lines everywhere (Blocking 1).
- `search-holes` height: 32.4 px at zero rows, 72.0 px at one row, 159.2 px at three rows.
- Horizontal document overflow appears at 375 px only. The panel is 534 px wide at both 375 and 1200 px, so it comes from the page's existing minimum layout, not this diff: the new grid's minimum is 18rem plus gaps, about 312 px. 375 px is below the minimum width the review checklist treats as supported.
- Screenshots I read: `section-1280-zero.png`, `section-1280-three.png`, `holes-1200-one.png` (in the scratch dir `/tmp/claude-1000/review-SGS-257/`).

## Conventions

- `HoleRows` heading `form-label d-block mb-1` matches the Template label (`search-panel.tsx:265`). The hint uses Bootstrap `form-text`, as the page's other helper lines do. The label row uses `cn(styles.holeRow, 'form-text')`. `form-text` is a component class, not a `d-*`, `flex-*` or spacing utility, so the module-CSS mixing rule is not broken.
- The unit tests reuse the file's `view`, `withHoles` and `textOf` helpers (`search-panel.test.ts:15,21,50`), and the 1 and 3 row cases share one `it.each` table, the same style as `search-panel.test.ts:117`.
- The acceptance test uses the spec's `openPage`, `openSearch` and `byId` helpers, as its siblings at spec:300-335 do.

## Non-blocking notes

- `acceptance/aoe4-page-search.spec.ts:346` reads `boundingBox()` once and compares it with no retry. The LESSONS.md acceptance rule asks for layout reads under `expect.poll` or `toPass()`. A height above 0 does not move with scroll or redraw, and the visible empty-state line is checked first, so I see no real flake risk. When the test is next edited, use `await expect.poll(async () => (await holes.boundingBox())?.height ?? 0).toBeGreaterThan(0)`.
- The ticket's Scope says "one-line hint". I read that as "short": the two required facts cannot fit on one line in the 534 px column, and the criteria do not ask for one line. If the owner meant one rendered line, it needs a spec decision on the hint's content or the panel width.

## Coverage

- Reviewed: every file in the diff, `search-panel.tsx` in full (HoleRows and its siblings TemplateBody and RunControls), `search-panel.module.css`, the test helpers in `search-panel.test.ts`, the spec's helpers, and the `docs/aoe4-build-order-search.md` hole grammar (the `{NAME}` hint agrees with `{expr}` holes).
- The REPO.md AoE4 checklist section applied: screenshots at 1200, 1280 and 1800 px (plus 375), no overlap or overflow, plain-sentence messages.
- Not run, per the role: the acceptance suite and spec files, and the full `npm test`. No LSP tool. The only changed symbol is file-local (`HoleRows`, one caller, `search-panel.tsx:184`).

## Required fixes

- [ ] docs/aoe4-build-order-ui.md:275 - (text) Replace `a visible \`Holes\` heading and a one-line hint show at all times:` with `a visible \`Holes\` heading and a short hint show at all times:`. Change nothing else in the paragraph.
- [ ] acceptance/aoe4-page-search.spec.ts:343 - Before this line, add `await expect(byId(page, 'search-holes-hint')).toBeVisible()`. It must fail when `d-none` is added to the hint `<p>` at `components/apps/aoe4-build-order/search-panel.tsx:214` (visible before the break, hidden after). Record that break in the mutation checks.

## Verdict
verdict: REQUEST_CHANGES
tip: f32dc478355a43bc1e438652849f7175bc536002
text-only: no
