# SGS-227 implementer report (3)

- Ticket: SGS-227, Key results table for 1-3 runs; pin removed
- Branch: `sgs-227-compare-runs-pin-removal` (base `origin/main`, tip of main was `2465388`)
- Tip: `b7678d6bf1a19ce97d5c9f259b2d8124e880ae1d` (4 commits on top of main)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-227-compare-runs-pin-removal`
- First pass, fresh checkout (no pre-call record or own-commit check applies).

## Files touched

- `components/apps/aoe4-build-order/compare.ts`: `compareRows`/`CompareRow` removed; added `CompareRun` (with `durationSeconds`), `CompareTableRow`, `compareTable(runs)` (seven rows from a spec table, best by max/min with every tie, null cells for non-`ok` runs, rows with no value dropped).
- `components/apps/aoe4-build-order/set-open.ts`: added `compareRunList` (the page's compare-run builder, beside `chartRunList`): one run per member keeping its position, unavailable, non-active from `useSetRuns`, active `ok` only when the shown result belongs to its entry (last good kept while invalid/rejected/failed), otherwise `failed` for `invalid|rejected|failed` else `running`; no set gives one run at position 1 or none.
- `components/apps/aoe4-build-order/compare-panel.tsx`: rewritten to `runs` + `activePosition` props, N-column table, header `<position>. <name>` with `data-position` and `(editing)`, `compare-cell` with `data-best`/`text-success`, cell texts `…`, `unavailable`, `could not run`, `run ends at <m:ss>`, `not reached`. Pin buttons, label and delta column gone.
- `pages/apps/aoe4-build-order.tsx`: pin type, state, `pinTouched`, restore effect, `alreadyPinned`, `pinShownRun`, `unpin` and their imports deleted (also the now-unused `Run` interface, `postSimulation`, `textToBuildOrder` imports); builds `compareRuns` and passes `runs`/`activePosition`; `runList` shares one `shownRun` memo.
- `components/apps/aoe4-build-order/pin-storage.ts`, `pin-storage.test.ts`: deleted.
- `components/apps/aoe4-build-order/workbench.module.css`: `.pinnedLabel` removed (`.issues` kept).
- `components/apps/aoe4-build-order/page-help.tsx`: `help-pin` "Pin and compare" replaced by `help-compare` "Compare builds" (still 7 sections, no pin).
- `docs/aoe4-build-order-ui.md`: description line, shown-run name sentence, Key results panel paragraph, pin paragraph/load cases/label paragraph (replaced by the run-name rule), compare-table paragraph (replaced by the N-run table rules), 400 paragraph, help list, rename sentences.
- Unit tests: `compare.test.ts` (`compareTable` cases; `keyNumbers` cases untouched), `compare-panel.test.ts` (rewritten, collapse and `CollapseCaret` cases kept), `set-open.test.ts` (`compareRunList`), `page-help.test.ts` (compare section).
- Acceptance: `acceptance/aoe4-build-order-pin-compare.spec.ts` and `acceptance/aoe4-charts-ignore-pin.spec.ts` deleted; `helpers.ts` `expectedCompareKeys(runs)`; `aoe4-build-sets-compare.spec.ts` (new describes); `aoe4-build-order-m3-flow`, `m4-flow` (old-key test), `aoe4-auto-run`, `aoe4-auto-run-contract`, `aoe4-chart-row-feedback`, `aoe4-key-results-collapse`, `aoe4-my-builds`, `aoe4-help-modal` edited (see below).

## Tests run

- `npm test` (vitest, whole suite): 106 files passed, 1 skipped; 3513 passed, 9 skipped (the skips are the pre-existing live blob tests).
- Invariants encoded: best is highest military / earliest time, every tie, never a run without a value, only with 2+ values; non-`ok` runs have null cells and are never best; each run's missing value uses its own duration; the active member never takes another entry's shown result; unavailable members keep their position.
- Acceptance spec files I added or edited, run one file (or a short list) at a time under `timeout` with `run.sh <checkout>`, `commands.acceptanceSetup` run once earlier in that checkout (`link-node-modules.sh` then `npm run acceptance:setup`):
  - `timeout 200 npx playwright test acceptance/aoe4-build-sets-compare.spec.ts acceptance/aoe4-key-results-collapse.spec.ts`: 18 passed (final tip content).
  - `npx playwright test acceptance/aoe4-build-sets-compare.spec.ts acceptance/aoe4-key-results-collapse.spec.ts acceptance/aoe4-build-order-m4-flow.spec.ts acceptance/aoe4-build-order-m3-flow.spec.ts`: 23 passed.
  - `acceptance/aoe4-build-order-m3-flow`, `m4-flow`, `aoe4-auto-run`, `aoe4-auto-run-contract`, `aoe4-key-results-collapse`, `aoe4-split-tab-order`: 28 run, the one failure fixed (below), then 27 + `never scrolls` x3 passed.
  - `aoe4-chart-row-feedback`, `aoe4-my-builds`, `aoe4-help-modal`: 120 passed.
  - I did not run the whole acceptance suite; that is acceptance-test's.

## Pre-existing tests edited

- `aoe4-auto-run.spec.ts` "the page never scrolls by itself": `scrollInstantly(page, 400)` became `100`. The table now shows at load and loses its 20 min row at 900 s, so the page got shorter and the browser clamped the 400 px scroll (264 to 245); assertions are unchanged and a smaller offset is not clamped. Rule: the ticket's "a spec whose assertions depend on the results column height ... keeps its assertions unless it fails for that reason; list each edit".
- `aoe4-auto-run.spec.ts:153, :271`, `aoe4-auto-run-contract.spec.ts:73-78`: the pinned-label checks became the single column header (`th[data-position="1"]` reads `1. <name>`); the contract test was retitled. Ticket names these.
- `aoe4-build-order-m3-flow.spec.ts`: pin and unpin steps removed, `expectedCompareKeys([result])`. `aoe4-build-order-m4-flow.spec.ts`: reload-keeps-the-pin part removed, old-key test added. `aoe4-chart-row-feedback.spec.ts` (caret test shows the table, no pin step), `aoe4-key-results-collapse.spec.ts` (no `openWithPin`, no pin assertions; the reload test now waits for the run with `waitForRun` before asserting the table hidden), `aoe4-my-builds.spec.ts` (describe retitled, header reads `1. Opened link`), `aoe4-help-modal.spec.ts` (the one `pin-run` click removed; the only pin step in the file, its assertions kept). All named in the ticket.
- `aoe4-charts-ignore-pin.spec.ts` deleted (not named by the ticket): both tests pin to get a second run and assert the pinned run adds nothing to the charts; with the pin gone nothing they claim remains ("a test left asserting nothing its title claims is deleted").
- No `*.test.ts` assertion outside the changed behavior was edited.

## Doc claims (each reread against the code)

- `docs/aoe4-build-order-ui.md` "The page has no pin ... `aoe4-build-order.pinned-run` is never read, run, shown or cleared. A reload restores nothing but the build named by `?s=`, `?n=` or `?b=`": `pages/apps/aoe4-build-order.tsx` has no reference to the key; spec `aoe4-build-order-m4-flow.spec.ts:75`. The "restores nothing but" half rests on the other page effects (`initialBuildQuery`, My builds lists in `localStorage` that fill the select, chart layout): I narrowed it to the build; the My builds/sets lists and chart layout still persist and the doc elsewhere says so.
- "one column per run, 1 to 3 ... an unavailable member keeps its position ... With no set there is one run": `set-open.ts:compareRunList`, `compare-panel.tsx`.
- "`(editing)` ... while a set is open the active member's header": `compare-panel.tsx` (`run.position === activePosition`), page passes `openSet?.active ?? null`.
- "A run whose result is still coming reads `…`, an unavailable member `unavailable`, ... `could not run`": `compare-panel.tsx` `NON_OK_TEXT`.
- "the cells holding the best value carry `data-best="true"` and read green ... every run tied ... a run without a value is never marked, and a row with one value (or one run) marks nothing": `compare.ts` `bestPositions`.
- "The table keeps the last numbers while the input is invalid, rejected or failed, and is not dimmed": `compareRunList` (shown result kept) and spec `keeps the last numbers at full opacity while the text is invalid`.
- "so after a member switch its column reads `…` until its run lands": `compareRunList` (active member whose shown result belongs to another entry is `running`); spec `moves (editing) with a member switch` waits for the final table. Reads `…` only while the auto-run status is not `invalid|rejected|failed`.
- Help text `page-help.tsx` "The key results table lists the builds of a set side by side, one column each, and marks the best value in every row. Without a set it lists the one build you are editing.": same code; `page-help.test.ts`.
- Comment added in `aoe4-auto-run.spec.ts`: "The key results table shows at load and loses a row at 900 s, which can shorten the page; a smaller offset is not clamped by that." (observed clamp above). Comment in `set-open.ts`: "The active member shows the auto-run's last good result only when it was produced for that member's entry." (`compareRunList` owner check).

## Pinned outputs

None pinned from an engine; spec expectations are computed from the returned results in the spec (`valueOf`, `textOf`, `bestPositions`).

## Mutation checks

`mutation-items.sh` line the table was built from: `at b7678d6bf1a19ce97d5c9f259b2d8124e880ae1d df4ab904a9962225` (final tip; run again after the last test edits, so no rebuild needed). Earlier runs at other hashes were used only while editing; each item whose text or line changed after them was re-broken (acceptance lines 175, 208, 221, the collapse reload, compare.test 118/119, compare-panel 114).

Checks ran in the `mutate-227` scratch (`checkout.sh scratch`, branch on branch, provisioned with `link-node-modules.sh .`, no codegen set), never in the task checkout; each break was reset and `git diff --exit-code` confirmed. Scratch was created three times (the task checkout never changed during a scratch's life except for test commits I copied in and committed in the scratch). `tree-record.sh` of the task checkout (status listing empty, tree committed) taken before and after every scratch life: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` each time, matching. The first "before" record was taken after the first scratch was created (my first redirect failed), the task checkout was untouched at that moment.

