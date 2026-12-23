# SGS-275 implementer report 7 (rework 1)

- Ticket: SGS-275, branch `sgs-275-hole-uses-combinations`, base `origin/main`
- Tip: `40ea45bc02c16aa61ddae85420c03be85dc362d4` (one commit on e977cb1)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-275-hole-uses-combinations`
- No `origin/<branch>` ref in the checkout before `checkout.sh task`, so no own-commit check applied; the tip stayed e977cb1.

## Files touched

- `components/apps/aoe4-build-order/search-panel.tsx`: line 190 `.map((field) => textField(field))`, so the map index no longer reaches `note`.
- `components/apps/aoe4-build-order/search-panel.test.ts`: new `SearchPanelView text fields` table (4 rows) reading each field block after its input.
- `docs/aoe4-build-order-ui.md`, `lib/aoe4-build-order/search/template.ts`: the replacement text from the checklist, verbatim.
- Ticket: Rework 1 boxes ticked. The checklist's `criterion: new:` line is for the ticket owner to append (not applied here).

## Tests run

- Full `npm test`: 141 files passed, 1 skipped; 4736 passed, 2 skipped. New test fails 4/4 on the old `.map(textField)`.
- No acceptance spec added or edited this pass.
- No pre-existing test edited.

## Doc claims

- docs/aoe4-build-order-ui.md: "a line the template grammar rejects on its own counts nothing (each line is read apart from the others, so a line rejected only for where it sits, such as a block nested too deep, still counts)." True by `template.ts:holeUses`, which runs each line on a fresh state.
- template.ts doc comment: "a line the grammar rejects on its own counts nothing (each line is read apart from the others, so a block nested too deep still counts)." Same code.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` line: `at 40ea45bc02c16aa61ddae85420c03be85dc362d4 da63d013f75cd7f1`

