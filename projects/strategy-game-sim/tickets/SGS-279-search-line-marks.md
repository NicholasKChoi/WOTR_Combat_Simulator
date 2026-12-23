# SGS-279: Mark the template-driven lines of a build applied from Search

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M20
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (their paths match the files this change touches; it reads no game number, touches no payment check and adds no randomness or clock)
- **Unverified assumptions**: a Web Worker `postMessage` structured-clones `best[i].lineMap` (a plain number array) as data, which only the Playwright run on the real worker exercises (unit tests call the handler directly)
- **LOC estimate**: 220 (new `search/search-marks.ts` ~60, protocol and handler ~10, `search-run.ts` template fields ~8, panel callbacks ~25, page `searchMarks` state and clearing ~50, editor mark column and its popover text ~65; tests, CSS and docs excluded)
- **Depends on**: SGS-275
- **On merge**: CONTEXT.md Key surfaces: add `SearchLineMark` and `searchLineMarks` (`lib/aoe4-build-order/search/search-marks.ts`), beside design/M20.md
- **Source**: design/M20.md Search (`SearchLineMark`, `searchLineMarks`, `SearchProgress.best[i].lineMap`, `SearchRunTemplate`) and Behavior rules "marks"; plan M20-20261222 outline F, Q13 and Q14; criteria M20.5 (marks), M20.6

## Context

After Apply or Add to set the owner holds a build with every hole already replaced by a number and cannot tell which lines came from a hole or what value each hole took. This marks, in the text view's annotation column, each line a hole drives with `NAME=value (values)` per use, until the text changes or another entry is selected.

## Scope

All in the aoe4-build-order component. The ticket changes no result a search computes and no request or saved record; marks live only in page state and are not kept across a reload.