Unit breaks (vitest `compare`, `set-open`, `page-help`; the failing line is the item's own, from the `FAIL` stack). Break ids: B1 `higherIsBetter` true to false for military (`compare.ts` ROW_SPECS); B2 swap max/min (`bestPositions`); B3 only the first tied position (`.slice(0, 1)`); B4 `valued.length < 2` to `< 1`; B5 read numbers of non-`ok` runs; B5b `read(run.numbers!)` (throws on null numbers); B6 drop the empty-row filter; B6a/B6b always keep pop-cap / age-3; B7 missing counts as 0; B8 sort cells by position (alternative to given order); B9 label "age" for "age reached"; X2 age rows higher-is-better; X7 rows reversed; X8 `.some` to `.every` in the row filter. Panel: P1 `(editing)` on every header; P2 `(editing)` when no set (`activePosition ?? 1`); P3 `data-best="false"` on non-best; P4 no `text-success`; X3 `text-success` only on military rows; P5 fixed 12:30 duration; X4a every cell uses run 1's duration (rejected alternative); X4b every cell uses the last run's duration; P6/P7/P8 text of running/unavailable/failed; P9 render body when collapsed; P10 never `compare-empty`; X6 `compare-empty` plus an empty table; P11 render the table with no numbers; X1 never render the table; P12 header without position; P13 no `data-position` on `th`; P14 cell `data-position` +1; P15 military formatted as time; P15b ages formatted as a number; P16 `not reached` replaced; P17 one header only; X5 two cells per run; U1 heading testid renamed; U1b heading text; U3 add a `unpin-run` button; U4 add a Delta `th`; U6 add `data-direction`. Builder (`set-open.ts`): S1 no-set returns a run with no result; S1b no-set name `'Build'`; X9 no-set returns two runs; X10 `numbers: null`; S2 drop the owner check (any shown result used for the active member: the previous-active-member alternative); S3/X11/X12 remove `failed`/`invalid`/`rejected` from the failed statuses; S4 active with no result always `failed`; S5 unavailable as `failed`; S6 renumber positions skipping unavailable; X13 unavailable keeps a duration; S7 non-active status always `running`; S7b `running` mapped to `failed`; S7c missing set run mapped to `failed`; S8 drop the shown name; S9 `durationSeconds: null`; S10 non-active member uses the shown result; S11 `ok` with null result not treated as running; S14 last-good dropped while invalid/rejected/failed. Help: H1/H2/H3 change the help sentences.

| item (file:line) | break | failing assertion |
|---|---|---|
| compare.test.ts:69 test | X7 rows reversed (claim: seven keys in order) | compare.test.ts:71 |
| compare.test.ts:71 | X7 | compare.test.ts:71 |
| compare.test.ts:72 (also claim: their labels) | B9 | compare.test.ts:72 |
| compare.test.ts:83 / :85 (claim: given order) | B8 | compare.test.ts:85 |
| compare.test.ts:85 (claim: that run's own value) | B5 changes cells; also P14 for the panel; B8 reads the wrong cell order | compare.test.ts:85 |
| compare.test.ts:92 / :99 (claim: drops a blank row) | B6 | compare.test.ts:99 |
| compare.test.ts:100 (claim: keeps a row with a value in any run) | X8 | compare.test.ts:100 |
| compare.test.ts:105 / :111 | B6 | compare.test.ts:111 |
| compare.test.ts:114 test, :118 (claim: null cell for a non-ok run) | B5 | compare.test.ts:118 |
| compare.test.ts:114 test, :119 (claim: drops a row only it has a value for) | B6 | compare.test.ts:119 |
| compare.test.ts:122 / :123 | B5b | compare.test.ts:123 |
| compare.test.ts:127, :128 rows (military 5/3, 3/5) | B1, B2 | compare.test.ts:136 |
| compare.test.ts:129, :130 rows (age-2) | B2, X2 | compare.test.ts:136 |
| compare.test.ts:131, :132 rows (pop-cap) | B2 | compare.test.ts:136 |
| compare.test.ts:133, :134 rows (ties) | B3 | compare.test.ts:136 |
| compare.test.ts:136 | B1/B2/B3 | compare.test.ts:136 |
| compare.test.ts:139 test, :141 | B1, B3 | compare.test.ts:141 |
| compare.test.ts:142 | X2 | compare.test.ts:142 |
| compare.test.ts:145 / :146 | B4 | compare.test.ts:146 |
| compare.test.ts:149 / :151 | B4, B7 | compare.test.ts:151 |
| compare.test.ts:154 test, :156 | B1 | compare.test.ts:156 |
| compare.test.ts:157 | B5 | compare.test.ts:157 |
| compare.test.ts:160 / :162 | B7 (missing counts as 0), B3 | compare.test.ts:162 |
| compare-panel.test.ts:44 test / :51 | X1 | compare-panel.test.ts:51 |
| compare-panel.test.ts:44 claims: heading; no pin control; no delta column | U1b; U3; U4 | :47; :52; :52 |
| compare-panel.test.ts:55 test / :57 (claim: heading stays collapsed; body empty) | U1 (heading testid); P9 | :57; :60 |
| compare-panel.test.ts:63 test, :65 (claim: `<position>. <name>`; `(editing)` only on active) | P12, P1, P17 | :65 |
| compare-panel.test.ts:66 (claim: `data-position`) | P13 | :66 |
| compare-panel.test.ts:69 test / :70 (claim: none marked with no set) | P2 | :70 |
| compare-panel.test.ts:73 test, :76 (claim: data-best on best) | B1, B2, B3 | :76 |
| compare-panel.test.ts:77 (text-success on military best) | P4 | :77 |
| compare-panel.test.ts:78 (data-best on age best) | X2 | :78 |
| compare-panel.test.ts:79 (text-success on age best) | X3 | :79 |
| compare-panel.test.ts:80 (cell `data-position`) | P14 | :80 |
| compare-panel.test.ts:83 test, :85 (formatted military) | P15 | :85 |
| compare-panel.test.ts:86 (formatted time) | P15b | :86 |
| compare-panel.test.ts:87 (run 1's own end time) | X4b | :87 |
| compare-panel.test.ts:88 (run 2's own end time; rejected alternative: first run's duration for the second) | X4a, P5 | :88 |
| compare-panel.test.ts:89 (claim: not reached) | P16 | :89 |
| compare-panel.test.ts:90 / :91 (claim: drops a row nobody reached) | B6b / B6a | :90 / :91 |
| compare-panel.test.ts:94 test rows `running`, `unavailable`, `failed` (:95-:97) with :100 | P6, P7, P8 | :100 |
| compare-panel.test.ts:101 (never marked best) | B4, P3 | :101 |
| compare-panel.test.ts:104 test, :106 | U4, P17 | :106 |
| compare-panel.test.ts:107 (one value column) | X5 | :107 |
| compare-panel.test.ts:108 (no marked cell) | B4, P3 | :108 |
| compare-panel.test.ts:111 test, :113 | P11 | :113 |
| compare-panel.test.ts:114 (no table or compare-empty for no runs) | X14: render the table when `runs.length === 0` only (`!some(numbers) && runs.length > 0`) | :114 |
| compare-panel.test.ts:117 test, :120 | P10 | :120 |
| compare-panel.test.ts:121 | X6 | :121 |
| page-help.test.ts:61 test, :64 / :65 / :66 | H2 / H1 / H3 | :64 / :65 / :66 |
| set-open.test.ts:233 test, :235 | X9 | :235 |
| set-open.test.ts:236 | S1b, S9 | :236 |
| set-open.test.ts:237 | X10 | :237 |
| set-open.test.ts:238 | S1 | :238 |
| set-open.test.ts:241 test, :243 | S8, S10, S9 | :243 |
| set-open.test.ts:248 | X10 | :248 |
| set-open.test.ts:251 test (claim: last good while invalid/rejected/failed), :254 | S14, S9 | :254 |
| set-open.test.ts:258 test, :260 | S2, S4 | :260 |
| set-open.test.ts:261 | S10, X10 | :261 |
| set-open.test.ts:264 test rows `invalid` :265, `rejected` :266, `failed` :267 | X11, X12, S3 | :272 (that row) |
| set-open.test.ts rows `running` :268, `loading` :269, `updating` :270 | S4 | :272 (those rows) |
| set-open.test.ts:275 test, :277 (position kept; claim: unavailable) | S6, S5 | :277 |
| set-open.test.ts:278 | X13 | :278 |
| set-open.test.ts:281 rows `running` :282 / `failed` :283 / `unavailable` :284, :287 | S7b / S7 / S7 | :287 |
| set-open.test.ts:290 test, :291 | S11, S7c | :291 |
| set-open.test.ts:295 (no set run yet reads running) | S7c | :295 |

Acceptance breaks (each run as the whole spec file or `-g` of the file, in the scratch, `npx playwright test`): A1 page `activePosition` default 1 instead of null; A2 header without the position; A3 non-active runs ignored (`setRuns[position]` undefined); A4 `unavailable` text changed; A5 `could not run` text; A6 `…` only on the first row; A7 member picker click is a no-op; A8 `data-best="true"` on every cell; A9 no-set run named `Build`; A11 table section `opacity: 0.5`; A12 no-set run omitted while the status is `invalid`; A12b no-set run renamed while `invalid`; A13 run name taken from the live text; A14 never `compare-empty`; A15 no scroll box class; A16 `compare-scroll` testid renamed; A17 table width 4000 px; A18 a `pin-run` button added; A19 page passes `runs={[]}`; G cells sliced to one per row; K1 effect that posts a simulate request when the old key is present; K2 effect that removes the old key; K3 extra column when the old key is present; K4 default duration 1100; K5 `runs={[]}`; K6 a `pinned-label` when the old key is present; M1 empty-row filter removed; M2a/b/c testids of `panel-results`, `simulation-notes-toggle`, `build-order-issue-suggestion` renamed; M3b `simulation-message` testid renamed; M3c step row `data-status` fixed; M3d the step table edit adds 1 to the typed number; C1 body renders and is not `hidden` when collapsed; C2 heading text; C3 caret `key` changes (focus lost); C4 `data-collapsed` fixed; D1/D2 every value cell blanked when any run is unavailable / failed; E1 table rendered with no runs (empty paragraph); E2 an empty `<table>` rendered with no runs; H heading testid renamed; Pos2 cell `data-position` +1; Th a Delta `th`; Sc `compare-empty` wrapped in `compare-scroll`; MB run name suffixed with an id; fixtures G1 `SHORT_SECONDS` 500, G2 short build equal to the long build, G3 `SHORT_SECONDS` 1300, G4 `LONG_SECONDS` 700.

| item (file:line) | break | failing assertion |
|---|---|---|
| auto-run-contract.spec.ts:73 test claim "named after the shown result" / :78 | A9 | :78 |
| auto-run-contract.spec.ts:73 claim "not the invalid text" | A13 | :78 |
| auto-run.spec.ts:153 / :271 | A9 | :153 / :271 |
| m3-flow.spec.ts:12 test claim "edit a step in the table, run" | M3d | m3-flow.spec.ts:25 |
| m3-flow.spec.ts:12 claim "depletion warning" | M3b | :40 |
| m3-flow.spec.ts:12 claim "step rows" | M3c | :49 |
| m3-flow.spec.ts:12 claim "key results table" / :54 | M1 | :54 |
| m4-flow.spec.ts:21 test claims "both panels", "info list", "inline error with suggestion" | M2a, M2b, M2c | :24, :37, :56 |
| m4-flow.spec.ts:75 test / :83 | K1 | :83 |
| m4-flow.spec.ts:84 | K4 | :84 |
| m4-flow.spec.ts:85 | K5 | :85 |
| m4-flow.spec.ts:86 | K3 | :86 |
| m4-flow.spec.ts:88 | K2 | :88 |
| (m4-flow.spec.ts:87, the `pinned-label` count, is not a listed item) | K6 | :87 |
| sets-compare.spec.ts:152 | G | :152 |
| sets-compare.spec.ts:172 test claim "a column per member / (editing) on the active one" | A2, A1-style header break | :151 (headers poll) |
| sets-compare.spec.ts:172 claim "each cell that run's number" | A3 | :163 |
| sets-compare.spec.ts:172 claim "best marks the rule picks" | A8 | :163 |
| sets-compare.spec.ts:175 | G1 | :175 |
| sets-compare.spec.ts:176 | G2 | :176 |
| sets-compare.spec.ts:177 | G3 | :177 |
| sets-compare.spec.ts:178 | G4 | :178 |
| sets-compare.spec.ts:184 test / :188 (claims: (editing) moves; each column its member's run) | A7; A2 | :188; :151 |
| sets-compare.spec.ts:192 test claim "reads … while held" / :196 | A2 | :196 |
| sets-compare.spec.ts:197 | P6 variant (running text blank) | :197 |
| sets-compare.spec.ts:198 | A6 | :198 |
| sets-compare.spec.ts:192 claim "then its numbers" | A3 | :163 (post-release table poll) |
| sets-compare.spec.ts:203 test / :205 | A2 | :205 |
| sets-compare.spec.ts:207 | A4 | :207 |
| sets-compare.spec.ts:208 | D1 | :208 |
| sets-compare.spec.ts:209 | A8 | :209 |
| sets-compare.spec.ts:212 test / :220 | A3, A5 | :220 |
| sets-compare.spec.ts:221 | D2 | :221 |
| sets-compare.spec.ts:222 | A8 | :222 |
| sets-compare.spec.ts:227 test / :230 | H | :230 |
| sets-compare.spec.ts:231 | E2 | :231 |
| sets-compare.spec.ts:232 | E1 | :232 |
| sets-compare.spec.ts:234 | A19 | :234 |
| sets-compare.spec.ts:235 | Th | :235 |
| sets-compare.spec.ts:236 | A2 | :236 |
| sets-compare.spec.ts:237 | A1 | :237 |
| sets-compare.spec.ts:238 | A8 | :238 |
| sets-compare.spec.ts:239 | Pos2 | :239 |
| sets-compare.spec.ts:242 test claim "keeps the last numbers" / :248 | A12 | :248 |
| sets-compare.spec.ts:249 | A12b | :249 |
| sets-compare.spec.ts:242 claim "full opacity" / :255 | A11 | :255 |
| sets-compare.spec.ts:258 test / :264 | A14 | :264 |
| sets-compare.spec.ts:265 | Sc | :265 |
| sets-compare.spec.ts:268 test claim "scroll wrapper" / :271 | A16 | :271 |
| sets-compare.spec.ts:272 | A15 | :272 |
| sets-compare.spec.ts:273 (claim: fits its box at 1800 px) | A17 | :273 |
| sets-compare.spec.ts:282 test claim "no pin control or label" | A18 | :285 (the id loop) |
| sets-compare.spec.ts:284 | A19 | :284 |
| aoe4-chart-row-feedback.spec.ts:275 | A19 | :275 |
| aoe4-key-results-collapse.spec.ts:14 test claims: hides the body; keeps the heading; keeps focus; second click restores | C1; C2; C3; C4 | :22; :23; :24; :28 |
| aoe4-key-results-collapse.spec.ts:45 / :46 (reload keeps it collapsed) | C1 | :45 (the `toBeHidden` after `waitForRun`) |
| aoe4-my-builds.spec.ts:483 test claim "reads the stored name without the id" / :490 | MB | :490 |

Notes: the m3-flow `:25` failing line is the text assertion after the edit; a plain "ignore the edit" break fails at the `waitForRun` timeout, so the "adds 1" break (M3d) is the one in the table. X14 was run after the other unit breaks (same scratch procedure; `tree-record.sh` before and after: the same hash `6d9b3f28...`).

## Codegen, build, lint

- codegen: none set.
- build: `npx next build` (through `link-node-modules.sh`), succeeded; `/apps/aoe4-build-order` prerendered.
- lint: `npx tsc --noEmit && npm run lint:dup`: zero errors, 0 clones, run on the final tip.
- Bug regression: not a Bug ticket.

## Invariant check

- A1/A2/A3 (Build Order): upheld. No game number, spend or simulation output changed; the table reads numbers the simulator returns, and the builder is pure.
- S3 etc. not touched.

## Unverified assumptions

None added; the ticket's list (the `useSetRuns` and open-flow statuses, Playwright init scripts, held `route` replies) covers everything the specs fake.

## Out-of-scope findings

- `docs/aoe4-build-order-ui.md` lines naming a pin in chart paragraphs ("reordering, zooming and pinning", "pinned run survive a collapse and a move", "a pin or unpin" in the zoom sentence) remain; the ticket assigns the chart paragraphs and the zoom sentence to SGS-223, which did not remove them. Evidence: `grep -n -i pin docs/aoe4-build-order-ui.md` (lines 157, 176, 209).
- Specs whose assertions depend on the results column height may be affected now the table shows at load without a pin (I ran `aoe4-split-tab-order` and the edited ones only; one needed the offset change above). The full acceptance run is acceptance-test's.

## Verdict
verdict: needs_review
tip: b7678d6bf1a19ce97d5c9f259b2d8124e880ae1d
