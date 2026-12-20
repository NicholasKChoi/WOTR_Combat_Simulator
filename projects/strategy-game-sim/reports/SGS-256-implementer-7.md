# SGS-256 implementer report (7)

- Ticket: SGS-256, Mount Search as the third Build view with Apply and Add to set, and document and test it (risk high)
- Branch: `sgs-256-page-search`, based on `origin/main`
- Tip: `e4b09ed94cce457681d1a2960885b7835f586322`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-256-page-search`

This run picks up where an earlier implementer run stopped before it reported. That run left commit `c078ce6` (page, toggle, failure status, Add to set decisions, panel hooks, help, docs, unit tests, spec) and an uncommitted spec edit. `checkout.sh task` reused the checkout and left its tip unchanged (`c078ce6`, no `origin/sgs-256-page-search` ref, so the own-commit check was skipped). I kept the earlier work. I committed the spec edit, finished the spec and docs, and ran build, lint, unit, the spec and the touched acceptance specs, plus the full mutation pass.

Commits on top of main:
- `c078ce6` feat: Mount Search as the third Build view, with Apply and Add to set (earlier run)
- `43b1872` test: Cover the Add to set failure and append states in the page search spec; name all three editor views in the run bar doc
- `68e7959` test: Name what the page search Enter test checks
- `e4b09ed` test: Check the count Stop keeps and drop a set-shown check the member picker already implies

## Files touched

- `pages/apps/aoe4-build-order.tsx`: renders the Search branch and mounts `SearchPanel` once inside the hidden `search-view` wrapper, with `createWorker`. Also adds Apply (`applySearch`), Add to set (`addSearchBest`, `appendToSet`), the New set prefill, the form generation, and `adding` counted in `busy`.
- `components/apps/aoe4-build-order/build-input.tsx`: `EditorView` gains `'search'`, a third toggle button and `searchRunning`. Adds `viewLabel`, `setFormKey` and `SetControls.generation`.
- `components/apps/aoe4-build-order/named-build-client.ts`: `NamedSaveFailure.status` is set for every failure.
- `components/apps/aoe4-build-order/search-add-to-set.ts` (new): `bestBuildName`, `addToSetPlan`, `addToSetFailureMessage`, and the two fixed messages.
- `components/apps/aoe4-build-order/save-build.tsx`: `remember` is exported, not copied.
- `components/apps/aoe4-build-order/search-panel.tsx`: adds the `search-duration` and `search-add-message` hooks. The other hooks were already there from SGS-255 (`search-hole-name`/`-values` and `search-budget` come from its templated testids).
- `components/apps/aoe4-build-order/page-help.tsx`: the section is now "The three editor views" and has a Search paragraph.
- `docs/aoe4-build-order-ui.md`: adds `## Searching from the page` and updates the statements that named only two views. This run also changed "a text/table toggle" in the run-bar paragraph to "the editor view toggle (Text, Table, Search)".
- `docs/aoe4-build-order-search.md`: a pointer to the UI section.
- `lib/aoe4-build-order/README.md`: adds the new search modules and exports, and a list of the page-side modules.
- `ARCHITECTURE.md`: the build search row names `template-form.ts` and `worker-protocol.ts`, and a new page-search row names the one Web Worker.
- `acceptance/helpers.ts`: `showView` accepts `'search'` (type only).
- `acceptance/aoe4-page-search.spec.ts` (new): the page-search spec, 26 tests.
- Unit tests: `build-input.test.ts` (new), `search-add-to-set.test.ts` (new), and edits to `named-build-client.test.ts` and `page-help.test.ts`.

## Tests run

- `npx next build` (REPO `commands.build`, run through run.sh with link-node-modules): passes, and `/apps/aoe4-build-order` prerenders as SSG.
- `npx tsc --noEmit && npm run lint:dup`: clean (0 clones in both jscpd runs). Re-run after the last spec edits: clean.
- `npm test` (whole suite): 130 files passed, 1 skipped; 4224 tests passed, 2 skipped. The 2 skips are the accepted `blob-build-store.live.test.ts` skips listed in REPO.md Tooling gaps.
- Acceptance spec `acceptance/aoe4-page-search.spec.ts`, run alone with `bash run.sh <checkout> "bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 580 npx playwright test acceptance/aoe4-page-search.spec.ts --reporter=dot"`: 26 passed (1.7m) at the final tip `e4b09ed`.
- Existing acceptance specs that use the toggle (`editor-view-*` or `showView`), plus the set and named-build specs that exercise the `SetForm` key, each group run as one `npx playwright test <files>` call with the same setup prefix:
  - auto-run, client-check, compact-view, inline-issues, knight-longbow-page, chart-zoom, repeat-step, editor-width, repeat-step-paste-save, min-width: 125 passed.
  - results-split, split-tab-order, m3-flow, chart-layout, step-annotations, split-scroll, help-modal, save-open, step-band, step-table: 153 passed.
  - build-sets, build-sets-compare, set-member-dropdown, named-builds-create: 87 passed.

Invariants the tests encode:
- Every named-build failure carries its HTTP status, or `null` for a network error.
- The Add to set name rule: trimmed form name, else `<label> search best`, cut from the start to `SAVED_NAME_MAX_CHARS`.
- `addToSetPlan` appends only to an owned set below `BUILD_SET_MAX_MEMBERS`. Otherwise it plans a New set with `[selectedId?, newId]`.
- Only a 429 failure keeps its own message.
- The Search panel mounts once and is hidden, not unmounted.
- The search runs in one real worker, off the main thread, and that worker closes after done, Stop, and issues.
- Apply and Add to set do nothing while `busy` is true.
- The append path keeps the set name, appends last and records the PUT revision.
- The New set path prefills a fresh form.
- The edit key and the set revision outlive the click.
- The failure messages are exact.
- At 1200, 1280 and 1800 px, the Build column never scrolls sideways.

## Pre-existing tests edited

- `components/apps/aoe4-build-order/named-build-client.test.ts`:
  - The `createNamedBuild` "is a failure of kind other" rows (line 77) and the update/rename rows (line 104) now expect `status` in the whole failure object.
  - The "failures of create, update and rename" table gained a status column (412 ... 500, `null` for a rejecting fetch).
  - The ticket allows this: "Tests that compare a whole failure object (`named-build-client.test.ts` ...) get the field". `kind` and `message` are unchanged.
- `components/apps/aoe4-build-order/page-help.test.ts`: one test added, and no existing assertion changed. The seven-section test still passes unchanged.

## Doc claims

Each sentence was reread against the code named.

