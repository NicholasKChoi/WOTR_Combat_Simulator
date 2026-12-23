# SGS-279 implementer report (7)

- Ticket: SGS-279, Mark the template-driven lines of a build applied from Search. Rework 1 (from `SGS-279-review-6.md`). Both Required-fixes items are done and ticked in the ticket.
- Branch: `sgs-279-search-line-marks`, two commits on `origin/main` (d758cfe). Not pushed.
- Tip SHA: `1dd037607bef94e1574309c4873efadbf190d27f` (new commit on top of `a01591d`).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-279-search-line-marks`
- Checkout call: `checkout.sh task` reused the checkout at `a01591d`. There was no `origin/sgs-279-search-line-marks` ref before the call, so the own-commit check was skipped (common.md Skips). The tip did not change.

## Files touched

- `components/apps/aoe4-build-order/build-text-editor.tsx`: `BuildTextEditor` now holds one `popoverLine` (it replaces `caretLine`). Pointer enter on a cell sets it to that line, pointer leave sets null, a caret move sets the caret line, and blur sets null. `AnnotationLine` shows the mark part of the popover only when `markPopover` is set (`popoverLine === line`), and it no longer has its own `hovered` state. The mark span is now empty, with no `◆` glyph.
- `components/apps/aoe4-build-order/workbench.module.css`: `.lineMark` is now a 3 px warning-coloured bar along the bottom edge of the cell (`left: 0; right: 0; bottom: 0`). It used to be an absolute glyph at the top right.
- `docs/aoe4-build-order-ui.md`: the line 20 mark sentence and the Apply paragraph now describe the bar and the last-input rule.
- `acceptance/aoe4-page-search.spec.ts`: `fillMarkTemplate`, `markedSearch` and `bestOfMarkSearch` take the hole rows (default `MARK_HOLES`), and `markText` reads the values text from them. The lines stay where they were, so the earlier items do not move. A new describe, `search marks on adjacent lines`, sits at the end of the file and has the two dictated cases.
- `tickets/SGS-279-search-line-marks.md`: ticked the two Rework 1 boxes.

## Tests

- `npm test` (full suite): 148 files passed, 1 skipped (the live blob file). 4955 tests passed, 2 skipped (the two `BLOB_LIVE` tests that REPO.md names).
- Invariants the new cases encode:
  - With the caret on one marked line and the pointer on another marked cell, exactly one popover shows. It reads the hovered line's mark and sits level with the hovered line.
  - Moving the pointer off the cell leaves no popover until the next caret move.
  - On every marked line with a step annotation, the marker's rect does not intersect the started time's text range rect.
- Acceptance spec file edited: `acceptance/aoe4-page-search.spec.ts`.
  - Single-file command, one `run-command.py` call with setup first: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup >/dev/null && npx playwright test acceptance/aoe4-page-search.spec.ts --reporter=line`.
  - Result at the final tip: 41 passed (the 39 from report 5 plus the 2 new cases).
  - I ran no other spec file. The step annotation specs are acceptance-test's to run.
- Cases added:
  - `spec:1014`: R values `2..3`, and it asserts `R >= 2` first. The caret goes on the first repeat line and 1 popover shows. Hovering the second repeat cell still shows 1 popover; its text contains `R=<n> (2..3)`, and its top is nearer the hovered cell than the caret cell (one evaluate under `expect.poll`). Moving the pointer to (0, 0) shows 0.
    - The simulate request is held in this case. Once a result arrives, the popover also holds the step's wait text and becomes tall enough to be clamped to the viewport bottom. Both candidate popovers then sit at the same top, so the position could not tell the two lines apart (seen in a debug run: popover top 636.9 with cells at 646.8 and 670.5).
  - `spec:1037`: it releases the held request, waits for status `current`, and asserts every marked line's `step-started` reads `m:ss`. It then reads the started text's range rect and the marker's rect for each marked line in one evaluate under `expect.poll`, and expects no intersection.

## Pre-existing tests edited

