# SGS-227: Key results table for 1-3 runs; remove the pin control, pin state and pin storage

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M14
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (Scope paths under `pages/apps/aoe4-build-order.*` and `components/apps/aoe4-build-order/**` match their `Paths:`; none is changed: this reads numbers the simulator already returns and adds no game number, resource spend or simulation output)
- **Unverified assumptions**: SGS-222's `useSetRuns` reports `ok | running | unavailable | failed` per non-active position and SGS-225's open flow reports each member as loaded or unavailable with its position, active member and shown-result rule, while the unit tests replace both with fakes, so the first real exchange of the table with a live set is this ticket's acceptance specs; Playwright can write a value into `localStorage` before the page loads (an init script) so the old pin key is present at load; a held `route` reply keeps a non-active member's run in flight long enough to read the `…` cell
- **LOC estimate**: 230 (`compare.ts` `compareTable` ~70 replacing `compareRows`, `compare-panel.tsx` ~90 rewritten, the pure builder of the page's compare runs ~35, `pages/apps/aoe4-build-order.tsx` about -75/+25 net of the pin removal; business logic only, tests, docs, deleted files and acceptance specs excluded)
- **Depends on**: SGS-225, SGS-226, SGS-228, SGS-229
- **On merge**: CONTEXT.md Test layers: replace the clause that a reload "restores only a pinned run from storage" with that a reload restores nothing but the build named by `?s=`, `?n=` or `?b=`; CONTEXT.md Key surfaces: add `compareTable`, `CompareRun` (with its `durationSeconds`) and the page's compare-run builder in `components/apps/aoe4-build-order/compare.ts`
- **Source**: M14 criteria M14.2, M14.3 and M14.4; `design/M14.md` Contracts "Compare and charts" and Behavior rules "compare table" and "pin removal"; `plans/M14-20261201.md` outline P and Q13

Branch: `sgs-227-compare-runs-pin-removal`.

## Context

The Key results panel compares the shown run with one pinned run in a two-column table with deltas, and the pin (control, page state, `pin-storage.ts`) is the only way to get a second run. With sets open (SGS-225) every member has a run, so this ticket replaces the table with one column per run (1-3) that marks the best value per row, and deletes the pin everywhere; the old `aoe4-build-order.pinned-run` key is never read or cleared. This is the last M14 ticket that touches the pin, so the specs that still pin move to the set fixture or the single-run table here.

## Scope

Names are the M14 design's contract (`CompareRun`, `compareTable`, `CompareTableRow`, `ComparePanel` `runs` prop). `RunPosition` comes from SGS-223 and the per-position statuses from SGS-222 and SGS-225 (read the merged code; never redeclare). `KEY_TIMES`, `KeyValue`, `KeyNumbers` and `keyNumbers` stay.

`components/apps/aoe4-build-order/compare.ts`
- Remove `compareRows` and `CompareRow` (deltas, `direction`). Add `CompareRun` (design shape: `position`, `name`, `numbers: KeyNumbers | null`, `status: 'ok' | 'running' | 'unavailable' | 'failed'`) plus a `durationSeconds` (null unless `status` is `ok`), because the cell text `run ends at <m:ss>` is that run's own duration and `KeyNumbers` carries none. Add `compareTable(runs)` returning `{rows}` of `CompareTableRow` (`key`, `label`, `cells: {position, value: KeyValue | null}[]` in the order the runs are given, `best: RunPosition[]`).
- Rows: the seven existing keys in today's order with today's labels; a row is dropped when no run has a non-null value for it. A cell's `value` is null for a run whose status is not `ok`.
- `best`: when two or more runs have a non-null value in a row, the positions holding the best value (higher military spent, earlier time for ages and the population cap), every tied position included; otherwise empty. A run without a value is never best. No delta is computed anywhere.
- A pure function (exported, beside `compareTable` or beside SGS-225's run-list function; the name is the implementer's) builds the page's `CompareRun[]` from: the set's members in position order (name, loaded or unavailable), the per-position `{status, result}` of `useSetRuns` for the non-active members, the active member's shown result, and the auto-run status. Rules: one run per member keeping its position when an earlier member is unavailable; an unavailable member is `unavailable`; a non-active member takes its `useSetRuns` status and, when `ok`, `keyNumbers` of its result; the active member is `ok` with `keyNumbers` of the auto-run's shown result only when that result was produced for the active member (SGS-225's shown-result rule), keeping today's last-good behavior while the input is invalid, rejected or failed or the result is stale; when no result belongs to the active member it is `failed` if the auto-run status is `invalid`, `rejected` or `failed` and `running` otherwise. With no set open the builder gives the one run at position 1 named by the page's run name when a result exists, and no run otherwise.

`components/apps/aoe4-build-order/compare-panel.tsx`
- `ComparePanel` takes `runs: CompareRun[]` (with the active position, to mark it) plus `collapsed` and `onToggleCollapsed`; the `current`, `pinned`, `pinnedName`, `alreadyPinned`, `onPin` and `onUnpin` props, the `pin-run` and `unpin-run` buttons and the `pinned-label` span go. The title row keeps `compare-heading` and the `compare-collapse` caret; the section, body and collapse behavior (`compare-panel`, `compare-body`, `data-collapsed`, layout persistence under `key-results`) stay.
- The table (`compare-key-numbers`, in `compare-scroll`) has the Key number column, then one column per run in position order. Header (carrying `data-position`) reads `<position>. <name>`, and the active run's header also reads `(editing)` when a set is open; with no set no header is marked. Rows keep `compare-row` and `data-key`; `data-direction` and the delta column go. Each value cell is `compare-cell` with `data-position`, and `data-best="true"` on the positions in the row's `best`, whose text is also `text-success`. Cell text: the formatted value; a missing value reads `run ends at <m:ss>` (that run's duration) or `not reached` as today; a `running` run reads `…`, an `unavailable` one `unavailable`, a `failed` one `could not run`.
- The table shows once at least one run has a result (no table until then, as today), also with one run and no set (one column, no best marking); `compare-empty` ("Nothing to compare yet") replaces it when every row is dropped. The table is not dimmed while the input is invalid: it keeps the last numbers, as today.

`pages/apps/aoe4-build-order.tsx`, `components/apps/aoe4-build-order/workbench.module.css`, `components/apps/aoe4-build-order/pin-storage.ts`, `pin-storage.test.ts`
- Page: delete the `Pin` type, the `pin` state, `pinTouched`, the restore effect (the stored-pin read, its re-run request and its clears), `alreadyPinned`, `pinShownRun`, `unpin` and the imports they alone use; pass `runs` from the builder to `ComparePanel`. Delete `pin-storage.ts` and its test, and `.pinnedLabel` in `workbench.module.css` (keep its `.issues` rule). Nothing reads or writes `aoe4-build-order.pinned-run` any more, and a stored value there stays untouched.
- `components/apps/aoe4-build-order/page-help.tsx`: the "Pin and compare" section (`help-pin`) is replaced by a section about comparing the builds of a set (the Key results table lists each build side by side and marks the best value; with no set it shows the one build). The dialog keeps its section count. Its text names no pin.

Docs and text this makes untrue (fix each; the implementer writes the replacement against the code):
- `docs/aoe4-build-order-ui.md`: the opening description that the page covers pinning and comparing runs; the sentence that the pin name is that of the shown result's input; the Key results panel paragraph ("Pin this run" and "Unpin", the pinned label and both pin buttons staying when collapsed); the paragraph on `pin-run`, `unpin-run`, the pin staying through edits and reloads, `localStorage` under `aoe4-build-order.pinned-run`, the list of load cases for a stored pin and the `pinned-label` naming rule (the run-name rule survives as the name of a column header); the compare-table paragraph (both runs, the pinned value, the current value, the delta, `data-direction`, hidden unless both runs exist); the help-dialog list that names "pin and compare"; the rename sentence "the compare labels" and "A pin keeps the name it was pinned with". Add the N-run table rules (columns and headers, `(editing)`, best marking and ties, the cell texts, one column with no set, no table until a result). The chart paragraphs and the zoom sentence "a pin or unpin" are SGS-223's.
- `README.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`, `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md`: searched for the pin, `pin-storage`, `compare` and `Key results`; none describes them, so no edit.
- Comments in the page and `compare*.ts` that name the pin.

Existing tests (searched `*.test.ts` and `acceptance/` for `compareRows`, `CompareRow`, `ComparePanel`, `pin-run`, `unpin-run`, `pinned-label`, `pinned-run`, `PIN_KEY`, `expectedCompareKeys` and `compare-`): a test of the changed behavior gets the new expected value; any other keeps its assertions.
- Unit: `compare.test.ts` (the `compareRows` cases become `compareTable` cases; the `keyNumbers` cases stay), `compare-panel.test.ts` (the pin buttons and label cases change; the collapse cases keep their assertions), `page-help.test.ts` (examples: a case on the Pin and compare text, if any, follows the new section; the section count of 7 holds).
- Acceptance: delete `aoe4-build-order-pin-compare.spec.ts`; its table cases are rewritten below and its chart cases are SGS-230's. `expectedCompareKeys` in `helpers.ts` takes the results of N runs. Move or delete every remaining use of `pin-run`, `unpin-run`, `pinned-label` or the pin storage key in a spec: examples `aoe4-auto-run-contract` (the pin-names-the-shown-result test: assert the shown run's name through the single column header instead), `aoe4-auto-run` (two end-of-test pin label checks: the same), `aoe4-build-order-m3-flow` (the compare part: the single-run table keys, no unpin step), `aoe4-build-order-m4-flow` (the reload-keeps-the-pin part: replaced by the old-key case below), `aoe4-chart-row-feedback` (the compare caret test: no pin step, the table already shows), `aoe4-key-results-collapse` (`openWithPin` and the pin-button assertions: the caret, heading and body assertions stay), `aoe4-my-builds` (the opened-link pinned label describe: the column header reads the stored name without the id). Pin steps in the specs the later test ticket SGS-230 rewrites on the set fixture are removed here, and that ticket writes the set-fixture cases: `aoe4-help-modal` (the two tests that click `pin-run` to get the run legend and a ring on screen), `aoe4-chart-views`, `aoe4-chart-layout` and `aoe4-gathered-resources` (each `pin-run` step the chart-ticket deletions left behind). A test left asserting nothing its title claims once its pin step is gone is deleted, not kept empty. The specs SGS-228 and SGS-229 restore on the set fixture already have no pin; a spec that still pins after them gets the same treatment. A spec whose assertions depend on the results column height now that the table shows without a pin (searched `aoe4-split-tab-order`: it reads the `compare-collapse` stop only) keeps its assertions unless it fails for that reason, and the implementer lists each edit.

Acceptance: `acceptance/aoe4-build-sets-compare.spec.ts` (created by SGS-225; this ticket adds its own describes for the table, and SGS-230, which depends on this ticket, adds the chart describes). Same `createSetFixture` `beforeAll` pattern, `gatedTest` and `uniqueClient` for writes. Cases in the criteria below.

**Out of scope:** the chart paths and legends (SGS-223 and the test tickets), `useSetRuns`, the set open flow and member picker, the set form, set deletion, the API and OpenAPI, and migrating or clearing an old stored pin.

## Diagrams

Data flow of the table; the page owns the sources and the table reads only the built runs.

```mermaid
flowchart LR
  auto["useAutoRun (active member: shown result, status)"] -->|shown result + status| build["compare-run builder (pure)"]
  setruns["useSetRuns (non-active members: status, result)"] -->|per-position status + result| build
  members["set open flow (members, names, unavailable)"] -->|position, name, availability| build
  build -->|CompareRun[]| table["compareTable (pure)"]
  table -->|rows, cells, best| panel["ComparePanel (static markup)"]
```

## Acceptance criteria

- [ ] `compareTable` drops a row no run has a value for, keeps the seven keys in order with the rows' labels, and returns one cell per run in the order given, with a null value for a run that is not `ok`. A test fails if a row with a value only in a non-`ok` run survives, or the cells are not in the given order.
- [ ] `best` holds the positions with the highest military spent and the earliest age and population-cap time, only when two or more runs have a value in the row, every tied position included, never a run without a value. Tests fail if lower military or a later time is best, if only the first of two tied runs is marked, if a single run with a value is marked, or if a non-`ok` run can be best.
- [ ] A missing value's cell text uses that run's own duration: with two runs of different durations a test fails if the first run's duration is shown for the second.
- [ ] The compare-run builder covers: an unavailable member keeps its position and is `unavailable` while later members keep theirs; a non-active member takes its `useSetRuns` status and numbers; the active member is `ok` from a shown result produced for it (also while the input is invalid, as last good), `running` when the shown result belongs to another entry and the auto-run is still working, and `failed` when it has no result and the status is `invalid`, `rejected` or `failed`; with no set it gives one run at position 1, and none without a result. A test fails if a shown result from the previous active member is used for the new one.
- [ ] `ComparePanel` static render: headers read `<position>. <name>` with `data-position`; `(editing)` appears only on the active run's header and only when a set is open; value cells are `compare-cell` with `data-position`, `data-best="true"` and `text-success` on exactly the best cells; `running` reads `…`, `unavailable` reads `unavailable`, `failed` reads `could not run`; one run gives one value column and no marked cell; every row dropped gives `compare-empty`; collapsed renders nothing in the body; heading and caret stay; no `pin-run`, `unpin-run`, `pinned-label` or delta column is rendered. A test fails if a tied cell, or a cell of a run that is not best, is marked.
- [ ] `page-help` renders the compare section in place of the pin section: seven sections, none naming a pin or an unpin, and the new section says the table lists the builds side by side and marks the best value (a unit test on the rendered text).
- [ ] In the browser, with a two-member set open (fixture builds with different durations and age-ups), the table has a header per member (`1. <name>`, `2. <name>`), `(editing)` on the active one and moving with a member switch, the rows `expectedCompareKeys` lists for the returned results, each cell equal to that run's number, and `data-best` on the cells the rule picks computed from the returned results; a member whose run is shorter than a military time reads `run ends at <m:ss>` for its own duration. `aoe4-build-sets-compare.spec.ts` covers it and fails at the base, which has no per-member column.
- [ ] In the browser, a non-active member whose simulate reply is held reads `…` until the reply and then its numbers; an unavailable member (a set over a well-formed id with no record) reads `unavailable` while the others compare; a non-active member whose simulate reply is a 400 reads `could not run` (spec).
- [ ] In the browser, with no set open, the table shows one column for the shown run with no `data-best` and no `(editing)`, appears once the first result lands, and stays visible with the last numbers (not dimmed) while the text is invalid; `compare-empty` shows when every row is blank; the table sits in `compare-scroll` and fits its box at 1800 px (spec; these are the cases of the deleted pin spec that the table keeps).
- [ ] In the browser the pin is gone: no `pin-run`, `unpin-run` or `pinned-label` on the page with or without a set, the Key results heading and caret still collapse and expand the body and the collapsed state survives a reload (the existing collapse spec, without the pin step).
- [ ] In the browser a valid stored value under `aoe4-build-order.pinned-run` written before load makes no simulate request beyond the page's own run, shows no pinned label or extra column, and stays in `localStorage` unchanged after the load (spec in `aoe4-build-order-m4-flow.spec.ts`; fails at the base, which re-runs the stored pin and then shows it).
- [ ] Typecheck passes with `compareRows`, `CompareRow`, `pin-storage.ts`, the `pin` props of `ComparePanel` and the page's pin state gone (a leftover reference is a type error), and `lint:dup` passes.
- [ ] The whole acceptance suite passes with `aoe4-build-order-pin-compare.spec.ts` deleted, every pin use in the other specs moved or deleted per Scope, and no spec reading `pin-run`, `unpin-run` or `pinned-label`; the implementer lists every spec edited.
- [ ] `docs/aoe4-build-order-ui.md` documents the N-run table (columns and headers, `(editing)`, best marking with ties, the cell texts, one column with no set, no table before a result, no delta) and no longer describes a pin control, pinned label, pin storage or restore, a pinned/current/delta table, or a pin keeping its name; the help dialog text matches the new section (review reads the docs against the code).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-12-07 (review)

Source: reports/SGS-227-review-4.md; passed tips: none; bounced tip: b7678d6bf1a19ce97d5c9f259b2d8124e880ae1d

### Required fixes

- [ ] docs/aoe4-build-order-ui.md:217 - (text) replace "A reload restores nothing but the build named by `?s=`, `?n=` or `?b=`." with exactly: "A reload runs only the build or set the address names with `?s=`, `?n=` or `?b=` (the first build when it names none), and restores no run from storage."
- [ ] docs/aoe4-build-order-ui.md:248 - (text) replace "With no earlier result, Results shows its heading and the compare panel (no compare table without a shown result)." with exactly: "With no earlier result, Results shows its heading and the compare panel, which shows no compare table until a run has a result (with a set open, another member's result is enough)."
- [ ] components/apps/aoe4-build-order/page-help.tsx:120 - (text) replace the help-compare paragraph text with exactly: "The key results table lists the builds of a set side by side, one column each, and marks the best value in each row where two or more builds have one. Without a set it lists the one build you are editing."
- [ ] acceptance/aoe4-build-sets-compare.spec.ts:184 - in a mutate scratch, run break (a) `pages/apps/aoe4-build-order.tsx:642` `activePosition={openSet === null ? null : 1}` and break (b) `pages/apps/aoe4-build-order.tsx:213` `compareRunList(setMembers, 1, ...)`. Record claim rows: "(editing) moves with a member switch" failing at `:151` reached from the `:189` call (header 1 keeps `(editing)`), and "keeps each column its own member run" failing at `:163` reached from `:189` (columns read `…` after the switch). Re-point the `:192` "reads … while held" claim row to `:197` (P6 variant).

## Rework 2 - 2026-12-07 (acceptance-test)

Source: reports/SGS-227-acceptance-test-7.md; passed tips: review=bf0a44f44b9f814a70983f02b7ce70c9fe31c45c; bounced tip: bf0a44f44b9f814a70983f02b7ce70c9fe31c45c

### Required fixes

- [ ] acceptance/aoe4-split-layout.spec.ts:48 - with the compare table now visible by default, `results-last-good` falls below the 1280 viewport fold, so `lastGoodTopInside` fails. Make the spec pass (adjust it, or the layout so the last-good block's top stays inside) without weakening what it pins.
- [ ] acceptance/aoe4-split-scroll.spec.ts:254 - the results column is taller with the table shown, so the scroll position drifts by 12 px after the duration error clears. Fix the spec or layout so that the scroll position holds within 1 px.
- [ ] acceptance/aoe4-split-scroll.spec.ts:282 - `splitEndsAtViewport` is false in the capped-bar state with the table shown. Fix the spec or layout so the split ends at the viewport.
