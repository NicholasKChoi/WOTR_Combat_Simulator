# SGS-279 implementer report (5)

- Ticket: SGS-279, Mark the template-driven lines of a build applied from Search (first implementation pass, not a rework).
- Branch: `sgs-279-search-line-marks`, one commit on `origin/main` (d758cfe), not pushed.
- Tip SHA: `a01591d64bf9a1b75895142056f7c3ef66f820dc`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-279-search-line-marks`
- Checkout call: it created the checkout (no pre-existing one), so no pre-call record and no own-commit check applied.

## Files touched

- `lib/aoe4-build-order/search/search-marks.ts` (new): `SearchLineMark`, `searchLineMarks`; reads uses from `holeUses`, finds enclosing `#if`/`#repeat` by scanning `#if`/`#repeat`/`#end` lines.
- `lib/aoe4-build-order/search/search-marks.test.ts` (new): unit table and edge cases.
- `lib/aoe4-build-order/search/worker-protocol.ts`: `SearchProgress.best[i].lineMap: number[]`.
- `components/apps/aoe4-build-order/search-worker-handler.ts`: `insertBest` keeps `lineMap` on the row (snapshots copy it onto every progress post and `done`).
- `components/apps/aoe4-build-order/search-run.ts`: `SearchRunTemplate.body` and `formLines`, set in `start`.
- `components/apps/aoe4-build-order/search-panel.tsx`: `onApply(text, durationSeconds, marks)`, `onAddToSet(text, durationSeconds, name, marks)`; exported `bestApplication(run)` computes the marks at click time from the kept run's template and `best[0]`.
- `components/apps/aoe4-build-order/search-mark-state.ts` (new): `PageSearchMarks`, `shownSearchMarks` (the show rule), `settleSearchMarks` (arm after first show, then clear).
- `components/apps/aoe4-build-order/search-add-to-set.ts`: `bestRoundTrips(bestText, order)`.
- `components/apps/aoe4-build-order/build-text-editor.tsx`: prop `searchMarks`; annotation column renders for annotations or marks; mark cell `build-order-line-mark` and the mark popover text through `AnnotationPopover`.
- `components/apps/aoe4-build-order/workbench.module.css`: `.lineMark`, `position: relative` on annotation cells.
- `pages/apps/aoe4-build-order.tsx`: `searchMarks` state plus `marksShown` ref, `applySearch(..., marks)`, `addSearchBest(..., marks)`, settle effect, `searchMarks` passed to the editor through `shownSearchMarks`.
- `docs/aoe4-build-order-ui.md`, `lib/aoe4-build-order/README.md`: docs.
- Tests: `build-text-editor.test.ts` (new), `search-mark-state.test.ts` (new), `search-add-to-set.test.ts`, `search-panel.test.ts`, `search-run.test.ts`, `search-worker-handler.test.ts`, `search-test-helpers.ts`, and the Playwright spec `acceptance/aoe4-page-search.spec.ts`.

## Tests

- `npm test` (full, at the final tip): 148 files passed, 1 skipped (the live blob file); 4955 tests passed, 2 skipped (the two `BLOB_LIVE` tests named in REPO.md).
- Invariants encoded: `searchLineMarks` indexes by output line through `lineMap`, takes uses only from `holeUses`, lists enclosing-block holes once in code-unit order, never throws on an out-of-body `lineMap` number; the show rule needs both the key and the text; clearing arms only after the first show; Add to set marks only a best that round-trips through `formatBuildOrderText`; the panel marks come from the kept run, not the live form; the worker posts the `lineMap` of the row's own point on every post and on `done`.
- Acceptance spec file edited: `acceptance/aoe4-page-search.spec.ts`. Single-file command (through `run-command.py`, setup first): `bash .../bin/link-node-modules.sh . && npm run acceptance:setup >/dev/null && npx playwright test acceptance/aoe4-page-search.spec.ts --reporter=line`. Result at the final tip: 39 passed (the 32 existing tests plus the 7 added under `search marks after Apply` and `search marks after Add to set`). I ran no other spec file; the step annotation specs (`aoe4-step-annotations`, `aoe4-compact-view`, `aoe4-editor-width`) are acceptance-test's to run. With no marks and no annotations the editor renders no column; this is pinned by `build-text-editor.test.ts:31`.

## Pre-existing tests edited

