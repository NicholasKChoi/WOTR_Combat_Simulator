# SGS-253 implementer report 6

- Ticket: SGS-253 (Search form model), risk standard
- Branch: `sgs-253-search-form-model`, base `origin/main` (53133dbb)
- Tip: `29e520f8a5f15316deb0bdd3607021d587153c9f` (4 commits on the base: feature, then three test-only commits)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-253-search-form-model`

## Files touched

- `lib/aoe4-build-order/search/template.ts`: new `readSearchDirectives` and `SearchDirective`; `parseSearchTemplate` reads its `#search` lines through it (same signature, results, messages and issue lines); `SPEND_CATEGORIES` now exported and typed `readonly SpendCategory[]`; new `isSpendCategory` guard that `readScore` uses (drops the old `as SpendCategory` cast); `readSetting` takes the argument text.
- `lib/aoe4-build-order/search/template-form.ts` (new): `SearchFormHole`, `SearchForm`, `DEFAULT_SEARCH_FORM`, `searchFormLines`, `composeSearchTemplate`, `importSearchDirectives`, `TemplateIssueLocation`, `locateTemplateIssue`, `bodyIssueMessage`. `searchFormLines` and `locateTemplateIssue` share one private `formLayout`, so the line order, the skip rules and the located field cannot drift.
- `lib/aoe4-build-order/search/template-form.test.ts` (new): 88 tests.
- `lib/aoe4-build-order/search/template.test.ts`: three new tests (`readSearchDirectives` cases and the original-lines pin). No existing assertion touched.

## Tests

- `npx vitest run lib/aoe4-build-order/search` at the tip: 9 files, 446 passed, 0 failed.
- Full `npm test` ran on the first commit (124 files passed, 1 skipped, 4130 passed, 2 skipped; the 2 skips are the known `blob-build-store.live.test.ts` skips). Later commits changed only `template-form.test.ts` and `template.test.ts`, which the search run above covers.
- No acceptance spec file added or edited.
- Invariants encoded: defaults agree with the parser (a default changing alone fails); one form field is one template line; body line n is template line formLines + n; import leaves unreadable lines in the body and reports them at their body line; later single-valued line wins; hole replaced in place or appended; import does not mutate its input; every parser issue code is located at its field or body line; the float line follows the five ordered rules; `bodyIssueMessage` rewrites only line numbers past the form lines, for body-located and form-located issues alike; the shipped example templates round-trip.
- `parseSearchTemplate` unchanged in behavior: all existing `template.test.ts` and search tests pass, no assertion edited.
- Parser note from the gate (safe-integer-range time message): handled in rule 4 by the regex alternative `^time '(.*)' is past`; row "a safe-integer overflow in floatTo".

## Pre-existing tests edited

None.

## Doc claims

