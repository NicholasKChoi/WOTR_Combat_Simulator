# SGS-278 review 4

- Ticket: SGS-278, Browse sets dialog (Feature, standard risk, M20)
- Branch `sgs-278-set-browser`, tip `3b7b223666fae44f315d4f114b1aa8aa57de5875`, base `origin/main` (not stacked; SGS-273 and SGS-274 are on main)
- Scratch: `worktrees/review-sgs-278-set-browser`; diff `git diff origin/main...HEAD` (17 files, +1194/-51)
- First review of this ticket (no delta mode). Implementer report: `SGS-278-implementer-3.md` (the only implementer report; no acceptance-test report exists).

## Blocking findings

1. `components/apps/aoe4-build-order/set-browser-model.ts:5` - checklist(AoE4 build order: copied constant) - `TRUNCATED_NOTE = 'Only the newest 500 sets are searched.'` writes the route's scan limit as a literal. `lib/aoe4-build-order/build-set-list.ts:13` already exports it as `BUILD_SET_LIST_MAX_SCANNED`, and this file already imports from that module (line 1). REPO.md's AoE4 checklist makes a constant copied from a `lib/aoe4-build-order/` module blocking, because past copies drifted. If the limit changes, the note goes on saying 500. Direction: import `BUILD_SET_LIST_MAX_SCANNED` from `../../../lib/aoe4-build-order/build-set-list` and build the note from it: `` `Only the newest ${BUILD_SET_LIST_MAX_SCANNED} sets are searched.` ``. The rendered text stays the same, so `acceptance/aoe4-set-browser.spec.ts:328` (`newest 500`) still passes. `build-set-list.ts` imports nothing that is unsafe in the browser: `build-set-client.ts` already imports from `build-sets` and `named-builds`, the same modules it imports.
2. `components/apps/aoe4-build-order/set-browser.tsx:23` - checklist(AoE4 build order: copied constant) - `NAME_MAX_CHARS = 100` copies the route's name-filter limit, `QUERY_MAX_CHARS = 100` at `lib/aoe4-build-order/build-set-list.ts:17`. The ticket asks for this field to match the route's limit, and with a copy the two can drift, so the field would then allow a name the route rejects with a 400 (or cut one it accepts). Direction: export the constant from `build-set-list.ts` under the module's naming pattern (`export const BUILD_SET_LIST_QUERY_MAX_CHARS = 100`, used in the schema at line 27 in place of `QUERY_MAX_CHARS`), and pass it as `maxLength` in `set-browser.tsx`. The route's behavior and response do not change, so this is not the server or route change the ticket rules out.
3. `components/apps/aoe4-build-order/build-set-client.ts:78` - contract (text) - the comment "Typed against the server's interface, so a field that drifts between the two is a type error here." claims more than `z.ZodType<BuildSetListResponse>` checks. I probed it with tsc in the scratch:
   - A schema field the interface lacks compiles. So if the server drops `truncated` from `BuildSetListResponse` while the schema still requires it, there is no type error, and every 200 fails at runtime.
   - A field the interface makes optional also compiles.
   - Only a field the interface requires that the schema lacks or types differently is an error: TS2322 "Property 'total' is missing".

   Facts to keep: the schema is typed against the server's interface, and some drift is a type error. Direction: replace the line with exactly:
   `// Typed against the server's interface, so a parsed shape that does not fit it is a type error here; a field the schema checks that the interface lacks is not.`

## Acceptance criteria

1. listBuildSets unit: **pass**. `build-set-client.test.ts:172-226` covers:
   - the query-string table, including URL encoding and the empty query;
   - a 200 that parses;
   - a 200 that is not JSON, and a schema failure, including a member without `civ` (row `:194`);
   - 429 with its message, 503, 500;
   - a network failure, the signal being passed, and an abort.
