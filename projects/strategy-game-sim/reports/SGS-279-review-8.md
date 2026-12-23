# SGS-279 review (8)

- Ticket: SGS-279, Mark the template-driven lines of a build applied from Search (Feature, risk standard, M20). This is a full review after Rework 1. Review 6 bounced tip `a01591d` on two UI defects.
- Branch `sgs-279-search-line-marks`, tip `1dd037607bef94e1574309c4873efadbf190d27f`, with two commits on `origin/main` (d758cfe): `a01591d` (the feature) and `1dd0376` (the rework).
- Scratch: `review-sgs-279-search-line-marks`. Diffs read: `git diff origin/main...HEAD` (21 files) and `git diff a01591d..HEAD` (4 files: `build-text-editor.tsx`, `workbench.module.css`, `docs/aoe4-build-order-ui.md`, `acceptance/aoe4-page-search.spec.ts`).

## Blocking findings

None.

## Rework 1 Required fixes

1. `build-text-editor.tsx:45` (two mark popovers at once): **fixed**.
   - `BuildTextEditor` now holds one `popoverLine` (`:81`). Pointer enter sets it to the cell's line (`:62`), pointer leave sets null (`:66`), a caret move sets the caret line (`:89`), and blur sets null (`:149`).
   - `AnnotationLine` shows the mark part only when `popoverLine === line` (`:45`, `:120`). The per-cell `hovered` state is gone.
   - The step-annotation part still follows `activeStep`, and the same handlers set it. In the text view only the editor sets `activeStep`: `Results` only reads it, and the step table is a different view. So the two parts cannot land on different lines.
   - The inspection confirms it at every width (see UI inspection): exactly one popover, the hovered line's, and none after the pointer leaves.
2. `workbench.module.css:98` (marker over the started time): **fixed**.
   - `.lineMark` is now a 3 px bar on the cell's bottom edge (`left: 0; right: 0; bottom: 0`), and the span carries no glyph.
   - Measured at every width: the bar sits 1.6 px below the time text's range rect on `3:40`, `11:21` and `11:41`. It does not intersect the text and stays inside its cell.
3. Dictated tests: both present and both able to fail.
   - `spec:1014` asserts `R >= 2` (`:1016`) first. Then: caret on the first repeat line gives 1 popover (`:1019`); hovering the second still gives 1 (`:1021`) and reads its mark (`:1022`); a single evaluate under `expect.poll` shows the popover is nearer the hovered line than the caret line (`:1032`); the pointer at (0, 0) gives 0 (`:1034`).
   - The two repeat lines read the same `R=n (2..3)` text, so `:1032` is the assertion that tells them apart. It runs while the simulate request is held, so the popover holds only the mark and sits level with its line. The implementer's note on why (a taller popover clamps to the viewport bottom) matches what I measured with a current result: the popover sat at top 817, the caret line at 827, the hovered line at 850.
   - `spec:1037` first asserts status `current` and an `m:ss` started time on every marked line. It then reads the text range rects and the marker rects in one evaluate under `expect.poll` (LESSONS.md layout rule) and expects no intersection.

## Acceptance criteria

1. `searchLineMarks` unit table: **pass** (`search-marks.test.ts:35-72`, `:74`, `:81`, `:86`). Unchanged since review 6.
2. Agreement with `holeUses`: **pass** (`search-marks.test.ts:91`).
3. Handler posts `best[i].lineMap` on progress and `done`: **pass** (`search-worker-handler.test.ts:188`). The expected value is built from each row's own point, and a repeated template line is asserted.
4. `SearchRunTemplate` body and formLines survive a form edit: **pass** (`search-run.test.ts:87`, guarded by `:95`).
5. Panel marks come from the kept run: **pass** (`search-panel.test.ts:205`, which renames the hole after the run).
6. Page rules (respec 1): **pass**. Unit tests in `search-mark-state.test.ts` cover the show rule, arming, unshown marks surviving an edit or a selection, and shown marks dropping for good. The Playwright cases are `spec:916` and `spec:948`, and Apply's own write is `spec:888`.
7. Add to set round-trip only (respec 1): **pass**.
   - `search-add-to-set.test.ts:89` covers a canonical text, a blank line, spacing and a trailing newline.
   - The page wiring is `pages/apps/aoe4-build-order.tsx:687`.
   - Playwright: `spec:966` and `spec:948`.