- `template.ts` `SearchDirective`: "A `#search` line: its 1-based line, the word after `#search` (empty when none) and the rest of the line, trimmed." True of `readSearchDirectives` (`word` defaults to `''`, `args` is `trimmed.replace(/^\S+\s*\S*\s*/, '')`).
- `template.ts` `readSearchDirectives`: "Splits a text into its `#search` lines, wherever they sit, and every other line unmodified and in order." The test at `template.test.ts:460` pins a directive inside `#if`, untrimmed rest lines and order.
- `template-form.ts` header: "writes its fields as `#search` lines, joins them to a template body, reads `#search` lines back into the form and maps parser issues to a field or body line." Matches the five exports.
- `SearchFormHole` doc: "`values` is `5..10`, `4..24 step 2` or `0,240,300`; an empty `start` means the first value." Values text is passed through to the parser untouched; the parser's rule for `start` is `let start = values[0]` (`template.ts` `readHole`).
- `SearchForm` doc: "Every field is the text as typed; the parser decides validity at Run." `searchFormLines` only trims and collapses whitespace; no value validation.
- `DEFAULT_SEARCH_FORM` doc: "The values the parser uses for a template that omits the line." Pinned by the test at `template-form.test.ts:42`.
- `formLayout` doc: "The `#search` line each set field writes, in order, with the field it came from; the float line is located at `floatWeight` first." True: its entry has field `floatWeight`, which `locateTemplateIssue` refines with `floatField`.
- `searchFormLines` doc: "One `#search` line per set field, in the order name, holes, duration, score, float, ages, stall, budget, seed." Pinned by `template-form.test.ts:56`.
- `composeSearchTemplate` doc: "The form lines then the body; body line `n` is template line `formLines + n`." Pinned by `template-form.test.ts:119-120`.
- `importSearchDirectives` doc: "Moves each readable `#search` line of the body into its form field; an unreadable line stays in the body and is reported at its body line." Pinned by `template-form.test.ts:140-142` and `167-169`.
- Comment above `floatField`: "The parser's float messages point at a token, not at a form field; an empty field shifts the tokens, so it is checked first." True: `floatField` checks empty fields first (row "an empty floatFrom" and the real message `expected a time as m:ss, got 'to'`).
- `locateTemplateIssue` doc: "Maps an issue on the composed template to the form field or body line it came from."
- `bodyIssueMessage` doc: "The issue's message with each `line <k>` past the form lines shown as the body line `k - formLines`." Pinned by `template-form.test.ts:330, 341-342, 349`.
- Test file comment: "Uses F only in an #if condition, so the start-point paste check sees nothing but the start line." True of `BODY` (copied wording from `template.test.ts`).
- Test comment above `firstIssue`: "The first issue of a composed template, which must exist and carry `code`, so a row cannot pass on a template that parses." Asserted at `template-form.test.ts:27`.

## Pinned outputs

None pinned from an engine.

## Mutation checks

`mutation-items.sh` run the table was built from: `at 29e520f8a5f15316deb0bdd3607021d587153c9f db2c4f1de31519d9`

Checks ran in the scratch `mutate-SGS-253` (a scratch checkout of the branch at the tip; created by `checkout.sh scratch`, provisioned with `bash .../bin/link-node-modules.sh .` through `run.sh`; no codegen is configured). A small script applied each break through a string replace, ran `npx vitest run <test file>` through `run.sh <scratch>`, read the JSON reporter's failing tests and stack lines, and restored the file with `git checkout`. `tree-record.sh` of the task checkout before the scratch (hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing) and after it was removed (same hash, same empty listing): the two match. The scratch was recreated once to re-check four breaks (187, 186, 188, 194); the tree record after that second removal is the same hash. The scratch is removed.

Paths: TF = `lib/aoe4-build-order/search/template-form.test.ts`, TT = `lib/aoe4-build-order/search/template.test.ts`, F = `lib/aoe4-build-order/search/template-form.ts`, T = `lib/aoe4-build-order/search/template.ts`. Every row below names the failing assertion line in the last column; "alt" marks the rejected alternative written as a working implementation.

