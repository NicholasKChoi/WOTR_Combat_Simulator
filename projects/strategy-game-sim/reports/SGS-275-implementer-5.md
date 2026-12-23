# SGS-275 implementer report 5

- Ticket: SGS-275 (Feature, aoe4-build-order, risk standard)
- Branch: `sgs-275-hole-uses-combinations`, base `origin/main` (d758cfe)
- Tip: `e977cb12c47d09884916037978f81e16c4bc8bda` (six commits on top of the base)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-275-hole-uses-combinations`
- The checkout did not exist before `checkout.sh task`, so there was no pre-call record or own-commit check.

## Files touched

- `lib/aoe4-build-order/search/template.ts`: exports `holeUses`, `holeValueCount`, `combinationCount`. `useNames`, `textParts`, `readBlockLine`, `readLine` now take `LineState = Pick<ParseState, 'root'|'open'|'uses'>` so `holeUses` runs the parser's own line grammar on a fresh state per line (a rejected line's uses are dropped with it).
- `lib/aoe4-build-order/search/template.test.ts`: `holeUses`, `holeValueCount`, `combinationCount` tables and the parser-agreement tests.
- `components/apps/aoe4-build-order/search-panel.tsx`: `focusedHole` and `onFocusedHoleChange` view props (container holds the state), gutter `data-hole-use` mark, per-row `search-hole-uses`, `Combinations` element (`search-combinations`, `data-fits`) beside the budget field via an optional `note` argument of `textField`, an empty count cell in the labels row, exported pure `combinationSummary(count, budgetText)`.
- `components/apps/aoe4-build-order/search-panel.module.css`: hole row grid gains a 4.5rem count column, `.uses`, `.gutterHoleUse` (info background plus an inset left bar, defined before `.gutterIssue`, so a line with both shows the issue background and the bar).
- `components/apps/aoe4-build-order/search-panel.test.ts`: `view()` defaults for the two new props; hole-use, count, combination and `combinationSummary` tests.
- `acceptance/aoe4-page-search.spec.ts`: describes `hole uses` (3 tests) and `combination count` (2 tests).
- `docs/aoe4-build-order-ui.md`: the hole-row rules after the Holes paragraph; Tab order sentence says the counts take no Tab stop.
- `lib/aoe4-build-order/README.md`: module row lists the three new exports.

## Tests run

- `npx vitest run` template and panel files: 270 passed. Full `npm test` at the tip: 141 files passed, 1 skipped (the pre-existing live blob file); 4732 passed, 2 skipped.
- Invariants encoded: `holeUses` counts exactly what `parseSearchTemplate` records per name (a test walks the parsed template and compares); a rejected line contributes nothing and does not stop later lines; `holeValueCount` equals the value count the parser builds from the same text; combination product is null on any null row; fit statement only for an integer budget at or above the count; the exponent form stays within 0.5%.
- Acceptance spec file edited: `acceptance/aoe4-page-search.spec.ts`. Command (one `run.sh`): `bash .../link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-page-search.spec.ts`. Result at the tip: 32 passed (the 27 existing cases including the three `layout` viewports, plus my 5).
- Pre-existing tests edited: none changed an assertion; `search-panel.test.ts:view` gained the two new prop defaults only (ticket item 4).

## Doc claims

- docs/aoe4-build-order-ui.md: "Each hole row shows how many times the body uses its name, beside its inputs (`search-hole-uses`, `<n> use` or `<n> uses`, `0 uses` for a name the body never uses)". Made true by `search-panel.tsx:HoleRows` and `useCountText`.
- "a line the template grammar rejects counts nothing". `template.ts:holeUses` (catches `LineIssue`, discards that line's uses).
- "A row with an empty name (after trimming) shows no count and highlights nothing, and two rows with the same name show the same count." `HoleRows` (`hole.name.trim() === '' ? null`), `TemplateBody` (`uses.get(focusedName)`, no entry for `''`).
- "The labels row keeps an empty cell for the count column." `HoleRows` labels row, two empty spans.
- "While any of a row's three inputs or its Remove button has focus, the body's gutter marks every line that uses the row's name (`data-hole-use` ...); moving focus out of the row, or pressing Remove, clears the marks, and moving between the row's own controls keeps them." Row `onFocus`/`onBlur` and the Remove `onClick` in `HoleRows`; Playwright `hole uses` tests.
- "The marks follow the text in the body, not the last run, and they set no invalid state on the body or its gutter." `TemplateBody` computes from `uses` of the live `body`; `data-invalid` and `aria-invalid` still read `marks.bodyLines` only (panel test lines 248-251).
- "Beside the Budget field, `search-combinations` shows ... `1` with no rows, or `—` when any row's values are empty or do not parse (a row with no name and no values counts as a row)." `Combinations`, `combinationCount`, `holeValueCount`.
- "A count up to 1e15 is shown with thousands separators; a larger one is shown as a mantissa and exponent such as `1.23e+16`." `combinationSummary` (`toLocaleString('en-US')`, `toExponential(2)` above `EXPONENT_FORM_ABOVE`).
- "When the Budget text is a whole number (decimal digits only after trimming) and the count is at or below it, the element carries `data-fits="true"` and its text says every combination fits in that budget; otherwise it has no `data-fits` and no such statement." `combinationSummary`.
- "The hole use counts and the combination count are plain text and take no Tab stop." Panel test line 274 and the unchanged Tab order test.
- lib/aoe4-build-order/README.md: `holeUses` "(where a body uses each name, read with the parser's own line grammar)", `holeValueCount` "(how many values a values text gives, through the parser's `holeValues`)", `combinationCount` "(the product of those counts over the form's rows)". `template.ts` lines 440-480.

## Pinned outputs

None pinned from an engine; the fixed texts are this ticket's own (`3 uses`, `1 use`, `0 uses`, `—`).

## Mutation checks

`mutation-items.sh` line: `at e977cb12c47d09884916037978f81e16c4bc8bda a2fc9019ab89a83a`

The checks ran in the `mutate-SGS-275` scratch (created with `checkout.sh scratch`, removed after). Provisioning: `bash .../link-node-modules.sh .` and `npm run acceptance:setup` (inside every Playwright break command). `tree-record.py` on the task checkout before and after: status listing empty (clean tree) and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; the two match. Production edits are named by `file:line` of the unbroken line in the task checkout. Where the item has no stated-choice alternative the cell says `-`.

`TS` = `lib/aoe4-build-order/search/template.ts`, `SP` = `components/apps/aoe4-build-order/search-panel.tsx`, `CSS` = `components/apps/aoe4-build-order/search-panel.module.css`.

### lib/aoe4-build-order/search/template.test.ts

| item | break | alternative | failing line |
|------|-------|-------------|--------------|
| lib/aoe4-build-order/search/template.test.ts:570 | TS:452 `entry.count += 1` becomes `entry.count = entry.lines.length` | own regex tokenizer for names (TS:444 replaced by a `[A-Za-z][A-Za-z0-9]*` scan) | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 an empty body gives an empty map | TS return of `found` also holds an entry for `''` | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 two uses on a line count 2 and list the line once | TS:451 drop the `!== line` check | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 `{N*N}` counts 2 | TS:452 count = number of lines | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 `@{T}` is a use of T | TS:297 skip `useNames` when `raw[open - 1] === '@'` | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 an `#if` expression counts on its own line and a line inside the block on its own | TS:451 `lines.unshift(line)` (order reversed, so the `#if` row reads [2,1]); and TS:423 skip `useNames` for `#if` | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 a `#repeat` expression counts on its own line | TS:423 skip `useNames` for `#repeat` | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 a line in a `#repeat` is listed once however many copies it writes | `holeUses` tracks `#repeat` depth and adds 3 per use inside | expanding repeats (counting each copy) | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 `#search` contributes nothing | TS:433 parse `#search` lines as text (`head !== '#search'` in the `startsWith('#')` test) | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 `#end` contributes nothing | TS:415 the `#end` branch calls `textParts` and does not throw | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 other `#` lines contribute nothing | TS:433 parse every `#` line except `#search` as text | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 a name used on several lines lists them ascending | TS:451 `unshift` | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 an undeclared name still has an entry | TS:450 skip names with no `#search hole` line in the body | declared-names-only map | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 a keyword and a number are not names | TS:444 regex tokenizer | own tokenizer | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 an unclosed `{` drops its line including a use before it | TS:446 do not return on a rejected line (partial uses kept) | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 a bad expression drops its earlier uses | TS:446 keep partial uses | - | lib/aoe4-build-order/search/template.test.ts:570 |
| claim lib/aoe4-build-order/search/template.test.ts:570 an `#if` with no expression drops only itself | TS:446 stop scanning at the first rejected line | - | lib/aoe4-build-order/search/template.test.ts:570 |
| lib/aoe4-build-order/search/template.test.ts:573 | see its two assertion rows | - | lib/aoe4-build-order/search/template.test.ts:587 |
| claim lib/aoe4-build-order/search/template.test.ts:573 every name the parser records is counted | TS:452 count = number of lines | - | lib/aoe4-build-order/search/template.test.ts:587 |
| claim lib/aoe4-build-order/search/template.test.ts:573 the counts agree with the parser, not an own tokenizer | TS:444 regex tokenizer | own tokenizer (counts `and`, `or`, `start`, `sheep`) | lib/aoe4-build-order/search/template.test.ts:587 |
| lib/aoe4-build-order/search/template.test.ts:586 | test fixture: `'#if B'` becomes `'#if N'` (the parsed counts no longer match the pinned fixture) | - | lib/aoe4-build-order/search/template.test.ts:586 |
| lib/aoe4-build-order/search/template.test.ts:587 | TS:444 regex tokenizer | own tokenizer | lib/aoe4-build-order/search/template.test.ts:587 |
| lib/aoe4-build-order/search/template.test.ts:601 | TS:174 `Math.floor((to - from) / step) + 1` becomes `... / step)` | - | lib/aoe4-build-order/search/template.test.ts:601 |
| claim lib/aoe4-build-order/search/template.test.ts:601 `6..25` gives 20 | TS:174 off by one | - | lib/aoe4-build-order/search/template.test.ts:601 |
| claim lib/aoe4-build-order/search/template.test.ts:601 `0..300 step 60` gives 6 | TS:174 divide by 1 (step ignored) | - | lib/aoe4-build-order/search/template.test.ts:601 |
| claim lib/aoe4-build-order/search/template.test.ts:601 `0,240,300` gives 3 | TS:188 `[...seen].slice(1)` | - | lib/aoe4-build-order/search/template.test.ts:601 |
| claim lib/aoe4-build-order/search/template.test.ts:601 `0, 240, 300` gives 3 | TS:180 read only `spec[0]` | - | lib/aoe4-build-order/search/template.test.ts:601 |
| claim lib/aoe4-build-order/search/template.test.ts:601 `1..100` gives 100 | TS:175 `count >= LIMITS.values` | - | lib/aoe4-build-order/search/template.test.ts:601 |
| lib/aoe4-build-order/search/template.test.ts:602 | TS:462 reimplement the range count as `end - start + 1` when a step follows (the parser still gives the true count) | holeValueCount re-implementing the grammar | lib/aoe4-build-order/search/template.test.ts:602 |
| lib/aoe4-build-order/search/template.test.ts:605 | TS:466 `catch` returns 0 instead of null | - | lib/aoe4-build-order/search/template.test.ts:606 |
| claim lib/aoe4-build-order/search/template.test.ts:605 `10..5` gives null | TS:172 delete the end-before-start check | - | lib/aoe4-build-order/search/template.test.ts:606 |
| claim lib/aoe4-build-order/search/template.test.ts:605 `5..5 step 0` gives null | TS:173 delete the step check | - | lib/aoe4-build-order/search/template.test.ts:606 |
| claim lib/aoe4-build-order/search/template.test.ts:605 a duplicate list value gives null | TS:185 delete the duplicate check | - | lib/aoe4-build-order/search/template.test.ts:606 |
| claim lib/aoe4-build-order/search/template.test.ts:605 `1.5,2` (a non-integer) gives null | TS:138 drop the INTEGER and safe-integer test | - | lib/aoe4-build-order/search/template.test.ts:606 |
| claim lib/aoe4-build-order/search/template.test.ts:605 `abc` gives null | TS:138 drop the INTEGER and safe-integer test | - | lib/aoe4-build-order/search/template.test.ts:606 |
| claim lib/aoe4-build-order/search/template.test.ts:605 `1..101` gives null | TS:175 limit raised to 1000 | - | lib/aoe4-build-order/search/template.test.ts:606 |
| claim lib/aoe4-build-order/search/template.test.ts:605 an empty text gives null | TS:138 drop the INTEGER test (`''` reads as 0) | - | lib/aoe4-build-order/search/template.test.ts:606 |
| claim lib/aoe4-build-order/search/template.test.ts:605 a blank text gives null | TS:138 drop the INTEGER test | - | lib/aoe4-build-order/search/template.test.ts:606 |
| lib/aoe4-build-order/search/template.test.ts:606 | TS:466 `catch` returns 0 | - | lib/aoe4-build-order/search/template.test.ts:606 |
| lib/aoe4-build-order/search/template.test.ts:620 | TS:472 skip the first row (`valuesTexts.slice(1)`) | - | lib/aoe4-build-order/search/template.test.ts:620 |
| claim lib/aoe4-build-order/search/template.test.ts:620 no rows gives 1 | TS:471 `return null` for an empty list | - | lib/aoe4-build-order/search/template.test.ts:620 |
| claim lib/aoe4-build-order/search/template.test.ts:620 the product over several rows | TS:475 `product += count` | sum instead of product | lib/aoe4-build-order/search/template.test.ts:620 |
| claim lib/aoe4-build-order/search/template.test.ts:620 null when the first row is null | TS:474 ignore a null at index 0 | - | lib/aoe4-build-order/search/template.test.ts:620 |
| claim lib/aoe4-build-order/search/template.test.ts:620 null when a middle row is null | TS:474 ignore a null at index 1 of 3 | - | lib/aoe4-build-order/search/template.test.ts:620 |
| claim lib/aoe4-build-order/search/template.test.ts:620 null when the last row is null | TS:474 ignore a null at the last index | - | lib/aoe4-build-order/search/template.test.ts:620 |
| claim lib/aoe4-build-order/search/template.test.ts:620 a product above 1e15 is a number, not null | TS:476 `return product > 1e15 ? null : product` | - | lib/aoe4-build-order/search/template.test.ts:620 |