- UI doc run bar: "the editor view toggle (Text, Table, Search)". Code: `build-input.tsx:VIEWS`.
- UI doc: "The Text, Table and Search buttons are never disabled by the Results column." Code: `build-input.tsx` toggle buttons, which have no `disabled` prop.
- UI doc: "the Search view is the search panel (see Searching from the page)". Code: `pages/apps/aoe4-build-order.tsx` Build branch, lines 688-731.
- UI doc: "The chosen view survives runs but not a reload; the Search view's own form, template and run survive switching views but not a reload". Code: page `view` state, and the `search-view` wrapper hidden at line 718 and never unmounted. Panel state is React state only.
- UI doc: "the page shows no kind legend in any editor view"; "the flags survive switching between editor views". Code: unchanged step-table code; `SearchPanel` renders no legend.
- UI doc `## Searching from the page`:
  - The third button `editor-view-search` shows `search-panel` in place of the editor and step table. Code: `build-input.tsx:VIEWS`; page lines 688 and 700.
  - First open: the body is the editor text and the duration is the page duration as m:ss, or 20:00 when invalid. Code: `search-panel.tsx:SearchPanel` `useState` lines 400-401; page `durationSeconds` prop line 721.
  - "the other form fields start at the search defaults with no hole rows". Code: `DEFAULT_SEARCH_FORM`.
  - `Copy build into the template` asks the confirm when the body differs. Code: `copyBuild`, line 422.
  - The toggle reads `Search (running)` while a run is in flight. Code: `viewLabel` and `onRunningChange`.
  - The worker loads on the first Run. Code: `createSearchRun.start` calls `deps.createWorker()`, and the page passes `new Worker(...)` only inside the callback.
  - "While it runs, Run reads Stop." Code: `RunControls`.
  - Table columns, `Evaluated <n> of <budget>`, the stop reason, the rejection counts and the empty text. Code: `ResultTable` and `searchTableModel`.
  - Stop keeps the table, with the reason `Stopped before the budget was used up.` Code: `createSearchRun.stop`; spec line 295.
  - The table scrolls in its own box. Code: `.tableScroll`.
  - The issues paragraph. Code: `listIssues`, `marksOf` and the `readSearchDirectives` check in `start`.
  - "Enter in a form field neither runs the search nor submits anything". Code: the panel has no `<form>` and its buttons are `type="button"`.
  - The Apply paragraph. Code: `applySearch`, page lines 547-554; `RunControls` `best[0]`.
  - The Add to set paragraph and bullets:
    - `bestBuildName`.
    - `busy` includes `adding`; the `new-set` and `edit-set` buttons use `disabled={busy}`.
    - `withCreatedEntry` without a select.
    - `addToSetPlan`.
    - `discardDeclined` only on the append plan (line 561).
    - `saveNewSet` asks `discardDeclined`.
    - The generation bump plus `setSetForm('new')`.
    - The `SetForm` mount focus.
  - Failure messages. Code: `NOT_SAVED_MESSAGE` and `NOT_ADDED_MESSAGE` in `search-add-to-set.ts`; `addToSetFailureMessage`; `setAddMessage(null)` at the start (line 562).
  - "Apply and Add to set do nothing while a build or set is loading, a set is saving, or an Add to set is in flight". Code: `busy = initialLoadInFlight || choosing || setSaving || adding` (line 215) and both handlers' `if (busy) return`.
  - The Tab order sentence. Code: the `SearchPanelView` DOM order.
- Search doc: "The page's Search view runs the same search in the browser". Code: `search-worker-handler.ts` calls `parseSearchTemplate` and `searchBuilds`.
- `page-help.tsx`: "The Search view tries many versions of the build: mark the numbers to vary as holes in its template, press Run, and it lists the best builds found so far. Apply puts the best one in the editor, and Add to set saves it to My builds and adds it to the open set when that is a set you own with room, or else starts a new set with it." Code: `RunControls`, `applySearch`, `addSearchBest` and `addToSetPlan`.
- `lib/aoe4-build-order/README.md` and `ARCHITECTURE.md` module lines. Checked with grep:
  - The exports exist: `createSearchRun`, `searchTableModel`, `handleSearchStart`, `readSearchDirectives`, `parseTemplateSeconds`, `composeSearchTemplate`, `importSearchDirectives`, `locateTemplateIssue`.
  - The only `new Worker` in the repo is `pages/apps/aoe4-build-order.tsx:722`.
  - `search.worker.ts` and `search-worker-handler.ts` import only `lib/` modules and each other, and no React.
- Code comments in the diff:
  - `build-input.tsx:SetControls.generation`: "Bumped to mount a fresh form even when one of the same kind is already open." Code: `setFormKey`.
  - `search-add-to-set.ts:addToSetPlan`: "`owned`: this browser holds the set's edit secret and the server has not refused it." Code: page `setSecret` at line 242, used as `owned` at line 560.

## Pinned outputs

None. The 429 text "Too many saves. Try again in 2 minutes." in `search-add-to-set.test.ts:55` and spec line 603 is `saveFailureMessage(429, 90)`, the existing save-flow text that `named-build-client.test.ts` already pins.

## Mutation checks

Built from the run:
`at e4b09ed94cce457681d1a2960885b7835f586322 7db4ef355a0a9aa6`

The checks ran in the scratch checkout `mutate-SGS-256`, created by `checkout.sh scratch ... mutate-SGS-256 sgs-256-page-search sgs-256-page-search`.

Records:
- `tree-record.sh` on the task checkout before the scratch was created printed only `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing).
- After the scratch was removed it printed `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match.

The spec changed three times during the pass (`68e7959`, then the edits in `e4b09ed`). Each time the edited spec was committed in the task checkout, copied into the scratch and committed there. So both records come from a clean tree.

Provisioning in the scratch:
- `bash .../bin/link-node-modules.sh . && npm run acceptance:setup`. This is the REPO.md install, linked from the nm-cache, not from the task checkout.
- No codegen is configured.

How each break ran:
- One `run.sh <scratch>` call per break, `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 400 npx playwright test <spec>:<test line> [-g <row>] --reporter=line --max-failures=1`.
- Unit breaks used `timeout 200 npx vitest run <file> -t <name>`.
- After each run: `git checkout -- <file>` and `git diff --exit-code`.

Notes:
- A failing line cell that reads "N (reported at M)" is a multi-line statement starting at N: Playwright reports the `.toBe`/`.toEqual` line M of that same statement.
- Short names in break cells: `P` = `pages/apps/aoe4-build-order.tsx`; `SP` = `components/apps/aoe4-build-order/search-panel.tsx`; `SR` = `.../search-run.ts`; `WH` = `.../search-worker-handler.ts`; `BI` = `.../build-input.tsx`; `AS` = `.../search-add-to-set.ts`; `SF` = `.../set-form.tsx`; `CSS` = `.../search-panel.module.css`; `NB` = `.../named-build-client.ts`; `PH` = `.../page-help.tsx`.
- Assertion cells in claim rows use `S` = `acceptance/aoe4-page-search.spec.ts`.

