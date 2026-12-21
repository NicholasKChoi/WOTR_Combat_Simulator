# SGS-261 implementer report 5

- Ticket: SGS-261 (Add the civ select and pick the page's catalog by the text's civ, per member in sets)
- Branch: `sgs-261-page-civ-picker`, base `origin/main` (96f3221, holds SGS-258 to SGS-260)
- Tip: `84f7972f0691ee41196a14fe922723f1cd06e32f` (one commit)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-261-page-civ-picker`
- First pass; no earlier checkout existed (checkout.sh created it; no own-commit check applies).

## Files touched

- `pages/apps/aoe4-build-order.tsx`: `PageProps.catalogs` built from `civCatalog` for every `CIV_IDS` entry; active catalog is `catalogForText(catalogs, text)`; `civSelectState` feeds `BuildInput`; `onCivChange` calls `editText(withCiv(text, civ))`; `useAutoRun`/`useSetRuns` take `catalogs`; dataPatch stamps use `catalogForText` of the text they concern; `addSearchBest` converts through `bestBuildOrder`.
- `components/apps/aoe4-build-order/auto-run.ts`: exports `catalogForText`; `AutoRunDeps.catalogs`; `settledFields`, `initialAutoRunState` and the controller take per-civ catalogs.
- `components/apps/aoe4-build-order/use-auto-run.ts`: `catalogs` in place of `catalog`.
- `components/apps/aoe4-build-order/use-set-runs.ts`: `useSetRuns(members, catalogs)` and controller deps use per-civ catalogs (per member through `settledFields`).
- `components/apps/aoe4-build-order/search-add-to-set.ts`: `bestBuildOrder(bestText, catalogs)`.
- `components/apps/aoe4-build-order/civ-select.tsx` (new): `CivSelect`, `withCiv`, `civSelectState`.
- `components/apps/aoe4-build-order/build-input.tsx`: civ select after the member picker, before the duration field; props `civ`, `civDisabled`, `onCivChange`.
- `docs/aoe4-build-order-ui.md`: run-bar paragraph and Tab order, auto-run conversion paragraph, step-table id selects, data patch line, Build sets (mixed civs), new "The civ select" section.
- Tests: `civ-select.test.ts` (new), `auto-run.test.ts`, `use-set-runs.test.ts`, `build-input.test.ts`, `search-add-to-set.test.ts`, `lib/aoe4-build-order/civ-catalog.test.ts`.

## Tests run

- `npm test` (full suite) at the tip: 134 files passed, 1 skipped; 4397 passed, 2 skipped (the two pre-existing live blob skips named in REPO.md). 
- Invariants encoded: each text and each set member converts against its own civ's catalog (A1: no numbers added); the controller picks the catalog per `flush` with no recreation; `disabled` is `busy || setOpen` and only the civ select takes the set-open flag; `withCiv` leaves at most one valid first `civ:` line and keeps every other line; both civ catalogs round-trip through JSON and share one `dataPatch`.
- No acceptance spec file added or edited. The acceptance suite (run-bar layout specs) is acceptance-test's; I did not run it.

## Pre-existing tests edited

- `auto-run.test.ts` (`setup`): `createAutoRunController({ catalog, post }, ...)` became `{ catalogs, post }` with `catalogs = { english, abbasid }` from `civCatalog`. Ticket Scope rule: tests that pass one catalog pass the per-civ catalogs, assertions unchanged.
- `use-set-runs.test.ts` (`setup`, `Probe`): same change; `setup` takes an optional catalogs argument defaulting to both civs. No assertion changed.
- `civ-catalog.test.ts`: only an added `describe` and a `CIV_IDS` import; no existing assertion touched.

## Doc claims (sentence, source)

- "the Civ select (`civ-select`, see The civ select) after them" / Tab order "(the Build select, the member picker when a set is open, the Civ select, then the duration field and the rest)": `build-input.tsx` DOM order, asserted by `build-input.test.ts:66-68`.
- "A settled input is converted with `textToBuildOrder` and the catalog of the civ its text names (English when the text has no accepted `civ:` line)": `auto-run.ts:catalogForText`, `settledFields`; `parse-text.ts:textCiv`.
- "Id selects list the choices of the data of the text's civ": the page passes `catalogForText(catalogs, text)` to `StepTable`.
- "The catalogs of both civs share one patch, so it is the same on every build and set, whatever the civ.": `civ-catalog.test.ts` page catalogs test (`dataPatch` equal for every civ).
- Build sets: "A set may mix civs: each member is converted and run against the catalog of its own text's civ ... The Civ select is disabled while a set is open ... switching the active member changes the select to that member's civ": `use-set-runs.ts:entryFor` via `settledFields`; `civ-select.tsx:civSelectState` (`setOpen`); the select's value is `textCiv(text)` and the page text is the active member's.
- "The Civ select ... shows the civ of the current text ... a rejected civ line shows English": `civSelectState` uses `textCiv`; rows in `civ-select.test.ts`.
- "Choosing a civ rewrites the text: ... one `civ: <id>` line first, replacing any `civ:` line ..., for English it removes every `civ:` line. Every other line stays as it was": `civ-select.tsx:withCiv`; `civ-select.test.ts` rows.
- "disabled while a set is open, and in every state that disables the Build select (a load or a save in flight)": `disabled: busy || setOpen`, `busy = initialLoadInFlight || choosing || setSaving || adding` in the page.
- "Saved builds, links, named builds and sets keep the civ": see the reading below.
- A comment in `civ-select.tsx` above `withCiv`: "Drops every `civ:` line, rejected or misplaced ones included, so the result has at most one, and it is valid." True of the loop over `firstCivLine`.

## Saves, links, named builds and sets (reading verified)

`linkEntry` and `namedEntry` use `formatBuildOrderText`, which writes the `civ:` line for non-English (`parse-text.ts:formatBuildOrderText`); the save panel posts `conversion.order`, whose `civ` comes from the parse; set member text comes from the same entries. I found no place that builds text or an order without the civ. The page's StepTable `onChange` formats `parsed.order`, which carries `civ`, so the line survives a table edit.

## Pinned outputs

none.

## Mutation checks

`mutation-items.sh` line: `at 84f7972f0691ee41196a14fe922723f1cd06e32f b812256b57074ed4`

Checks ran in the `mutate-SGS-261` scratch (created with `checkout.sh scratch`, provisioned with `link-node-modules.sh .`; `codegen` is empty; the final-tip breaks ran in a scratch of the tip, earlier ones in scratches of the previous amended tips, each removed after use). `tree-record.sh` on the task checkout before and after: status listing empty both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match).

| item | break (file:line, change) | alternative | failing assertion |
|------|---------------------------|-------------|-------------------|
| components/apps/aoe4-build-order/auto-run.test.ts:675 | `auto-run.ts:catalogForText` returns `catalogs.english` | fixed English catalog | auto-run.test.ts:681 |
| claim components/apps/aoe4-build-order/auto-run.test.ts:675 "picks the catalog of the civ of the text" | `catalogForText` returns `/civ: abbasid/.test(text) ? abbasid : english` (raw text match, not the parse) | text regex instead of `textCiv` | auto-run.test.ts:681 (misplaced-line row) |
| components/apps/aoe4-build-order/auto-run.test.ts:676 | `catalogForText` returns `catalogs.abbasid` | fixed Abbasid catalog | auto-run.test.ts:681 (English row) |
| components/apps/aoe4-build-order/auto-run.test.ts:677 | `catalogForText` returns `catalogs.english` | | auto-run.test.ts:681 (abbasid row) |
| components/apps/aoe4-build-order/auto-run.test.ts:678 | `catalogForText` returns `/civ: /.test(text) ? abbasid : english` | any civ line picks Abbasid | auto-run.test.ts:681 (french row) |
| components/apps/aoe4-build-order/auto-run.test.ts:679 | `catalogForText` returns `/civ: abbasid/.test(text) ? ...` | raw text regex | auto-run.test.ts:681 (misplaced row) |
| components/apps/aoe4-build-order/auto-run.test.ts:681 | `catalogForText` returns `catalogs.english` | | auto-run.test.ts:681 |
| components/apps/aoe4-build-order/auto-run.test.ts:684 | `settledFields` converts with `catalogs.english` (`auto-run.ts` `textToBuildOrder(...)`) | one fixed catalog | auto-run.test.ts:687 |
| claim auto-run.test.ts:684 "posts its civ" | `settledFields` request carries `civ: 'english'` | | auto-run.test.ts:687 |
| components/apps/aoe4-build-order/auto-run.test.ts:685 | `civ-catalog.ts` `loadGameData(civ)` becomes `loadGameData('abbasid')` (English catalog accepts the id), run with `-t` on this test | | auto-run.test.ts:685 |
| components/apps/aoe4-build-order/auto-run.test.ts:687 | `settledFields` converts with `catalogs.english` | | auto-run.test.ts:687 |
| components/apps/aoe4-build-order/auto-run.test.ts:690 | controller `flush` converts with the catalog of the first text (`settledFields(live, ...)` built from `state.settled.text`'s catalog for both civs) | the controller keeps its first text's catalog | auto-run.test.ts:693 |
| claim auto-run.test.ts:690 "without recreating the controller" | same break; the test builds one controller and flushes the second text on it | | auto-run.test.ts:693 |
| components/apps/aoe4-build-order/auto-run.test.ts:693 | same first-catalog break | | auto-run.test.ts:693 |
| components/apps/aoe4-build-order/auto-run.test.ts:694 | `settledFields` request carries `civ: 'english'` | | auto-run.test.ts:694 |
| components/apps/aoe4-build-order/auto-run.test.ts:697 | `catalogForText` returns `/civ: /.test(text) ? abbasid : english` | any civ line picks Abbasid | auto-run.test.ts:702 (the English-only id issue disappears) |
| claim auto-run.test.ts:697 "keeps the parser civ issue" | `auto-run.ts:settledFields` converts the text with its `civ:` lines stripped | | auto-run.test.ts:701 |
| components/apps/aoe4-build-order/auto-run.test.ts:701 | same break (`civ:` lines stripped before `textToBuildOrder`) | | auto-run.test.ts:701 |
| components/apps/aoe4-build-order/auto-run.test.ts:702 | `catalogForText` returns `/civ: /.test(text) ? abbasid : english` | | auto-run.test.ts:702 |
| components/apps/aoe4-build-order/build-input.test.ts:63 | `build-input.tsx` civ select moved after the duration field (before the view buttons) | rejected order | build-input.test.ts:68 |
| claim build-input.test.ts:63 "after the build select" | `data-testid="build-order-select"` renamed | | build-input.test.ts:66 |
| components/apps/aoe4-build-order/build-input.test.ts:66 | build select testid renamed to `build-select` | | build-input.test.ts:66 |
| components/apps/aoe4-build-order/build-input.test.ts:67 | `<CivSelect>` removed from `BuildInput` | | build-input.test.ts:67 |
| components/apps/aoe4-build-order/build-input.test.ts:68 | civ select moved after the duration field | | build-input.test.ts:68 |
| components/apps/aoe4-build-order/build-input.test.ts:71 | `<CivSelect civ={'english'}>` | ignores the prop | build-input.test.ts:72 |
| components/apps/aoe4-build-order/build-input.test.ts:72 | same | | build-input.test.ts:72 |
| components/apps/aoe4-build-order/build-input.test.ts:75 | build select `disabled={busy || civDisabled}` (flag also applied to Build) | rejected shared flag | build-input.test.ts:78 |
| claim build-input.test.ts:75 "civ select carries the flag" | `disabled={false}` on `CivSelect` | | build-input.test.ts:77 |
| claim build-input.test.ts:75 "duration field renders enabled" | duration `disabled={busy || civDisabled}` | | build-input.test.ts:79 |
| components/apps/aoe4-build-order/build-input.test.ts:77 | `CivSelect disabled={false}` | | build-input.test.ts:77 |
| components/apps/aoe4-build-order/build-input.test.ts:78 | build select `disabled={busy || civDisabled}` | | build-input.test.ts:78 |
| components/apps/aoe4-build-order/build-input.test.ts:79 | duration `disabled={busy || civDisabled}` | | build-input.test.ts:79 |
| components/apps/aoe4-build-order/build-input.test.ts:80 | `CivSelect` always disabled (`disabled={civDisabled}` becomes `disabled`) | | build-input.test.ts:80 |
| components/apps/aoe4-build-order/civ-select.test.ts:22 | `withCiv` appends `civ:` last | rejected placement | civ-select.test.ts:22 (add, unchanged, misplaced, duplicate rows) |
| claim civ-select.test.ts:22 row "adds first" | append break above | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "removes for English" | `civ === DEFAULT_CIV ? ...` becomes `false ? ...` (writes `civ: english`) | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "unchanged keeps one line" | append break | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "comment and #search lines kept" | `withCiv` also drops `#` lines | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "misplaced moved to front" | append break | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "duplicates collapse" | only the first civ line removed | rejected first-only | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "rejected line replaced" | removes only `civ: english|abbasid` lines | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "glued line left in place" | removes every line starting with `civ:` | substring test, not the parser's token test | civ-select.test.ts:22 |
| components/apps/aoe4-build-order/civ-select.test.ts:36 | `disabled: busy` (set-open row) / `disabled: setOpen` (busy row) / `busy && setOpen` | the two single-flag alternatives | civ-select.test.ts:36 (set-open row; busy row; both) |
| claim civ-select.test.ts:36 rows "english, abbasid" | `civ` fixed `'english'` / fixed `'abbasid'` | | civ-select.test.ts:36 |
| claim civ-select.test.ts:36 rows "french, misplaced" | `civ` read by `/civ: abbasid/` regex over the raw text | civ read from the text, not the parse | civ-select.test.ts:36 (misplaced row); `/civ:/` regex fails the french row |
| components/apps/aoe4-build-order/civ-select.test.ts:44 | `CIV_IDS.slice(0, 1)` options | English-only list | civ-select.test.ts:48 |
| claim civ-select.test.ts:44 "with %s selected" | `value="abbasid"` fixed (fails the English row); `value="english"` fixed (fails the Abbasid row) | | civ-select.test.ts:48 |
| components/apps/aoe4-build-order/civ-select.test.ts:46 | label text `Civilization` | | civ-select.test.ts:46 |
| components/apps/aoe4-build-order/civ-select.test.ts:47 | `data-testid="civ"` | | civ-select.test.ts:47 |
| components/apps/aoe4-build-order/civ-select.test.ts:48 | `CIV_IDS.slice(0, 1)` options | | civ-select.test.ts:48 |
| components/apps/aoe4-build-order/civ-select.test.ts:51 | `disabled={disabled}` removed | | civ-select.test.ts:53 |
| components/apps/aoe4-build-order/civ-select.test.ts:53 | `disabled` removed from the select | | civ-select.test.ts:53 |
| components/apps/aoe4-build-order/civ-select.test.ts:54 | select always `disabled` | | civ-select.test.ts:54 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:64 | `bestBuildOrder` uses `catalogs.english` | one fixed catalog | search-add-to-set.test.ts:67 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:65 | `civ-catalog.ts` `loadGameData(civ)` becomes `loadGameData('abbasid')` | | search-add-to-set.test.ts:65 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:67 | `bestBuildOrder` uses `catalogs.english` | | search-add-to-set.test.ts:67 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:71 | same civ-catalog break (English catalog is Abbasid data) | | search-add-to-set.test.ts:73 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:73 | same | | search-add-to-set.test.ts:73 |
| components/apps/aoe4-build-order/use-set-runs.test.ts:255 | `use-set-runs.ts:entryFor` converts with `{english, abbasid: english}` | one catalog for every member | use-set-runs.test.ts:259 |
| claim use-set-runs.test.ts:255 "both end ok" | `next[member.position] = entry` becomes `next[1] = entry` | | use-set-runs.test.ts:262 |
| components/apps/aoe4-build-order/use-set-runs.test.ts:256 | `civ-catalog.ts` English loads Abbasid data | | use-set-runs.test.ts:256 |
| components/apps/aoe4-build-order/use-set-runs.test.ts:259 | `entryFor` uses the English catalog for every member | | use-set-runs.test.ts:259 |
| components/apps/aoe4-build-order/use-set-runs.test.ts:262 | `next[1] = entry` | | use-set-runs.test.ts:262 |
| lib/aoe4-build-order/civ-catalog.test.ts:29 | `civ-catalog.ts` adds `landmarks: undefined` (JSON round trip), Abbasid `dataPatch: 'other'`, and both civs load English data | | civ-catalog.test.ts:32, :33, :30 respectively |
| lib/aoe4-build-order/civ-catalog.test.ts:30 | both civs load English data | | civ-catalog.test.ts:30 |
| lib/aoe4-build-order/civ-catalog.test.ts:32 | Abbasid catalog gets `landmarks: undefined` | | civ-catalog.test.ts:32 |
| lib/aoe4-build-order/civ-catalog.test.ts:33 | Abbasid catalog gets `dataPatch: 'other'` | | civ-catalog.test.ts:33 |


## Codegen, build, lint

- codegen: not configured.
- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx next build`: succeeded; `/apps/aoe4-build-order` prerenders (SSG), so `catalogs` serializes with both civs.
- `npm test`: see above.
- No stage skipped. `git diff --stat origin/main` shows only the ticket's files; no lockfile or tool-made changes.

## Invariant check

A1: no game numbers added; catalogs come from versioned data. A2 and A3: no engine change; conversion stays deterministic. No INVARIANTS.md regression found.

## Unverified assumptions

No additions beyond the ticket's list. Fakes: `post` stubs in the controller tests stand in for `/api/aoe4-build-order/simulate`; the static render stands in for the browser's `disabled` handling.

## Defects fixed in code this ticket adds or changes

none beyond the work above.

## Out-of-scope findings

none.

## Acceptance specs

None added or edited. Run-bar layout specs (Scope "Acceptance specs that measure the run bar") are for acceptance-test; the civ field uses the existing `styles.runField` + `form-select` markup and adds no CSS.

## Verdict
verdict: needs_review
tip: 84f7972f0691ee41196a14fe922723f1cd06e32f