2. Row and state rules unit: **pass** (`set-browser-model.test.ts`: `visibleRows`, `applyPage`, the `browseNotices` table, `memberLabel`, the truncated note). The case "a test fails if the empty text comes from the unfiltered row count" sits in the component, so no unit test can reach it. The Playwright test at `acceptance/aoe4-set-browser.spec.ts:207-213` covers it, and the record has the rejected-alternative break `shownCount: pages.rows.length` failing at :212.
3. Shared Tab wrap: **pass**.
   - Evidence: `dialog-tab-wrap.ts` holds the one wrap and `page-help.tsx` imports it. Spec `:252-262` and unit `dialog-tab-wrap.test.ts` check it. `aoe4-help-modal.spec.ts:195` is unedited.
   - Page help has no input, select or disabled button, so the wider `FOCUSABLE` does not change its stops.
   - My inspection's Tab sequence ran name, civ, Open, Open, More, Close, then back to name.
4. Finding a set (Playwright): **pass**, by reading `:93-122`. The record shows the implementer's run (18 passed) and breaks, including one request per keystroke failing at :105.
5. Open, select, `?s=`, remembered after a reload: **pass** (`:124-141`).
6. Owned set left out, and More kept on a page of only My sets: **pass** (`:143-154`, `:158-186`).
7. Paging: **pass** (`:158-186`).
8. Enter: **pass**, with a note. `:218-240` checks that a list request goes out within 300 ms, that the debounce is cancelled, and that `defaultPrevented` is set on the keydown, which blocks implicit form submission. It does not call `expectNoRun` or read `auto-run-status` (see Notes).
9. Focus and close, and the button disabled during a set load: **pass** (`:242-271`).
10. States (busy, abort, 429, 503 with Retry, truncated): **pass** (`:275-330`).
11. Open outcomes (decline keeps everything, accept opens, 404 shows an in-dialog message): **pass** (`:334-377`).
12. Layout: **pass**. Spec `:393-433` checks it, and my UI inspection confirms it (below). The implementer did not look at the screenshots. I looked at my own screenshots of the same views at 1200, 1280 and 1800 px: no clipping, no overflow, and the dialog stays inside the viewport.
13. Docs against code: **pass**, with the notes below.
    - The run bar paragraph and the Tab order sentence name Browse sets.
    - The Build sets intro and the Opened sets sentence add Open in Browse sets.
    - The new Browse sets subsection covers the filters and their timing, paging, left-out My sets, the states, the 500 note, Open and the discard question, Escape and focus, and Enter.
    - No sentence says a set opens only from a link.
    - The ARCHITECTURE.md row names `visibleRows`, `applyPage`, `browseNotices` and `dialog-tab-wrap.ts`, and all of them exist.
14. `npx tsc --noEmit` and `npm test`: **pass**. I re-ran both in the scratch: tsc clean; 145 files passed and 1 skipped, 4848 tests passed and 2 skipped (the accepted live-Blob skips). The pre-existing test edits only add fields to the `build-input.test.ts` props literal and an import in `build-fetch.test.ts`, as Scope allows. No assertion was changed.
15. No INVARIANTS.md regressions: **pass**.

## Invariants touched

- A1, A2, A3 (paths match `components/apps/aoe4-build-order/**`, `pages/apps/aoe4-build-order.*`): **hold**. No simulation-path code changed, and no cost, time or randomness was added. `Date` is used only to show `updatedAt`.
- S1 (apps are independent): **holds**. The new imports are within `components/apps/aoe4-build-order/` and `lib/aoe4-build-order/`.
- S3: **holds**. The name input has a cap (`maxLength`). The client returns no list of its own; the route's page size bounds it.

## Mutation record

