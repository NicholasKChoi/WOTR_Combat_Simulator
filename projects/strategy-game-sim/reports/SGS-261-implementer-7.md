# SGS-261 implementer report 7 (rework 1)

- Ticket: SGS-261, branch `sgs-261-page-civ-picker`, base `origin/main`
- Tip: `42f6001b5f6c3da5a0012f27e65d2eceb09e9437` (one new commit on top of `84f7972`)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-261-page-civ-picker`
- Own-commit check: skipped; the checkout held no `origin/sgs-261-page-civ-picker` ref, and `checkout.sh task` reused it at the same tip.

## Required fixes (all ticked)

- [x] `pages/apps/aoe4-build-order.tsx:217` - local renamed to `activeCatalog`; uses at `:253`, `:254`, `:525`, `:607`, `:687`, `:709`, `:754` updated. `grep -nw catalog` finds only the `civCatalog` import line. `tsc` and `next build` pass.
- [x] `components/apps/aoe4-build-order/use-set-runs.test.ts:255-257` - the `textToBuildOrder` guard is replaced by `setup({ ...catalogs, abbasid: catalogs.english })`, `setMembers([member(2, ABBASID_ONLY)])`, and `expect(getRuns()).toEqual({ 2: { status: 'failed', result: null } })`. The now-unused `textToBuildOrder` import is removed. `setup`'s parameter is no longer dead.
- [x] `docs/aoe4-build-order-ui.md:410` - sentence replaced with the exact text from the review.
- [x] `docs/aoe4-build-order-ui.md:412` - sentence replaced with the exact text from the review.

## Files touched

- `pages/apps/aoe4-build-order.tsx`: `catalog` renamed to `activeCatalog`.
- `components/apps/aoe4-build-order/use-set-runs.test.ts`: single-catalog guard, import removed.
- `docs/aoe4-build-order-ui.md`: two sentences.

## Tests run

- `npx vitest run components/apps/aoe4-build-order/use-set-runs.test.ts`: passes.
- `npm test`: 134 files passed, 1 skipped; 4397 passed, 2 skipped (the two live blob skips in REPO.md).
- Invariant encoded: a set member whose text holds an Abbasid-only id fails on a single-catalog controller and runs on its own civ's catalog under per-civ catalogs.
- No acceptance spec added or edited. No pre-existing test assertion changed.

## Doc claims

- "The select is disabled while a set is open, and in every state that disables the Build select (a load, a set save or an Add to set save in flight); a set being open alone disables only the Civ select." Source: `civSelectState` (`disabled: busy || setOpen`); `busy = initialLoadInFlight || choosing || setSaving || adding` in `pages/apps/aoe4-build-order.tsx:216`. Exact text from the review.
- "Saved builds, links, named builds and sets keep the civ: a save stores the build order with its civ, and opening one writes the text back with a `civ:` line for a civ other than English." Source: `save-build.tsx:153`, `:197` post `conversion.order`; `build-library.ts` `linkEntry` and `namedEntry` use `formatBuildOrderText`. Exact text from the review.

## Pinned outputs

none.

## Mutation checks

`mutation-items.sh` line: `at 42f6001b5f6c3da5a0012f27e65d2eceb09e9437 be12234f2eb26cdf`

Checks ran in the `mutate-SGS-261` scratch (`checkout.sh scratch`, provisioned with `link-node-modules.sh .`; codegen is empty), removed after. `tree-record.sh` on the task checkout before and after: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Rows for test files this pass did not change (`auto-run`, `build-input`, `civ-select`, `search-add-to-set`, `civ-catalog`) are carried from report 5; their lines and text are unchanged at this tip. The `use-set-runs.test.ts` rows were re-run at this tip.

| item | break (file:line, change) | alternative | failing assertion |
|------|---------------------------|-------------|-------------------|
| components/apps/aoe4-build-order/auto-run.test.ts:675 | `auto-run.ts:catalogForText` returns `catalogs.english` | fixed English catalog | auto-run.test.ts:681 |
| claim components/apps/aoe4-build-order/auto-run.test.ts:675 "picks the catalog of the civ of the text" | `catalogForText` returns `/civ: abbasid/.test(text) ? abbasid : english` (raw text match, not the parse) | text regex instead of `textCiv` | auto-run.test.ts:681 (misplaced-line row) |
| components/apps/aoe4-build-order/auto-run.test.ts:676 | `catalogForText` returns `catalogs.abbasid` | fixed Abbasid catalog | auto-run.test.ts:681 (English row) |
| components/apps/aoe4-build-order/auto-run.test.ts:677 | `catalogForText` returns `catalogs.english` | | auto-run.test.ts:681 (abbasid row) |
| components/apps/aoe4-build-order/auto-run.test.ts:678 | `catalogForText` returns `/civ: /.test(text) ? abbasid : english` | any civ line picks Abbasid | auto-run.test.ts:681 (french row) |
| components/apps/aoe4-build-order/auto-run.test.ts:679 | `catalogForText` returns `/civ: abbasid/.test(text) ? ...` | raw text regex | auto-run.test.ts:681 (misplaced row) |
| components/apps/aoe4-build-order/auto-run.test.ts:681 | `catalogForText` returns `catalogs.english` | | auto-run.test.ts:681 |
| components/apps/aoe4-build-order/auto-run.test.ts:684 | `settledFields` converts with `catalogs.english` | one fixed catalog | auto-run.test.ts:687 |
| claim auto-run.test.ts:684 "posts its civ" | `settledFields` request carries `civ: 'english'` | | auto-run.test.ts:687 |
| components/apps/aoe4-build-order/auto-run.test.ts:685 | `civ-catalog.ts` `loadGameData(civ)` becomes `loadGameData('abbasid')` (English catalog accepts the id) | | auto-run.test.ts:685 |
| components/apps/aoe4-build-order/auto-run.test.ts:687 | `settledFields` converts with `catalogs.english` | | auto-run.test.ts:687 |
| components/apps/aoe4-build-order/auto-run.test.ts:690 | controller `flush` converts with the catalog of the first text | the controller keeps its first text's catalog | auto-run.test.ts:693 |
| claim auto-run.test.ts:690 "without recreating the controller" | same break; the test builds one controller and flushes the second text on it | | auto-run.test.ts:693 |
| components/apps/aoe4-build-order/auto-run.test.ts:693 | same first-catalog break | | auto-run.test.ts:693 |
| components/apps/aoe4-build-order/auto-run.test.ts:694 | `settledFields` request carries `civ: 'english'` | | auto-run.test.ts:694 |
| components/apps/aoe4-build-order/auto-run.test.ts:697 | `catalogForText` returns `/civ: /.test(text) ? abbasid : english` | any civ line picks Abbasid | auto-run.test.ts:702 |
| claim auto-run.test.ts:697 "keeps the parser civ issue" | `settledFields` converts the text with its `civ:` lines stripped | | auto-run.test.ts:701 |
| components/apps/aoe4-build-order/auto-run.test.ts:701 | same break (`civ:` lines stripped) | | auto-run.test.ts:701 |
| components/apps/aoe4-build-order/auto-run.test.ts:702 | `catalogForText` returns `/civ: /.test(text) ? abbasid : english` | | auto-run.test.ts:702 |
| components/apps/aoe4-build-order/build-input.test.ts:63 | civ select moved after the duration field | rejected order | build-input.test.ts:68 |
| claim build-input.test.ts:63 "after the build select" | `data-testid="build-order-select"` renamed | | build-input.test.ts:66 |
| components/apps/aoe4-build-order/build-input.test.ts:66 | build select testid renamed to `build-select` | | build-input.test.ts:66 |
| components/apps/aoe4-build-order/build-input.test.ts:67 | `<CivSelect>` removed from `BuildInput` | | build-input.test.ts:67 |
| components/apps/aoe4-build-order/build-input.test.ts:68 | civ select moved after the duration field | | build-input.test.ts:68 |
| components/apps/aoe4-build-order/build-input.test.ts:71 | `<CivSelect civ={'english'}>` | ignores the prop | build-input.test.ts:72 |
| components/apps/aoe4-build-order/build-input.test.ts:72 | same | | build-input.test.ts:72 |
| components/apps/aoe4-build-order/build-input.test.ts:75 | build select `disabled={busy || civDisabled}` | rejected shared flag | build-input.test.ts:78 |
| claim build-input.test.ts:75 "civ select carries the flag" | `disabled={false}` on `CivSelect` | | build-input.test.ts:77 |
| claim build-input.test.ts:75 "duration field renders enabled" | duration `disabled={busy || civDisabled}` | | build-input.test.ts:79 |
| components/apps/aoe4-build-order/build-input.test.ts:77 | `CivSelect disabled={false}` | | build-input.test.ts:77 |
| components/apps/aoe4-build-order/build-input.test.ts:78 | build select `disabled={busy || civDisabled}` | | build-input.test.ts:78 |
| components/apps/aoe4-build-order/build-input.test.ts:79 | duration `disabled={busy || civDisabled}` | | build-input.test.ts:79 |
| components/apps/aoe4-build-order/build-input.test.ts:80 | `CivSelect` always disabled | | build-input.test.ts:80 |
| components/apps/aoe4-build-order/civ-select.test.ts:22 | `withCiv` appends `civ:` last | rejected placement | civ-select.test.ts:22 (add, unchanged, misplaced, duplicate rows) |
| claim civ-select.test.ts:22 row "adds first" | append break above | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "removes for English" | `civ === DEFAULT_CIV ? ...` becomes `false ? ...` (writes `civ: english`) | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "unchanged keeps one line" | append break | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "comment and #search lines kept" | `withCiv` also drops `#` lines | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "misplaced moved to front" | append break | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "duplicates collapse" | only the first civ line removed | rejected first-only | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "rejected line replaced" | removes only `civ: english|abbasid` lines | | civ-select.test.ts:22 |
| claim civ-select.test.ts:22 row "glued line left in place" | removes every line starting with `civ:` | substring test, not the parser's token test | civ-select.test.ts:22 |
| components/apps/aoe4-build-order/civ-select.test.ts:36 | `disabled: busy` / `disabled: setOpen` / `busy && setOpen` | the single-flag alternatives | civ-select.test.ts:36 |
| claim civ-select.test.ts:36 rows "english, abbasid" | `civ` fixed `'english'` / fixed `'abbasid'` | | civ-select.test.ts:36 |
| claim civ-select.test.ts:36 rows "french, misplaced" | `civ` read by `/civ: abbasid/` regex over the raw text | civ read from the text, not the parse | civ-select.test.ts:36 |
| components/apps/aoe4-build-order/civ-select.test.ts:44 | `CIV_IDS.slice(0, 1)` options | English-only list | civ-select.test.ts:48 |
| claim civ-select.test.ts:44 "with %s selected" | `value="abbasid"` fixed; `value="english"` fixed | | civ-select.test.ts:48 |
| components/apps/aoe4-build-order/civ-select.test.ts:46 | label text `Civilization` | | civ-select.test.ts:46 |
| components/apps/aoe4-build-order/civ-select.test.ts:47 | `data-testid="civ"` | | civ-select.test.ts:47 |
| components/apps/aoe4-build-order/civ-select.test.ts:48 | `CIV_IDS.slice(0, 1)` options | | civ-select.test.ts:48 |
| components/apps/aoe4-build-order/civ-select.test.ts:51 | `disabled={disabled}` removed | | civ-select.test.ts:53 |
| components/apps/aoe4-build-order/civ-select.test.ts:53 | `disabled` removed from the select | | civ-select.test.ts:53 |
| components/apps/aoe4-build-order/civ-select.test.ts:54 | select always `disabled` | | civ-select.test.ts:54 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:64 | `bestBuildOrder` uses `catalogs.english` | one fixed catalog | search-add-to-set.test.ts:67 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:65 | `civ-catalog.ts` `loadGameData(civ)` becomes `loadGameData('abbasid')` | | search-add-to-set.test.ts:65 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:67 | `bestBuildOrder` uses `catalogs.english` | | search-add-to-set.test.ts:67 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:71 | same civ-catalog break | | search-add-to-set.test.ts:73 |
| components/apps/aoe4-build-order/search-add-to-set.test.ts:73 | same | | search-add-to-set.test.ts:73 |
| components/apps/aoe4-build-order/use-set-runs.test.ts:254 | `use-set-runs.ts:103` `settledFields(..., { ...deps.catalogs, abbasid: deps.catalogs.english })`, one catalog for every member | one catalog for every member | use-set-runs.test.ts:260 |
| claim use-set-runs.test.ts:254 "runs each member on its own civ" | same break (member 2 never posts) | | use-set-runs.test.ts:260 |
| claim use-set-runs.test.ts:254 "ends both ok" | `use-set-runs.ts:95` `next[member.position]` becomes `next[1]` | | use-set-runs.test.ts:263 |
| components/apps/aoe4-build-order/use-set-runs.test.ts:257 | `lib/aoe4-build-order/civ-catalog.ts:11` `loadGameData(civ)` becomes `loadGameData('abbasid')`; member 2 posts and reads `running` | | use-set-runs.test.ts:257 |
| components/apps/aoe4-build-order/use-set-runs.test.ts:260 | `use-set-runs.ts:103` one catalog for every member | | use-set-runs.test.ts:260 |
| components/apps/aoe4-build-order/use-set-runs.test.ts:263 | `use-set-runs.ts:95` `next[1] = entry` | | use-set-runs.test.ts:263 |
| lib/aoe4-build-order/civ-catalog.test.ts:29 | `civ-catalog.ts` adds `landmarks: undefined`, Abbasid `dataPatch: 'other'`, both civs load English data | | civ-catalog.test.ts:32, :33, :30 respectively |
| lib/aoe4-build-order/civ-catalog.test.ts:30 | both civs load English data | | civ-catalog.test.ts:30 |
| lib/aoe4-build-order/civ-catalog.test.ts:32 | Abbasid catalog gets `landmarks: undefined` | | civ-catalog.test.ts:32 |
| lib/aoe4-build-order/civ-catalog.test.ts:33 | Abbasid catalog gets `dataPatch: 'other'` | | civ-catalog.test.ts:33 |

## Codegen, build, lint

- codegen: not configured.
- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx next build`: succeeded; the page prerenders as SSG.
- `npm test`: see above. No stage skipped. `git status` clean; `git diff --stat origin/main` shows only the ticket's 14 files.

## Invariant check

A1, A2, A3 upheld: no engine or data change; the rename is behavior-neutral.

## Unverified assumptions

No additions.

## Defects fixed in code this ticket adds or changes

The two doc sentences that claimed more than the code does (review findings 3 and 4); the vacuous single-catalog guard (finding 2); the leftover `catalog` local (finding 1).

## Out-of-scope findings

none.

## Verdict
verdict: needs_review
tip: 42f6001b5f6c3da5a0012f27e65d2eceb09e9437