| item | break | alternative (stated choice) | failing assertion |
|---|---|---|---|
| components/apps/aoe4-build-order/build-input.test.ts:10 | BI:64 `view === 'search' && searchRunning ?` -> `view === 'search' ?` (row search/false) |  | components/apps/aoe4-build-order/build-input.test.ts:10 |
| claim components/apps/aoe4-build-order/build-input.test.ts:10 the search button with a run in flight reads Search (running) | BI:64 condition -> `false` |  | components/apps/aoe4-build-order/build-input.test.ts:10 |
| claim components/apps/aoe4-build-order/build-input.test.ts:10 another view with a run in flight reads its own label | BI:64 condition -> `searchRunning` |  | components/apps/aoe4-build-order/build-input.test.ts:10 |
| components/apps/aoe4-build-order/build-input.test.ts:15 | BI:69 generation check -> `false` (always `open-generation`) |  | components/apps/aoe4-build-order/build-input.test.ts:16 |
| claim components/apps/aoe4-build-order/build-input.test.ts:15 the form kind alone without a generation | BI:69 generation check -> `false` |  | components/apps/aoe4-build-order/build-input.test.ts:16 |
| components/apps/aoe4-build-order/build-input.test.ts:16 | BI:69 generation check -> `false` |  | components/apps/aoe4-build-order/build-input.test.ts:16 |
| components/apps/aoe4-build-order/build-input.test.ts:17 | BI:69 no-generation branch returns `edit-0` for `edit` |  | components/apps/aoe4-build-order/build-input.test.ts:17 |
| components/apps/aoe4-build-order/build-input.test.ts:20 | BI:69 always `sets.open` (generation ignored) |  | components/apps/aoe4-build-order/build-input.test.ts:21 |
| claim components/apps/aoe4-build-order/build-input.test.ts:20 changes with the generation | BI:69 always `sets.open` | key by kind only | components/apps/aoe4-build-order/build-input.test.ts:21 |
| claim components/apps/aoe4-build-order/build-input.test.ts:20 a fresh form of the same kind (kind still in the key) | BI:69 `${sets.generation}` only |  | components/apps/aoe4-build-order/build-input.test.ts:22 |
| components/apps/aoe4-build-order/build-input.test.ts:21 | BI:69 always `sets.open` |  | components/apps/aoe4-build-order/build-input.test.ts:21 |
| components/apps/aoe4-build-order/build-input.test.ts:22 | BI:69 `${sets.generation}` only |  | components/apps/aoe4-build-order/build-input.test.ts:22 |
| components/apps/aoe4-build-order/named-build-client.test.ts:77 | NB:62 create failure -> `{ ...failureOf(reply), status: null }` |  | components/apps/aoe4-build-order/named-build-client.test.ts:77 |
| components/apps/aoe4-build-order/named-build-client.test.ts:104 | NB:74 update failure -> `{ ...failureOf(reply), status: null }` |  | components/apps/aoe4-build-order/named-build-client.test.ts:104 |
| components/apps/aoe4-build-order/page-help.test.ts:61 | PH:81 "The Search view" -> "The third view" |  | components/apps/aoe4-build-order/page-help.test.ts:67 |
| claim components/apps/aoe4-build-order/page-help.test.ts:61 describes the Search view by name | PH:81 "The Search view" -> "The third view" |  | components/apps/aoe4-build-order/page-help.test.ts:67 |
| claim components/apps/aoe4-build-order/page-help.test.ts:61 in the second section | PH:74 section id `help-editors` -> `help-editor-views` |  | components/apps/aoe4-build-order/page-help.test.ts:63 |
| claim components/apps/aoe4-build-order/page-help.test.ts:61 titled for three views | PH:74 title -> "The two editor views" |  | components/apps/aoe4-build-order/page-help.test.ts:65 |
| claim components/apps/aoe4-build-order/page-help.test.ts:61 not two | PH:76 text prefixed "Of the two editor views, " |  | components/apps/aoe4-build-order/page-help.test.ts:66 |
| components/apps/aoe4-build-order/page-help.test.ts:63 | PH:74 id -> `help-editor-views` |  | components/apps/aoe4-build-order/page-help.test.ts:63 |
| components/apps/aoe4-build-order/page-help.test.ts:65 | PH:74 title -> "The two editor views" |  | components/apps/aoe4-build-order/page-help.test.ts:65 |
| components/apps/aoe4-build-order/page-help.test.ts:66 | PH:76 "Of the two editor views, " prefix |  | components/apps/aoe4-build-order/page-help.test.ts:66 |
| components/apps/aoe4-build-order/page-help.test.ts:67 | PH:81 "The third view" |  | components/apps/aoe4-build-order/page-help.test.ts:67 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:9 | AS:12 non-empty branch returns `formName` untrimmed |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:14 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:10 a non-empty form name, trimmed | AS:12 non-empty branch returns `formName` | untrimmed name | components/apps/aoe4-build-order/search-add-to-set.test.ts:14 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:11 an empty form name falls back to the label | AS:12 fallback only when `formName !== ''` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:14 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:12 a whitespace-only form name falls back | AS:12 fallback on raw `formName === ''`, whitespace kept | emptiness of the raw text, not the trimmed text | components/apps/aoe4-build-order/search-add-to-set.test.ts:14 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:10 | AS:12 non-empty branch returns `formName` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:14 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:11 | AS:12 fallback only when `formName !== ''` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:14 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:12 | AS:12 raw-emptiness check, whitespace kept |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:14 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:14 | AS:12 non-empty branch returns `formName` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:14 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:17 | AS:12 cut only the fallback |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:22 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:17 cuts to SAVED_NAME_MAX_CHARS characters | AS:12 cut only the fallback |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:22 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:17 the first characters | AS:12 `.slice(-SAVED_NAME_MAX_CHARS)` | keeps the end instead of the start | components/apps/aoe4-build-order/search-add-to-set.test.ts:23 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:18 | AS:12 cut only the fallback (long form name uncut) |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:22 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:19 | AS:12 cut only the form name (long label uncut) |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:22 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:22 | AS:12 cut only the fallback |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:22 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:23 | AS:12 `.slice(-SAVED_NAME_MAX_CHARS)` | end, not start | components/apps/aoe4-build-order/search-add-to-set.test.ts:23 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:28 | AS:17 `[newId, ...openSet.ids]` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:32 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:28 appends the new id last | AS:17 `[newId, ...openSet.ids]` | new id first | components/apps/aoe4-build-order/search-add-to-set.test.ts:32 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:28 to an owned set | AS:17 `!openSet.owned` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:32 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:28 with room | AS:17 `< BUILD_SET_MAX_MEMBERS - 1` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:32 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:29 | AS:17 adds `openSet.ids.length > 0 &&` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:32 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:30 | AS:17 `< BUILD_SET_MAX_MEMBERS - 1` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:32 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:32 | AS:17 `[newId, ...openSet.ids]` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:32 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:35 | AS:18 picks `[newId, selectedId]` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:40 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:35 gives the New set plan | AS:18 picks `[newId, selectedId]` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:40 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:36 | AS:17 `<= BUILD_SET_MAX_MEMBERS` | append to a full set | components/apps/aoe4-build-order/search-add-to-set.test.ts:40 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:37 | AS:17 owned check dropped | append to a set not owned | components/apps/aoe4-build-order/search-add-to-set.test.ts:40 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:38 | AS:17 `openSet === null` also appends `[newId]` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:40 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:40 | AS:18 picks `[newId, selectedId]` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:40 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:43 | AS:18 null check -> `false` (picks `[null, newId]`) |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:44 |
| claim components/apps/aoe4-build-order/search-add-to-set.test.ts:43 picks only the new id when no saved build is selected | AS:18 null check -> `false` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:44 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:44 | AS:18 null check -> `false` |  | components/apps/aoe4-build-order/search-add-to-set.test.ts:44 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:55 | AS:22 always `failure.message` (500, 400, null rows) and, separately, always `NOT_SAVED_MESSAGE` (429 row) | every status keeps its own message | components/apps/aoe4-build-order/search-add-to-set.test.ts:55 |
| acceptance/aoe4-page-search.spec.ts:110 | P:718 `hidden={true}` |  | acceptance/aoe4-page-search.spec.ts:110 |
| acceptance/aoe4-page-search.spec.ts:135 | WH:50 `done` post removed (run never ends; test 352) |  | acceptance/aoe4-page-search.spec.ts:135 (reported at 138) |
| acceptance/aoe4-page-search.spec.ts:152 | WH:42 throttle returns always (no progress before done; test 284) |  | acceptance/aoe4-page-search.spec.ts:152 (reported at 155) |
| acceptance/aoe4-page-search.spec.ts:173 | P:571 POST `durationSeconds: -5` (400; test 480) |  | acceptance/aoe4-page-search.spec.ts:173 |
| acceptance/aoe4-page-search.spec.ts:187 | P:613 `canEdit: false` (test 418) |  | acceptance/aoe4-page-search.spec.ts:187 |
| acceptance/aoe4-page-search.spec.ts:196 | P:718 `hidden={false}` |  | acceptance/aoe4-page-search.spec.ts:223 |
| claim acceptance/aoe4-page-search.spec.ts:196 Search is the third toggle button | BI:59 Search listed before Table |  | S:199 |
| claim acceptance/aoe4-page-search.spec.ts:196 it shows the panel alone | P:700 `view === 'search' ? null :` dropped (step table shows in Search) |  | S:206 |
| claim acceptance/aoe4-page-search.spec.ts:196 Text and Table hide it | P:718 `hidden={view === 'text'}` (visible in Table) |  | S:227 |
| claim acceptance/aoe4-page-search.spec.ts:196 without unmounting it | P:717 `searchOpened && view === 'search'` | unmount instead of hide | S:224 |
| acceptance/aoe4-page-search.spec.ts:199 | BI:59 Search before Table |  | acceptance/aoe4-page-search.spec.ts:199 |
| acceptance/aoe4-page-search.spec.ts:200 | BI:139 `option === 'search' \|\| view === option` |  | acceptance/aoe4-page-search.spec.ts:200 |
| acceptance/aoe4-page-search.spec.ts:201 | P:205 `useState(true)` (panel mounted at load) |  | acceptance/aoe4-page-search.spec.ts:201 |
| acceptance/aoe4-page-search.spec.ts:204 | BI:139 `option !== 'search' && view === option` |  | acceptance/aoe4-page-search.spec.ts:204 |
| acceptance/aoe4-page-search.spec.ts:205 | P:688 `view === 'text' \|\| view === 'search'` |  | acceptance/aoe4-page-search.spec.ts:205 |
| acceptance/aoe4-page-search.spec.ts:206 | P:700 `view === 'search' ? null :` dropped |  | acceptance/aoe4-page-search.spec.ts:206 |
| acceptance/aoe4-page-search.spec.ts:207 | SP:401 `useState('')` |  | acceptance/aoe4-page-search.spec.ts:207 |
| acceptance/aoe4-page-search.spec.ts:209 | SP:412 mount effect also calls `createWorkerRef.current()` | worker at page load | acceptance/aoe4-page-search.spec.ts:209 |
| acceptance/aoe4-page-search.spec.ts:213 | SR:85 extra `deps.createWorker()` before the real one |  | acceptance/aoe4-page-search.spec.ts:213 |
| acceptance/aoe4-page-search.spec.ts:223 | P:718 `hidden={false}` |  | acceptance/aoe4-page-search.spec.ts:223 |
| acceptance/aoe4-page-search.spec.ts:224 | P:717 `searchOpened && view === 'search'` |  | acceptance/aoe4-page-search.spec.ts:224 |
| acceptance/aoe4-page-search.spec.ts:225 | P:688 `view === 'text' && !searchOpened` |  | acceptance/aoe4-page-search.spec.ts:225 |
| acceptance/aoe4-page-search.spec.ts:227 | P:718 `hidden={view === 'text'}` |  | acceptance/aoe4-page-search.spec.ts:227 |
| acceptance/aoe4-page-search.spec.ts:228 | P:700 `view === 'search' \|\| searchOpened ? null` |  | acceptance/aoe4-page-search.spec.ts:228 |
| acceptance/aoe4-page-search.spec.ts:231 | P:719 `<SearchPanel key={view}` (remount per view) |  | acceptance/aoe4-page-search.spec.ts:231 |
| acceptance/aoe4-page-search.spec.ts:234 | SR:85 extra worker |  | acceptance/aoe4-page-search.spec.ts:265 |
| claim acceptance/aoe4-page-search.spec.ts:234 runs in one worker | SR:85 extra worker |  | S:265 |
| claim acceptance/aoe4-page-search.spec.ts:234 an in-flight count between 0 and 20 | WH:42 no throttled progress |  | S:249 (reported at 253) |
| claim acceptance/aoe4-page-search.spec.ts:234 never decreasing | SR:63 shown evaluated `% 7 \|\| 1` |  | S:257 |
| claim acceptance/aoe4-page-search.spec.ts:234 rows best first | WH:17 `<` -> `>` (ascending) |  | S:264 |
| claim acceptance/aoe4-page-search.spec.ts:234 the worker closes | SR:66 `end()` -> `run = null` (no terminate) |  | S:266 |
| acceptance/aoe4-page-search.spec.ts:249 | WH:42 no throttled progress |  | acceptance/aoe4-page-search.spec.ts:249 (reported at 253) |
| acceptance/aoe4-page-search.spec.ts:255 | WH:50 `stoppedBy: 'exhausted'` |  | acceptance/aoe4-page-search.spec.ts:255 |
| acceptance/aoe4-page-search.spec.ts:257 | SR:63 evaluated `% 7 \|\| 1` |  | acceptance/aoe4-page-search.spec.ts:257 |
| acceptance/aoe4-page-search.spec.ts:258 | WH:49 final progress post removed and SR:68 done uses `mine.received` |  | acceptance/aoe4-page-search.spec.ts:258 |
| acceptance/aoe4-page-search.spec.ts:263 | WH:23 `Math.min(best.length, 1)` |  | acceptance/aoe4-page-search.spec.ts:263 |
| acceptance/aoe4-page-search.spec.ts:264 | WH:17 `<` -> `>` |  | acceptance/aoe4-page-search.spec.ts:264 |
| acceptance/aoe4-page-search.spec.ts:265 | SR:85 extra worker |  | acceptance/aoe4-page-search.spec.ts:265 |
| acceptance/aoe4-page-search.spec.ts:266 | SR:66 `end()` -> `run = null` |  | acceptance/aoe4-page-search.spec.ts:266 |
| acceptance/aoe4-page-search.spec.ts:269 | P:722 `createWorker` returns a shim that runs `handleSearchStart` on the main thread in a `setTimeout` | search on the main thread | acceptance/aoe4-page-search.spec.ts:275 (reported at 280) |
| claim acceptance/aoe4-page-search.spec.ts:269 the page stays responsive during a run | P:722 main-thread shim | main thread | S:275 (reported at 280) |
| claim acceptance/aoe4-page-search.spec.ts:269 the duration field takes typed input while Stop is shown | P:722 main-thread shim | main thread | S:275 (reported at 280) |
| acceptance/aoe4-page-search.spec.ts:275 | P:722 main-thread shim | main thread | acceptance/aoe4-page-search.spec.ts:275 (reported at 280) |
| acceptance/aoe4-page-search.spec.ts:284 | SR:109 stopped state with `best: []` |  | acceptance/aoe4-page-search.spec.ts:294 |
| claim acceptance/aoe4-page-search.spec.ts:284 Stop keeps the table | SR:109 `best: []` |  | S:294 |
| claim acceptance/aoe4-page-search.spec.ts:284 and the count | SR:109 `evaluated: 0` |  | S:294 |
| claim acceptance/aoe4-page-search.spec.ts:284 closes the worker | SR:108 `end()` -> `run = null` |  | S:298 |
| claim acceptance/aoe4-page-search.spec.ts:284 reads stopped | SR:109 `stoppedBy: 'budget'` |  | S:295 |
| acceptance/aoe4-page-search.spec.ts:292 | SR:109 stopped `set(...)` removed |  | acceptance/aoe4-page-search.spec.ts:292 |
| acceptance/aoe4-page-search.spec.ts:294 | SR:109 `best: []`; separately `evaluated: 0` |  | acceptance/aoe4-page-search.spec.ts:294 |
| acceptance/aoe4-page-search.spec.ts:295 | SR:109 `stoppedBy: 'budget'` |  | acceptance/aoe4-page-search.spec.ts:295 |
| acceptance/aoe4-page-search.spec.ts:297 | SR:108 `end()` removed and SR:63 progress kept as `stopped` (search keeps updating) |  | acceptance/aoe4-page-search.spec.ts:297 |
| acceptance/aoe4-page-search.spec.ts:298 | SR:108 `end()` -> `run = null` |  | acceptance/aoe4-page-search.spec.ts:298 |
| acceptance/aoe4-page-search.spec.ts:301 | SP:422 effect stops the run when `text` changes |  | acceptance/aoe4-page-search.spec.ts:322 |
| claim acceptance/aoe4-page-search.spec.ts:301 a run survives leaving the view | P:726 `onRunningChange={() => {}}` |  | S:308 |
| claim acceptance/aoe4-page-search.spec.ts:301 choosing another build | P:653 select ignored while `searchRunning` |  | S:321 |
| claim acceptance/aoe4-page-search.spec.ts:301 it keeps its rows | P:719 `<SearchPanel key={selected}` |  | S:320 |
| claim acceptance/aoe4-page-search.spec.ts:301 keeps running | SP:422 stop on `text` change |  | S:322 |
| acceptance/aoe4-page-search.spec.ts:308 | P:726 `onRunningChange={() => {}}` |  | acceptance/aoe4-page-search.spec.ts:308 |
| acceptance/aoe4-page-search.spec.ts:320 | P:719 `key={selected}` |  | acceptance/aoe4-page-search.spec.ts:320 |
| acceptance/aoe4-page-search.spec.ts:321 | P:653 select ignored while running |  | acceptance/aoe4-page-search.spec.ts:321 |
| acceptance/aoe4-page-search.spec.ts:322 | SP:422 stop on `text` change |  | acceptance/aoe4-page-search.spec.ts:322 |
| acceptance/aoe4-page-search.spec.ts:323 | SP:419 `if (running) onRunningChange(true)` |  | acceptance/aoe4-page-search.spec.ts:323 |
| acceptance/aoe4-page-search.spec.ts:326 | SR:78 local `empty` issue without a worker | check in the page, not the worker | acceptance/aoe4-page-search.spec.ts:334 |
| claim acceptance/aoe4-page-search.spec.ts:326 lists the issue at the holes field | SP:45 `holes: 'Hole rows'` |  | S:331 |
| claim acceptance/aoe4-page-search.spec.ts:326 returns to Run | SP:283 Stop shown for `issues` |  | S:333 |
| claim acceptance/aoe4-page-search.spec.ts:326 the worker answered it | SR:78 local check | page-side check | S:334 |
| acceptance/aoe4-page-search.spec.ts:331 | SP:45 `holes: 'Hole rows'` |  | acceptance/aoe4-page-search.spec.ts:331 |
| acceptance/aoe4-page-search.spec.ts:332 | SP:213 `aria-invalid` dropped from `search-holes` |  | acceptance/aoe4-page-search.spec.ts:332 |
| acceptance/aoe4-page-search.spec.ts:333 | SP:283 `\|\| run.status === 'issues'` |  | acceptance/aoe4-page-search.spec.ts:333 |
| acceptance/aoe4-page-search.spec.ts:334 | SR:78 local `empty` issue |  | acceptance/aoe4-page-search.spec.ts:334 |
| acceptance/aoe4-page-search.spec.ts:335 | SR:66 `issues` -> `run = null` (no terminate) |  | acceptance/aoe4-page-search.spec.ts:335 |
| acceptance/aoe4-page-search.spec.ts:338 | SP:144 section `onKeyDown` Enter -> `onRun()` |  | acceptance/aoe4-page-search.spec.ts:347 |
| claim acceptance/aoe4-page-search.spec.ts:338 neither runs the search | SP:144 Enter -> `onRun()` |  | S:347 |
| claim acceptance/aoe4-page-search.spec.ts:338 nor sends a simulate request | SP:144 Enter -> `onApply(body with markers filled, 1300)` |  | acceptance/helpers.ts:274 (expectNoRun, called at S:343) |
| acceptance/aoe4-page-search.spec.ts:347 | SP:144 Enter -> `onRun()` |  | acceptance/aoe4-page-search.spec.ts:347 |
| acceptance/aoe4-page-search.spec.ts:352 | SP:278 `best[best.length - 1]` |  | acceptance/aoe4-page-search.spec.ts:360 |
| claim acceptance/aoe4-page-search.spec.ts:352 puts the best row | SP:278 last row | last row instead of best | S:360 |
| claim acceptance/aoe4-page-search.spec.ts:352 the template duration in the editor | P:551 `setDuration(nextDuration)` removed | old duration | S:361 |
| claim acceptance/aoe4-page-search.spec.ts:352 switches to Text | P:552 `setView('text')` removed | Search view left showing | S:358 |
| claim acceptance/aoe4-page-search.spec.ts:352 marks the build edited | P:552 also writes the row into the entry's `loaded` |  | S:362 |
| claim acceptance/aoe4-page-search.spec.ts:352 sends that text and duration to the simulate route | P:553 flush with the old `duration` |  | S:363 |
| acceptance/aoe4-page-search.spec.ts:358 | P:552 `setView('text')` removed |  | acceptance/aoe4-page-search.spec.ts:358 |
| acceptance/aoe4-page-search.spec.ts:359 | P:718 `hidden={view === 'table'}` |  | acceptance/aoe4-page-search.spec.ts:359 |
| acceptance/aoe4-page-search.spec.ts:360 | SP:278 last row | last row | acceptance/aoe4-page-search.spec.ts:360 |
| acceptance/aoe4-page-search.spec.ts:361 | P:551 `setDuration` removed | old duration | acceptance/aoe4-page-search.spec.ts:361 |
| acceptance/aoe4-page-search.spec.ts:362 | P:552 entry `loaded` updated |  | acceptance/aoe4-page-search.spec.ts:362 |
| acceptance/aoe4-page-search.spec.ts:363 | P:553 flush with old `duration` |  | acceptance/aoe4-page-search.spec.ts:363 |
| acceptance/aoe4-page-search.spec.ts:364 | P:553 flush with old `text` |  | acceptance/aoe4-page-search.spec.ts:364 |
| acceptance/aoe4-page-search.spec.ts:367 | SP:292 Apply disabled while running |  | acceptance/aoe4-page-search.spec.ts:378 |
| claim acceptance/aoe4-page-search.spec.ts:367 applies the row shown at the click | SP:278 last row |  | S:378 |
| claim acceptance/aoe4-page-search.spec.ts:367 while a run is in flight | SP:292 disabled while running | only after the run | S:378 |
| claim acceptance/aoe4-page-search.spec.ts:367 the run goes on | SP:292 Apply also calls `onStop()` |  | S:379 |
| acceptance/aoe4-page-search.spec.ts:378 | SP:292 disabled while running |  | acceptance/aoe4-page-search.spec.ts:378 |
| acceptance/aoe4-page-search.spec.ts:379 | SP:292 Apply also stops |  | acceptance/aoe4-page-search.spec.ts:379 |
| acceptance/aoe4-page-search.spec.ts:384 | P:557 Add to set busy guard removed |  | acceptance/aoe4-page-search.spec.ts:404 |
| claim acceptance/aoe4-page-search.spec.ts:384 do nothing while a build load is held | P:548 Apply busy guard removed |  | S:399 |
| claim acceptance/aoe4-page-search.spec.ts:384 act once it ends | P:552 `setView('text')` removed |  | S:410 |
| acceptance/aoe4-page-search.spec.ts:395 | P:215 `choosing` dropped from `busy` |  | acceptance/aoe4-page-search.spec.ts:395 |
| acceptance/aoe4-page-search.spec.ts:399 | P:548 Apply guard removed |  | acceptance/aoe4-page-search.spec.ts:399 |
| acceptance/aoe4-page-search.spec.ts:400 | P:548 `setDuration` before the guard |  | acceptance/aoe4-page-search.spec.ts:400 |
| acceptance/aoe4-page-search.spec.ts:401 | P:548 `editText` before the guard |  | acceptance/aoe4-page-search.spec.ts:401 |
| acceptance/aoe4-page-search.spec.ts:402 | P:557 guard shows a message |  | acceptance/aoe4-page-search.spec.ts:402 |
| acceptance/aoe4-page-search.spec.ts:403 | P:557 guard sets `adding` before returning |  | acceptance/aoe4-page-search.spec.ts:403 |
| acceptance/aoe4-page-search.spec.ts:404 | P:557 guard removed |  | acceptance/aoe4-page-search.spec.ts:404 |
| acceptance/aoe4-page-search.spec.ts:407 | P:399 `setChoosing(false)` removed |  | acceptance/aoe4-page-search.spec.ts:407 |
| acceptance/aoe4-page-search.spec.ts:410 | P:552 `setView('text')` removed |  | acceptance/aoe4-page-search.spec.ts:410 |
| acceptance/aoe4-page-search.spec.ts:411 | P:551 `setDuration` removed |  | acceptance/aoe4-page-search.spec.ts:411 |
| acceptance/aoe4-page-search.spec.ts:418 | AS:17 `[newId, ...openSet.ids]` |  | acceptance/aoe4-page-search.spec.ts:441 |
| claim acceptance/aoe4-page-search.spec.ts:418 appends the new build | AS:17 new id first |  | S:441 |
| claim acceptance/aoe4-page-search.spec.ts:418 keeps the set name | P:559 target name from `selectedEntry` | PUT renames the set to the build's name | S:442 |
| claim acceptance/aoe4-page-search.spec.ts:418 makes it the active member | P:606 `startOpenSet(target.id)` without `preferred` |  | S:443 |
| claim acceptance/aoe4-page-search.spec.ts:418 a second click while adding sends nothing | P:215 `adding` dropped from `busy` and SP:299 `disabled={apply === null}` |  | S:430 |
| acceptance/aoe4-page-search.spec.ts:427 | SP:302 label always `Add to set` |  | acceptance/aoe4-page-search.spec.ts:427 |
| acceptance/aoe4-page-search.spec.ts:430 | P:215 and SP:299 both guards dropped |  | acceptance/aoe4-page-search.spec.ts:430 |
| acceptance/aoe4-page-search.spec.ts:431 | SP:299 `disabled={apply === null}` |  | acceptance/aoe4-page-search.spec.ts:431 |
| acceptance/aoe4-page-search.spec.ts:432 | P:215 `adding` dropped from `busy` |  | acceptance/aoe4-page-search.spec.ts:432 |
| acceptance/aoe4-page-search.spec.ts:436 | P:596 PUT revision `+ 1` (412) |  | acceptance/aoe4-page-search.spec.ts:436 |
| acceptance/aoe4-page-search.spec.ts:437 | P:568 `entryLabel(selectedEntry, true)` | label with its `(edited)` suffix | acceptance/aoe4-page-search.spec.ts:437 |
| acceptance/aoe4-page-search.spec.ts:438 | P:571 `durationSeconds: Number(duration)` | page duration instead of the template's | acceptance/aoe4-page-search.spec.ts:438 |
| acceptance/aoe4-page-search.spec.ts:441 | AS:17 new id first |  | acceptance/aoe4-page-search.spec.ts:441 |
| acceptance/aoe4-page-search.spec.ts:442 | P:559 target name from `selectedEntry` |  | acceptance/aoe4-page-search.spec.ts:442 |
| acceptance/aoe4-page-search.spec.ts:443 | P:606 no `preferred` |  | acceptance/aoe4-page-search.spec.ts:443 |
| acceptance/aoe4-page-search.spec.ts:444 | P:577 `rememberMyBuild` and P:580 `setEntries` removed |  | acceptance/aoe4-page-search.spec.ts:444 |
| acceptance/aoe4-page-search.spec.ts:445 | P:591 `setAdding(false)` removed |  | acceptance/aoe4-page-search.spec.ts:445 |
| acceptance/aoe4-page-search.spec.ts:448 | P:561 confirm result ignored |  | acceptance/aoe4-page-search.spec.ts:462 |
| claim acceptance/aoe4-page-search.spec.ts:448 asks the discard confirm | P:561 confirm line removed |  | S:460 |
| claim acceptance/aoe4-page-search.spec.ts:448 cancel sends nothing | P:561 `(discardDeclined(), false)` |  | S:462 |
| claim acceptance/aoe4-page-search.spec.ts:448 accept continues | P:606 no `preferred` |  | S:466 |
| acceptance/aoe4-page-search.spec.ts:460 | P:561 confirm line removed |  | acceptance/aoe4-page-search.spec.ts:460 |
| acceptance/aoe4-page-search.spec.ts:462 | P:561 confirm result ignored |  | acceptance/aoe4-page-search.spec.ts:462 |
| acceptance/aoe4-page-search.spec.ts:466 | P:606 no `preferred` |  | acceptance/aoe4-page-search.spec.ts:466 |
| acceptance/aoe4-page-search.spec.ts:469 | P:561 confirm on every path (`if (discardDeclined()) return`) | confirm on the New set path too | acceptance/aoe4-page-search.spec.ts:476 |
| claim acceptance/aoe4-page-search.spec.ts:469 with no open set and the editor edited asks nothing | P:561 confirm on every path | confirm on both paths | S:476 |
| acceptance/aoe4-page-search.spec.ts:475 | P:586 `setSetForm('new')` removed |  | acceptance/aoe4-page-search.spec.ts:475 |
| acceptance/aoe4-page-search.spec.ts:476 | P:561 confirm on every path |  | acceptance/aoe4-page-search.spec.ts:476 |
| acceptance/aoe4-page-search.spec.ts:480 | P:583 `setSetPrefill(...)` removed |  | acceptance/aoe4-page-search.spec.ts:487 |
| claim acceptance/aoe4-page-search.spec.ts:480 opens New set with the new build alone | AS:18 picks `[newId, newId]` |  | S:488 |
| claim acceptance/aoe4-page-search.spec.ts:480 listed in My builds | P:580 `setEntries` removed |  | S:486 |
| claim acceptance/aoe4-page-search.spec.ts:480 cancel then New set starts empty | P:295 and P:622 prefill clears removed |  | S:493 |
| acceptance/aoe4-page-search.spec.ts:484 | P:568 label always `Custom build` |  | acceptance/aoe4-page-search.spec.ts:484 |
| acceptance/aoe4-page-search.spec.ts:485 | P:586 `setSetForm('new')` removed |  | acceptance/aoe4-page-search.spec.ts:485 |
| acceptance/aoe4-page-search.spec.ts:486 | P:580 `setEntries` removed |  | acceptance/aoe4-page-search.spec.ts:486 |
| acceptance/aoe4-page-search.spec.ts:487 | P:583 prefill removed |  | acceptance/aoe4-page-search.spec.ts:487 |
| acceptance/aoe4-page-search.spec.ts:488 | AS:18 `[newId, newId]` |  | acceptance/aoe4-page-search.spec.ts:488 |
| acceptance/aoe4-page-search.spec.ts:491 | P:542 `setSetForm(null)` in `closeSetForm` removed |  | acceptance/aoe4-page-search.spec.ts:491 |
| acceptance/aoe4-page-search.spec.ts:493 | P:295 and P:622 prefill clears removed |  | acceptance/aoe4-page-search.spec.ts:493 |
| acceptance/aoe4-page-search.spec.ts:496 | AS:18 `[selectedId]` |  | acceptance/aoe4-page-search.spec.ts:503 |
| claim acceptance/aoe4-page-search.spec.ts:496 picks that build | P:558 `savedId` only for kind `mine` | shared builds not picked | S:502 |
| claim acceptance/aoe4-page-search.spec.ts:496 then the new build | AS:18 `[selectedId]` |  | S:503 |
| acceptance/aoe4-page-search.spec.ts:499 | P:216 `hold: true` |  | acceptance/aoe4-page-search.spec.ts:499 |
| acceptance/aoe4-page-search.spec.ts:502 | P:558 `mine` only |  | acceptance/aoe4-page-search.spec.ts:502 |
| acceptance/aoe4-page-search.spec.ts:503 | AS:18 `[selectedId]` |  | acceptance/aoe4-page-search.spec.ts:503 |
| acceptance/aoe4-page-search.spec.ts:510 | AS:17 `<=` cap (row "three members") | append to a full set | acceptance/aoe4-page-search.spec.ts:516 |
| claim acceptance/aoe4-page-search.spec.ts:510 sends no set write (owned set of three members) | AS:17 `<=` cap | full set | S:516 |
| claim acceptance/aoe4-page-search.spec.ts:510 sends no set write (a set this browser does not own) | P:559 target without the secret check and P:560 `owned: true` (row "does not own") | append to a shared set | S:516 |
| claim acceptance/aoe4-page-search.spec.ts:510 opens New set with the active member | P:558 `savedId` -> `null` |  | S:517 |
| claim acceptance/aoe4-page-search.spec.ts:510 opens New set for a set this browser does not own | P:560 `owned: true` (row "does not own") |  | S:517 |
| claim acceptance/aoe4-page-search.spec.ts:510 and the new build | AS:18 `[selectedId]` |  | S:518 |
| acceptance/aoe4-page-search.spec.ts:516 | AS:17 `<=` cap |  | acceptance/aoe4-page-search.spec.ts:516 |
| acceptance/aoe4-page-search.spec.ts:517 | P:558 `savedId` -> `null` |  | acceptance/aoe4-page-search.spec.ts:517 |
| acceptance/aoe4-page-search.spec.ts:518 | AS:18 `[selectedId]` |  | acceptance/aoe4-page-search.spec.ts:518 |
| acceptance/aoe4-page-search.spec.ts:522 | P:584 generation bump removed |  | acceptance/aoe4-page-search.spec.ts:532 |
| claim acceptance/aoe4-page-search.spec.ts:522 replaces a New set form already open | P:584 generation bump removed | keep the open form | S:532 |
| claim acceptance/aoe4-page-search.spec.ts:522 each Add to set prefills a fresh form | P:584 `setSetFormGeneration(1)` (bumps once) |  | S:537 |
| claim acceptance/aoe4-page-search.spec.ts:522 with focus on its name | SF:71 mount focus and select removed |  | S:534 |
| acceptance/aoe4-page-search.spec.ts:532 | P:584 bump removed |  | acceptance/aoe4-page-search.spec.ts:532 |
| acceptance/aoe4-page-search.spec.ts:533 | P:583 prefill removed (fresh form, empty picks) |  | acceptance/aoe4-page-search.spec.ts:533 |
| acceptance/aoe4-page-search.spec.ts:534 | SF:71 focus removed |  | acceptance/aoe4-page-search.spec.ts:534 |
| acceptance/aoe4-page-search.spec.ts:537 | P:584 `setSetFormGeneration(1)` |  | acceptance/aoe4-page-search.spec.ts:537 |
| acceptance/aoe4-page-search.spec.ts:542 | P:577 stored edit secret reversed |  | acceptance/aoe4-page-search.spec.ts:555 |
| claim acceptance/aoe4-page-search.spec.ts:542 after a reload the new build is in My builds | P:577 `rememberMyBuild` removed |  | S:547 |
| claim acceptance/aoe4-page-search.spec.ts:542 renames with its stored edit key | P:577 stored secret reversed |  | S:555 |
| acceptance/aoe4-page-search.spec.ts:547 | P:577 `rememberMyBuild` removed |  | acceptance/aoe4-page-search.spec.ts:547 |
| acceptance/aoe4-page-search.spec.ts:555 | P:577 stored secret reversed |  | acceptance/aoe4-page-search.spec.ts:555 |
| acceptance/aoe4-page-search.spec.ts:558 | P:603 `rememberSet` with `target.revision` |  | acceptance/aoe4-page-search.spec.ts:565 |
| claim acceptance/aoe4-page-search.spec.ts:558 My sets holds the revision the PUT returned | P:603 old revision stored |  | S:565 |
| claim acceptance/aoe4-page-search.spec.ts:558 an Edit set save right after is answered 200 | P:604 `setOpenSet` and P:606 `startOpenSet` removed (stale revision, 412) |  | S:572 |
| acceptance/aoe4-page-search.spec.ts:564 | P:596 PUT revision `+ 1` |  | acceptance/aoe4-page-search.spec.ts:564 |
| acceptance/aoe4-page-search.spec.ts:565 | P:603 old revision stored |  | acceptance/aoe4-page-search.spec.ts:565 |
| acceptance/aoe4-page-search.spec.ts:567 | P:591 `setAdding(false)` removed |  | acceptance/aoe4-page-search.spec.ts:567 |
| acceptance/aoe4-page-search.spec.ts:572 | P:604 and P:606 removed |  | acceptance/aoe4-page-search.spec.ts:572 |
| acceptance/aoe4-page-search.spec.ts:573 | P:606 no `preferred` |  | acceptance/aoe4-page-search.spec.ts:573 |
| acceptance/aoe4-page-search.spec.ts:578 | AS:22 always `failure.message` |  | acceptance/aoe4-page-search.spec.ts:584 |
| claim acceptance/aoe4-page-search.spec.ts:578 shows the fixed text | AS:22 always `failure.message` | the failure's own message | S:584 |
| claim acceptance/aoe4-page-search.spec.ts:578 sends no set write | P:573 the failure branch also calls `appendToSet` |  | S:586 |
| claim acceptance/aoe4-page-search.spec.ts:578 adds no build | P:573 the failure branch adds an entry |  | S:587 |
| claim acceptance/aoe4-page-search.spec.ts:578 a new Add to set clears it | P:562 `setAddMessage(null)` removed |  | S:594 |
| acceptance/aoe4-page-search.spec.ts:584 | AS:22 always `failure.message` |  | acceptance/aoe4-page-search.spec.ts:584 |
| acceptance/aoe4-page-search.spec.ts:586 | P:573 failure branch calls `appendToSet` |  | acceptance/aoe4-page-search.spec.ts:586 |
| acceptance/aoe4-page-search.spec.ts:587 | P:573 failure branch adds an entry |  | acceptance/aoe4-page-search.spec.ts:587 |
| acceptance/aoe4-page-search.spec.ts:594 | P:562 clear removed |  | acceptance/aoe4-page-search.spec.ts:594 |
| acceptance/aoe4-page-search.spec.ts:598 | AS:22 always `NOT_SAVED_MESSAGE` |  | acceptance/aoe4-page-search.spec.ts:603 |
| claim acceptance/aoe4-page-search.spec.ts:598 shows the rate-limit message that names the wait | AS:22 always `NOT_SAVED_MESSAGE` | fixed text for a 429 | S:603 |
| acceptance/aoe4-page-search.spec.ts:603 | AS:22 always `NOT_SAVED_MESSAGE` |  | acceptance/aoe4-page-search.spec.ts:603 |
| acceptance/aoe4-page-search.spec.ts:606 | P:599 `NOT_SAVED_MESSAGE` on a PUT failure |  | acceptance/aoe4-page-search.spec.ts:611 |
| claim acceptance/aoe4-page-search.spec.ts:606 shows the not-added text | P:599 `NOT_SAVED_MESSAGE` |  | S:611 |
| claim acceptance/aoe4-page-search.spec.ts:606 keeps the new build in My builds | P:599 failure also removes the entry |  | S:612 |
| claim acceptance/aoe4-page-search.spec.ts:606 leaves the set members unchanged | P:599 failure also `setOpenSet(null)` |  | S:613 |
| acceptance/aoe4-page-search.spec.ts:611 | P:599 `NOT_SAVED_MESSAGE` |  | acceptance/aoe4-page-search.spec.ts:611 |
| acceptance/aoe4-page-search.spec.ts:612 | P:599 entry removed |  | acceptance/aoe4-page-search.spec.ts:612 |
| acceptance/aoe4-page-search.spec.ts:613 | P:599 `setOpenSet(null)` |  | acceptance/aoe4-page-search.spec.ts:613 |
| acceptance/aoe4-page-search.spec.ts:623 | CSS:61 `.tableScroll` loses `overflow-x: auto` (1200 row) |  | acceptance/aoe4-page-search.spec.ts:625 (reported at 649; `panelScrolls` and `columnScrolls` true) |
| claim acceptance/aoe4-page-search.spec.ts:623 the panel and its table stay in the Build column | CSS:1 `.panel` `position: relative; left: 3rem` |  | S:625 (reported at 649; `searchInside` and `boxInside` false) |
| claim acceptance/aoe4-page-search.spec.ts:623 the Build column does not scroll sideways | CSS:1 `.panel` `min-width: 80rem` |  | S:625 (reported at 649; `panelScrolls` and `columnScrolls` true) |
| claim acceptance/aoe4-page-search.spec.ts:623 a wide table scrolls in its own box | CSS:61 overflow removed | column scrolls instead of the box | S:625 (reported at 649) |