- `mutation-items.sh check <task checkout> origin/main SGS-278-implementer-3.md` printed nothing (exit 0). Every item has a row with a failing line, and the hash is current at `3b7b223`.
- I read the claim rows of the multi-claim names (`build-input.test.ts:106/114/119`, `set-browser-model.test.ts:17/30/70/97`, `build-fetch.test.ts:100/115`, spec `:93/124/158/188/218/242/252/264/275/309/334/360/394/416`). Each failing line is the assertion of its own claim.
- Rejected alternatives were run: per-keystroke fetch, the unfiltered count, Enter left to the debounce, and an unencoded hand-joined query.
- No break was run against code changed after it was recorded; the only later commit edits `set-browser-model.test.ts:32`, and its row was re-run.

## Lint and build

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx next build`: compiled; `/apps/aoe4-build-order` is SSG.

## UI inspection

- I served the task checkout with `npx next dev -p 3787` (serve.sh, then stopped; the port is free).
- `inspect.cjs` used the repo's Playwright and stubbed only the list route with `page.route`. The set route ran for real, so the 404 case is real. Widths and heights: 1200x800, 1280x720, 1800x1000.
- States loaded at each width: run bar with the dialog closed; 20 long-name rows with `truncated` and More; results scrolled to the bottom; an unbroken 100-character name; empty; loading (request held); 429; 503 with Retry; Open on a missing set.
- Overflow on clipped boxes, and children sticking out of their parent: none at any width in any state.
- Sibling overlap: none.
- Dialog box: inside the viewport at every width (1200: 240,80-960,720; 1280: 280,72-1000,648; 1800: 540,100-1260,900). No document overflow sideways.
- Breaks inside a word: only the one-word 100-character name (`WWWW…`, in `strong`), which `overflow-wrap: anywhere` breaks on purpose. A word wider than the row has to wrap or be clipped, and the ticket forbids clipping. Real long names with spaces wrap at the spaces.
- Closed dialog: `new-set` and `browse-sets` share one top at every width (467.7 / 467.7 / 407.2). Run bar share: 0.34 at 1200x800, 0.38 at 1280x720, 0.21 at 1800x1000.
- Errors: the error text is red (`rgb(220, 53, 69)`). The open error read "That set was not found." The page's own `saved-build-error` showed behind the modal, which the ticket allows.
- Screenshots I viewed: `closed-1200`, `rows-1200`, `rows-bottom-1280`, `rows-1800`, `unbroken-1200`, `loading-1800`, `503-1280`, `open-error-1200` (in `$TMPDIR/review-SGS-278/`). Nothing is clipped or overlapping. More and the truncated note are visible, Close is always reachable, and the rows scroll inside the results region.

## Bot reconciliation

REPO.md `reviewBot.cli` is empty and there is no `rulesFile`, so no bot ran and there is nothing to reconcile.

## Non-blocking notes

- `set-browser.tsx:218` (Retry): Retry repeats `lastRequest.current`. If the user types a new name while an error shows and presses Retry within 300 ms, Retry cancels the pending debounce and fetches the old name, so the rows and the field disagree until the next keystroke. Ticket and doc say "repeats the request", so this is not a contract break. A later change could have `onNameChange` clear `failure`.
- `set-browser.tsx:93-98`: `onNameChange` sets `inFlight` during the 300 ms wait. The loading line and `aria-busy` show before any request is sent, and the old rows stay until the debounce fires. The doc says "while a request is in flight" and "rows are cleared when the name or civ changes". Both are close enough, but neither says the rows stay 300 ms.
- `build-set-client.ts:93-97`: the client `BuildSetListQuery` interface has the same name and shape as `BuildSetListQuery` in `lib/aoe4-build-order/build-set-list.ts:36` (the z.infer of the route's query schema). Importing that type would remove the second declaration. The client `listBuildSets` also shares its name with the server function in that module.
- Spec `:218-240` (criterion 8): this test asserts `defaultPrevented` rather than the criterion's literal "no simulate request and unchanged run status". Removing `preventDefault` would submit the form to `autoRun.flush()`. With unchanged input that probably posts nothing (`auto-run.ts:231`), so `expectNoRun` would be the weaker check here. I accept the proxy.
- `acceptance/aoe4-set-browser.spec.ts:79` `seedMySets` is the third hand-rolled My-sets seeding helper. The other two are `aoe4-page-search.spec.ts:104` and `aoe4-opened-sets.spec.ts:26` (`seedStorage`). `acceptance/helpers.ts` has none, so this is not an exemplar departure. It is a candidate for a shared helper (BACKLOG).
- Spec `:27` `DEBOUNCE_MS = 300` repeats `NAME_DEBOUNCE_MS`, which `set-browser.tsx` does not export.
- Out of scope, server: `build-set-list.ts:128` scans the first 500 ids `listSetIds` returns, then sorts them newest first. The 500 note's "only the newest 500 sets are searched" (the design's wording) may not match which sets the server actually scans. This needs a check on how `listSetIds` orders ids; it belongs to SGS-273's route, not this ticket.
- After a successful Open the dialog closes while `busy` may still be true for that render. Native focus return to the then-disabled Browse sets button can fall to `body`. Neither the ticket nor the doc names focus after a successful open.

## Coverage

- Read in full:
  - `build-fetch.ts`, `build-set-client.ts`, `dialog-tab-wrap.ts`, `page-help.tsx`, `set-browser-model.ts`, `set-browser.tsx`, `set-browser.module.css`, the `build-input.tsx` hunk;
  - `pages/apps/aoe4-build-order.tsx` (`startChoose`, `startOpenSet`, `clearForChoose`, `openFromBrowser`, `chooseEntry`, `discardDeclined`, `busy`);
  - the docs and ARCHITECTURE.md hunks, all five unit test diffs, `acceptance/aoe4-set-browser.spec.ts`;
  - for comparison: `fetch-test-helpers.ts`, `lib/aoe4-build-order/build-set-list.ts`, `civ-select.tsx`, `aoe4-page-search.spec.ts` (Enter case), `acceptance/helpers.ts` (`expectNoRun`), `auto-run.ts` (`flush`).
- Siblings compared: `page-help.tsx` (dialog, `showModal`, close), `set-form.tsx`/`build-input.tsx` (button classes and `disabled={busy}`), `aoe4-opened-sets.spec.ts` (seeding).
- Checklist sections applied: REPO.md Every diff (build run, page loaded), AoE4 build order (copied constants: findings 1-2; screenshots at 1200, 1280 and 1800; no Bootstrap `d-*`/`flex-*`/spacing utilities mixed with module CSS on one element; `cn` used), spec-checklist Contracts, Scope, Naming, S1-S3, A1-A3.
- LSP tool: not available. I found callers by grep: `wrapTab` (page-help, set-browser), `getJson` (fetchJson, listBuildSets), `SetControls` literals (`build-input.test.ts`, the page).
- Not run, as the role requires: the acceptance suite and spec files. Acceptance coverage was judged by reading and from the implementer's run record.

## Required fixes

- [ ] components/apps/aoe4-build-order/set-browser-model.ts:5 - import `BUILD_SET_LIST_MAX_SCANNED` from `../../../lib/aoe4-build-order/build-set-list` and define `TRUNCATED_NOTE` as `` `Only the newest ${BUILD_SET_LIST_MAX_SCANNED} sets are searched.` `` instead of the literal 500.
- [ ] components/apps/aoe4-build-order/set-browser.tsx:23 - drop the local `NAME_MAX_CHARS = 100`. In `lib/aoe4-build-order/build-set-list.ts:17` export the limit as `BUILD_SET_LIST_QUERY_MAX_CHARS` (the schema at :27 uses it unchanged) and pass it as the name field's `maxLength`.
- [ ] components/apps/aoe4-build-order/build-set-client.ts:78 - (text) replace the comment line with exactly:
  `// Typed against the server's interface, so a parsed shape that does not fit it is a type error here; a field the schema checks that the interface lacks is not.`

## Verdict

verdict: REQUEST_CHANGES
tip: 3b7b223666fae44f315d4f114b1aa8aa57de5875
text-only: no