### components/apps/aoe4-build-order/search-panel.test.ts

| item | break | alternative | failing line |
|------|-------|-------------|--------------|
| components/apps/aoe4-build-order/search-panel.test.ts:248 | SP:312 name from row 0 instead of the focused row | - | components/apps/aoe4-build-order/search-panel.test.ts:248 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:248 marks exactly the lines `holeUses` lists for the row's trimmed name | SP:312 drop `.trim()` | untrimmed name | components/apps/aoe4-build-order/search-panel.test.ts:248 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:248 no mark for an empty-name row | SP:313 an empty name marks every line | - | components/apps/aoe4-build-order/search-panel.test.ts:248 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:248 no mark for a name with no use | SP:313 a name with no entry marks every line | - | components/apps/aoe4-build-order/search-panel.test.ts:248 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:248 no mark for an index with no row | SP:312 fall back to row 0 when the index has no row | - | components/apps/aoe4-build-order/search-panel.test.ts:248 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:248 no mark with no focus | SP:312 `focusedHole ?? 0` | - | components/apps/aoe4-build-order/search-panel.test.ts:248 |
| components/apps/aoe4-build-order/search-panel.test.ts:249 | SP:327 `data-issue` also set on hole-use lines | - | components/apps/aoe4-build-order/search-panel.test.ts:249 |
| components/apps/aoe4-build-order/search-panel.test.ts:250 | SP textarea `aria-invalid` also true when `useLines.size > 0` | - | components/apps/aoe4-build-order/search-panel.test.ts:250 |
| components/apps/aoe4-build-order/search-panel.test.ts:251 | SP gutter `data-invalid` also true when `useLines.size > 0` | - | components/apps/aoe4-build-order/search-panel.test.ts:251 |
| components/apps/aoe4-build-order/search-panel.test.ts:254 | see its two assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:260 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:254 a line with an issue and a hole use shows both attributes | SP:328 `data-hole-use` only when the line has no issue | - | components/apps/aoe4-build-order/search-panel.test.ts:260 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:254 only the hole-use lines carry the use mark | SP:328 `data-hole-use={invalid(true)}` | - | components/apps/aoe4-build-order/search-panel.test.ts:260 |
| components/apps/aoe4-build-order/search-panel.test.ts:259 | SP gutter renders `lineCount + 1` spans | - | components/apps/aoe4-build-order/search-panel.test.ts:259 |
| components/apps/aoe4-build-order/search-panel.test.ts:260 | SP:328 `data-hole-use` only when the line has no issue | - | components/apps/aoe4-build-order/search-panel.test.ts:260 |
| components/apps/aoe4-build-order/search-panel.test.ts:265 | see its two assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:266 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:265 the marks follow the body text it is given | SP:149 `holeUses('start -> sheep')` | uses from a fixed body | components/apps/aoe4-build-order/search-panel.test.ts:266 |
| components/apps/aoe4-build-order/search-panel.test.ts:266 | SP:149 `holeUses('start -> sheep')` | - | components/apps/aoe4-build-order/search-panel.test.ts:266 |
| components/apps/aoe4-build-order/search-panel.test.ts:267 | SP:313 `lines.slice(0, 1)` (first use line only) | - | components/apps/aoe4-build-order/search-panel.test.ts:267 |
| components/apps/aoe4-build-order/search-panel.test.ts:270 | see its assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:272 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:270 each row shows its name use count | SP:286 `lines.length` instead of `count` | - | components/apps/aoe4-build-order/search-panel.test.ts:272 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:270 0 uses included | SP:286 hide the text when the count is 0 | - | components/apps/aoe4-build-order/search-panel.test.ts:272 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:270 the same count for a repeated name | SP:286 a later row with an already-seen name shows 0 | - | components/apps/aoe4-build-order/search-panel.test.ts:272 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:270 none for an empty name | SP:286 show `0 uses` for an empty name | - | components/apps/aoe4-build-order/search-panel.test.ts:272 |
| components/apps/aoe4-build-order/search-panel.test.ts:272 | SP:286 `lines.length` instead of `count` | - | components/apps/aoe4-build-order/search-panel.test.ts:272 |
| components/apps/aoe4-build-order/search-panel.test.ts:273 | SP:`useCountText` always `uses` | - | components/apps/aoe4-build-order/search-panel.test.ts:273 |
| components/apps/aoe4-build-order/search-panel.test.ts:274 | SP:285 `tabIndex={0}` on the count span | - | components/apps/aoe4-build-order/search-panel.test.ts:274 |
| components/apps/aoe4-build-order/search-panel.test.ts:277 | see its two assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:281 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:277 no label text added | SP:262 the new cell reads `Uses` | - | components/apps/aoe4-build-order/search-panel.test.ts:281 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:277 an empty cell for the count column | SP:263 delete one empty span | - | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:281 | SP:262 the new cell reads `Uses` | - | components/apps/aoe4-build-order/search-panel.test.ts:281 |
| components/apps/aoe4-build-order/search-panel.test.ts:282 | SP:263 delete one empty span | - | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:289 | see its three assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:290 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:289 1 for no rows | SP:233 a count of null for no rows | - | components/apps/aoe4-build-order/search-panel.test.ts:290 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:289 the row count for one row | SP:233 skip the first row | - | components/apps/aoe4-build-order/search-panel.test.ts:291 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:289 the product for several rows | SP:233 only the first row | - | components/apps/aoe4-build-order/search-panel.test.ts:292 |
| components/apps/aoe4-build-order/search-panel.test.ts:290 | SP:233 a count of null for no rows | - | components/apps/aoe4-build-order/search-panel.test.ts:290 |
| components/apps/aoe4-build-order/search-panel.test.ts:291 | SP:233 skip the first row | - | components/apps/aoe4-build-order/search-panel.test.ts:291 |
| components/apps/aoe4-build-order/search-panel.test.ts:292 | SP:233 only the first row | - | components/apps/aoe4-build-order/search-panel.test.ts:292 |
| components/apps/aoe4-build-order/search-panel.test.ts:295 | see its two assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:297 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:295 shows — for a row with empty values | SP:94 null text becomes `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:297 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:295 sits in the budget field block | SP:206 the note goes to the `seed` field instead of `budget` | - | components/apps/aoe4-build-order/search-panel.test.ts:299 |
| components/apps/aoe4-build-order/search-panel.test.ts:297 | SP:94 null text becomes `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:297 |
| components/apps/aoe4-build-order/search-panel.test.ts:299 | SP:206 the note goes to the `seed` field | - | components/apps/aoe4-build-order/search-panel.test.ts:299 |
| components/apps/aoe4-build-order/search-panel.test.ts:302 | see its two assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:304 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:302 data-fits set when the budget text fits | SP:236 `data-fits` never set | - | components/apps/aoe4-build-order/search-panel.test.ts:304 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:302 data-fits absent when it does not | SP:236 `data-fits="true"` always | - | components/apps/aoe4-build-order/search-panel.test.ts:305 |
| components/apps/aoe4-build-order/search-panel.test.ts:304 | SP:236 `data-fits` never set | - | components/apps/aoe4-build-order/search-panel.test.ts:304 |
| components/apps/aoe4-build-order/search-panel.test.ts:305 | SP:236 `data-fits="true"` always | - | components/apps/aoe4-build-order/search-panel.test.ts:305 |
| components/apps/aoe4-build-order/search-panel.test.ts:315 | SP:95 `toLocaleString('de-DE')` | other locale separators | components/apps/aoe4-build-order/search-panel.test.ts:315 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:315 row `1` | SP:95 a count below 2 reads `0` | - | components/apps/aoe4-build-order/search-panel.test.ts:315 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:315 row `1,234,567` | SP:95 `String(count)` | no separators | components/apps/aoe4-build-order/search-panel.test.ts:315 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:315 row 1e15 with separators | SP:95 `count >= EXPONENT_FORM_ABOVE` (1e15 itself in exponent form) | - | components/apps/aoe4-build-order/search-panel.test.ts:315 |
| components/apps/aoe4-build-order/search-panel.test.ts:318 | see its three assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:320 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:318 a count just above 1e15 is in exponent form | SP:95 threshold `1e15 + 5` | - | components/apps/aoe4-build-order/search-panel.test.ts:320 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:318 a typical mantissa row (1.23456e16) | SP:95 `toExponential(0)` | two-digit mantissa | components/apps/aoe4-build-order/search-panel.test.ts:321 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:318 a count that rounds up its mantissa (9.996e20) | SP:95 mantissa from `toFixed(2)` of `count / 10^exp` (`10.00e+20`) | - | components/apps/aoe4-build-order/search-panel.test.ts:320 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:318 a much larger count (1e32) | SP:95 separators for counts below 1e30 only | - | components/apps/aoe4-build-order/search-panel.test.ts:320 |
| components/apps/aoe4-build-order/search-panel.test.ts:320 | SP:95 `toExponential(2).toUpperCase()` | - | components/apps/aoe4-build-order/search-panel.test.ts:320 |
| components/apps/aoe4-build-order/search-panel.test.ts:321 | SP:95 `toExponential(0)` | - | components/apps/aoe4-build-order/search-panel.test.ts:321 |
| components/apps/aoe4-build-order/search-panel.test.ts:322 | SP:95 `(count * 1.01).toExponential(2)` | - | components/apps/aoe4-build-order/search-panel.test.ts:322 |
| components/apps/aoe4-build-order/search-panel.test.ts:325 | SP:94 null returns `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:326 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:325 writes — for null | SP:94 null text becomes `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:326 |
| components/apps/aoe4-build-order/search-panel.test.ts:326 | SP:94 null text becomes `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:326 |
| components/apps/aoe4-build-order/search-panel.test.ts:329 | rows and assertions below | - | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:330 | SP:97 fits only when `count === budget` | - | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:331 | SP:97 `count >= Number(budget)` is not a fit (equality treated as not fitting) | equality as not fitting | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:332 | SP:96 no `trim()` on the budget text | - | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:333 | SP:98 no leading-zero strip, so the text reads `budget of 01500` | - | components/apps/aoe4-build-order/search-panel.test.ts:344 |
| components/apps/aoe4-build-order/search-panel.test.ts:334 | SP:97 `count > Number(budget) + 1` | - | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:335 | SP:97 `count > (Number(budget) \|\| Infinity)` (budget 0 as no budget) | - | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:336 | SP:97 a blank budget skips the integer test | blank budget as unlimited | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:337 | SP:97 regex `/^\d+(\.\d+)?$/` | decimal read as a budget | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:338 | SP:97 `Number.isFinite(Number(budget))` in place of the digits-only regex | `1e3` read as a number | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:339 | SP:97 drop the digits-only regex (`Number('many')` is NaN, so `count > NaN` is false) | - | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:342 | SP:97 `count > Number(budget) + 1` | - | components/apps/aoe4-build-order/search-panel.test.ts:342 |
| components/apps/aoe4-build-order/search-panel.test.ts:344 | SP:97 the non-fit text also reads `, budget of <n>` | - | components/apps/aoe4-build-order/search-panel.test.ts:344 |
| components/apps/aoe4-build-order/search-panel.test.ts:347 | SP:94 null counts as fitting for an integer budget | - | components/apps/aoe4-build-order/search-panel.test.ts:348 |
| components/apps/aoe4-build-order/search-panel.test.ts:348 | SP:94 null counts as fitting for an integer budget | - | components/apps/aoe4-build-order/search-panel.test.ts:348 |

### acceptance/aoe4-page-search.spec.ts

| item | break | alternative | failing line |
|------|-------|-------------|--------------|
| acceptance/aoe4-page-search.spec.ts:705 | see its assertion rows | - | acceptance/aoe4-page-search.spec.ts:718 |
| claim acceptance/aoe4-page-search.spec.ts:705 focusing a hole row marks the body lines that use it | SP:271 empty `onFocus` | - | acceptance/aoe4-page-search.spec.ts:718 |
| claim acceptance/aoe4-page-search.spec.ts:705 in a colour of its own | CSS:59 delete the `.gutterHoleUse` background | - | acceptance/aoe4-page-search.spec.ts:721 |
| claim acceptance/aoe4-page-search.spec.ts:705 leaving the row updates them | SP:272 blur does not clear when focus goes to the body textarea | - | acceptance/aoe4-page-search.spec.ts:731 |
| claim acceptance/aoe4-page-search.spec.ts:705 editing the body updates them | SP:149 `holeUses` memoised on `focusedHole` only | stale uses | acceptance/aoe4-page-search.spec.ts:738 |
| acceptance/aoe4-page-search.spec.ts:711 | SP:211 the issue list shows only past 99 issues | - | acceptance/aoe4-page-search.spec.ts:711 |
| acceptance/aoe4-page-search.spec.ts:712 | SP:327 `data-issue` never set | - | acceptance/aoe4-page-search.spec.ts:712 |
| acceptance/aoe4-page-search.spec.ts:713 | spec fixture: the V line pattern drops the `#if V + V` line | - | acceptance/aoe4-page-search.spec.ts:713 |
| acceptance/aoe4-page-search.spec.ts:714 | spec fixture: the W line pattern also matches `#end` | - | acceptance/aoe4-page-search.spec.ts:714 |
| acceptance/aoe4-page-search.spec.ts:716 | SP:312 `focusedHole ?? 0` (no focus marks row 0) | - | acceptance/aoe4-page-search.spec.ts:716 |
| acceptance/aoe4-page-search.spec.ts:718 | SP:271 empty `onFocus` | - | acceptance/aoe4-page-search.spec.ts:718 |
| acceptance/aoe4-page-search.spec.ts:721 | CSS:59 delete the `.gutterHoleUse` background; and use the issue colour as its background | - | acceptance/aoe4-page-search.spec.ts:721 |
| acceptance/aoe4-page-search.spec.ts:724 | SP:271 `onFocus` ignores the name input | - | acceptance/aoe4-page-search.spec.ts:724 |
| acceptance/aoe4-page-search.spec.ts:726 | SP:271 `onFocus` ignores the start input | - | acceptance/aoe4-page-search.spec.ts:726 |
| acceptance/aoe4-page-search.spec.ts:728 | SP:271 `onFocus` always sets row 0 | - | acceptance/aoe4-page-search.spec.ts:728 |
| acceptance/aoe4-page-search.spec.ts:731 | SP:272 blur does not clear when focus goes to the body textarea | - | acceptance/aoe4-page-search.spec.ts:731 |
| acceptance/aoe4-page-search.spec.ts:738 | SP:149 `holeUses` memoised on `focusedHole` only | stale uses | acceptance/aoe4-page-search.spec.ts:738 |
| acceptance/aoe4-page-search.spec.ts:741 | see its assertion rows | - | acceptance/aoe4-page-search.spec.ts:751 |
| claim acceptance/aoe4-page-search.spec.ts:741 pressing Remove clears the marks, so the row moving up is not marked | SP:294 delete `onFocusedHoleChange(null)` from the Remove click | index left pointing at the moved row | acceptance/aoe4-page-search.spec.ts:751 |
| acceptance/aoe4-page-search.spec.ts:747 | SP:271 empty `onFocus` | - | acceptance/aoe4-page-search.spec.ts:747 |
| acceptance/aoe4-page-search.spec.ts:749 | SP:295 Remove does not call `removeHole` | - | acceptance/aoe4-page-search.spec.ts:749 |
| acceptance/aoe4-page-search.spec.ts:750 | `removeHole` removes the last row, not the indexed one | - | acceptance/aoe4-page-search.spec.ts:750 |
| acceptance/aoe4-page-search.spec.ts:751 | SP:294 delete `onFocusedHoleChange(null)` from the Remove click | - | acceptance/aoe4-page-search.spec.ts:751 |
| acceptance/aoe4-page-search.spec.ts:754 | see its assertion rows | - | acceptance/aoe4-page-search.spec.ts:760 |
| claim acceptance/aoe4-page-search.spec.ts:754 each row shows its name use count | SP:286 `lines.length` instead of `count` | - | acceptance/aoe4-page-search.spec.ts:760 |
| claim acceptance/aoe4-page-search.spec.ts:754 the same for a repeated name | SP:286 a later row with an already-seen name shows 0 | - | acceptance/aoe4-page-search.spec.ts:760 |
| claim acceptance/aoe4-page-search.spec.ts:754 0 for a name the body never uses | SP:286 hide the text when the count is 0 | - | acceptance/aoe4-page-search.spec.ts:762 |
| claim acceptance/aoe4-page-search.spec.ts:754 which highlights nothing | SP:313 a name with no entry marks every line | - | acceptance/aoe4-page-search.spec.ts:764 |
| acceptance/aoe4-page-search.spec.ts:760 | SP:286 `lines.length` instead of `count` | - | acceptance/aoe4-page-search.spec.ts:760 |
| acceptance/aoe4-page-search.spec.ts:762 | SP:286 hide the text when the count is 0 | - | acceptance/aoe4-page-search.spec.ts:762 |
| acceptance/aoe4-page-search.spec.ts:764 | SP:313 a name with no entry marks every line | - | acceptance/aoe4-page-search.spec.ts:764 |
| acceptance/aoe4-page-search.spec.ts:766 | SP:286 show `0 uses` for an empty name | - | acceptance/aoe4-page-search.spec.ts:766 |
| acceptance/aoe4-page-search.spec.ts:771 | see its assertion rows | - | acceptance/aoe4-page-search.spec.ts:777 |
| claim acceptance/aoe4-page-search.spec.ts:771 follows the rows values | TS:475 `product += count` | sum instead of product | acceptance/aoe4-page-search.spec.ts:777 |
| claim acceptance/aoe4-page-search.spec.ts:771 follows a change of one row's values | SP:233 count memoised on the length of each values text | stale count | acceptance/aoe4-page-search.spec.ts:788 |
| claim acceptance/aoe4-page-search.spec.ts:771 says every combination fits only while the integer budget is at or above it | SP:98 equality treated as not fitting | equality as not fitting | acceptance/aoe4-page-search.spec.ts:785 |
| claim acceptance/aoe4-page-search.spec.ts:771 reads — for a row with no values | SP:94 null text becomes `''` | - | acceptance/aoe4-page-search.spec.ts:790 |
| acceptance/aoe4-page-search.spec.ts:777 | TS:475 `product += count` | - | acceptance/aoe4-page-search.spec.ts:777 |
| acceptance/aoe4-page-search.spec.ts:778 | SP:236 `data-fits` never set | - | acceptance/aoe4-page-search.spec.ts:778 |
| acceptance/aoe4-page-search.spec.ts:779 | SP:98 the fit text omits the budget value | - | acceptance/aoe4-page-search.spec.ts:779 |
| acceptance/aoe4-page-search.spec.ts:782 | SP:236 `data-fits="true"` always | - | acceptance/aoe4-page-search.spec.ts:782 |
| acceptance/aoe4-page-search.spec.ts:783 | SP:97 the non-fit text also names the budget | - | acceptance/aoe4-page-search.spec.ts:783 |
| acceptance/aoe4-page-search.spec.ts:785 | SP:97 `count >= Number(budget)` is not a fit | equality as not fitting | acceptance/aoe4-page-search.spec.ts:785 |
| acceptance/aoe4-page-search.spec.ts:788 | SP:233 count memoised on the length of each values text | - | acceptance/aoe4-page-search.spec.ts:788 |
| acceptance/aoe4-page-search.spec.ts:790 | SP:94 null text becomes `''` | - | acceptance/aoe4-page-search.spec.ts:790 |
| acceptance/aoe4-page-search.spec.ts:791 | SP:94 null counts as fitting for an integer budget | - | acceptance/aoe4-page-search.spec.ts:791 |
| acceptance/aoe4-page-search.spec.ts:794 | CSS:18 `.uses` gets `min-width: 80rem`, so the panel overflows | - | acceptance/aoe4-page-search.spec.ts:807 |