1. `lib/aoe4-build-order/search/search-marks.ts` (new, browser-safe, no `node:*`): export `SearchLineMark = { uses: { name: string; value: number; values: string }[] }` and `searchLineMarks(input: { body: string; formLines: number; lineMap: readonly number[]; point: SearchPoint; holes: readonly { name: string; values: string }[] }): (SearchLineMark | null)[]`. One entry per output line (`lineMap` has one number per output line, each a whole-template line number; `body line = lineMap[i] - formLines`). An entry lists the holes used on that body line plus the hole of every enclosing `#if` or `#repeat` block (an enclosing block's own expression names), sorted by hole name in code-unit order, one use per hole however many times it appears; `value` is `point[name]`, `values` is the matching `holes` row's values text as searched (the row name trimmed). A line with no such hole is null. Only names that have a `holes` row are listed. Take the uses per body line from `holeUses(body)` (SGS-275: `Map<name, { lines, count }>`, `lines` the distinct 1-based body lines) so no second expression grammar exists, and find the enclosing blocks by scanning the body's `#if`/`#repeat`/`#end` lines. It never throws on a `lineMap` entry outside the body (that output line is null).
2. `lib/aoe4-build-order/search/worker-protocol.ts` and `components/apps/aoe4-build-order/search-worker-handler.ts`: each `SearchProgress.best[i]` gains `lineMap: number[]` (from `expandSearchTemplate`'s result). `insertBest` already expands the text for an entering candidate and drops `lineMap`; keep it on the row. Every progress post and the `done` post carry it. Any `SearchProgress` literal in source or test helpers whose `best` rows lack the field gets it (rule: a literal the typecheck flags; examples `acceptedEntry` in `search-test-helpers.ts`, `search-worker-handler.test.ts`).
3. `components/apps/aoe4-build-order/search-run.ts`: `SearchRunTemplate` gains `body: string` and `formLines: number`, set in `start` from the body given and `composeSearchTemplate(form, body).formLines`. Every `SearchRunTemplate` literal in tests gains them (examples: `search-run.test.ts` expectations, the `template` helper in `search-panel.test.ts`).
4. `components/apps/aoe4-build-order/search-panel.tsx`: `onApply` becomes `(text, durationSeconds, marks)` and `onAddToSet` `(text, durationSeconds, name, marks)` (the prop name `onAddToSet` stays), in both `SearchPanelViewProps` and `SearchPanelProps`. `marks` is `searchLineMarks` for the kept run's `progress.best[0]`, with the run template's `body` and `formLines`, the row's `lineMap` and `candidate.point`, and `holes` from `template.form.holes` (so the marks describe the searched run, not the form as edited since). It is computed at click time from the same row whose `text` is sent.
5. `pages/apps/aoe4-build-order.tsx`: `applySearch(text, durationSeconds, marks)` and `addSearchBest(text, durationSeconds, formName, marks)`; state `searchMarks: { key: string; text: string; lines: (SearchLineMark | null)[] } | null`, passed to `BuildTextEditor` as the new prop `searchMarks`.
   - Apply sets it keyed to the selected entry (`selected`) with `text` the applied text.
   - Add to set sets it after the named build is saved, keyed to the new build's library entry key (`entryKey.named(response.id)`) with `text` the added text, on every plan (append, new set); nothing is set when the save fails or the discard prompt is declined. On the append path the set reopens with the new build active through `startOpenSet(..., { preferred: newId })`, which is when its marks first show; on the new-set path they show when the user selects that build.
   - Plan Q14 decides when marks show and clear: the editor shows `searchMarks.lines` only while `selected === searchMarks.key` and the editor text equals `searchMarks.text`. The page sets `searchMarks` to null on the first change of the editor text away from `searchMarks.text`, and when `selected` changes away from `searchMarks.key` after it had equalled it (so Add to set marks, whose key differs from the selected entry when they are set, survive until the new entry has been selected and then left). They do not come back after clearing. Applying again replaces them.
   - The clear must not fire for the text the Apply itself writes (`applySearch` calls `editText` with the marked text).
6. `components/apps/aoe4-build-order/build-text-editor.tsx` (new prop `searchMarks: readonly (SearchLineMark | null)[] | null`, the page passes `searchMarks.lines` while the show rule holds and null otherwise) with `step-annotation.module.css` or `workbench.module.css` (the annotation column `.annotations` is a fixed `4.7ch` column with hidden overflow): the annotation `<ol>` renders when annotations or marks exist (today `annotations !== null` only), so marks show before a run result arrives. A marked line's cell carries a short marker in the column and its full text, one `NAME=value (values)` per use in the mark's order, shown at once through the existing `AnnotationPopover` when the cell is hovered or the textarea caret is on that line (the same two inputs the step annotations use; the cells stay unfocusable). A line with both a step annotation and a mark shows both. Marker, cell testid (for example `build-order-line-mark`) and CSS are the implementer's.
7. Docs the change makes untrue or incomplete (searched `docs/`, `README.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`, `page-help.tsx`, `CONTEXT.md`; each statement, not the replacement text):
   - `docs/aoe4-build-order-ui.md` "Searching from the page", the Apply paragraph (`Apply (enabled once a row exists ...`: it says Apply sets only the duration and the editor text) and the Add to set paragraph (`Add to set saves the best row ...`: it says the editor does not change; the marks show when the new build is next selected or its set reopens): state the marks, their text, when they show and clear, and that they are not kept across a reload.
   - Line 20 of the same doc, the text view annotation paragraph (`After a result, the text view also shows an annotation for each step line in a second gutter ...`): it says the column appears only after a result; it must say it also appears for marks and describe the mark cell and its popover text.
   - `lib/aoe4-build-order/README.md` Build search list: add a `search/search-marks.ts` bullet; the `worker-protocol.ts` bullet names `SearchProgress` and stays true. `docs/aoe4-build-order-search.md`, `ARCHITECTURE.md`, `page-help.tsx` and CONTEXT.md describe no Apply or annotation-column behavior and stay unchanged (CONTEXT.md gets the On merge line).
8. Existing tests (searched `components/apps/aoe4-build-order/*.test.ts`, `acceptance/`): a test of a changed shape gets the new value (the `SearchRunTemplate` and `best` row fields, the `onApply`/`onAddToSet` calls in `search-panel.test.ts` that assert arguments, the handler progress equality tests that compare whole `best` rows); every other test keeps its expected value. The step annotation Playwright specs (`aoe4-step-annotations.spec.ts`, `aoe4-compact-view.spec.ts`, `aoe4-editor-width.spec.ts`) keep their expectations: with no marks the editor renders exactly as today.

**Out of scope:** per-hole scores, the hole use highlight, saving the template (other M20 tickets); keeping marks through edits by tracking lines, or after a reload (design Defaults); marks in the step table; changes to the grammar, `parseSearchTemplate` or the search itself.

## Diagrams

Crosses the worker, the Search panel, the page and the editor.

```mermaid
flowchart LR
  W[search worker] -->|best.lineMap, candidate.point| SP[SearchPanel]
  SP -->|searchLineMarks at click: text, marks| PG[page applySearch / addSearchBest]
  PG -->|searchMarks when key and text match| E[BuildTextEditor annotation column]
  E -->|edit or other entry selected| PG
```

## Acceptance criteria

- [ ] `searchLineMarks` unit table, each row failing on a wrong implementation: a hole used on a plain line marks only that output line with `{ name, value, values }`; a line inside a `#repeat` body marks every copy; a false `#if` writes no output line, so no entry exists for its body and the lines after it keep their own marks (the `lineMap` indexing is by output line); a hole used only in an enclosing `#if` or `#repeat` expression marks every line written inside that block; a hole used on a line and in its enclosing block is listed once; several holes on one line are listed in code-unit name order whatever their order in the line or the rows; a plain line is null; a `lineMap` number that falls outside the body gives null and does not throw; `values` is the row's text as searched and `value` comes from the point.
- [ ] `searchLineMarks` agrees with the parser's reading: for a fixture template that parses and expands, the set of body lines carrying a hole (directly or through an enclosing block) matches what `holeUses` lists (a test fails if `searchLineMarks` used its own tokenizer, for example reading `and` or a number as a name).
- [ ] The worker handler posts `best[i].lineMap` on a progress post and on `done`, equal to the `lineMap` of `expandSearchTemplate` for that row's point (a test builds the expected value from the row's own point), with a `#repeat` or `#if` body so a line number differs from its output position.
- [ ] `SearchRunTemplate` carries the searched `body` and the `formLines` of the composed template after `start`, and a form edit after the run does not change them (a test edits the form after `start` and reads the run's template).
- [ ] The panel passes marks computed from the kept run, not the live form: with a hole row renamed after the run, Apply and Add to set still send marks for the searched hole name; with a run whose best row has marks, `onApply` and `onAddToSet` receive the same marks array as `searchLineMarks` gives for `best[0]`.
- [ ] Page rules, as unit tests of a pure helper or the Playwright cases below: the editor shows marks only while the selected key equals the marks' key and the editor text equals the marks' text; a first edit of the text, or selecting another entry after the marks showed, clears them for good (selecting the original entry again does not bring them back); Add to set marks, keyed to a build not yet selected, are not cleared before that build is selected; Apply's own write of the applied text does not clear them.
- [ ] Playwright (the Search page spec), with a template of two holes where one drives a `#repeat` count and the other a single line: after Run and Apply the text view shows a mark on exactly the hole-driven lines, reading `NAME=value (values)` per use in name order (read from the popover text on hover and on the caret line), the value being the one the applied build has, and plain lines show none; the marks are present before any simulate result arrives (hold the simulate request) and the annotation column also shows for a line carrying both; typing one character in the textarea clears them and a second Apply shows them again; selecting another entry clears them; a reload shows none.
- [ ] Playwright: Add to set on the append path (an owned open set) shows the marks on the reopened new member without further action, and selecting another member and back does not show them again; a failed save shows no marks.
- [ ] With no marks and no annotations the editor renders no annotation column, and with annotations only it renders as before (the step annotation specs keep passing).
- [ ] `docs/aoe4-build-order-ui.md` states the marks as listed in Scope, and no sentence in that doc says the annotation column appears only after a result or that Apply or Add to set changes nothing but the text and duration (review reads the text against the code); the library README's Build search list names the new marks module.
- [ ] No INVARIANTS.md regressions

## Open questions

none
