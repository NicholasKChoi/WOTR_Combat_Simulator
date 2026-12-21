# SGS-261 review 6

- Ticket: SGS-261 (civ select; page catalog by the text's civ, per member in sets), Feature, risk standard
- Branch `sgs-261-page-civ-picker`, tip `84f7972f0691ee41196a14fe922723f1cd06e32f`, base `origin/main`; full review
- Scratch: `worktrees/review-sgs-261-page-civ-picker` (removed after this report)

## Blocking findings

1. `pages/apps/aoe4-build-order.tsx:217` - contract - the page still declares a `catalog` variable (`const catalog = catalogForText(catalogs, text)`). Criterion 9 asks for "no `catalog` prop or variable left (the typecheck fails on a leftover)". With this local in place, unchanged base lines compile against it without anyone choosing their catalog: `:525` and `:607` (`dataPatch: catalog.dataPatch` in the two `openSet` updates) are lines the diff never touched, which is exactly the leftover the typecheck was meant to catch. Today the value is right only because both civs share one patch. Direction: rename the local to `activeCatalog` and update every use (`:253`, `:254`, `:525`, `:607`, `:687`, `:709`, `:754`). The two `openSet` stamps can use `activeCatalog` or `catalogForText` of the text they concern, either of which Scope allows.
2. `components/apps/aoe4-build-order/use-set-runs.test.ts:256` (and `:37`) - test - criterion 7 says the mixed-set test "first asserts for a single-catalog setup" that the Abbasid member ends `failed`. The test instead asserts that a direct `textToBuildOrder(ABBASID_ONLY, catalogs.english)` is not `ok`. It never runs the controller with one catalog, and the `perCiv` parameter added to `setup` at `:37` is never passed, so it is dead code. Direction: replace the guard at `:256` with a single-catalog controller run that uses `setup`'s parameter: `const single = setup({ ...catalogs, abbasid: catalogs.english }); single.controller.setMembers([member(2, ABBASID_ONLY)]); expect(single.controller.getRuns()).toEqual({ 2: { status: 'failed', result: null } })`. It fails on `lib/aoe4-build-order/civ-catalog.ts:11` with `loadGameData(civ)` changed to `loadGameData('abbasid')`, so that the English catalog accepts `house-of-wisdom`. Precondition: member 2's text holds an id only Abbasid data has. Before: `{ 2: { status: 'failed', result: null } }`. After the break: member 2 posts, and `getRuns()` reads `{ 2: { status: 'running', ... } }`, not `failed`.
3. `docs/aoe4-build-order-ui.md:410` - contract (text) - "in every state that disables the Build select (a load or a save in flight)" says more than the code does. `busy` is `initialLoadInFlight || choosing || setSaving || adding` (`pages/apps/aoe4-build-order.tsx:216`), so a save from the save panel (Save a new version, Save as copy, Rename) is a save in flight that leaves both the Build select and the Civ select enabled. Facts kept: disabled while a set is open; disabled in every state that disables the Build select; a set being open alone disables only the Civ select. Replace the sentence with exactly: "The select is disabled while a set is open, and in every state that disables the Build select (a load, a set save or an Add to set save in flight); a set being open alone disables only the Civ select."
4. `docs/aoe4-build-order-ui.md:412` - contract (text) - "since the stored text carries the `civ:` line" is not what the code does. A save posts `buildOrder: { ...conversion.order, name }` (`save-build.tsx:153`, `:197`), so the record holds a build order with its `civ`, not text. `linkEntry` and `namedEntry` rebuild the text with `formatBuildOrderText` (`build-library.ts:69`, `:79`), which writes the `civ:` line for a civ other than English. Facts kept: saved builds, links, named builds and sets keep the civ; the text carries a `civ:` line for a civ other than English. Replace the sentence with exactly: "Saved builds, links, named builds and sets keep the civ: a save stores the build order with its civ, and opening one writes the text back with a `civ:` line for a civ other than English."

## Acceptance criteria

1. `withCiv` table: pass. `civ-select.test.ts:11-25` covers every row the criterion names (add first, remove for English, unchanged, comment and `#search` kept, misplaced, duplicate, `civ: french`, glued left in place), plus `textCiv` for every row that has no glued line. The implementer's record holds the append, first-only and `civ: english` breaks.
2. `CivSelect` static render: pass. `civ-select.test.ts:44-55` checks the label, the testid, `CIV_IDS` options with `CIV_NAMES` text and the selection for each civ, and the disabled state on and off.
3. `BuildInput` static render: pass. `build-input.test.ts:63-81` covers the order build < civ < duration, the civ shown, and the civ flag applied to the civ select alone. The `tag` helper matches real tags: the record shows `:78` and `:79` failing under a shared flag.
4. `civSelectState` table: pass. `civ-select.test.ts:28-40` has a set-open-only row and a busy-only row, and the french and misplaced rows give `english`.
5. `catalogForText` / `bestBuildOrder`: pass. `auto-run.test.ts:675-682` checks identity with `toBe`. `search-add-to-set.test.ts:64-74` asserts the guard first. A probe showed that an English text against the Abbasid catalog fails (`civ: unknown civ "english"`), so a fixed-Abbasid `bestBuildOrder` fails `:73`.
6. Auto-run controller per civ: pass. `auto-run.test.ts:684-703` covers the Abbasid-only text posting `abbasid` after the English-catalog guard, `flush` on one controller posting `['english','abbasid']`, and `civ: french` falling back to English with the parser's civ issue.
7. Set runs mixed civs: fail. The run itself passes (`use-set-runs.test.ts:255-263`), but the single-catalog precondition the criterion names is not asserted (finding 2).
8. Catalogs page-safe: pass. `civ-catalog.test.ts:28-36` covers the round trip, the civ difference and the shared `dataPatch`. `npx tsc --noEmit` is clean and `npx next build` succeeds (the page prerenders as SSG), both run here.
9. Page wiring: fail. `civSelectState` feeds `BuildInput`, `onCivChange` calls `editText(withCiv(text, civ))`, the stamps use `catalogForText`, and Add to set goes through `bestBuildOrder`. But a `catalog` variable remains (finding 1).
10. Run-bar acceptance specs unchanged: unverified. Review runs no acceptance specs; this is acceptance-test's run. No spec file is in the diff. The UI inspection shows the civ field on the Build and Duration row at 1200, 1280 and 1800 px, with no overflow or overlap.
11. English results and existing tests unchanged: pass. The pre-existing edits are only the `setup`/`Probe` catalog plumbing in `auto-run.test.ts` and `use-set-runs.test.ts`, as the implementer listed, under the Scope rule. No assertion changed.
12. Docs: pass on the named items: the Civ select, its place and Tab order, disabled while a set is open or a load runs, the `civ:` rewrite keeping steps, mixed sets with a catalog per member, and the English-catalog and English-choices phrases gone. Two sentences need fixing (findings 3 and 4).
13. No INVARIANTS.md regressions: pass (see below).

## Invariants

- A1 (game numbers from versioned data): holds. No literal added; catalogs come from `civCatalog` (`loadGameData(civ)`).
- A2 (resources never negative): holds. No engine change.
- A3 (deterministic timings): holds. Conversion is a pure function of the text and the catalogs; no randomness or clock.
- S1 (apps independent): holds. All new imports stay within aoe4 `components/apps/aoe4-build-order` and `lib/aoe4-build-order`.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md, so no bot ran.

## Lint

`npx tsc --noEmit && npm run lint:dup` is clean: no type errors, 0 clones.

## Mutation record

`mutation-items.sh check` over `origin/main` with `SGS-261-implementer-5.md` printed nothing: every item has a row and the hash is current. I read the failing lines: each is the item's own assertion, and the claim rows cover the name claims. No earlier acceptance-test report exists.

## UI inspection

I served the task checkout with `npx next dev` on port 3877 and loaded `/apps/aoe4-build-order` at 390x844, 1200x800, 1280x800 and 1800x800. At each width I checked the English text, then chose Abbasid, then went back to English.

- Overflow in the run bar: none. Overlapping run-bar children: none. Words broken mid-word in the civ field: none.
- Civ select: label `Civ`, 190 px wide, on the same row as Build (405 px) and Duration. "Abbasid Dynasty" fits.
- Run bar height: 275 px at 1200 and 1280 (34.4% of 800), 215 px at 1800. Sideways scroll only at 390, which is by design.
- Choosing Abbasid made the first line `civ: abbasid`, the Build select read `ENG 1TC (edited)`, and the status read "The charts show the last valid build." (the English build's ids are issues under Abbasid, as the doc says). Going back to English removed the line.
- Screenshots read: `w1200-english.png` and `w1280-abbasid.png`; nothing flagged.
- Not inspected: the disabled state with a set open, which needs a stored set fixture. It is proven by the static renders here and by the browser-spec ticket.
- Server stopped (port free).

## Non-blocking notes

- `civ-select.tsx:12`: the `for` loop re-joins and re-scans the whole text once per `civ:` line. That is correct, and `lineKind` is not exported, so a one-pass filter would need a new export. Fine as is.
- `ABBASID_ONLY` and the `{ english: civCatalog('english'), abbasid: civCatalog('abbasid') }` record are repeated in `auto-run.test.ts`, `use-set-runs.test.ts` and `search-add-to-set.test.ts`. Each is one constant per file and no package test-helper module exists, so this is not blocking.
- `lib/aoe4-build-order/README.md:33` still says `civCatalog` is "reused by the route handlers"; the page's `getStaticProps` now calls it too. The sentence is not false, and it is outside the ticket's doc list.
- `textCiv` runs a few times per render (`catalogForText`, `civSelectState`, the snapshot). It is a lexical scan, so the cost is negligible.

## Coverage

- Reviewed: every file in the diff (14), meaning the page, `auto-run.ts`, `use-auto-run.ts`, `use-set-runs.ts`, `search-add-to-set.ts`, `civ-select.tsx`, `build-input.tsx`, the six test files and `docs/aoe4-build-order-ui.md`. Also read against them: `parse-text.ts` (`textCiv`, `firstCivLine`), `civ-catalog.ts`, `build-library.ts` (`linkEntry`, `namedEntry`), `save-build.tsx`, `workbench.module.css`, and `design/M18.md` Page contract and behavior rows.
- Ran: lint, `npx next build`, unit tests for `components/apps/aoe4-build-order` and `civ-catalog.test.ts` (53 files, 1502 passed), and a throwaway probe (deleted).
- REPO.md Review checklist: Every diff (build and page load done) and AoE4 build order (no copied helper; screenshots at 1200, 1280, 1800 and 390; no Bootstrap/module CSS mix on the new element; no template-literal classNames). Shared code: not touched.
- Not run: acceptance specs (acceptance-test's stage).

## Required fixes

- [ ] pages/apps/aoe4-build-order.tsx:217 - Rename the local `catalog` to `activeCatalog` and update its uses at `:253`, `:254`, `:525`, `:607`, `:687`, `:709`, `:754`, so no `catalog` variable is left and a leftover reference fails the typecheck (criterion 9).
- [ ] components/apps/aoe4-build-order/use-set-runs.test.ts:256 - Replace the `textToBuildOrder` guard with a single-catalog controller run using `setup`'s parameter: `const single = setup({ ...catalogs, abbasid: catalogs.english }); single.controller.setMembers([member(2, ABBASID_ONLY)]); expect(single.controller.getRuns()).toEqual({ 2: { status: 'failed', result: null } })`. It fails when `lib/aoe4-build-order/civ-catalog.ts:11` loads Abbasid data for every civ (the member then posts and reads `running`). Record the break in the mutation table.
- [ ] docs/aoe4-build-order-ui.md:410 - (text) Replace the sentence with exactly: "The select is disabled while a set is open, and in every state that disables the Build select (a load, a set save or an Add to set save in flight); a set being open alone disables only the Civ select."
- [ ] docs/aoe4-build-order-ui.md:412 - (text) Replace the sentence with exactly: "Saved builds, links, named builds and sets keep the civ: a save stores the build order with its civ, and opening one writes the text back with a `civ:` line for a civ other than English."

## Verdict
verdict: REQUEST_CHANGES
tip: 84f7972f0691ee41196a14fe922723f1cd06e32f
text-only: no