- `components/apps/aoe4-build-order/search-run.test.ts:63`, `:143`, `:214`, `:269`: the expected `template` gains `body` and `formLines` (one `RUN_TEMPLATE` constant). Rule: Scope 8, a test of a changed shape gets the new value.
- `components/apps/aoe4-build-order/search-panel.test.ts`: the `template` helper builds `body` and `formLines`; the `view` default `body` constant is renamed `PANEL_BODY` (no assertion value changed). Rule: Scope 8 (the `template` helper is named there).
- `components/apps/aoe4-build-order/search-test-helpers.ts:acceptedEntry`: the row gains `lineMap: [1]`. Rule: Scope 2 (named example).
- No other pre-existing assertion changed. The handler progress tests compare no whole `best` rows, so none needed the new field.

## Doc claims

Each is true of `lib/aoe4-build-order/search/search-marks.ts:searchLineMarks`, `components/apps/aoe4-build-order/build-text-editor.tsx:AnnotationLine`, `search-mark-state.ts`, `pages/apps/aoe4-build-order.tsx:addSearchBest` and `placeSearchMarks`, or the Playwright run above.

- `docs/aoe4-build-order-ui.md` line 20: "The text view shows a second gutter between the line numbers and the textarea after a result, and also while search marks show (see Searching from the page); it holds an annotation for each step line: ..." (`build-text-editor.tsx` renders the `<ol>` when `byLine !== null || searchMarks !== null`).
- Same line: "A line a search mark describes also carries a small `◆` in its gutter cell, shown beside the step annotation when the line has one, and the same popover (on hover of the cell or the caret on the line, at once) lists the mark, one `NAME=value (values)` line per hole, after the step annotation text when both exist." (`AnnotationLine`: `popoverText` joins the annotation text, then `markDetailText`; spec lines 903 to 913.)
- Apply paragraph: "Apply also marks the template-driven lines of the applied build in the text view's gutter: each line a hole drives gets a `◆` and a popover line `NAME=value (values)` for each hole it uses, in hole name order (code-unit order), once per hole ..." and "A line counts as driven by a hole when the hole is used in the line's `{...}` or `@{...}`, or in the `#if` or `#repeat` expression of a block around it, so every copy a `#repeat` writes is marked; a line no hole drives has no mark." (`searchLineMarks`, `search-marks.test.ts:71`).
- "The marks describe the searched run (its template, not the form as edited since) and show before any simulate result arrives." (`bestApplication` reads `run.template`; spec 896 under a held simulate request.)
- "They show only while the selected entry and the editor text are the ones they were made for. Once shown, the first edit of the editor text, or selecting another entry, removes them for good; selecting the original entry again does not bring them back. They are not kept across a reload." (`shownSearchMarks`, `settleSearchMarks`, spec 921, 924, 935, 943.) The "selecting the original entry again" clause holds because the state becomes null; the Playwright selection case re-selects nothing, so that clause is carried by `settleSearchMarks` returning `marks: null`.
- Add to set paragraph: "The saved build joins My builds, as a Save as copy does, without being selected, and the editor text and duration do not change." (`addSearchBest` sets neither; spec 977.)
- "Add to set also keeps the marks of the best row for the new build, under the same rules as Apply's, when the saved build loads with exactly the added text: ... a best whose text differs after that formatting gets no marks. The marks show when the new build is selected: right after the set reopens on the append path, or when the user selects it on the New set path. They do not show before then, and an edit of the text the editor held when Add to set ran, or selecting other entries first, does not remove them; once shown, they clear as Apply's do. A failed save, or a declined discard confirm, sets none." (`addSearchBest` line 687 `bestRoundTrips`, keyed `entryKey.named(response.id)`; `settleSearchMarks` keeps unshown marks; spec 956, 963, 978, 994.) The New set path "when the user selects it" is not run in Playwright; it follows the same key and show rule.
- `lib/aoe4-build-order/README.md`: "`search/search-marks.ts`: `searchLineMarks`, the holes behind each output line of a searched build (the holes its body line uses plus those of its enclosing `#if` and `#repeat` blocks, read through `holeUses`), which the page shows as marks after Apply or Add to set." (`search-marks.ts`.)

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` run: `at a01591d64bf9a1b75895142056f7c3ef66f820dc 19ed74653ec7d283`

The checks ran in the `mutate-SGS-279` scratch (`checkout.sh scratch ... mutate-SGS-279 sgs-279-search-line-marks sgs-279-search-line-marks`), recreated whenever a test file changed, last at tip a01591d. Provisioning: `bash .../bin/link-node-modules.sh .` and, for the Playwright breaks, `npm run acceptance:setup` before each `npx playwright test` (one `run-command.py` command each). Each break was applied by a script that replaced one string, ran the test, then `git checkout -- <file>` and `git diff --exit-code` (printed `RESET clean` each time). `tree-record.py` on the task checkout before the final scratch and after removing it: status listing empty, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (the two match).

Notes: a break line below that names `spec` is `acceptance/aoe4-page-search.spec.ts`. For a test-side break (a guard assertion, whose meaning depends on the fixture) the edit is in the test file. Where a break removed a spec line, the failing line in the scratch was one less than the line printed here. Breaks are named by the production line they change; `M`, `S`, `R`, `P`, `U`, `H`, `E`, `K` are the groups I ran.

### Playwright items

| item | break (file:line, change) | alternative | failing line |
|------|---------------------------|-------------|--------------|
| acceptance/aoe4-page-search.spec.ts:883 | `search-panel.tsx:125` text `${best.text} ` | | spec:883 |
| acceptance/aoe4-page-search.spec.ts:884 | `search-marks.ts:47` `[line, ...blocks[line - 1]]` to `[line]` | | spec:884 |
| acceptance/aoe4-page-search.spec.ts:888 | `build-text-editor.tsx:120` reversed index | | spec:897 |
| claim acceptance/aoe4-page-search.spec.ts:888 mark exactly the lines a hole drives | `build-text-editor.tsx:120` `searchMarks?.[rowCount - 1 - i]` | | spec:897 |
| claim acceptance/aoe4-page-search.spec.ts:888 NAME=value (values) | `build-text-editor.tsx:37` `=` to `:` | | spec:903 |
| claim acceptance/aoe4-page-search.spec.ts:888 before any result arrives | `build-text-editor.tsx:120` mark only when `annotations` is current | marks gated on a current result | spec:896 |
| claim acceptance/aoe4-page-search.spec.ts:888 on hover | `build-text-editor.tsx:37` `=` to `:` | | spec:903 |
| claim acceptance/aoe4-page-search.spec.ts:888 on the caret line | `build-text-editor.tsx:123` `caretLine === i` | | spec:905 |
| claim acceptance/aoe4-page-search.spec.ts:888 with the step annotation after the result | `build-text-editor.tsx:119` annotation null when marked | | spec:912 |
| acceptance/aoe4-page-search.spec.ts:895 | `search-panel.tsx:125` text `${best.text} ` | | spec:895 |
| acceptance/aoe4-page-search.spec.ts:896 | `search-marks.ts:47` `[line]` | | spec:896 |
| acceptance/aoe4-page-search.spec.ts:897 | `build-text-editor.tsx:120` reversed index | | spec:897 |
| acceptance/aoe4-page-search.spec.ts:901 | `build-text-editor.tsx:45` `(hovered \|\| caretOnLine)` to `true` | | spec:901 |
| acceptance/aoe4-page-search.spec.ts:903 | `build-text-editor.tsx:37` `=` to `:` | | spec:903 |
| acceptance/aoe4-page-search.spec.ts:905 | `build-text-editor.tsx:123` `caretLine === i` | | spec:905 |
| acceptance/aoe4-page-search.spec.ts:907 | `build-text-editor.tsx:92` `setCaretLine((current) => current ?? caret)` | | spec:907 |
| acceptance/aoe4-page-search.spec.ts:910 | spec:909 remove `release()` (the held request never lands; status stays `updating`) | | spec:910 |
| acceptance/aoe4-page-search.spec.ts:912 | `build-text-editor.tsx:119` `annotation={searchMarks?.[i] ? null : annotation}` | | spec:912 |
| acceptance/aoe4-page-search.spec.ts:913 | `build-text-editor.tsx:120` mark hidden when the annotations are current | | spec:913 |
| acceptance/aoe4-page-search.spec.ts:916 | `search-mark-state.ts:12` drop ` && marks.text === text` | | spec:921 |
| claim acceptance/aoe4-page-search.spec.ts:916 a typed character clears the marks | `search-mark-state.ts:12` drop ` && marks.text === text` | text half of the show rule ignored | spec:921 |
| claim acceptance/aoe4-page-search.spec.ts:916 for good | `search-mark-state.ts:19` clear returns `{ marks, armed: false }` (hidden, not dropped) | hide instead of drop | spec:924 |
| claim acceptance/aoe4-page-search.spec.ts:916 a second Apply shows them again | `pages/apps/aoe4-build-order.tsx:647` `placeSearchMarks` ignores every call after the first | marks only for the first Apply | spec:928 |
| acceptance/aoe4-page-search.spec.ts:921 | `search-mark-state.ts:12` drop ` && marks.text === text` | | spec:921 |
| acceptance/aoe4-page-search.spec.ts:923 | spec: remove the `Backspace` press (the typed `x` stays) | | spec:923 |
| acceptance/aoe4-page-search.spec.ts:924 | `search-mark-state.ts:19` `{ marks, armed: false }` | | spec:924 |
| acceptance/aoe4-page-search.spec.ts:928 | `pages/apps/aoe4-build-order.tsx:647` first call only | | spec:928 |
| acceptance/aoe4-page-search.spec.ts:931 | `search-mark-state.ts:12` and `:19` as below | | spec:935 |
| claim acceptance/aoe4-page-search.spec.ts:931 selecting another entry clears the marks | `search-mark-state.ts:12` show always and `:19` never clear | | spec:935 |
| acceptance/aoe4-page-search.spec.ts:935 | `search-mark-state.ts:12` and `:19` as above | | spec:935 |
| acceptance/aoe4-page-search.spec.ts:938 | sessionStorage break as below | | spec:943 |
| claim acceptance/aoe4-page-search.spec.ts:938 a reload shows none | `pages/apps/aoe4-build-order.tsx:647` persist marks to sessionStorage and restore them with the text on mount | marks kept across a reload | spec:943 |
| acceptance/aoe4-page-search.spec.ts:943 | same sessionStorage break | | spec:943 |
| acceptance/aoe4-page-search.spec.ts:948 | `pages/apps/aoe4-build-order.tsx:687` `if (false)` | | spec:956 |
| claim acceptance/aoe4-page-search.spec.ts:948 show on the reopened new member | `pages/apps/aoe4-build-order.tsx:687` `if (false)`; also key `selectedRef.current` | key to the selected entry | spec:956 |
| claim acceptance/aoe4-page-search.spec.ts:948 whose text is the added best | spec fixture: one repeat copy too many in the expected text | | spec:955 |
| claim acceptance/aoe4-page-search.spec.ts:948 not again after selecting another member and back | `search-mark-state.ts:19` `{ marks, armed: false }` | hide instead of drop | spec:963 |
| acceptance/aoe4-page-search.spec.ts:953 | `pages/apps/aoe4-build-order.tsx:713` drop `{ preferred: newId }` | | spec:953 |
| acceptance/aoe4-page-search.spec.ts:955 | spec fixture: expected text has `values.R + 1` copies | | spec:955 |
| acceptance/aoe4-page-search.spec.ts:956 | `pages/apps/aoe4-build-order.tsx:687` `if (false)` | | spec:956 |
| acceptance/aoe4-page-search.spec.ts:957 | `build-text-editor.tsx:120` reversed index | | spec:957 |
| acceptance/aoe4-page-search.spec.ts:960 | spec: `switchToMember(page, 3)` for `1` (the guard that the other member's text differs) | | spec:960 |
| acceptance/aoe4-page-search.spec.ts:962 | spec: remove the switch back to member 3 | | spec:962 |
| acceptance/aoe4-page-search.spec.ts:963 | `search-mark-state.ts:19` `{ marks, armed: false }` | | spec:963 |
| acceptance/aoe4-page-search.spec.ts:966 | `pages/apps/aoe4-build-order.tsx:687` unconditional `placeSearchMarks` | | spec:978 |
| claim acceptance/aoe4-page-search.spec.ts:966 a best that does not round-trip | `pages/apps/aoe4-build-order.tsx:687` marks set for any best | marks regardless of round trip | spec:978 |
| claim acceptance/aoe4-page-search.spec.ts:966 leaves the marks the editor shows as they were | `pages/apps/aoe4-build-order.tsx:687` marks set for any best | | spec:978 |
| acceptance/aoe4-page-search.spec.ts:971 | `search-panel.tsx:125` text `${best.text} ` | | spec:971 |
| acceptance/aoe4-page-search.spec.ts:972 | `search-marks.ts:47` `[line]` | | spec:972 |
| acceptance/aoe4-page-search.spec.ts:977 | `pages/apps/aoe4-build-order.tsx:687` add `editText(`${bestText}\n`)` after the marks | | spec:977 |
| acceptance/aoe4-page-search.spec.ts:978 | `pages/apps/aoe4-build-order.tsx:687` unconditional `placeSearchMarks` | | spec:978 |
| acceptance/aoe4-page-search.spec.ts:981 | `pages/apps/aoe4-build-order.tsx:675` `placeSearchMarks` before the save | | spec:994 |
| claim acceptance/aoe4-page-search.spec.ts:981 a failed save | `pages/apps/aoe4-build-order.tsx:675` `placeSearchMarks` before the save | marks set before the save lands | spec:994 |
| claim acceptance/aoe4-page-search.spec.ts:981 leaves the marks the editor shows as they were | same | | spec:994 |
| acceptance/aoe4-page-search.spec.ts:986 | `search-panel.tsx:125` text `${best.text} ` | | spec:986 |
| acceptance/aoe4-page-search.spec.ts:987 | `search-marks.ts:47` `[line]` | | spec:987 |
| acceptance/aoe4-page-search.spec.ts:992 | spec: route `**/unrelated` instead of the named-builds POST | | spec:992 |
| acceptance/aoe4-page-search.spec.ts:994 | `pages/apps/aoe4-build-order.tsx:675` `placeSearchMarks` before the save | | spec:994 |

### Unit items

| item | break (file:line, change) | alternative | failing line |
|------|---------------------------|-------------|--------------|
| components/apps/aoe4-build-order/build-text-editor.test.ts:30 | `build-text-editor.tsx:110` condition `true` | | build-text-editor.test.ts:31 |
| claim components/apps/aoe4-build-order/build-text-editor.test.ts:30 renders no column without annotations and marks | `build-text-editor.tsx:110` condition to `true` | | build-text-editor.test.ts:31 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:31 | `build-text-editor.tsx:110` `true` | | build-text-editor.test.ts:31 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:34 | `build-text-editor.tsx:110` `searchMarks !== null` only | | build-text-editor.test.ts:36 |
| claim components/apps/aoe4-build-order/build-text-editor.test.ts:34 renders the column for annotations alone | `build-text-editor.tsx:110` `searchMarks !== null` only | | build-text-editor.test.ts:36 |
| claim components/apps/aoe4-build-order/build-text-editor.test.ts:34 a cell per text line | `build-text-editor.tsx:112` `{ length: 1 }` | | build-text-editor.test.ts:37 |
| claim components/apps/aoe4-build-order/build-text-editor.test.ts:34 no mark | `build-text-editor.tsx:71` mark span always drawn | | build-text-editor.test.ts:38 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:36 | `build-text-editor.tsx:110` `searchMarks !== null` only | | build-text-editor.test.ts:36 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:37 | `build-text-editor.tsx:112` `{ length: 1 }` | | build-text-editor.test.ts:37 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:38 | `build-text-editor.tsx:71` mark span always drawn | | build-text-editor.test.ts:38 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:41 | `build-text-editor.tsx:110` `byLine !== null` only | | build-text-editor.test.ts:43 |
| claim components/apps/aoe4-build-order/build-text-editor.test.ts:41 renders the column for marks alone | `build-text-editor.tsx:110` `byLine !== null` only (the original condition) | column only for annotations | build-text-editor.test.ts:43 |
| claim components/apps/aoe4-build-order/build-text-editor.test.ts:41 a mark cell on exactly the marked lines | `build-text-editor.tsx:120` `searchMarks?.[i - 1]` | | build-text-editor.test.ts:45 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:43 | `build-text-editor.tsx:110` `byLine !== null` only | | build-text-editor.test.ts:43 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:44 | `build-text-editor.tsx:112` `{ length: 1 }` | | build-text-editor.test.ts:44 |
| components/apps/aoe4-build-order/build-text-editor.test.ts:45 | `build-text-editor.tsx:120` `searchMarks?.[i - 1]` | | build-text-editor.test.ts:45 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:89 | `search-add-to-set.ts:32` `!==` | | search-add-to-set.test.ts:96 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:90 | `search-add-to-set.ts:32` `===` to `!==` | | search-add-to-set.test.ts:96 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:91 | `search-add-to-set.ts:32` compare against `bestText` with empty lines removed | blank-line-tolerant compare | search-add-to-set.test.ts:96 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:92 | `search-add-to-set.ts:32` compare against `bestText.replace(/ +/g, ' ')` | spacing-tolerant compare | search-add-to-set.test.ts:96 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:93 | `search-add-to-set.ts:32` compare against `bestText.trim()` | trim-tolerant compare | search-add-to-set.test.ts:96 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:95 | test fixture: `LOOSE = 'start -> sheep'` (one line) | | search-add-to-set.test.ts:95 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:96 | `search-add-to-set.ts:32` `!==` | | search-add-to-set.test.ts:96 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:8 | `search-mark-state.ts:12` drop the key half | | search-mark-state.test.ts:13 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:9 | `search-mark-state.ts:12` result `? null : null` | | search-mark-state.test.ts:13 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:10 | `search-mark-state.ts:12` drop `marks.key === selected &&` | key half ignored | search-mark-state.test.ts:13 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:11 | `search-mark-state.ts:12` drop ` && marks.text === text` | text half ignored | search-mark-state.test.ts:13 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:13 | `search-mark-state.ts:12` drop the key half | | search-mark-state.test.ts:13 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:16 | `search-mark-state.ts:12` `marks === null \|\|` | | search-mark-state.test.ts:17 |
| claim components/apps/aoe4-build-order/search-mark-state.test.ts:16 shows nothing without marks | `search-mark-state.ts:12` `marks !== null &&` to `marks === null \|\|` | | search-mark-state.test.ts:17 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:17 | same | | search-mark-state.test.ts:17 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:22 | `search-mark-state.ts:18` `armed` | | search-mark-state.test.ts:23 |
| claim components/apps/aoe4-build-order/search-mark-state.test.ts:22 arms the marks the first time they show | `search-mark-state.ts:18` `armed: true` to `armed` | | search-mark-state.test.ts:23 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:23 | same | | search-mark-state.test.ts:23 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:26 | `search-mark-state.ts:19` always clear | | search-mark-state.test.ts:30 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:27 | `search-mark-state.ts:19` always `{ marks: null, armed: false }` | clear armed from the start | search-mark-state.test.ts:30 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:28 | `search-mark-state.ts:19` always `{ marks: null, armed: false }` | clear armed from the start | search-mark-state.test.ts:30 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:30 | same | | search-mark-state.test.ts:30 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:33 | `search-mark-state.ts:19` never clear | | search-mark-state.test.ts:37 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:34 | `search-mark-state.ts:12` drop the text half | | search-mark-state.test.ts:37 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:35 | `search-mark-state.ts:12` drop the key half | | search-mark-state.test.ts:37 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:37 | `search-mark-state.ts:19` `{ marks, armed }` (never clears) | | search-mark-state.test.ts:37 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:40 | `search-mark-state.ts:18` `marks: null` | | search-mark-state.test.ts:41 |
| claim components/apps/aoe4-build-order/search-mark-state.test.ts:40 keeps shown marks while the key and text still match | `search-mark-state.ts:18` `marks: null` on a show | | search-mark-state.test.ts:41 |
| components/apps/aoe4-build-order/search-mark-state.test.ts:41 | same | | search-mark-state.test.ts:41 |
| components/apps/aoe4-build-order/search-panel.test.ts:205 | `search-panel.tsx:367` marks `[]` | | search-panel.test.ts:214 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:205 sends the best row text | `search-panel.tsx:125` text `${best.text} ` | | search-panel.test.ts:214 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:205 the marks for the searched hole | `search-panel.tsx:124` hole rows renamed (`F2`) | | search-panel.test.ts:214 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:205 though the form and body were edited after the run | `search-panel.tsx:124` body `'edited since'`, and `formLines: 0` | marks computed from a live body or form | search-panel.test.ts:214 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:205 Apply sends the marks | `search-panel.tsx:367` marks `[]` | | search-panel.test.ts:214 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:205 Add to set sends the marks | `search-panel.tsx:394` marks `[]` | | search-panel.test.ts:215 |
| components/apps/aoe4-build-order/search-panel.test.ts:206 | test fixture: second `lineMap` entry points at the first line | | search-panel.test.ts:206 |
| components/apps/aoe4-build-order/search-panel.test.ts:214 | `search-panel.tsx:367` marks `[]` | | search-panel.test.ts:214 |
| components/apps/aoe4-build-order/search-panel.test.ts:215 | `search-panel.tsx:394` marks `[]` | | search-panel.test.ts:215 |
| components/apps/aoe4-build-order/search-run.test.ts:87 | `search-run.ts:92` `body: ''` | | search-run.test.ts:96 |
| claim components/apps/aoe4-build-order/search-run.test.ts:87 keeps the searched body | `search-run.ts:92` `body: ''` | | search-run.test.ts:96 |
| claim components/apps/aoe4-build-order/search-run.test.ts:87 the composed formLines | `search-run.ts:92` `formLines: 0` | | search-run.test.ts:96 |
| claim components/apps/aoe4-build-order/search-run.test.ts:87 when the form is edited after start | `search-run.ts:92` `formLines` as a getter reading the live form | formLines read from the live form | search-run.test.ts:96 |
| components/apps/aoe4-build-order/search-run.test.ts:95 | test fixture: drop the `form.holes.push` edit | | search-run.test.ts:95 |
| components/apps/aoe4-build-order/search-run.test.ts:96 | `search-run.ts:92` `body: ''` | | search-run.test.ts:96 |
| components/apps/aoe4-build-order/search-run.test.ts:143 | `search-run.ts:92` `body: ''` | | search-run.test.ts:143 |
| components/apps/aoe4-build-order/search-run.test.ts:214 | `search-run.ts:92` `body: ''` | | search-run.test.ts:214 |
| components/apps/aoe4-build-order/search-run.test.ts:269 | `search-run.ts:92` `body: ''` | | search-run.test.ts:269 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:188 | `search-worker-handler.ts:24` `lineMap: []` | | search-worker-handler.test.ts:197 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:188 posts each best row with the lineMap of its own point | `search-worker-handler.ts:24` `lineMap: []` | | search-worker-handler.test.ts:197 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:188 on every progress post | `search-worker-handler.ts` progress `post` strips `lineMap` | | search-worker-handler.test.ts:197 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:188 and on done | `search-worker-handler.ts` done `post` strips `lineMap` | | search-worker-handler.test.ts:197 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:193 | `search-worker-handler.ts` drop the `done` post | | search-worker-handler.test.ts:193 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:194 | `search-worker-handler.ts` `insertBest` returns before inserting | | search-worker-handler.test.ts:194 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:197 | `search-worker-handler.ts:24` `lineMap: []`, and a deduplicated `lineMap` | | search-worker-handler.test.ts:197 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:199 | test fixture: `#repeat A + 0 * B` to `#if A + 0 * B` (no repeated line) | | search-worker-handler.test.ts:199 |
| lib/aoe4-build-order/search/search-marks.test.ts:71 | `search-marks.ts:47` drop enclosing blocks | | search-marks.test.ts:71 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:71 a hole used on a plain line marks only that line | `search-marks.ts:50` empty `{ uses: [] }` for a plain line, and no direct uses | | search-marks.test.ts:71 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:71 a line inside a #repeat body marks every copy | `search-marks.ts:43` only the first output line of a template line | | search-marks.test.ts:71 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:71 a false #if writes no line, lines after it keep their marks | `search-marks.ts:43` index by output position, `line = at + 1` | marks by output position | search-marks.test.ts:71 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:71 a hole used only in an enclosing #if or #repeat expression marks every line inside | `search-marks.ts:47` no enclosing blocks; `:25` `#end` not closing; `:24` `#repeat` not a block | | search-marks.test.ts:71 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:71 a hole used on a line and in its enclosing block is listed once | `search-marks.ts:46` names collected in an array | | search-marks.test.ts:71 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:71 several holes are in code-unit name order | `search-marks.ts:50` `.sort()` to `.sort((a, b) => a.localeCompare(b))` | locale order | search-marks.test.ts:71 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:71 a plain line is null | `search-marks.ts:48` return `{ uses: [] }` | | search-marks.test.ts:71 |
| lib/aoe4-build-order/search/search-marks.test.ts:74 | `search-marks.ts:34` untrimmed name | | search-marks.test.ts:78 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:74 gives the value from the point | `search-marks.ts:50` value read from the row text | | search-marks.test.ts:78 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:74 the values text as the row wrote it | `search-marks.ts:50` `values: String(input.point[name])` | | search-marks.test.ts:78 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:74 under the trimmed row name | `search-marks.ts:34` `hole.name` untrimmed | | search-marks.test.ts:78 |
| lib/aoe4-build-order/search/search-marks.test.ts:78 | `search-marks.ts:34` `hole.name` untrimmed | | search-marks.test.ts:78 |
| lib/aoe4-build-order/search/search-marks.test.ts:81 | `search-marks.ts:39` drop the `rows.has` skip | | search-marks.test.ts:83 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:81 lists only names that have a holes row | `search-marks.ts:39` drop the `rows.has` skip | | search-marks.test.ts:83 |
| lib/aoe4-build-order/search/search-marks.test.ts:83 | same | | search-marks.test.ts:83 |
| lib/aoe4-build-order/search/search-marks.test.ts:86 | `search-marks.ts:45` drop `isInteger` | | search-marks.test.ts:88 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:86 gives null for a number outside the body | `search-marks.ts:45` bounds to `line > 1000`, `line < 1` removed, `isInteger` removed (one break each) | | search-marks.test.ts:88 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:86 does not throw | the same three breaks throw `TypeError` on `blocks[line - 1]` | | search-marks.test.ts:88 |
| lib/aoe4-build-order/search/search-marks.test.ts:88 | `search-marks.ts:45` each of the three bounds breaks | | search-marks.test.ts:88 |
| lib/aoe4-build-order/search/search-marks.test.ts:91 | `search-marks.ts:38` word scan instead of `holeUses` | | search-marks.test.ts:104 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:91 marks the body lines holeUses lists | `search-marks.ts:38` replace `holeUses` by a word scan of the body | own tokenizer instead of `holeUses` | search-marks.test.ts:104 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:91 directly or through an enclosing block | `search-marks.ts:25` `#end` does not close a block | | search-marks.test.ts:104 |
| claim lib/aoe4-build-order/search/search-marks.test.ts:91 names nothing else | `search-marks.ts:47` drop enclosing blocks (names set differs from `holeUses` keys) | | search-marks.test.ts:102 |
| lib/aoe4-build-order/search/search-marks.test.ts:102 | `search-marks.ts:47` `[line]` | | search-marks.test.ts:102 |
| lib/aoe4-build-order/search/search-marks.test.ts:104 | `search-marks.ts:38` word scan instead of `holeUses` | | search-marks.test.ts:104 |

