# SGS-289: Search form reference fields, page run that resolves the reference, and the reference loader

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M22
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: `loadNamedBuild` and `loadSavedBuild` answer `ok` with a build whose `buildOrder` `formatBuildOrderText` turns back into text the parser accepts (the unit tests replace both loaders with fakes); `new URL(input).searchParams` reads `n` and `b` from a pasted page link and throws for a bare id (read in Node and the browser alike)
- **LOC estimate**: 280 (`search-worker-handler.ts` one-argument hand-off; `search/template-form.ts` fields, layout lines, readers, issue location, `referenceIdFromInput`; `search-run.ts` reference resolution and abort handling; new `reference-loader.ts`; the request field in `worker-protocol.ts`; `search-panel.tsx` wiring; business logic only, tests excluded)
- **Depends on**: SGS-287, SGS-288
- **On merge**: none
- **Source**: design/M22.md (Types "template-form.ts", "search-run.ts", "reference-loader.ts"; Behavior rules "page run", "form lines", "form import", "issue location"); criterion M22.5

## Context

The Search form cannot yet name a reference build, and the page run cannot fetch one. This ticket adds the reference, grid, tolerance and protect fields to `SearchForm`, writes and reads them as `#search` lines, and makes the page run resolve a `current` or saved-build reference before it starts the worker. The reference controls and results markup are a later ticket; here the form model, the run controller and the loader work and are tested without new visible controls. `DEFAULT_SEARCH_FORM` defaults the source to `current`, so a search from the page already sends the editor's current build as the reference.

## Scope

Paths are under `lib/aoe4-build-order/search/` (form, protocol) or `components/apps/aoe4-build-order/` (run, loader, panel).