- None that predate this ticket. The spec helpers I changed (`fillMarkTemplate`, `markedSearch`, `bestOfMarkSearch`) were added by this ticket's first pass. With the default arguments, their behaviour is unchanged.

## Doc claims

Each claim was reread against the code at the tip.

- `docs/aoe4-build-order-ui.md` line 20: "A line a search mark describes also carries a warning-coloured bar along the bottom edge of its gutter cell, below the step annotation's times when the line has one, and the same popover (on hover of the cell or the caret on the line, at once, the last of the two inputs winning as described below) lists the mark, ..."
  - The bar: `workbench.module.css:.lineMark` (`bottom: 0; left: 0; right: 0; height: 3px; background: var(--bs-warning ...)`).
  - "Below the step annotation's times": `spec:1056` passes, with no intersection.
  - The last input wins: `build-text-editor.tsx` `onPointerEnter`/`onPointerLeave` call `onPopoverLineChange(line | null)`, `onCaret` calls `setPopoverLine(caret)`, and `onBlur` calls `setPopoverLine(null)`.
  - The existing sentence "leaving a hovered annotation clears the shading and the popover until the next caret move" is now true for the mark part as well (`spec:1034`).
- Same doc, Apply paragraph: "each line a hole drives gets a bar under its gutter cell and a popover line `NAME=value (values)` ..." This is the same `.lineMark` span, rendered when `mark !== null` (`AnnotationLine`).

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` run: `at 1dd037607bef94e1574309c4873efadbf190d27f 2bee471837ae6007`

- Where the checks ran: the `mutate-SGS-279` scratch (`checkout.sh scratch ... mutate-SGS-279 sgs-279-search-line-marks sgs-279-search-line-marks`) at tip `1dd0376`. The task checkout had no uncommitted changes, so there was nothing to copy into the scratch.
- Provisioning: `bash .../bin/link-node-modules.sh . && npm run acceptance:setup`. Each break's run was one `run-command.py <scratch>` command: `npm run acceptance:setup >/dev/null && npx playwright test acceptance/aoe4-page-search.spec.ts --reporter=line -g '<test>'`.
- How breaks were applied: a script made each break, ran the test, then ran `git checkout -- <files>` and `git diff --exit-code`. It printed `RESET clean` after every break.
- `tree-record.py` on the task checkout before the scratch and after removing it: empty status listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. The two match.
- Scope of this table: this rework report holds only the rows I re-ran.
  - The new items.
  - The report 5 items whose break was in the popover code this rework rewrote: `spec:888` (its caret-line and hover claims), `:901`, `:903`, `:905` and `:907`.
  - Every other item's row in `SGS-279-implementer-5.md` still stands, because its test lines and the production lines it breaks did not change.
- "spec" below means `acceptance/aoe4-page-search.spec.ts`, and "editor" means `components/apps/aoe4-build-order/build-text-editor.tsx`.

| item | break (file:line, change) | alternative | failing line |
|------|---------------------------|-------------|--------------|
| acceptance/aoe4-page-search.spec.ts:1009 | `search-panel.tsx:125` `text: \`${best.text} \`` | | spec:1009 |
| acceptance/aoe4-page-search.spec.ts:1010 | `search-marks.ts:47` `[line, ...blocks[line - 1]]` to `[line]` (repeat lines unmarked; 1 mark, expected 3) | | spec:1010 |
| acceptance/aoe4-page-search.spec.ts:1014 | editor: back to per-cell `hovered` state, mark part shown on `hovered \|\| markPopover`, pointer events set `hovered` only (the pre-rework rule) | each cell decides alone | spec:1021 |
| claim acceptance/aoe4-page-search.spec.ts:1014 with the caret on one marked line (one popover) | editor:89 `setPopoverLine(caret)` to `setPopoverLine(null)` (got 0) | | spec:1019 |
| claim acceptance/aoe4-page-search.spec.ts:1014 hovering another shows one popover | the per-cell break above (got 2) | each cell decides alone | spec:1021 |
| claim acceptance/aoe4-page-search.spec.ts:1014 the hovered line's | editor:62 drop `onPopoverLineChange(line)` (the caret line keeps the popover; same text, wrong line) | caret wins over hover | spec:1032 |
| claim acceptance/aoe4-page-search.spec.ts:1014 leaving the cell shows none | editor:66 drop `onPopoverLineChange(null)` (got 1) | hover sticks after leave | spec:1034 |
| acceptance/aoe4-page-search.spec.ts:1016 | spec:999 test fixture `R` values `2..3` to `1..1` | | spec:1016 |
| acceptance/aoe4-page-search.spec.ts:1019 | editor:89 `setPopoverLine(null)` on a caret move | | spec:1019 |
| acceptance/aoe4-page-search.spec.ts:1021 | the per-cell break (Expected 1, Received 2) | each cell decides alone | spec:1021 |
| acceptance/aoe4-page-search.spec.ts:1022 | editor:38 `markDetailText` `${name}=${value}` to `${name}:${value}` (Received `R:2 (2..3)`) | | spec:1022 |
| acceptance/aoe4-page-search.spec.ts:1032 | editor:62 drop `onPopoverLineChange(line)` | caret wins over hover | spec:1032 |
| acceptance/aoe4-page-search.spec.ts:1034 | editor:66 drop `onPopoverLineChange(null)` (Expected 0, Received 1) | | spec:1034 |
| acceptance/aoe4-page-search.spec.ts:1037 | `workbench.module.css:.lineMark` back to the absolute top-right glyph, and the editor span holds `◆` again | glyph over the cell's right edge | spec:1056 |
| claim acceptance/aoe4-page-search.spec.ts:1037 the mark covers none of the started time on a line with a step annotation | the same glyph break | glyph over the cell's right edge | spec:1056 |
| acceptance/aoe4-page-search.spec.ts:1040 | spec:1039 test fixture: drop `release()` (status stays `updating`) | | spec:1040 |
| acceptance/aoe4-page-search.spec.ts:1056 | the glyph break | glyph over the cell's right edge | spec:1056 |
| claim acceptance/aoe4-page-search.spec.ts:888 on hover | editor:62 drop `onPopoverLineChange(line)` (no popover on hover) | | spec:903 |
| claim acceptance/aoe4-page-search.spec.ts:888 on the caret line | editor:89 `setPopoverLine(null)` on a caret move | | spec:905 |
| acceptance/aoe4-page-search.spec.ts:901 | editor:45 `mark !== null && markPopover` to `mark !== null && true` (Received 2) | | spec:901 |
| acceptance/aoe4-page-search.spec.ts:903 | editor:62 drop `onPopoverLineChange(line)` | | spec:903 |
| acceptance/aoe4-page-search.spec.ts:905 | editor:89 `setPopoverLine(null)` | | spec:905 |
| acceptance/aoe4-page-search.spec.ts:907 | editor:89 `setPopoverLine((current) => current ?? caret)` (the earlier line keeps the popover) | | spec:907 |

- The `spec:1022` break ran in a second `mutate-SGS-279` scratch at the same tip, with the same provisioning. `tree-record.py` before and after gave an empty listing and hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times.

## Codegen, build, lint

- Codegen: none set.
- Build: `bash .../bin/link-node-modules.sh . && npx next build` passed at the final production code.
- Lint (`npx tsc --noEmit && npm run lint:dup`): zero type errors, 0 clones (277 files).
- Every stage ran. No acceptance spec was blocked.

## Invariant check

- A1: no game number was added. The bar's CSS holds no game data.
- A2: no payment path was touched.
- A3: no randomness or clock was added. The popover line is UI state only.
- S1: no cross-app import.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `build-text-editor.tsx`: two mark popovers showed at once with the caret on one marked line and the pointer on another, and the caret line's popover stayed after the pointer left. Test: `spec:1014`.
- `workbench.module.css`: the mark covered the end of the started time. Test: `spec:1037`.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 1dd037607bef94e1574309c4873efadbf190d27f