## Codegen, build, lint

- Codegen: none set.
- Build: `bash .../bin/link-node-modules.sh . && npx next build` passed (after the page and editor changes; the later edits touched only tests).
- Lint (`npx tsc --noEmit && npm run lint:dup`): zero errors, 0 clones, at the final tip.
- Every stage ran. No acceptance spec lacked a harness.

## Invariant check

- A1: no game number added; `search-marks.ts` and the editor read none.
- A2: no payment check touched.
- A3: no randomness or clock added (`searchLineMarks` is pure; the page effect reads only state).
- S1 (apps independent): nothing imports another app.

## Unverified assumptions added

None. The ticket's field already lists the Web Worker structured clone of `lineMap`; the Playwright run goes through the real worker (7 new tests, all passing).

## Defects fixed in code this ticket adds or changes

None found after the first green run, apart from test fixtures: the first Playwright draft pressed a key sequence that hit the discard confirm (the dialog auto-dismisses); the spec now accepts only `confirm` dialogs so the later `beforeunload` handler still runs.

## Out-of-scope findings

None.

## Notes for review

- The Playwright cases cannot isolate the Add-to-set "key" or "round-trip" rules from the show rule by display alone (a wrongly keyed or wrongly accepted mark set never matches the loaded text). The non-round-trip and failed-save cases therefore first show Apply's marks and assert they are untouched afterwards, which a wrong implementation would replace.
- The criterion text "selecting the original entry again does not bring them back" has no Playwright step: re-selecting the original entry loads its own text, which differs from the marked text, so the show rule would hide them whatever the clear rule did. The "for good" behaviour is instead pinned by the `Backspace` case (text returns to the marked text and the marks stay gone, `spec:924`) and, for the selection half, by the unit rows at `search-mark-state.test.ts:35`.
- The New set path (marks shown when the user selects the new build) has no Playwright case; the append path covers the show rule and `search-mark-state.test.ts` the arming.

## Verdict
verdict: needs_review
tip: a01591d64bf9a1b75895142056f7c3ef66f820dc
