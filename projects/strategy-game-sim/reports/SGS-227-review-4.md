# SGS-227 review (4)

- Branch `sgs-227-compare-runs-pin-removal`, tip `b7678d6bf1a19ce97d5c9f259b2d8124e880ae1d`, base `origin/main` (not stacked). First review of this ticket (full mode).
- Scratch `review-sgs-227-compare-runs-pin-removal`; diff `git diff origin/main...HEAD` (25 files).

## Blocking findings

1. `docs/aoe4-build-order-ui.md:217` - contract (text) - "A reload restores nothing but the build named by `?s=`, `?n=` or `?b=`." The sentence just before it says the Key results collapsed state survives a reload, and the chart layout, My builds and My sets lists are also restored from `localStorage`. The sentence is false as written. It also leaves out the reload with no query, which starts from the first build (`pages/apps/aoe4-build-order.tsx` `useState(builds[0]?.text ...)`). Direction: replace that sentence with exactly:
   "A reload runs only the build or set the address names with `?s=`, `?n=` or `?b=` (the first build when it names none), and restores no run from storage."
   Facts kept: a reload; the build named by `?s=`, `?n=` or `?b=`; nothing else is restored as a run. Added: the no-query case.
2. `docs/aoe4-build-order-ui.md:248` - contract (text) - "With no earlier result, Results shows its heading and the compare panel (no compare table without a shown result)." This edited sentence is false while a set is open. `ComparePanel` renders the table once any run has numbers (`compare-panel.tsx:35`, `runs.some((run) => run.numbers !== null)`). Opening `?s=` whose active member's run is a 400 leaves `result`/`shown` null, but `compareRunList` gives the other members `ok` runs from `useSetRuns`, so the table shows with no shown result. Direction: replace that sentence with exactly:
   "With no earlier result, Results shows its heading and the compare panel, which shows no compare table until a run has a result (with a set open, another member's result is enough)."
   Facts kept: no earlier result; Results shows its heading; the compare panel shows; no table without a result.
3. `components/apps/aoe4-build-order/page-help.tsx:120` - contract (text) - the help text "... and marks the best value in every row." claims more than the code does. `bestPositions` (`compare.ts`) marks nothing in a row where fewer than two runs have a value, and with no set (one run) it never marks anything. Direction: replace the paragraph text with exactly:
   "The key results table lists the builds of a set side by side, one column each, and marks the best value in each row where two or more builds have one. Without a set it lists the one build you are editing."
   Facts kept: lists the builds of a set side by side; one column each; marks the best value; without a set it lists the one build you are editing. The `page-help.test.ts:64-66` regexes still match.
4. `acceptance/aoe4-build-sets-compare.spec.ts:184` - test - the mutation record's claim rows for this test cite assertions that do not check the claims:
   - Claim "moves (editing) with a member switch": the row cites `:188` (A7, picker no-op). `:188` checks the picker's `aria-pressed`, not the table header.
   - Claim "keeps each column its own member run": the row cites A2 at `:151`. A2 fails in the first `expectTable` call (line 186), before any switch, so it does not test the claim.
   - The same kind of gap is on `:192`: its claim row "reads … while held" cites `:196`, which checks the headers. The `:197` row (P6 variant) is the one that checks the claim.

   The test itself looks able to catch both claims through the second `expectTable` call at `:189`, but the record does not show it. Run no new tests here. Direction: re-run these breaks in a mutate scratch and record the rows:
   - (a) `pages/apps/aoe4-build-order.tsx:642`: `activePosition={openSet === null ? null : 1}`. The picker still moves, so `:188` passes. The headers poll at `:151`, reached from `:189`, must fail: header 1 still reads `1. Compare long (editing)` where `2. Compare short (editing)` is expected after the switch.
   - (b) `pages/apps/aoe4-build-order.tsx:213`: `compareRunList(setMembers, 1, ...)` in place of `openSet?.active ?? 1`. Before the switch, column 2 reads the short run's numbers. After it, both columns read `…`, because position 1 no longer owns the shown result and position 2 has left `useSetRuns`. The cells poll at `:163`, reached from `:189`, must fail.
   - (c) For `:192`, cite `:197` (P6 variant) as the claim row's failing assertion.

## Acceptance criteria