| item | break | failing assertion |
|------|-------|-------------------|
| lib/aoe4-build-order/search/template-form.test.ts:27 | F:70 duration line always writes `20:00` (the bad-duration row then has no issue) | TF:27 |
| lib/aoe4-build-order/search/template-form.test.ts:42 | see claim rows | TF:45 |
| claim lib/aoe4-build-order/search/template-form.test.ts:42 form duration default | F:34 `'20:00'` to `'19:00'` | TF:45 |
| claim lib/aoe4-build-order/search/template-form.test.ts:42 form score category default | F:35 `military` to `villagers` | TF:45 |
| claim lib/aoe4-build-order/search/template-form.test.ts:42 form score times default | F:36 `'15:00 20:00'` to `'15:00'` | TF:45 |
| claim lib/aoe4-build-order/search/template-form.test.ts:42 form float weight, from, to defaults | F:37 `'4'` to `'5'`; F:38 `'8:00'` to `'9:00'`; F:39 `'16:00'` to `'17:00'` (three breaks) | TF:45 |
| claim lib/aoe4-build-order/search/template-form.test.ts:42 form stall, budget, seed defaults | F:41 `'120'` to `'121'`; F:42 `'1500'` to `'1400'`; F:43 `'1'` to `'2'` (three breaks) | TF:45 |
| claim lib/aoe4-build-order/search/template-form.test.ts:42 parser duration default changes alone | T:75 `DEFAULT_DURATION` 1200 to 1260 | TF:45 |
| claim lib/aoe4-build-order/search/template-form.test.ts:42 parser score default changes alone | T:76 `floatWeight: 4` to `5` | TF:45 |
| claim lib/aoe4-build-order/search/template-form.test.ts:42 parser stall, budget, seed defaults change alone | T:494 stall 120 to 121; T:495 budget 1500 to 1501; T:496 seed 1 to 2 (three breaks) | TF:45 |
| lib/aoe4-build-order/search/template-form.test.ts:45 | F:42 budget default `'1400'` | TF:45 |
| lib/aoe4-build-order/search/template-form.test.ts:50 | see claim row | TF:56 |
| claim lib/aoe4-build-order/search/template-form.test.ts:50 fixed order | F:72-76 float line moved after the age lines | TF:56 |
| lib/aoe4-build-order/search/template-form.test.ts:56 | same break as the claim row above | TF:56 |
| lib/aoe4-build-order/search/template-form.test.ts:80 | rows: F:67 blank hole row written (row blank); F:67 skip when values empty (row only a name); F:67 skip when name empty (row only values); F:75 ages never written (row age); F:64 name never written (row name); each its own break | TF:80 |
| lib/aoe4-build-order/search/template-form.test.ts:83 | see claim rows | TF:85 |
| claim lib/aoe4-build-order/search/template-form.test.ts:83 no age line when empty | F:75 `if (true) add('ageBy'` | TF:85 |
| claim lib/aoe4-build-order/search/template-form.test.ts:83 no name line when empty | F:64 `if (true)` (name always written) | TF:85 |
| claim lib/aoe4-build-order/search/template-form.test.ts:83 no blank-hole line | F:67 skip removed | TF:85 |
| lib/aoe4-build-order/search/template-form.test.ts:85 | F:64 name always written | TF:85 |
| lib/aoe4-build-order/search/template-form.test.ts:88 | see claim rows | TF:90 |
| claim lib/aoe4-build-order/search/template-form.test.ts:88 duration, score, float, stall, budget, seed each write their line when empty | six breaks, one per line: F:70, F:71, F:72, F:77, F:78, F:79 each guarded by `if (value.trim() !== '')` (alt: blank means skip/default) | TF:90 |
| lib/aoe4-build-order/search/template-form.test.ts:90 | F:78 budget line skipped when empty | TF:90 |
| lib/aoe4-build-order/search/template-form.test.ts:100 | see claim rows | TF:102, TF:103 |
| claim lib/aoe4-build-order/search/template-form.test.ts:100 times separated by spaces or commas | F:71 split on `/\s+/` only (alt: commas not a separator) | TF:102 |
| claim lib/aoe4-build-order/search/template-form.test.ts:100 stall appends s | F:77 drop the `s` suffix | TF:103 |
| lib/aoe4-build-order/search/template-form.test.ts:102 | F:71 split on `/\s+/` only | TF:102 |
| lib/aoe4-build-order/search/template-form.test.ts:103 | F:77 drop the `s` suffix | TF:103 |
| lib/aoe4-build-order/search/template-form.test.ts:106 | see claim rows | TF:109, TF:110 |
| claim lib/aoe4-build-order/search/template-form.test.ts:106 line break inside a field collapses | F:55 `tidy` replaces only `\n` (alt: line breaks only, not other whitespace runs) | TF:109 |
| claim lib/aoe4-build-order/search/template-form.test.ts:106 runs of whitespace collapse | F:55 `tidy` is `text.trim()` | TF:109 |
| claim lib/aoe4-build-order/search/template-form.test.ts:106 every written field is trimmed | F:55 `tidy` without `.trim()` | TF:109 |
| claim lib/aoe4-build-order/search/template-form.test.ts:106 an always-written field (budget) is tidied too | F:78 budget written as `form.budget.trim()` | TF:110 |
| lib/aoe4-build-order/search/template-form.test.ts:109 | F:55 `tidy` without `.trim()` | TF:109 |
| lib/aoe4-build-order/search/template-form.test.ts:110 | F:78 budget written as `form.budget.trim()` | TF:110 |
| lib/aoe4-build-order/search/template-form.test.ts:115 | see claim rows | TF:119, TF:120 |
| claim lib/aoe4-build-order/search/template-form.test.ts:115 formLines counts the lines before the body | F:91 `formLines: lines.length + 1` | TF:119 |
| claim lib/aoe4-build-order/search/template-form.test.ts:115 body line n is template line formLines + n | F:91 body written `body.trimEnd()` (alt: body altered on compose) | TF:120 |
| lib/aoe4-build-order/search/template-form.test.ts:119 | F:91 `formLines: lines.length + 1` | TF:119 |
| lib/aoe4-build-order/search/template-form.test.ts:120 | F:91 body written `body.trimEnd()` | TF:120 |
| lib/aoe4-build-order/search/template-form.test.ts:140 | F:160 `return false && read !== undefined && ...` (every line unreadable) | TF:140 |
| lib/aoe4-build-order/search/template-form.test.ts:141 | F:170 `moved.add(0)` (readable line left in the body) | TF:141 |
| lib/aoe4-build-order/search/template-form.test.ts:142 | per field: F:101 start dropped (hole); F:101 values split at commas (comma hole); F:111 times joined with `,` (score); F:118 from/to swapped (float); F:126 age written to `ageBy[2]`; F:133 stall `match[0]` (stall); F:149 duration reader writes `budget`; F:150 budget reader writes `seed`; F:151 seed reader writes `budget`; F:154 name from `tokens.join(' ')` (alt: spacing lost) | TF:142 |
| lib/aoe4-build-order/search/template-form.test.ts:145 | see rows 146-163 | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:146 | F:109 drop `isSpendCategory` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:147 | F:144 add reader `colour: () => true` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:148 | F:160 `if (word === '') return true` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:149 | F:100 drop `values.length === 0` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:150 | F:100 guard deleted | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:151 | F:100 `after.length !== 1` to `> 1` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:152 | F:100 `after.length !== 1` to `< 1` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:153 | F:131 stall regex accepts a missing `s` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:154 | F:124 age found by `Number(age)` (any age accepted) | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:155 | F:125 guard reduced to `found === undefined` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:156 | F:109 drop `times.length === 0` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:157 | F:109 guard reduced to category checks | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:158 | F:117 `tokens.length !== 6` to `< 5` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:159 | F:117 `tokens.length !== 6` to `< 6` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:160 | F:138 `tokens.length !== 1` to `< 1` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:161 | F:138 `tokens.length !== 1` to `> 1` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:162 | F:138 `tokens.length !== 1` to `< 1` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:163 | F:153 drop the empty-name guard | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:167 | F:172 unreadable branch also `moved.add(directive.line)` (unreadable line removed) | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:168 | F:109-111 score reader assigns `scoreTimes` before its guard (form changed by an unreadable line) | TF:168 |
| lib/aoe4-build-order/search/template-form.test.ts:169 | F:175 issue `line: directive.line + 1` | TF:169 |
| lib/aoe4-build-order/search/template-form.test.ts:172 | see rows 173-177 | TF:181 |
| lib/aoe4-build-order/search/template-form.test.ts:173 | F:169 directives iterated in reverse (alt: first line wins) | TF:181 |
| lib/aoe4-build-order/search/template-form.test.ts:174 | same reverse break | TF:181 |
| lib/aoe4-build-order/search/template-form.test.ts:175 | same reverse break | TF:181 |
| lib/aoe4-build-order/search/template-form.test.ts:176 | same reverse break | TF:181 |
| lib/aoe4-build-order/search/template-form.test.ts:177 | same reverse break | TF:181 |
| lib/aoe4-build-order/search/template-form.test.ts:180 | F:170 `moved` keeps only the last readable line (earlier line left in body) | TF:180 |
| lib/aoe4-build-order/search/template-form.test.ts:181 | F:169 directives iterated in reverse | TF:181 |
| lib/aoe4-build-order/search/template-form.test.ts:184 | see claim rows | TF:186, TF:187, TF:188 |
| claim lib/aoe4-build-order/search/template-form.test.ts:184 the unreadable line stays in the body | F:170 `moved` keeps only the last readable line | TF:186 |
| claim lib/aoe4-build-order/search/template-form.test.ts:184 the unreadable line is reported at its body line | F:175 issue `line: directive.line + 1` | TF:187 |
| claim lib/aoe4-build-order/search/template-form.test.ts:184 readable lines around it still move | F:170 reader run on a clone (`structuredClone(next)`), line still removed | TF:188 |
| lib/aoe4-build-order/search/template-form.test.ts:186 | F:170 `moved` keeps only the last readable line | TF:186 |
| lib/aoe4-build-order/search/template-form.test.ts:187 | F:175 issue `line: directive.line + 1` | TF:187 |
| lib/aoe4-build-order/search/template-form.test.ts:188 | F:170 reader run on a clone, line still removed | TF:188 |
| lib/aoe4-build-order/search/template-form.test.ts:191 | see claim rows | TF:194, TF:200 |
| claim lib/aoe4-build-order/search/template-form.test.ts:191 a known hole name replaces its row in place | F:103-104 replace splices the row out and pushes it last | TF:194 |
| claim lib/aoe4-build-order/search/template-form.test.ts:191 a new name is appended | F:103 new row `unshift`ed | TF:194 |
| claim lib/aoe4-build-order/search/template-form.test.ts:191 a name earlier in the same body replaces too | F:102 match skips a row whose values are `7..8` (alt: only rows of the incoming form match) | TF:194 |
| lib/aoe4-build-order/search/template-form.test.ts:194 | F:103-104 always push (alt: append, never replace) | TF:194 |
| lib/aoe4-build-order/search/template-form.test.ts:200 | F:166 `holes: form.holes` (input rows shared) | TF:200 |
| lib/aoe4-build-order/search/template-form.test.ts:203 | see claim rows | TF:207, TF:208 |
| claim lib/aoe4-build-order/search/template-form.test.ts:203 a field no body line mentions is unchanged | F:166 start from `DEFAULT_SEARCH_FORM` instead of the given form | TF:207 |
| claim lib/aoe4-build-order/search/template-form.test.ts:203 the form passed in is not changed | F:166 `ageBy: form.ageBy` (shared object) | TF:208 |
| lib/aoe4-build-order/search/template-form.test.ts:207 | F:166 start from `DEFAULT_SEARCH_FORM` | TF:207 |
| lib/aoe4-build-order/search/template-form.test.ts:208 | F:166 `ageBy: form.ageBy` | TF:208 |
| lib/aoe4-build-order/search/template-form.test.ts:214 | data directory holds no `*.search.txt` (files moved out in the scratch) | TF:215 |
| lib/aoe4-build-order/search/template-form.test.ts:215 | same break | TF:215 |
| lib/aoe4-build-order/search/template-form.test.ts:218 | see claim rows | TF:221, TF:222, TF:225, TF:226, TF:233 |
| claim lib/aoe4-build-order/search/template-form.test.ts:218 the import reports no issue | F:161 every line unreadable | TF:221 |
| claim lib/aoe4-build-order/search/template-form.test.ts:218 no `#search` line is left in the body | F:170 `moved.add(0)` | TF:222 |
| claim lib/aoe4-build-order/search/template-form.test.ts:218 holes keep their order and none drops | F:103 new rows `unshift`ed | TF:225 |
| claim lib/aoe4-build-order/search/template-form.test.ts:218 stall, age, comma-listed hole, fields read like the parser | F:133 stall `'0'` | TF:226 |
| claim lib/aoe4-build-order/search/template-form.test.ts:218 the expansion at the start point is the same | F:180 returned body gets `start -> sheep` respaced | TF:233 |
| lib/aoe4-build-order/search/template-form.test.ts:221 | F:161 every line unreadable | TF:221 |
| lib/aoe4-build-order/search/template-form.test.ts:222 | F:170 `moved.add(0)` | TF:222 |
| lib/aoe4-build-order/search/template-form.test.ts:225 | F:103 new rows `unshift`ed (misordered holes) | TF:225 |
| lib/aoe4-build-order/search/template-form.test.ts:226 | F:133 stall `'0'`; also F:118 from/to swapped | TF:226 |
| lib/aoe4-build-order/search/template-form.test.ts:233 | F:180 body returned with `start -> sheep` respaced | TF:233 |
| lib/aoe4-build-order/search/template-form.test.ts:254 | rows: field written at the wrong location, one break per row: F:70 `budget`, F:77 `seed`, F:78 `seed`, F:79 `budget`, F:71 `category`, F:75 `name`; hole rows F:68 `index + 1` and `index` replaced by 0 and by a written-hole counter; F:206 `>=` for the seed row (alt: issue line equal to formLines taken as body) | TF:254 |
| lib/aoe4-build-order/search/template-form.test.ts:257 | see claim row | TF:259 |
| lib/aoe4-build-order/search/template-form.test.ts:259 | F:64 name entry located at `seed` | TF:259 |
| lib/aoe4-build-order/search/template-form.test.ts:262 | see claim rows | TF:265, TF:266 |
| claim lib/aoe4-build-order/search/template-form.test.ts:262 the hole index is the row in form.holes | F:68 index replaced by a counter of written hole rows | TF:266 |
| claim lib/aoe4-build-order/search/template-form.test.ts:262 an earlier blank row is skipped (line is not the index) | F:64 name always written (extra first line) | TF:265 |
| lib/aoe4-build-order/search/template-form.test.ts:265 | F:64 name always written (`name || 'x'`), so the unused-hole issue sits on line 2 | TF:265 |
| lib/aoe4-build-order/search/template-form.test.ts:266 | F:68 index replaced by a counter of written hole rows | TF:266 |
| lib/aoe4-build-order/search/template-form.test.ts:269 | see claim row | TF:271 |
| lib/aoe4-build-order/search/template-form.test.ts:271 | F:68 index replaced by 0 | TF:271 |
| lib/aoe4-build-order/search/template-form.test.ts:281 | per row: F:206 body line `+ 1` (all four); F:206 `issue.line > formLines + 1` (row undeclared name, first body line); form check placed first for code `paste` (alt: paste is always the holes field); same for `hole`, `expr`, `block` (one break each, each fails its own row) | TF:281 |
| lib/aoe4-build-order/search/template-form.test.ts:284 | see claim rows | TF:286, TF:287 |
| claim lib/aoe4-build-order/search/template-form.test.ts:284 the empty issue is on form line 1 | T:512 empty issue `line: 2` | TF:286 |
| claim lib/aoe4-build-order/search/template-form.test.ts:284 it is located at holes | F:207 drop `issue.code === 'empty'` | TF:287 |
| lib/aoe4-build-order/search/template-form.test.ts:286 | T:512 empty issue `line: 2` | TF:286 |
| lib/aoe4-build-order/search/template-form.test.ts:287 | F:207 drop `issue.code === 'empty'` | TF:287 |
| lib/aoe4-build-order/search/template-form.test.ts:290 | see claim rows | TF:292, TF:293 |
| claim lib/aoe4-build-order/search/template-form.test.ts:290 line 1 is a written name line | F:64 name never written | TF:292 |
| claim lib/aoe4-build-order/search/template-form.test.ts:290 a start-point paste issue is located at holes | F:207 drop `issue.code === 'paste'` | TF:293 |
| lib/aoe4-build-order/search/template-form.test.ts:292 | F:64 name never written | TF:292 |
| lib/aoe4-build-order/search/template-form.test.ts:293 | F:207 drop `issue.code === 'paste'` | TF:293 |
| lib/aoe4-build-order/search/template-form.test.ts:312 | per row: F:195 empty-field rule removed (rows empty floatFrom, empty floatTo); F:196 window rule removed or answering `floatFrom` (rows window not after start, window end past duration; F:196 `end )` dropped fails the second only); F:197 weight rule removed (row weight quoted in floatFrom); F:199 from branch removed (rows malformed from, both fields, second token in floatFrom); F:200 to branch removed (rows malformed to, overflow, extra token in floatTo, too long to quote whole); F:199/200 swapped (alt: floatTo checked first, row both fields); F:184 overflow alternative dropped (row overflow); F:184 `unexpected` dropped (row extra token in floatTo); F:201 fallback `floatFrom` (row extra token in floatWeight); F:189 `token === quoted` without `shortText` (row too long to quote whole); F:209 refinement skipped (all rows) | TF:312 |
| lib/aoe4-build-order/search/template-form.test.ts:315 | see claim row | TF:318 |
| lib/aoe4-build-order/search/template-form.test.ts:318 | F:207 layout read at `[issue.line]` (shifted by the name line); also F:199 from branch removed | TF:318 |
| lib/aoe4-build-order/search/template-form.test.ts:326 | see claim rows | TF:329, TF:330 |
| claim lib/aoe4-build-order/search/template-form.test.ts:326 the parser's paste message names the template line | T:472 message not remapped through `templateLine` | TF:329 |
| claim lib/aoe4-build-order/search/template-form.test.ts:326 the shown number is the body line | F:215 rewrite replaced by the unchanged number | TF:330 |
| lib/aoe4-build-order/search/template-form.test.ts:329 | T:472 message not remapped | TF:329 |
| lib/aoe4-build-order/search/template-form.test.ts:330 | F:215 rewrite returns the number unchanged (alt: no rewrite); also `+ 1` offset | TF:330 |
| lib/aoe4-build-order/search/template-form.test.ts:333 | see rows 334-335 | TF:341, TF:342 |
| lib/aoe4-build-order/search/template-form.test.ts:334 | T:562 message without `on line`, and F:215 rewrite only when `issue.line > formLines` (alt: rewrite skipped for a form-located issue) | TF:341, TF:342 |
| lib/aoe4-build-order/search/template-form.test.ts:335 | T:544 message without `on line`, and the same form-located skip | TF:341, TF:342 |
| lib/aoe4-build-order/search/template-form.test.ts:339 | T:465 start-point failure issue `line: 2` | TF:339 |
| lib/aoe4-build-order/search/template-form.test.ts:340 | F:207 drop `issue.code === 'paste'` | TF:340 |
| lib/aoe4-build-order/search/template-form.test.ts:341 | T:562 message without `on line` (row repeat); T:544 (row negative time) | TF:341 |
| lib/aoe4-build-order/search/template-form.test.ts:342 | F:215 rewrite only when `issue.line > formLines` (form-located skipped) | TF:342 |
| lib/aoe4-build-order/search/template-form.test.ts:345 | see claim rows | TF:348, TF:349 |
| claim lib/aoe4-build-order/search/template-form.test.ts:345 a duplicate hole message names the earlier hole line | T:296 message without `on line` | TF:348 |
| claim lib/aoe4-build-order/search/template-form.test.ts:345 a form line number is not rewritten | F:215 rewrite for every number (`> 0`) | TF:349 |
| lib/aoe4-build-order/search/template-form.test.ts:348 | T:296 message without `on line` | TF:348 |
| lib/aoe4-build-order/search/template-form.test.ts:349 | F:215 rewrite for every number (`> 0`) | TF:349 |
| lib/aoe4-build-order/search/template.test.ts:460 | see claim rows | TT:462 |
| claim lib/aoe4-build-order/search/template.test.ts:460 line, word and argument text | T:379 `line: index` (zero based) | TT:462 |
| claim lib/aoe4-build-order/search/template.test.ts:460 inner spacing of a name kept | T:379 args collapse runs of whitespace | TT:462 |
| claim lib/aoe4-build-order/search/template.test.ts:460 a #search line inside an #if block is found | T:379 directives skipped while inside `#if` | TT:462 |
| claim lib/aoe4-build-order/search/template.test.ts:460 other lines unmodified | T:380 `rest.push(trimmed)` | TT:462 |
| claim lib/aoe4-build-order/search/template.test.ts:460 other lines in order | T:380 `rest.unshift(raw)` | TT:462 |
| lib/aoe4-build-order/search/template.test.ts:462 | T:380 `rest.push(trimmed)` | TT:462 |
| lib/aoe4-build-order/search/template.test.ts:472 | see claim rows | TT:473, TT:475 |
| claim lib/aoe4-build-order/search/template.test.ts:472 a #search line after body text is found | T:379 `line: index` | TT:473 |
| claim lib/aoe4-build-order/search/template.test.ts:472 a text with none returns no directives and rest equal to its lines | T:379 `head.startsWith('#search')` (alt: prefix match) | TT:475 |
| lib/aoe4-build-order/search/template.test.ts:473 | T:379 `line: index` | TT:473 |
| lib/aoe4-build-order/search/template.test.ts:475 | T:379 `head.startsWith('#search')` | TT:475 |
| lib/aoe4-build-order/search/template.test.ts:478 | see claim row | TT:480 |
| lib/aoe4-build-order/search/template.test.ts:480 | T:379 `line: index` (directive map keyed by the wrong line) | TT:480 |