8. Playwright Apply flow: **pass** by reading `spec:888-943`. The hover and caret-line claims were re-mutated against the new popover code (implementer-7 rows for `:888`, `:901`, `:903`, `:905`, `:907`).
9. Playwright append path (respec 1): **pass** (`spec:948`, whose reopened text equals the best at `:955`; failed save at `spec:981`).
10. No column without annotations and marks, annotations-only unchanged: **pass** for the unit tests (`build-text-editor.test.ts:30-45`). Whether the step annotation acceptance specs still pass is **unverified**: they are acceptance-test's to run. The rework touches the cells they cover only through the pointer handlers and the popover-line state. The step popover still follows `active`, as before.
11. Docs: **pass**.
    - The line 20 sentence now names the bar "along the bottom edge of its gutter cell, below the step annotation's times", which matches `.lineMark` and the measurement.
    - It adds "the last of the two inputs winning as described below", and the later sentence "leaving a hovered annotation clears the shading and the popover until the next caret move, and blurring the textarea clears both" is now true of the mark part (`:66`, `:149`).
    - No sentence says the column appears only after a result, or that Apply or Add to set changes only the text and duration.
    - The library README bullet is present.
12. Caret on one marked line plus hover on another gives exactly one popover, the hovered line's, and leaving gives none (rework 1): **pass**. Covered by `spec:1014` and the inspection.
13. Marker covers none of the started time (rework 1): **pass**. Covered by `spec:1037` and the inspection.
14. No INVARIANTS regressions: **pass**.

## Invariants touched

- A1 (game numbers from data): holds. The diff adds no game number, and the bar's CSS holds no game data.
- A2 (resources never negative): holds. No payment path is touched.
- A3 (determinism): holds. `searchLineMarks` and the mark-state helpers are pure. The popover line is UI state only, and the simulation path is unchanged.
- S1 (apps independent): holds. Every import stays inside aoe4-build-order.

## Contract and scope

