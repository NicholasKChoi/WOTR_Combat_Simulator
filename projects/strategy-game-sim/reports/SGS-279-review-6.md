# SGS-279 review (6)

- Ticket: SGS-279, Mark the template-driven lines of a build applied from Search (Feature, risk standard, M20).
- Branch `sgs-279-search-line-marks`, tip `a01591d64bf9a1b75895142056f7c3ef66f820dc`, one commit on `origin/main` (d758cfe). Full review (first review of this ticket).
- Scratch: `review-sgs-279-search-line-marks`. Diff: `git diff origin/main...HEAD` (21 files).

## Blocking findings

1. `components/apps/aoe4-build-order/build-text-editor.tsx:45` - correctness - Each annotation cell shows its mark popover when it is hovered OR holds the caret (`mark !== null && (hovered || caretOnLine)`). Each cell decides alone, so with the caret on one marked line and the pointer on another marked cell, two `AnnotationPopover`s render at once, and they overlap. Reproduced in the UI inspection at 1280 px: a template whose `#repeat R` writes 3 copies (lines 45 to 47); caret on line 46, pointer on the line 47 cell. Two `build-order-annotation-popover` elements: `R=3 (3)` at top 827.5 and `Waited 0:20. Blocked by: ... R=3 (3)` at top 838.9, both at left 635. Their boxes intersect, and the second covers the first (screenshot `two-pop-1280.png`). Moving the pointer off the cell also leaves the caret line's mark popover open. The step annotations follow "the last of the two inputs wins", and the doc paragraph the diff rewrote (`docs/aoe4-build-order-ui.md:20`) says "leaving a hovered annotation clears the shading and the popover until the next caret move". The mark half of the popover now breaks that sentence. Why it matters: the hovered line's popover covers the caret line's popover (overlapping content in UI the diff adds), and a doc sentence the diff edits is contradicted. Direction: show at most one mark popover, using the step annotations' last-input rule. Hold one "popover line" in `BuildTextEditor`: pointer enter sets it to the hovered line, pointer leave sets it to null, a caret move sets it to the caret line, blur sets it to null. Show the mark part only on that line.
   - Dictated test (Playwright, `acceptance/aoe4-page-search.spec.ts`). Precondition: the applied best has at least two adjacent marked lines; assert `R >= 2` first, for example with R values `2..3`.
   - Steps: put the caret on the first repeat line and expect 1 popover. Hover the second repeat line's cell and expect exactly 1 popover, reading that line's mark (before the fix: 2). Move the pointer to (0, 0) and expect 0 popovers (before the fix: 1).
   - It fails when `build-text-editor.tsx:45` goes back to the per-cell `hovered || caretOnLine` test.
   - `criterion: new: With the caret on one marked line and the pointer then on another marked line's cell, exactly one annotation popover shows, reading the hovered line's mark; moving the pointer off the cell shows none until the next caret move (Playwright, on a #repeat of at least two copies).`

2. `components/apps/aoe4-build-order/workbench.module.css:98` - correctness - `.lineMark` is `position: absolute; top: 0; right: 0` with a warning background. On every line that has both a step annotation and a mark, it is drawn over the end of the started time. Inspection at 1200, 1280, 1800 and 375 px, measured in one evaluate:
   - line 6 (`at {V} vils build abbey`, started `3:40`): the time text's range ends at x 155.4 and the marker starts at x 151.5 (149.1 while hovered), so the cell reads `3:4◆` (`v-cell-1280.png`);
   - the repeat lines (started `11:21`): text ends at 163.0, marker starts at 151.5, so the cell reads `11:◆` (`two-pop-1280.png`, `caret-v-1280.png`).
   The ticket says "A line with both a step annotation and a mark shows both". Here the mark hides one or two digits of the step's started time. Why it matters: the started time the gutter exists to show becomes unreadable on exactly the lines the search produced (overlapping content in UI the diff adds). This does not need a spec change: the 4.7ch column can stay fixed if the marker is not a glyph laid over the text. Direction: draw a marker that leaves the time text uncovered inside the 4.7ch column, for example a bottom bar or underline on the cell, or a tint that does not collide with the tone classes. The choice is yours, but it must not cover the times text.
   - Dictated test (Playwright). Precondition: the run result is current and the marked line's times span has non-empty text; assert both first.
   - Steps: read the times span's text range rect and the marker's rect in one `evaluate` under `expect.poll`, and assert they do not intersect (before the fix they intersect by about 4 px on `3:40` and 11 px on `11:21`).
   - It fails when `.lineMark` goes back to the absolute right-aligned glyph.
   - `criterion: new: On a line that has both a step annotation and a search mark, the marker covers none of the step's started-time text (Playwright, the text's range rect and the marker's rect read in one evaluate do not intersect).`

## Acceptance criteria