## Codegen, build, lint

- codegen: not configured (`commands.codegen` empty).
- build: `link-node-modules.sh . && npx next build` passed on the first commit; the later commits are test-only.
- lint: `npx tsc --noEmit && npm run lint:dup` passed at the tip (0 clones, both jscpd configs).
- No stage skipped.

## Invariant check

- A3 (pure, deterministic): upheld. The new functions are pure over their arguments, copy the form on import and keep no module-level mutable state; `DEFAULT_SEARCH_FORM` is never mutated (import clones it).
- A1 (no game number): upheld. The new code adds no game number; the form defaults are text mirrors of the parser's defaults and a test pins that the two agree.
- A2: not touched.
- Browser-safe: the new module imports only `../model`, `../parse-text` and `./template` (no `node:*`, no React); the tests run under the Node-only Vitest setup.

## Unverified assumptions added

None. Every behavior used is the repo's own parser, run for real against `ENGLISH`.

## Defects fixed in code this ticket adds or changes

- While building the tests I found that the first-written `readSearchDirectives` test text had no rest line with outer whitespace, so a break that trims rest lines passed; added such a line (`template.test.ts:460`).
- First draft of the round trip compared `expandSearchTemplate` results whole, which includes the `lineMap` (line numbers differ between the file and the composed text); compared the expanded text instead.

## Out-of-scope findings

- None in code the diff does not touch. Note for later M17 tickets: `SearchDirective` is exported from `template.ts` for `template-form.ts`; the run controller can use `readSearchDirectives` directly as the ticket says.

## Verdict
verdict: needs_review
tip: 29e520f8a5f15316deb0bdd3607021d587153c9f