1. compareTable rows, order, labels, cells, null for non-ok - pass (`compare.test.ts:69-123`; B5, B6, B8, B9, X7, X8 in the record).
2. best rule, ties, single value, non-ok - pass (`compare.test.ts:126-162`).
3. own duration in a missing cell - pass (`compare-panel.test.ts:87-88`, X4a is the rejected alternative).
4. compare-run builder - pass (`set-open.test.ts:233-295`; `:258` is the previous-active-member case, S2).
5. ComparePanel static render - pass (`compare-panel.test.ts:44-121`).
6. page-help compare section - pass on the test (`page-help.test.ts:61`). The text itself has finding 3.
7. browser two-member set table - pass on coverage (`aoe4-build-sets-compare.spec.ts:172`, `:184`). The record for `:184` has finding 4.
8. browser `…` / unavailable / could not run - pass (`:192`, `:203`, `:212`).
9. browser with no set (one column, first result, last numbers not dimmed, compare-empty, fits at 1800) - pass (`:227`, `:242`, `:258`, `:268`).
10. pin gone; collapse spec without the pin - pass (`:282`, `aoe4-key-results-collapse.spec.ts`).
11. old stored pin key - pass (`aoe4-build-order-m4-flow.spec.ts:75`; K1-K5 recorded).
12. typecheck and lint:dup - pass (ran `npx tsc --noEmit && npm run lint:dup` at the tip: 0 errors, 0 clones).
13. whole acceptance suite - unverified (review runs no acceptance suite; that is acceptance-test's job). Every spec edit is listed in the implementer report. The only remaining `pin-run`/`unpin-run`/`pinned-label` reads are absence checks (`m4-flow:87`, `sets-compare:285`).
14. docs document the N-run table and no pin - fail (findings 1-3). The table rules themselves (columns, headers, `(editing)`, best and ties, cell texts, one column, no table before a result, no delta) are present and match the code.
15. No INVARIANTS.md regressions - pass.

### Invariants touched

- A1, A2, A3 (AoE4, paths `pages/apps/aoe4-build-order.*`, `components/apps/aoe4-build-order/**`): all hold. The diff reads `SimulateResponse` numbers only (`keyNumbers`). It adds no game number, spend, randomness or clock to the simulation path, and the simulate request is unchanged.
- S1-S3: no site-wide path touched. Applied to `pages/apps/**` per spec-checklist: no cross-app import and no new numeric input.

## Contract checks

- Names match the design contract: `CompareRun` (plus `durationSeconds`, which the ticket allows), `compareTable`, `CompareTableRow`, `ComparePanel` `runs`. `RunPosition` is imported from `chart-rows`, not redeclared. `KEY_TIMES`, `KeyValue`, `KeyNumbers` and `keyNumbers` are kept. `compareRows`, `CompareRow`, `pin-storage.ts` (and its test) and `.pinnedLabel` are gone. `.issues` is kept.
- Out of scope respected: the diff does not change `useSetRuns`, the open flow, the set form, the API or OpenAPI, and does not clear the old key.
- No open question; no invented constants.
- Pre-existing test edits are all covered by the ticket's rules. `aoe4-auto-run.spec.ts` scroll offset 400 -> 100 is a setup change under the results-column-height rule, with no assertion changed. `aoe4-charts-ignore-pin.spec.ts` was deleted under "a test left asserting nothing its title claims is deleted".
- Mutation record: `mutation-items.sh <task checkout> origin/main` prints `at b7678d6bf1a19ce97d5c9f259b2d8124e880ae1d df4ab904a9962225`, equal to the hash quoted in `SGS-227-implementer-3.md`. No acceptance-test report exists. Every printed item has a row whose failing line is the item's own or an assertion inside the helper the test calls, except the claim rows in finding 4.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md; section skipped.

## UI inspection

- I served the task checkout with `npx next dev -p 3987` (serve.sh) and ran `inspect.cjs` with the checkout's Playwright, at 1200, 1280 and 1800 px wide by 800 high.
- States loaded:
  - No set: `/apps/aoe4-build-order`.
  - A three-member set (`?s=`), with GET `/build-sets/*` and `/named-builds/*` mocked by `page.route`, so nothing was written. Member 1 has a 100-char name and 1200 s; member 2 is "Short eco", 700 s, 8 extra villagers; member 3 returns 404.
  - The same set after switching to member 2: 300 ms after the click, and once settled.
- Clipped overflow (hidden or clip): none in any state or width.
- Overlapping cells: none.
- Mid-word wraps: none. The long header wraps between words only.
- Computed colours: best cell `rgb(25, 135, 84)`, non-best `rgb(0, 0, 0)`, so the best state is visible.
- Content rendered as expected:
  - `(editing)` sits on header 1 before the switch and on header 2 right after it.
  - Member 3 reads `3. unavailable` in every cell.
  - Member 2 reads `run ends at 11:40` for 15 and 20 min, and `not reached` for Castle.
  - Best marks appear only on military-600 and age-2, the rows where two runs have values.
- `compare-scroll` overflows horizontally by 6 px at 1200 and 1280 (scrollWidth 540, clientWidth 534), in both no-set and set states; it fits at 1800 (624/624). See note 1.
- Screenshots read: `noset-1280.png`, `set-1200.png`, `set-page-1200.png`.

## Non-blocking notes

1. `components/apps/aoe4-build-order/results.module.css:6` `.scrolledTable { min-width: 30rem }` (540 px here) is wider than the 534 px results column at 1200 and 1280. The Key results table now shows by default, so the default page has a 6 px horizontal scroll in `compare-scroll` even with one short column; before, it showed only after a pin. The class is unchanged by the diff, the wrapper is `overflow-x: auto`, and the ticket asks for a fit only at 1800, so this is not blocking. Worth a backlog item: lower the min-width, or drop it for one run.
2. Out of scope: `docs/aoe4-build-order-ui.md` chart paragraphs still name the pin at lines 135, 143, 157, 176 and 209. Line 135 also says "the Key results `pop-cap` row keeps showing the pinned run's time", a compare-table claim inside a chart paragraph. The ticket assigns these paragraphs to SGS-223, which has merged and left them, so no open ticket owns them; they need a backlog docs item. The implementer listed 157, 176 and 209 but not 135 or 143.
3. `set-open.test.ts:251` loops over four statuses in one test, including `updating`, which its name does not claim. It is harmless, but `it.each` would match the file's other tables.
4. An unavailable member's header reads `<position>. unavailable`, because no name is known for a 404 member. This matches the picker label; the doc does not state it.

## Coverage

- Read in full: `compare.ts`, `compare-panel.tsx`, `set-open.ts`, the page diff, `page-help.tsx` diff, `workbench.module.css` diff, `docs/aoe4-build-order-ui.md` diff, `compare.test.ts`, `compare-panel.test.ts`, `set-open.test.ts` diff, `page-help.test.ts` diff, `aoe4-build-sets-compare.spec.ts`, and every edited spec's diff plus `helpers.ts` diff.
- Ran:
  - `npx tsc --noEmit && npm run lint:dup`: clean.
  - vitest on compare, set-open and page-help: 4 files, 90 tests passed.
  - `npx next build`: succeeded, `/apps/aoe4-build-order` SSG.
  - UI inspection above.
- Not run: the acceptance suite or any spec (acceptance-test's job).
- REPO.md Review checklist: "Every diff" and "AoE4 build order" applied (build, page loaded at 1200/1280/1800, no helper copied from another `lib/aoe4-build-order` module, no Bootstrap/module-CSS mix added). No LSP tool available; callers were found by grep: `ComparePanel` is used only by the page, and `compareRunList` only by the page.

## Required fixes

- [ ] docs/aoe4-build-order-ui.md:217 - (text) replace "A reload restores nothing but the build named by `?s=`, `?n=` or `?b=`." with exactly: "A reload runs only the build or set the address names with `?s=`, `?n=` or `?b=` (the first build when it names none), and restores no run from storage."
- [ ] docs/aoe4-build-order-ui.md:248 - (text) replace "With no earlier result, Results shows its heading and the compare panel (no compare table without a shown result)." with exactly: "With no earlier result, Results shows its heading and the compare panel, which shows no compare table until a run has a result (with a set open, another member's result is enough)."
- [ ] components/apps/aoe4-build-order/page-help.tsx:120 - (text) replace the help-compare paragraph text with exactly: "The key results table lists the builds of a set side by side, one column each, and marks the best value in each row where two or more builds have one. Without a set it lists the one build you are editing."
- [ ] acceptance/aoe4-build-sets-compare.spec.ts:184 - in a mutate scratch, run break (a) `pages/apps/aoe4-build-order.tsx:642` `activePosition={openSet === null ? null : 1}` and break (b) `pages/apps/aoe4-build-order.tsx:213` `compareRunList(setMembers, 1, ...)`. Record claim rows: "(editing) moves with a member switch" failing at `:151` reached from the `:189` call (header 1 keeps `(editing)`), and "keeps each column its own member run" failing at `:163` reached from `:189` (columns read `…` after the switch). Re-point the `:192` "reads … while held" claim row to `:197` (P6 variant).

## Verdict
verdict: REQUEST_CHANGES
tip: b7678d6bf1a19ce97d5c9f259b2d8124e880ae1d
text-only: no