1. `searchLineMarks` unit table: **pass**. `search-marks.test.ts:35-72` has one row per named case, with lineMap from the real expansion: plain line, every `#repeat` copy, false `#if` indexed by output line, enclosing-expression hole, listed once, code-unit order (`Mid, Zed, a`, which rejects `localeCompare`), null plain line. `:74`, `:81` and `:86` cover values and value, the rows filter, and out-of-body numbers including NaN and 4.5.
2. Agreement with `holeUses`: **pass**. `search-marks.test.ts:91` compares the name set with `holeUses` keys and the marked lines with lines 3 to 6. Its comment line naming `A or B or N` fails a word-scan tokenizer.
3. Handler posts `best[i].lineMap` on progress and done: **pass**. `search-worker-handler.test.ts:188` builds the expected value from each row's own point, asserts exactly one `done`, and asserts some row repeats a template line.
4. `SearchRunTemplate` body and formLines kept after a form edit: **pass** (`search-run.test.ts:87`, guarded by `:95`).
5. Panel marks come from the kept run: **pass**. `search-panel.test.ts:205` renames the hole and edits the body after the run, and asserts both callbacks get `searchLineMarks` for `best[0]`.
6. Page rules (respec 1): **pass**. These are unit tests of the pure helpers in `search-mark-state.test.ts`: show needs both key and text; arming on first show; unshown marks survive an edit and other selections; shown marks drop on edit or selection. Playwright adds `spec:916`, where the Backspace step shows "for good", and `spec:948`, where reselecting the member does not bring them back. Apply's own write: `spec:888` shows the marks after Apply.
7. Add to set round-trip only (respec 1): **pass**. `search-add-to-set.test.ts:89` tests canonical, blank line, spacing and trailing newline. The page wiring is `pages/apps/aoe4-build-order.tsx:687`. Playwright `spec:966` (non-round-trip leaves Apply's marks in place) and `spec:948` (round-trip shows).
8. Playwright Apply flow: **pass** by reading the tests (`spec:888-943`): exact lines, text read on hover and on the caret line, before the held simulate is released, both on one line, typing clears, second Apply, other entry, reload. Findings 1 and 2 are UI defects in the same flow that no test catches.
9. Playwright append path (respec 1): **pass** (`spec:948`, asserts the reopened text equals the best first, `spec:955`; failed save `spec:981`).
10. No marks and no annotations means no column; annotations-only unchanged: **pass** for the unit test (`build-text-editor.test.ts:30-45`). Whether the step annotation specs still pass is **unverified**: they are acceptance-test's to run, and review runs no acceptance tests.
11. Docs: **pass**, apart from finding 1. The new Apply and Add to set paragraphs and the line 20 additions match the code: `searchLineMarks`, `shownSearchMarks` and `settleSearchMarks`, `bestRoundTrips` at the page, the popover order of annotation then mark. The library README bullet is present. The exception is the line 20 sentence "leaving a hovered annotation clears the shading and the popover until the next caret move", which the mark popover contradicts (finding 1).
12. No INVARIANTS regressions: **pass**.

## Invariants touched

- A1 (game numbers from data): holds. No game number is added. The marker CSS has no game data.
- A2 (resources never negative): holds. No payment path is touched.
- A3 (determinism): holds. `searchLineMarks` and the mark-state helpers are pure. There is no clock or randomness, and the simulation path is unchanged.
- S1 (apps independent): holds. All imports stay within aoe4-build-order.

## Contract and scope

- Names match `design/M20.md` Search: `SearchLineMark`, `searchLineMarks(input)` signature, `SearchProgress.best[i].lineMap`, `SearchRunTemplate.body/formLines`, `onApply(text, duration, marks)`, `onAddToSet(text, duration, name, marks)`, the editor prop `searchMarks`, and the page `searchMarks` shape (as `PageSearchMarks`, with arming kept in a separate ref as Scope 5 allows).
- Nothing out of scope is implemented: no per-hole scores, line tracking, persistence or grammar change. No open question was answered with a constant.
- Pre-existing tests edited: `search-run.test.ts` template expectations, the `search-panel.test.ts` `template` helper and `view` split, and `search-test-helpers.ts acceptedEntry`. All fall under Scope 8 or Scope 2 (changed shape). No other assertion changed.
- Mutation record: `mutation-items.sh check` exited 0 with no output against `implementer-5` (hash current). I read the claim rows for the spec items and the unit items. Each names a failing assertion that checks its claim. Most of the claim rows for `spec:931` ("selecting another entry clears") show only through display, which hides the marks either way. The record's two-part break, which shows marks always and never clears, models a realistic "show until cleared" implementation, and the "for good" half is pinned by the `search-mark-state.test.ts:35` row. I accept it.

## Linter

`npx tsc --noEmit && npm run lint:dup`: clean (0 type errors, 0 clones over 277 files). The unit files of the diff (16 files, 655 tests) pass in the scratch.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so no bot ran.

## UI inspection

- Served the task checkout with `npx next dev` on port 3871 through `serve.py` and stopped it afterwards (port free).
- The script (`inspect.cjs`, then `inspect2.cjs` with R fixed at 3) loaded `/apps/aoe4-build-order` at 1280, 1200, 1800 and 375 px. On each it ran a two-hole search (V `6..25` on `at {V} vils build abbey`, R driving a `#repeat`), clicked Apply, and waited for the result. It then checked the states: after Apply, a marked cell hovered, the caret on a marked line, the caret plus hover on another marked line, and the caret on the line with both an annotation and a mark.
- Marked lines were exactly 6 and 45 (R=1), and 6 and 45-47 (R=3), matching the expected hole-driven lines.
- No clipping of the marker outside its cell, and no word-internal wraps. Popover text: `V=17 (6..25)` and `R=3 (3)`, the latter after the step's wait text.
- Marker over the time text on every marked line with a time, at every width: finding 2.
- Two overlapping popovers with caret plus hover: finding 1.
- Screenshots read: `caret-v-1280.png`, `v-cell-1280.png`, `two-pop-1280.png`, `col-1280.png`.

## Non-blocking notes

- `components/apps/aoe4-build-order/search-panel.tsx:119`: `bestApplication` is exported but used only in this file (`applyBest` and the Add to set handler). `applyBest` (`:365`) is a single-call-site helper, while the Add to set button inlines the same two lines. One shape for both would read better.
- `components/apps/aoe4-build-order/search-add-to-set.ts:31` types the order as `Parameters<typeof formatBuildOrderText>[0]`. `BuildOrder` from `lib/aoe4-build-order/schema.ts:570` is the named type the sibling code imports.
- `acceptance/aoe4-page-search.spec.ts:966` and `:981` repeat the `applied()` setup from the Apply describe (`:875`). It is two blocks, under the three-block rule. Moving `applied(page, blank)` to file scope would remove the copy.
- The New set path of Add to set (marks show when the user later selects the new build) has no Playwright case. It rests on the key and show-rule unit tests, as the implementer noted.
- When the caret line is scrolled out of view, a popover clamps to the top of the viewport, far from its line. This is the `AnnotationPopover` placement this diff does not change.

## Coverage

- Reviewed every file in the diff. Production: `search-marks.ts`, `worker-protocol.ts`, `search-worker-handler.ts`, `search-run.ts`, `search-panel.tsx`, `search-mark-state.ts`, `search-add-to-set.ts`, `build-text-editor.tsx`, `workbench.module.css`, `pages/apps/aoe4-build-order.tsx`. Docs: `docs/aoe4-build-order-ui.md`, `lib/aoe4-build-order/README.md`. Tests: all 8 unit files and the 7 Playwright cases.
- Checked `search-marks.ts`'s block scan against the parser's line grammar (`template.ts:387-430`), and confirmed both use the same `split('\n')` and head token.
- REPO.md checklist: Every diff and AoE4 build order sections applied: no helper copied from another module, `cn` used, no Bootstrap utility mixed with module CSS, screenshots at 1200, 1280 and 1800 (and 375). Combat, StarCraft, Shared code and golang sections do not apply.
- Not done by me: `npx next build` (the implementer's report records a passing build after the last production change), and the step annotation acceptance specs (acceptance-test's).

## Required fixes

- [ ] components/apps/aoe4-build-order/build-text-editor.tsx:45 - Show at most one mark popover, using the step annotations' last-input rule. Hold one popover line in `BuildTextEditor`: pointer enter sets the hovered line, pointer leave sets null, a caret move sets the caret line, blur sets null. Show the mark part only on that line, so that caret on one marked line plus hover on another gives exactly one popover, and leaving the cell gives none until the next caret move. Add the Playwright case: assert R >= 2 first; caret on the first repeat line gives 1 popover; hover the second gives 1 popover with its mark (2 before the fix); pointer to (0, 0) gives 0 (1 before the fix).
  criterion: new: With the caret on one marked line and the pointer then on another marked line's cell, exactly one annotation popover shows, reading the hovered line's mark; moving the pointer off the cell shows none until the next caret move (Playwright, on a #repeat of at least two copies).
- [ ] components/apps/aoe4-build-order/workbench.module.css:98 - Draw the mark so it covers none of the step's started-time text in the 4.7ch column, for example a bottom bar or underline on the cell instead of an absolute glyph over the right edge. Add the Playwright check: after the result is current, assert the times span text is non-empty, then read the times text range rect and the marker rect in one evaluate under `expect.poll` and assert they do not intersect (today they intersect by about 4 px on `3:40` and 11 px on `11:21`).
  criterion: new: On a line that has both a step annotation and a search mark, the marker covers none of the step's started-time text (Playwright, the text's range rect and the marker's rect read in one evaluate do not intersect).

## Verdict
verdict: REQUEST_CHANGES
tip: a01591d64bf9a1b75895142056f7c3ef66f820dc
text-only: no