- `template-form.ts`
  - `SearchForm` gains `reference: { source: 'none' | 'current' | 'build' | 'text'; build: string; text: string }`, `gridSeconds`, `toleranceResources`, `toleranceSeconds`, `protectFrom`, `protectTo` (all text as typed, as the design's Types block). `category` widens to `ScoreCategory`. `DEFAULT_SEARCH_FORM` adds the design's defaults (source `current`, empty build and text, grid `10`, tolerance `0` and `0`, protect empty).
  - `copySearchForm` copies the new `reference` object, so a later edit to the form does not reach a stored copy.
  - `formLayout` / `searchFormLines` / `composeSearchTemplate`: after the seed line, write the reference lines and then the grid, tolerance and protect lines, as the design's "form lines" rule:
    - `none` writes `#search reference none` only, and no grid, tolerance or protect line.
    - `current` writes `#search reference current`; `build` writes `#search reference build <referenceIdFromInput(build)>`; `text` writes one `#search reference line <line>` per line of `reference.text`, with trailing blank lines dropped, inner spacing kept, and an empty line written as a `line` directive with no value.
    - Source other than `none`: grid (`#search grid <N>s`), tolerance (`#search tolerance <N> resources <S>s`), and protect (`#search protect from <from> to <to>`) only when both `protectFrom` and `protectTo` are non-blank. Each value is tidied as the other lines are.
    - Category `gain` writes `#search score gain` with no `at` list.
    - Each reference line is located at field `reference`; grid at `gridSeconds`; tolerance at `toleranceResources`; protect at `protectFrom`. A `score gain` line is located at `category`.
  - Readers (`READERS`, `importSearchDirectives`), for a stored or pasted template:
    - `reference none` sets source `none`; `current` sets `current`; `build <id>` sets `build` with the id; `line` lines set `text`, joining their values with `\n` in file order (a `line` after the first appends). An unreadable reference, grid, tolerance or protect line, or a second `none`/`current`/`build`, stays in the body with the existing "the form cannot read this" issue.
    - `score gain` sets category `gain`; `score <spend category> at ...` is as today.
    - A template with no reference line leaves the form's source as it is, so a stored template from before this change opens with source `current`. `reference none` stored is kept as `none` on reopen.
  - `locateTemplateIssue`: a `reference`-code issue, and any issue on a reference form line, is located at `reference`. A grid line issue at `gridSeconds`; a protect line issue at `protectFrom`; a tolerance line issue by the form, not the message wording: at `toleranceResources` when that field is blank or not a non-negative integer, else at `toleranceSeconds` when that field is blank or not a non-negative integer, else at `toleranceResources`. The existing `empty` and `paste` handling is unchanged. Issue lines shift with the number of reference lines, and `bodyIssueMessage` still shows body lines relative to the body.
  - `referenceIdFromInput(input)`: the value of the `n` (`NAMED_BUILD_QUERY_KEY`) or else `b` (`SAVED_BUILD_QUERY_KEY`) query parameter of a page link, otherwise the trimmed input. No module under `lib/` imports from `components/` today, so do not import `build-query.ts` into `template-form.ts`: move `NAMED_BUILD_QUERY_KEY` and `SAVED_BUILD_QUERY_KEY` to a module under `lib/aoe4-build-order/` that `build-query.ts` re-exports (existing importers keep working), and read them from there; never copy the strings.
- `worker-protocol.ts`: `SearchWorkerRequest` start gains optional `referenceText?: string`. No progress field is added here.
- New `reference-loader.ts`: `ReferenceLoad = { ok: true; text: string } | { ok: false; status: 'not-found' | 'failed' }` and `loadReferenceText(id, signal)`. An id `isNamedBuildId` accepts goes to `loadNamedBuild`; an id `isSavedBuildId` accepts goes to `loadSavedBuild`; an id neither accepts is `not-found` with no request. `ok` maps to `{ ok: true, text: formatBuildOrderText(<the build's buildOrder>) }`, `not-found` and `failed` map one to one.
- `search-run.ts`
  - `SearchRunController.start(form, body, currentText)`; `createSearchRun(deps: { createWorker; loadReference }, onChange)`.
  - Source `none` or `text`: compose and post at once, as today, with no `referenceText`. Source `current`: post with `referenceText = currentText`. Source `build`: state becomes `running` with empty progress, call `loadReference(referenceIdFromInput(form.reference.build), signal)`, and on ok post with that text.
  - An id of the wrong shape in the build field is not loaded: post at once without `referenceText`, so the parser reports the `reference` issue.
  - A load that fails ends in state `issues` with one `reference` issue at the reference form line, message `reference build <id> could not be loaded` (`not-found`: `reference build <id> was not found`), with `formLines` and the form as the other `issues` states carry them.
  - Stop while loading aborts the load, creates no worker, and ends in `stopped` with empty progress. A new `start` while loading aborts the old load and ignores its late answer (by run id). `dispose` while loading aborts and changes no state.
  - The directive-in-body check, worker start failure and every existing message handler are unchanged.
- `search-worker-handler.ts`: `run` passes `{ referenceText: request.referenceText }` to `parseSearchTemplate` (the second argument of SGS-287's `parseSearchTemplate(text, data, options?)`), so a `current` reference parses once the request carries the text. The civ used to load data stays `textCiv(request.templateText)`. Without this, every default-form page search (source `current`) would end in a `reference` issue between this ticket and the worker ticket. A test in `search-worker-handler.test.ts`: a request with a `current` reference and `referenceText` posts no `issues` message and runs; the same request without `referenceText` posts one `issues` message with a `reference`-code issue.
- Acceptance specs that run a search with the default form (example: `acceptance/aoe4-page-search.spec.ts`, which fills the body and clicks run) now search against the `current` reference. Their assertions stay. Where a spec's assertion depends on rows or an outcome that a reference changes, it pins source `none` by seeding the stored search template with a `#search reference none` line through `SEARCH_TEMPLATE_STORAGE_KEY` (an init script, as that spec already does), since the controls arrive in a later ticket. The implementer lists each spec it edits and why.
- `search-panel.tsx`: `createSearchRun({ createWorker, loadReference: loadReferenceText }, ...)`; `onRun` passes the `text` prop as `currentText`. `FIELD_NAMES` (typed over every form field) gains an entry for each new form key so it typechecks; no new controls or markup are added here.
- Existing tests:
  - A test of the changed behavior (lines composed from the form, the posted request, `start`'s arguments, the import of a stored template) gets the new expected value.
  - Any other test keeps its expected value and pins the old setting in its setup (source `none` where it must not send a reference); most compute expected text through `composeSearchTemplate`. Examples the search found: `search-run.test.ts` ("posts one start request"), `template-form.test.ts`, `search-panel.test.ts` (the `formLines` computations). The implementer lists every test it edits.
  - `search-run.test.ts` fakes `loadReference` and the worker.

**Out of scope:** the reference controls, Behind/Gain columns, least-behind table and chart (view ticket); the progress fields and every worker handler change except the `referenceText` hand-off above (worker ticket); the reference simulation and scoring; CLI loading; docs. Existing handling of a bare unparsable page link beyond `referenceIdFromInput`'s rule is not extended.

## Diagrams

Crosses components (page run, loader, worker):

```mermaid
flowchart LR
  F[SearchForm] -->|composeSearchTemplate| T[template text]
  P[SearchPanel text prop] -->|currentText| R[search-run start]
  L[loadReferenceText] -->|ReferenceLoad| R
  T --> R
  R -->|templateText + referenceText| W[worker]
```

## Acceptance criteria

- [ ] Composing a form writes the lines the design's "form lines" rule gives, in order after the seed line: for each source (`none` gives only `reference none`; `current`; `build` with the id taken from a link; `text` with one `line` per text line, trailing blank lines dropped, an inner blank line kept as an empty `line`), and grid, tolerance and protect only for a source other than `none` (protect only when both ends are non-blank). Category `gain` writes `score gain` with no `at`. The base has no such lines.
- [ ] A form that `composeSearchTemplate` writes and `importSearchDirectives` reads back gives the same form for every source, including a `text` source with an inner blank line, `gain`, and a blank protect window. A template with no reference line imports with source `current`; `reference none` imports as `none`. A test fails if `none` is reopened as `current`.
- [ ] An unreadable grid, tolerance, protect or reference line stays in the body with the "form cannot read this" issue; a readable one is moved out of the body.
- [ ] (respec 1) `locateTemplateIssue` maps a `reference` issue and a reference line to field `reference`, grid to `gridSeconds`, protect to `protectFrom`, tolerance to `toleranceResources`, and a tolerance issue to `toleranceSeconds` when only the seconds field is blank or invalid (a test with a form where only the seconds field is bad, and one where only the resources field is bad; a test fails if the choice reads the issue message). Lines shift correctly when a `text` source adds several reference lines (a body issue is still located at its body line).
- [ ] `referenceIdFromInput` returns the `n` value for a link with `?n=`, the `b` value for `?b=`, the trimmed input for a bare id, and the trimmed input for text that is not a link. A test fails if an `n`/`b` value is not preferred over the whole URL.
- [ ] `loadReferenceText` chooses the loader by id shape, returns `not-found` for an id of neither shape without calling either loader, returns the text `formatBuildOrderText` gives for the loaded build on `ok`, and maps the loaders' `not-found` and `failed` one to one.
- [ ] `start` with source `current` posts one request carrying `referenceText` equal to `currentText`; with `none` or `text` it posts at once and the request has no `referenceText`. With `build` it enters `running` with empty progress, calls `loadReference` with the id from `referenceIdFromInput`, and posts with the loaded text on ok.
- [ ] A failed load ends in `issues` with one `reference` issue at the reference form line, worded for `not-found` and `failed`, and no worker is created. An id of the wrong shape starts the worker without loading.
- [ ] Stop while loading ends in `stopped` with empty progress, aborts the signal and creates no worker. A second `start` while loading aborts the first load, and the first load's late answer starts no worker and changes no state. `dispose` while loading aborts the signal and leaves the state as it was.
- [ ] The posted request and every existing message path still behave as before for a form with source `none`; tests that relied on the old default pin source `none`, and a test fails if a `none` request carries `referenceText`.
- [ ] (respec 1) The worker handler hands the request's reference text to the parser: a start request whose template has a `current` reference and that carries `referenceText` posts no `issues` message and reaches progress; the same request without it posts one `issues` message with a `reference`-code issue. The base ignores the field.
- [ ] (respec 1) The acceptance specs that search with the default form keep their assertions, any that needed source `none` pin it through the stored template, and the implementer's report lists them.
- [ ] `tsc` passes with `SearchForm.category` widened and every place that keys on a form field (`FIELD_NAMES`) covering the new fields.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2027-01-02

- Underspecified: a default-form search posts `reference current` but the handler did not pass `referenceText`, so every page search would end in `issues` until the worker ticket; and the tolerance field rule keyed on a parser message that does not exist.
- Changed: Scope adds the one-line handler hand-off with a test and the acceptance-spec rule; the tolerance locator rule reads the form fields, not the message.
- Branch work: none (no branch).
