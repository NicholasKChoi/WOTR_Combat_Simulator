# SGS-261 implementer report (16), Re-spec 3

- Ticket SGS-261, branch `sgs-261-page-civ-picker`, tip `3a05acfc961cb93d2b1ef2374222d3120a99d41e`, checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-261-page-civ-picker`.
- `checkout.sh task` reused the checkout at the same tip (no `origin/sgs-261-page-civ-picker` ref, so no own-commit check applies).

## Files touched

- `components/apps/aoe4-build-order/civ-select.tsx`: the shrinking class and inline style are removed; the select is `className="form-select"` like the Build select (Re-spec 2).
- `acceptance/aoe4-civ-select.spec.ts`: rewritten to the one full-size case (Re-spec 3): at 1280x800, the Civ select's computed font size and rendered height equal the Build select's; for Civ, Build and Duration, the label's bottom meets the control's top (gap at most 8 px), the control's span lies under the label's field, and the control is inside the run bar. The behavior cases the file held before are removed; they belong to the later `aoe4-civ.spec.ts`.
- `acceptance/aoe4-split-scroll.spec.ts` (`hovering the last step annotation shades a chart that is on screen`): re-baselined; it now scrolls the first chart into view (`page.getByTestId(CHART_IDS[0]).scrollIntoViewIfNeeded()`) before bringing the last annotation into view and hovering it. The assertion (a chart on screen has a visible step band after the hover) is unchanged. Baseline: the full-size bar is taller (275.4 px at 1280x800 per the ticket) and pushed every chart off screen; the chart is now put on screen first.

## Tests run

- Acceptance, single files via `run.sh` with `link-node-modules.sh` and `npm run acceptance:setup` first: `npx playwright test acceptance/aoe4-civ-select.spec.ts acceptance/aoe4-split-scroll.spec.ts acceptance/aoe4-min-width.spec.ts acceptance/aoe4-data-patch.spec.ts` gave 45 passed, 1 failed (`aoe4-split-scroll.spec.ts:88`, before the re-baseline); after it, `... aoe4-split-scroll.spec.ts -g 'hovering the last'` passed. `npx playwright test acceptance/aoe4-build-sets.spec.ts acceptance/aoe4-my-builds.spec.ts acceptance/aoe4-auto-run.spec.ts acceptance/aoe4-split-tab-order.spec.ts`: 146 passed. No other run-bar spec needed a re-baseline; none deleted or skipped.
- `npm test`: 134 files passed, 1 skipped; 4397 passed, 2 skipped (the 2 skips are the known blob live tests).

## Pre-existing tests edited

`acceptance/aoe4-split-scroll.spec.ts` `hovering the last step annotation shades a chart that is on screen`: setup line added (chart scrolled into view first); no assertion changed. Allowed by the ticket's Scope "Acceptance specs that measure the run bar" (named there). No unit test edited in this pass.

## Doc claims

None added or changed. `docs/aoe4-build-order-ui.md` says nothing about the select's size.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` line: `at 3a05acfc961cb93d2b1ef2374222d3120a99d41e a86097a7840e3934`

Checks ran in the `mutate-SGS-261` scratch (`checkout.sh scratch`, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`; codegen is empty), removed after. `tree-record.sh` on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match; empty status listing). Each spec break was run as `npx playwright test acceptance/aoe4-civ-select.spec.ts` in the scratch and reset with `git checkout -- <file>` and a clean `git diff --exit-code`. Rows for the unit test files this pass did not change (lines and text unchanged) are carried from report 7.

The new spec (its `:88` edit is a setup line, not an item `mutation-items.sh` lists; without that line the assertion at `aoe4-split-scroll.spec.ts:108` failed on the same tip, shown above):

| item | break (file:line, change) | alternative | failing assertion |
|------|---------------------------|-------------|-------------------|
| acceptance/aoe4-civ-select.spec.ts:13 | `civ-select.tsx:24` select gets `form-select-sm` and `fontSize: 0.75rem` (the shrunk select Re-spec 2 rejects) | shrunk select | acceptance/aoe4-civ-select.spec.ts:39 |
| claim acceptance/aoe4-civ-select.spec.ts:13 "full size like the Build select" | same break, then a height-only break (`style height: 2rem`) | | acceptance/aoe4-civ-select.spec.ts:39, :40 |
| claim acceptance/aoe4-civ-select.spec.ts:13 "every run bar label sits directly above its own control" | `civ-select.tsx` label `position: absolute; marginTop: 5rem` (label below); `translateX(3rem)` on the select; `build-input.tsx:82` bar `height: 20px`; label `marginBottom: 3rem`; same on the duration label | detached label | acceptance/aoe4-civ-select.spec.ts:42, :43, :44, :45 (civ-select), :45 (duration-seconds) |
| acceptance/aoe4-civ-select.spec.ts:16 | `build-input.tsx:109` `<CivSelect>` removed | | acceptance/aoe4-civ-select.spec.ts:16 |
| acceptance/aoe4-civ-select.spec.ts:39 | `form-select-sm` plus `fontSize: 0.75rem` on the Civ select | | acceptance/aoe4-civ-select.spec.ts:39 |
| acceptance/aoe4-civ-select.spec.ts:40 | `style height: 2rem` on the Civ select (same font size) | | acceptance/aoe4-civ-select.spec.ts:40 |
| acceptance/aoe4-civ-select.spec.ts:42 | Civ label `position: absolute; marginTop: 5rem` | | acceptance/aoe4-civ-select.spec.ts:42 |
| acceptance/aoe4-civ-select.spec.ts:43 | `transform: translateX(3rem)` on the Civ select | | acceptance/aoe4-civ-select.spec.ts:43 |
| acceptance/aoe4-civ-select.spec.ts:44 | run bar `style height: 20px` | | acceptance/aoe4-civ-select.spec.ts:44 |
| acceptance/aoe4-civ-select.spec.ts:45 | Civ label `marginBottom: 3rem`; duration label `marginBottom: 3rem` (the third field) | | acceptance/aoe4-civ-select.spec.ts:45 (civ-select; duration-seconds) |

Carried rows (report 7, unchanged lines):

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

- codegen: not configured. `npx next build`: succeeds. `npx tsc --noEmit && npm run lint:dup`: clean.

## Invariant check

A1, A2, A3 not touched; English results and existing assertions unchanged.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

`civ-select.tsx`: the select carried a shrinking class and inline size styling that Scope forbids; removed. The full-size case in `acceptance/aoe4-civ-select.spec.ts` covers it (fails with the shrunk select at :39).

## Out-of-scope findings

None. Note: `origin/main` has moved past the branch's merge base (`96f3221`); no merge was requested here.

## Verdict
verdict: needs_review
tip: 3a05acfc961cb93d2b1ef2374222d3120a99d41e