The checks ran in the `mutate-SGS-275` scratch (created with `checkout.sh scratch`, removed after). Provisioning: `bash .../link-node-modules.sh .` and `npm run acceptance:setup` (inside every Playwright break command). This pass's break ran in a fresh `mutate-SGS-275` scratch (provisioned with link-node-modules.sh); the rest of the table is carried from report 5 with line numbers shifted by the 10 lines added to the test file (no row's text changed). `tree-record.py` on the task checkout before and after: status listing empty and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; the two match. Production edits are named by `file:line` of the unbroken line in the task checkout. Where the item has no stated-choice alternative the cell says `-`.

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
| components/apps/aoe4-build-order/search-panel.test.ts:287 | SP:190 `.map((field) => textField(field))` becomes `.map(textField)` (the base behavior: the map index reaches `note`) | - | components/apps/aoe4-build-order/search-panel.test.ts:292 (4 rows, all four fields fail) |
| claim components/apps/aoe4-build-order/search-panel.test.ts:287 each of scoreTimes, floatWeight, floatFrom, floatTo holds only its label and input | same break | - | components/apps/aoe4-build-order/search-panel.test.ts:292 |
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
| components/apps/aoe4-build-order/search-panel.test.ts:299 | see its three assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:300 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:299 1 for no rows | SP:233 a count of null for no rows | - | components/apps/aoe4-build-order/search-panel.test.ts:300 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:299 the row count for one row | SP:233 skip the first row | - | components/apps/aoe4-build-order/search-panel.test.ts:301 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:299 the product for several rows | SP:233 only the first row | - | components/apps/aoe4-build-order/search-panel.test.ts:302 |
| components/apps/aoe4-build-order/search-panel.test.ts:300 | SP:233 a count of null for no rows | - | components/apps/aoe4-build-order/search-panel.test.ts:300 |
| components/apps/aoe4-build-order/search-panel.test.ts:301 | SP:233 skip the first row | - | components/apps/aoe4-build-order/search-panel.test.ts:301 |
| components/apps/aoe4-build-order/search-panel.test.ts:302 | SP:233 only the first row | - | components/apps/aoe4-build-order/search-panel.test.ts:302 |
| components/apps/aoe4-build-order/search-panel.test.ts:305 | see its two assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:307 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:305 shows — for a row with empty values | SP:94 null text becomes `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:307 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:305 sits in the budget field block | SP:206 the note goes to the `seed` field instead of `budget` | - | components/apps/aoe4-build-order/search-panel.test.ts:309 |
| components/apps/aoe4-build-order/search-panel.test.ts:307 | SP:94 null text becomes `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:307 |
| components/apps/aoe4-build-order/search-panel.test.ts:309 | SP:206 the note goes to the `seed` field | - | components/apps/aoe4-build-order/search-panel.test.ts:309 |
| components/apps/aoe4-build-order/search-panel.test.ts:312 | see its two assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:314 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:312 data-fits set when the budget text fits | SP:236 `data-fits` never set | - | components/apps/aoe4-build-order/search-panel.test.ts:314 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:312 data-fits absent when it does not | SP:236 `data-fits="true"` always | - | components/apps/aoe4-build-order/search-panel.test.ts:315 |
| components/apps/aoe4-build-order/search-panel.test.ts:314 | SP:236 `data-fits` never set | - | components/apps/aoe4-build-order/search-panel.test.ts:314 |
| components/apps/aoe4-build-order/search-panel.test.ts:315 | SP:236 `data-fits="true"` always | - | components/apps/aoe4-build-order/search-panel.test.ts:315 |
| components/apps/aoe4-build-order/search-panel.test.ts:325 | SP:95 `toLocaleString('de-DE')` | other locale separators | components/apps/aoe4-build-order/search-panel.test.ts:325 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:325 row `1` | SP:95 a count below 2 reads `0` | - | components/apps/aoe4-build-order/search-panel.test.ts:325 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:325 row `1,234,567` | SP:95 `String(count)` | no separators | components/apps/aoe4-build-order/search-panel.test.ts:325 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:325 row 1e15 with separators | SP:95 `count >= EXPONENT_FORM_ABOVE` (1e15 itself in exponent form) | - | components/apps/aoe4-build-order/search-panel.test.ts:325 |
| components/apps/aoe4-build-order/search-panel.test.ts:328 | see its three assertion rows | - | components/apps/aoe4-build-order/search-panel.test.ts:330 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:328 a count just above 1e15 is in exponent form | SP:95 threshold `1e15 + 5` | - | components/apps/aoe4-build-order/search-panel.test.ts:330 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:328 a typical mantissa row (1.23456e16) | SP:95 `toExponential(0)` | two-digit mantissa | components/apps/aoe4-build-order/search-panel.test.ts:331 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:328 a count that rounds up its mantissa (9.996e20) | SP:95 mantissa from `toFixed(2)` of `count / 10^exp` (`10.00e+20`) | - | components/apps/aoe4-build-order/search-panel.test.ts:330 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:328 a much larger count (1e32) | SP:95 separators for counts below 1e30 only | - | components/apps/aoe4-build-order/search-panel.test.ts:330 |
| components/apps/aoe4-build-order/search-panel.test.ts:330 | SP:95 `toExponential(2).toUpperCase()` | - | components/apps/aoe4-build-order/search-panel.test.ts:330 |
| components/apps/aoe4-build-order/search-panel.test.ts:331 | SP:95 `toExponential(0)` | - | components/apps/aoe4-build-order/search-panel.test.ts:331 |
| components/apps/aoe4-build-order/search-panel.test.ts:332 | SP:95 `(count * 1.01).toExponential(2)` | - | components/apps/aoe4-build-order/search-panel.test.ts:332 |
| components/apps/aoe4-build-order/search-panel.test.ts:335 | SP:94 null returns `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:336 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:335 writes — for null | SP:94 null text becomes `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:336 |
| components/apps/aoe4-build-order/search-panel.test.ts:336 | SP:94 null text becomes `''` | - | components/apps/aoe4-build-order/search-panel.test.ts:336 |
| components/apps/aoe4-build-order/search-panel.test.ts:339 | rows and assertions below | - | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:340 | SP:97 fits only when `count === budget` | - | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:341 | SP:97 `count >= Number(budget)` is not a fit (equality treated as not fitting) | equality as not fitting | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:342 | SP:96 no `trim()` on the budget text | - | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:343 | SP:98 no leading-zero strip, so the text reads `budget of 01500` | - | components/apps/aoe4-build-order/search-panel.test.ts:354 |
| components/apps/aoe4-build-order/search-panel.test.ts:344 | SP:97 `count > Number(budget) + 1` | - | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:345 | SP:97 `count > (Number(budget) \|\| Infinity)` (budget 0 as no budget) | - | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:346 | SP:97 a blank budget skips the integer test | blank budget as unlimited | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:347 | SP:97 regex `/^\d+(\.\d+)?$/` | decimal read as a budget | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:348 | SP:97 `Number.isFinite(Number(budget))` in place of the digits-only regex | `1e3` read as a number | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:349 | SP:97 drop the digits-only regex (`Number('many')` is NaN, so `count > NaN` is false) | - | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:352 | SP:97 `count > Number(budget) + 1` | - | components/apps/aoe4-build-order/search-panel.test.ts:352 |
| components/apps/aoe4-build-order/search-panel.test.ts:354 | SP:97 the non-fit text also reads `, budget of <n>` | - | components/apps/aoe4-build-order/search-panel.test.ts:354 |
| components/apps/aoe4-build-order/search-panel.test.ts:357 | SP:94 null counts as fitting for an integer budget | - | components/apps/aoe4-build-order/search-panel.test.ts:358 |
| components/apps/aoe4-build-order/search-panel.test.ts:358 | SP:94 null counts as fitting for an integer budget | - | components/apps/aoe4-build-order/search-panel.test.ts:358 |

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

No codegen. `npx next build` succeeded. `npx tsc --noEmit` clean, `npm run lint:dup` clean.

## Invariant check

A1, A2, A3 upheld: no game number, payment check, randomness or clock touched.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `search-panel.tsx:190`: `.map(textField)` passed the index as `note`, rendering `0`..`3` under the Score times, Float weight, Float from and Float to fields; test `SearchPanelView text fields`.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 40ea45bc02c16aa61ddae85420c03be85dc362d4