- Names match `design/M20.md` Search and Scope 1-6: `SearchLineMark`, `searchLineMarks(input)`, `SearchProgress.best[i].lineMap`, `SearchRunTemplate.body/formLines`, `onApply(text, duration, marks)`, `onAddToSet(text, duration, name, marks)`, and the editor prop `searchMarks`. The page's `searchMarks` shape is kept, with arming in a separate ref.
- Nothing out of scope is implemented: no per-hole scores, line tracking, persistence or grammar change. No open question was answered with an invented constant.
- Pre-existing tests: the rework edits none. Its helper changes (`fillMarkTemplate`, `markedSearch`, `bestOfMarkSearch` taking hole rows) are in helpers this ticket added, and with the default arguments they behave as before.
- Mutation record: `mutation-items.sh check <task checkout> origin/main implementer-5 implementer-7` exited 0 with no output, and the hash is current.
  - I read the claim rows for `spec:1014` (caret-line popover, one popover on hover, the hovered line's, none on leave) and `spec:1037`. Each names the assertion that checks its claim.
  - The per-cell `hovered || markPopover` break and the "caret wins over hover" break are the rejected alternatives, written as working implementations.
  - Report-5 rows whose break is in `build-text-editor.tsx` and was not re-run still stand. They break the mark index, `markDetailText`, the column condition and the mark span's presence, and none of that code changed in the rework.

## Linter

`npx tsc --noEmit && npm run lint:dup`: clean (0 type errors, 0 clones over 277 files). The 7 unit files of the diff (155 tests) pass in the scratch. `npx next build` passes in the scratch.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so no bot ran.

## UI inspection

- Setup: served the task checkout with `npx next dev -p 3877` through `serve.py`, then stopped it (port free; task checkout status clean, tip unchanged).
- The script (`inspect.cjs` in the scratch dir) loaded `/apps/aoe4-build-order` at 1280, 1200, 1800 and 375 px. On each width it:
  - ran the two-hole search (V `6..25` on `at {V} vils build abbey`, R `2..3` driving a `#repeat`) and clicked Apply;
  - waited for a current result, then checked: after Apply; caret on the V line; caret on the first repeat line; caret there plus hover on the second repeat cell; pointer moved away.
- Marked lines were 6, 45 and 46 at every width (R=2), exactly the hole-driven lines.
- Clipping: none. No annotation cell overflows its box, and every mark bar lies inside its cell (38.4 px of the 42.4 px cell, 3 px high, `rgb(255, 193, 7)`).
- Mark against time text: no intersection on any marked line at any width (gap 1.6 px).
- Popovers:
  - caret on line 6: 1 popover, `V=17 (6..25)`;
  - caret on line 45: 1 popover, line 45's wait text plus `R=2 (2..3)`;
  - caret on 45 plus hover on 46: exactly 1 popover, line 46's (`Waited 0:20. ...` plus `R=2 (2..3)`), inside the viewport, with no overlaps;
  - pointer moved away: 0 popovers.
- Mid-word wraps: none, in popovers or cells.
- Screenshots read:
  - `cells-1280.png`: bars under `11:21` and `11:41`, with the times fully readable;
  - `caret-hover-1280.png`: a single popover;
  - `caret-v-375.png`: the bar under `3:40`. At 375 px the popover falls back below the line over the text, which is the documented fallback below the supported width.

## Non-blocking notes

- `docs/aoe4-build-order-ui.md:297` (Apply paragraph) says each line "gets a bar under its gutter cell". The bar is drawn inside the cell along its bottom edge, under the times, as line 20 says. "a bar along the bottom of its gutter cell" would match line 20 exactly. The difference is not visible to a reader, so this is not blocking.
- `workbench.module.css:98`: the new comment mostly restates the rule's properties. Its one useful fact, that the bar sits below the started time rather than over it, could stand alone.
- Carried from review 6, unchanged:
  - `search-panel.tsx:119`: `bestApplication` is exported but used only in its own file, and Apply and Add to set use it in two shapes (`applyBest` against an inline handler).
  - `search-add-to-set.ts:31` types the order as `Parameters<typeof formatBuildOrderText>[0]` where `BuildOrder` from `schema.ts` is the named type.
  - The New set path of Add to set has no Playwright case.
  - A popover for a caret line scrolled out of view clamps to the top of the viewport. That is existing `AnnotationPopover` placement.
- `acceptance/aoe4-page-search.spec.ts`: `appliedRepeat` (`:1002`) is a third Apply-setup helper beside `applied` (`:878`). It differs in the hole rows and in holding the simulate request, so it is not a copy, but the two could share one parametrised helper.

## Coverage

- Files reviewed: all 21 files of the diff.
  - Production: `search-marks.ts`, `worker-protocol.ts`, `search-worker-handler.ts`, `search-run.ts`, `search-panel.tsx`, `search-mark-state.ts`, `search-add-to-set.ts`, `build-text-editor.tsx`, `workbench.module.css`, `pages/apps/aoe4-build-order.tsx`.
  - Docs: `docs/aoe4-build-order-ui.md`, `lib/aoe4-build-order/README.md`.
  - Tests: the 8 unit and helper files, plus the 9 Playwright cases (7 from the first pass, 2 from the rework).
  - The rework delta was read line by line. The rest was rechecked against review 6 and is unchanged since `a01591d`.
- `activeStep` producers: checked by grep (`pages/apps/aoe4-build-order.tsx:276`, `results.tsx`, `step-table.tsx`). In the text view only the editor sets it.
- REPO.md checklist:
  - Every diff: `next build` run, and the page loaded and exercised through its flow.
  - AoE4 build order: no copied helper; `cn` kept; no Bootstrap utility mixed with module CSS; screenshots at 1200, 1280 and 1800 (and 375); no horizontal overflow or overlapping labels in the editor column.
  - Combat, StarCraft, Shared code and golang sections do not apply.
- Not run by me: the step annotation acceptance specs and the Search spec. They belong to acceptance-test, and review runs no acceptance tests.
- The LSP tool was not available. Callers of `onApply`/`onAddToSet` and of `BuildTextEditor` were checked by grep and by the typecheck.

## Verdict
verdict: APPROVE
tip: 1dd037607bef94e1574309c4873efadbf190d27f