Spec line numbers above are the lines of the final file; the Playwright breaks printed them from the run on the tip's spec.

## Codegen, build, lint

- codegen: not set for this repo.
- build: `npx next build` (whole module) succeeded (before the last test-only commits; no production file changed after).
- lint: `npx tsc --noEmit && npm run lint:dup` clean, 0 clones in both jscpd configs, at the tip.
- No stage skipped. No acceptance spec lacked a single-file invocation.

## Invariant check

- A1: no game number read or added.
- A2: no payment path touched.
- A3: pure functions, no randomness or clock.
- Bounded input: `holeValueCount` goes through the parser's 100-value limit; `holeUses` runs once per render over the body text the textarea already bounds.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `holeValueCount` first had a blank-text guard that `holeValues` already covers (blank gives a directive issue), and `TemplateBody` had an empty-name guard that `Map.get('')` already covers; both removed as dead code after the mutation pass. A test rewrite followed: the `1..5 step 0` row was kept only as `5..5 step 0`, because the 100-value limit alone rejects `1..5 step 0`, so no break of the step check could fail that row.
- The focus test originally filled the body after the rows, so a blur-clears break failed an earlier assertion; the body is now filled first.

## Out-of-scope findings

None.

## Notes for review

- Focus clearing: the row's `onBlur` clears without checking `relatedTarget`. Moving between the row's own controls blurs and then focuses within the same event turn, so React ends on the same index; the Playwright test confirms the marks stay across name, values and start.
- `data-fits` text for a fit reads `<count>, every combination fits in the budget of <n>`; a non-fit shows the count alone.
- The panel shows `Combinations: ` before the `search-combinations` element so the number has a label; the element's own text is only the count and fit statement.
- Docs: no statement elsewhere changed; the architecture overview row was left as ticket scope says.

## Verdict
verdict: needs_review
tip: e977cb12c47d09884916037978f81e16c4bc8bda