Changes the pass made to the spec. Each changed item's break was re-run on the changed text:
- Line 445 (`checkedOption` shows the set name) was deleted. While a set is open, `pages/apps/aoe4-build-order.tsx:643` passes `selected={openSet?.key ?? selected}`, so the select shows the set whenever the member picker exists. No break could fail it without failing line 443 first. Every line after it moved up one, and I re-ran the breaks for the items that moved (445 to 623).
- The Stop test's line 294 now also checks that the stopped count is not below the count shown at the click. Line 291 reads that count and clicks Stop in one evaluate.
- Two test names lost a claim no break could fail:
  - Line 338's "nor submits the page" became "nor sends a simulate request". Submitting the run-bar form sends no request when the input is settled.
  - Line 352's "runs it" became "sends that text and duration to the simulate route". The page auto-runs any text change, so no break of Apply's flush stops a run.
- One assertion considered and left out: a "no confirm" check in the busy test. With no open set nothing asks a confirm, so no break could fail it.

## Bug ticket

Not a Bug ticket.

## Codegen, build, lint

- Codegen: not configured.
- Build passes (`next build`).
- Lint passes (`tsc --noEmit`, `lint:dup`).
- Nothing went unreproduced. Whether the built worker chunk loads in production is the owner's preview check (M17.3), as the ticket says.

## Invariant check

- A1: upheld. No game number added; the worker loads data through `loadGameData`.
- A2: upheld. Nothing pays for anything.
- A3: upheld. The page reads no clock or random source for results. The worker passes `Date.now` only to throttle progress posts, and the search stays seeded.
- S1: upheld. No app imports another app.
- S3: upheld. The search budget is capped by the template grammar in the worker, and the page adds no new unbounded input.

## Unverified assumptions added

None. Every external behavior the code relies on is already listed in the ticket (worker bundling, `page.on('worker')`/`close`, the `hidden` attribute, the `confirm` dialog type, the in-flight timing of a budget-20 run). The spec exercises each one for real; none is faked.

## Defects fixed in code this ticket adds or changes

None found in this run. The earlier run's code passed every check above.

## Out-of-scope findings

- `acceptance/helpers.ts:254` `waitForRun` and `expectNoRun` cannot tell an Apply that flushes at once from the page's debounced auto-run: both send the same request. So the "settles at once with `autoRun.flush`" part of Apply is not observable from a test. Not a defect; noted for whoever later tightens Apply timing.

## Verdict

verdict: needs_review
tip: e4b09ed94cce457681d1a2960885b7835f586322
