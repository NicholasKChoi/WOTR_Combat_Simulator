# SGS-253 implementer report 8 (rework 1)

- Ticket: SGS-253 (Search form model), risk standard
- Branch: `sgs-253-search-form-model`, base `origin/main`
- Tip: `727b5ca085bdce035072a0644db3f7f911c5f990` (one commit on top of `29e520f8a5f15316deb0bdd3607021d587153c9f`; no merge, no rebase)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-253-search-form-model`

Required fixes of `## Rework 1`, both done:

- [x] Parse helper: `templateIssues(text: string): TemplateIssue[]` now lives in `search/test-helpers.ts` beside `templateOf`. `template.test.ts` imports it (its 15 call sites renamed from `issues(` to `templateIssues(`, no assertion changed, local helper deleted). `template-form.test.ts` `parseComposed` no longer parses; it takes `issues` from `templateIssues(text)` of the composed text, and the now-unused `ENGLISH` and `parseSearchTemplate` imports are gone (also the unused `TemplateIssue` type import in `template.test.ts`).
- [x] `SearchForm` doc comment replaced with exactly `/** Every text field holds the text as typed; nothing checks it until the parser decides validity at Run. */`.

## Files touched

- `lib/aoe4-build-order/search/test-helpers.ts`: new export `templateIssues`.
- `lib/aoe4-build-order/search/template.test.ts`: uses the shared helper (renames only; three `readSearchDirectives` tests unchanged apart from line shifts).
- `lib/aoe4-build-order/search/template-form.test.ts`: `parseComposed` uses the shared helper; imports trimmed.
- `lib/aoe4-build-order/search/template-form.ts`: `SearchForm` doc comment only.

## Tests

- Full `npm test` at the tip: 124 files passed, 1 skipped; 4129 passed, 2 skipped (the 2 skips are the known `blob-build-store.live.test.ts` skips). 0 failed. The test count differs from the earlier report's 4130 by one, which that report took at the first commit before its later test-only commits; this pass adds and removes no test.
- No acceptance spec file added or edited.
- Invariants encoded: unchanged from the previous report.

## Pre-existing tests edited

`lib/aoe4-build-order/search/template.test.ts`: the 15 `issues(...)` call sites became `templateIssues(...)` and the local `issues` helper was deleted (moved to `test-helpers.ts`, body identical). No assertion changed. Allowed by the Rework 1 required fix.

## Doc claims

- `template-form.ts` `SearchForm`: "Every text field holds the text as typed; nothing checks it until the parser decides validity at Run." (the ticket's exact text). `searchFormLines` only trims and collapses whitespace; `parseSearchTemplate` does the validation at Run.
- `test-helpers.ts` above `templateIssues`: "A template that parses has no issues, so a check that wrongly accepts fails the caller's assertion." Moved unchanged from `template.test.ts`; true of the function (returns `[]` when `result.ok`).

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` run the table was built from: `at 727b5ca085bdce035072a0644db3f7f911c5f990 4f921b2d3e7e09d4`

The change moved every test-file line after line 21 of `template-form.test.ts` up by 2, and every line after line 18 of `template.test.ts` up by 6. Production code is unchanged, so every row of the previous report keeps its break and assertion; each row's test lines were renumbered by those shifts. Fourteen `template.test.ts` assertions changed (the renamed call) and got new rows with their own breaks, and `template-form.test.ts:25` (the `parseComposed` issues path) was re-broken through the helper.

Re-run in this pass (scratch `mutate-SGS-253`, a scratch checkout of the branch at the tip, provisioned with `bash .../bin/link-node-modules.sh .` through `run.sh`; no codegen is configured; each break applied by a string replace, `npx vitest run <test file>` through `run.sh <scratch>`, JSON reporter failing stack lines read, then `git checkout` and `git diff --exit-code`, reset exit 0 every time):

- The 14 `template.test.ts` rows below (194 to 285 and 474): each fails at its own line. 244 also fails 240 and 375; 267 also fails 272; 285 also fails 375; 474 (`line: index`) fails many tests, among them 474 and the three `readSearchDirectives` rows.
- Carried rows re-run at the new lines: `TF:25` helper returns `[]` (fails TF:25, TF:117); `TF:25` duration always `20:00` (TF:25, TF:88); stall `'0'` (TF:140, TF:179, TF:224); issue `line + 1` (TF:167, TF:185); `bodyIssueMessage` rewrite for every number (TF:347); body-location off by one (TF:279); holes fallback to `name` (TF:285, TF:291, TF:338). Each equals the old failing line minus 2.
- The other rows were renumbered by the shifts, not re-run: their production lines, test bodies and assertions are byte-identical to the tip the previous report checked.

`tree-record.sh` of the task checkout before the scratch: empty status listing, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after the scratch was removed: the same listing and hash.

Paths: TF = `lib/aoe4-build-order/search/template-form.test.ts`, TT = `lib/aoe4-build-order/search/template.test.ts`, F = `lib/aoe4-build-order/search/template-form.ts`, T = `lib/aoe4-build-order/search/template.ts`. Every row names the failing assertion line in the last column; "alt" marks the rejected alternative written as a working implementation.

| item | break | failing assertion |
|------|-------|-------------------|
| lib/aoe4-build-order/search/template-form.test.ts:25 | F:70 duration line always writes `20:00` (the bad-duration row then has no issue) | TF:25 |
| lib/aoe4-build-order/search/template-form.test.ts:40 | see claim rows | TF:43 |
| claim lib/aoe4-build-order/search/template-form.test.ts:40 form duration default | F:34 `'20:00'` to `'19:00'` | TF:43 |
| claim lib/aoe4-build-order/search/template-form.test.ts:40 form score category default | F:35 `military` to `villagers` | TF:43 |
| claim lib/aoe4-build-order/search/template-form.test.ts:40 form score times default | F:36 `'15:00 20:00'` to `'15:00'` | TF:43 |
| claim lib/aoe4-build-order/search/template-form.test.ts:40 form float weight, from, to defaults | F:37 `'4'` to `'5'`; F:38 `'8:00'` to `'9:00'`; F:39 `'16:00'` to `'17:00'` (three breaks) | TF:43 |
| claim lib/aoe4-build-order/search/template-form.test.ts:40 form stall, budget, seed defaults | F:41 `'120'` to `'121'`; F:42 `'1500'` to `'1400'`; F:43 `'1'` to `'2'` (three breaks) | TF:43 |
| claim lib/aoe4-build-order/search/template-form.test.ts:40 parser duration default changes alone | T:75 `DEFAULT_DURATION` 1200 to 1260 | TF:43 |
| claim lib/aoe4-build-order/search/template-form.test.ts:40 parser score default changes alone | T:76 `floatWeight: 4` to `5` | TF:43 |
| claim lib/aoe4-build-order/search/template-form.test.ts:40 parser stall, budget, seed defaults change alone | T:494 stall 120 to 121; T:495 budget 1500 to 1501; T:496 seed 1 to 2 (three breaks) | TF:43 |
| lib/aoe4-build-order/search/template-form.test.ts:43 | F:42 budget default `'1400'` | TF:43 |
| lib/aoe4-build-order/search/template-form.test.ts:48 | see claim row | TF:54 |
| claim lib/aoe4-build-order/search/template-form.test.ts:48 fixed order | F:72-76 float line moved after the age lines | TF:54 |
| lib/aoe4-build-order/search/template-form.test.ts:54 | same break as the claim row above | TF:54 |
| lib/aoe4-build-order/search/template-form.test.ts:78 | rows: F:67 blank hole row written (row blank); F:67 skip when values empty (row only a name); F:67 skip when name empty (row only values); F:75 ages never written (row age); F:64 name never written (row name); each its own break | TF:78 |
| lib/aoe4-build-order/search/template-form.test.ts:81 | see claim rows | TF:83 |
| claim lib/aoe4-build-order/search/template-form.test.ts:81 no age line when empty | F:75 `if (true) add('ageBy'` | TF:83 |
| claim lib/aoe4-build-order/search/template-form.test.ts:81 no name line when empty | F:64 `if (true)` (name always written) | TF:83 |
| claim lib/aoe4-build-order/search/template-form.test.ts:81 no blank-hole line | F:67 skip removed | TF:83 |
| lib/aoe4-build-order/search/template-form.test.ts:83 | F:64 name always written | TF:83 |
| lib/aoe4-build-order/search/template-form.test.ts:86 | see claim rows | TF:88 |
| claim lib/aoe4-build-order/search/template-form.test.ts:86 duration, score, float, stall, budget, seed each write their line when empty | six breaks, one per line: F:70, F:71, F:72, F:77, F:78, F:79 each guarded by `if (value.trim() !== '')` (alt: blank means skip/default) | TF:88 |
| lib/aoe4-build-order/search/template-form.test.ts:88 | F:78 budget line skipped when empty | TF:88 |
| lib/aoe4-build-order/search/template-form.test.ts:98 | see claim rows | TF:100, TF:101 |
| claim lib/aoe4-build-order/search/template-form.test.ts:98 times separated by spaces or commas | F:71 split on `/\s+/` only (alt: commas not a separator) | TF:100 |
| claim lib/aoe4-build-order/search/template-form.test.ts:98 stall appends s | F:77 drop the `s` suffix | TF:101 |
| lib/aoe4-build-order/search/template-form.test.ts:100 | F:71 split on `/\s+/` only | TF:100 |
| lib/aoe4-build-order/search/template-form.test.ts:101 | F:77 drop the `s` suffix | TF:101 |
| lib/aoe4-build-order/search/template-form.test.ts:104 | see claim rows | TF:107, TF:108 |
| claim lib/aoe4-build-order/search/template-form.test.ts:104 line break inside a field collapses | F:55 `tidy` replaces only `\n` (alt: line breaks only, not other whitespace runs) | TF:107 |
| claim lib/aoe4-build-order/search/template-form.test.ts:104 runs of whitespace collapse | F:55 `tidy` is `text.trim()` | TF:107 |
| claim lib/aoe4-build-order/search/template-form.test.ts:104 every written field is trimmed | F:55 `tidy` without `.trim()` | TF:107 |
| claim lib/aoe4-build-order/search/template-form.test.ts:104 an always-written field (budget) is tidied too | F:78 budget written as `form.budget.trim()` | TF:108 |
| lib/aoe4-build-order/search/template-form.test.ts:107 | F:55 `tidy` without `.trim()` | TF:107 |
| lib/aoe4-build-order/search/template-form.test.ts:108 | F:78 budget written as `form.budget.trim()` | TF:108 |
| lib/aoe4-build-order/search/template-form.test.ts:113 | see claim rows | TF:117, TF:118 |
| claim lib/aoe4-build-order/search/template-form.test.ts:113 formLines counts the lines before the body | F:91 `formLines: lines.length + 1` | TF:117 |
| claim lib/aoe4-build-order/search/template-form.test.ts:113 body line n is template line formLines + n | F:91 body written `body.trimEnd()` (alt: body altered on compose) | TF:118 |
| lib/aoe4-build-order/search/template-form.test.ts:117 | F:91 `formLines: lines.length + 1` | TF:117 |
| lib/aoe4-build-order/search/template-form.test.ts:118 | F:91 body written `body.trimEnd()` | TF:118 |
| lib/aoe4-build-order/search/template-form.test.ts:138 | F:160 `return false && read !== undefined && ...` (every line unreadable) | TF:138 |
| lib/aoe4-build-order/search/template-form.test.ts:139 | F:170 `moved.add(0)` (readable line left in the body) | TF:139 |
| lib/aoe4-build-order/search/template-form.test.ts:140 | per field: F:101 start dropped (hole); F:101 values split at commas (comma hole); F:111 times joined with `,` (score); F:118 from/to swapped (float); F:126 age written to `ageBy[2]`; F:133 stall `match[0]` (stall); F:149 duration reader writes `budget`; F:150 budget reader writes `seed`; F:151 seed reader writes `budget`; F:154 name from `tokens.join(' ')` (alt: spacing lost) | TF:140 |
| lib/aoe4-build-order/search/template-form.test.ts:143 | see rows 144-161 | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:144 | F:109 drop `isSpendCategory` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:145 | F:144 add reader `colour: () => true` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:146 | F:160 `if (word === '') return true` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:147 | F:100 drop `values.length === 0` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:148 | F:100 guard deleted | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:149 | F:100 `after.length !== 1` to `> 1` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:150 | F:100 `after.length !== 1` to `< 1` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:151 | F:131 stall regex accepts a missing `s` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:152 | F:124 age found by `Number(age)` (any age accepted) | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:153 | F:125 guard reduced to `found === undefined` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:154 | F:109 drop `times.length === 0` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:155 | F:109 guard reduced to category checks | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:156 | F:117 `tokens.length !== 6` to `< 5` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:157 | F:117 `tokens.length !== 6` to `< 6` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:158 | F:138 `tokens.length !== 1` to `< 1` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:159 | F:138 `tokens.length !== 1` to `> 1` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:160 | F:138 `tokens.length !== 1` to `< 1` | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:161 | F:153 drop the empty-name guard | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:165 | F:172 unreadable branch also `moved.add(directive.line)` (unreadable line removed) | TF:165 |
| lib/aoe4-build-order/search/template-form.test.ts:166 | F:109-111 score reader assigns `scoreTimes` before its guard (form changed by an unreadable line) | TF:166 |
| lib/aoe4-build-order/search/template-form.test.ts:167 | F:175 issue `line: directive.line + 1` | TF:167 |
| lib/aoe4-build-order/search/template-form.test.ts:170 | see rows 171-175 | TF:179 |
| lib/aoe4-build-order/search/template-form.test.ts:171 | F:169 directives iterated in reverse (alt: first line wins) | TF:179 |
| lib/aoe4-build-order/search/template-form.test.ts:172 | same reverse break | TF:179 |
| lib/aoe4-build-order/search/template-form.test.ts:173 | same reverse break | TF:179 |
| lib/aoe4-build-order/search/template-form.test.ts:174 | same reverse break | TF:179 |
| lib/aoe4-build-order/search/template-form.test.ts:175 | same reverse break | TF:179 |
| lib/aoe4-build-order/search/template-form.test.ts:178 | F:170 `moved` keeps only the last readable line (earlier line left in body) | TF:178 |
| lib/aoe4-build-order/search/template-form.test.ts:179 | F:169 directives iterated in reverse | TF:179 |
| lib/aoe4-build-order/search/template-form.test.ts:182 | see claim rows | TF:184, TF:185, TF:186 |
| claim lib/aoe4-build-order/search/template-form.test.ts:182 the unreadable line stays in the body | F:170 `moved` keeps only the last readable line | TF:184 |
| claim lib/aoe4-build-order/search/template-form.test.ts:182 the unreadable line is reported at its body line | F:175 issue `line: directive.line + 1` | TF:185 |
| claim lib/aoe4-build-order/search/template-form.test.ts:182 readable lines around it still move | F:170 reader run on a clone (`structuredClone(next)`), line still removed | TF:186 |
| lib/aoe4-build-order/search/template-form.test.ts:184 | F:170 `moved` keeps only the last readable line | TF:184 |
| lib/aoe4-build-order/search/template-form.test.ts:185 | F:175 issue `line: directive.line + 1` | TF:185 |
| lib/aoe4-build-order/search/template-form.test.ts:186 | F:170 reader run on a clone, line still removed | TF:186 |
| lib/aoe4-build-order/search/template-form.test.ts:189 | see claim rows | TF:192, TF:198 |
| claim lib/aoe4-build-order/search/template-form.test.ts:189 a known hole name replaces its row in place | F:103-104 replace splices the row out and pushes it last | TF:192 |
| claim lib/aoe4-build-order/search/template-form.test.ts:189 a new name is appended | F:103 new row `unshift`ed | TF:192 |
| claim lib/aoe4-build-order/search/template-form.test.ts:189 a name earlier in the same body replaces too | F:102 match skips a row whose values are `7..8` (alt: only rows of the incoming form match) | TF:192 |
| lib/aoe4-build-order/search/template-form.test.ts:192 | F:103-104 always push (alt: append, never replace) | TF:192 |
| lib/aoe4-build-order/search/template-form.test.ts:198 | F:166 `holes: form.holes` (input rows shared) | TF:198 |
| lib/aoe4-build-order/search/template-form.test.ts:201 | see claim rows | TF:205, TF:206 |
| claim lib/aoe4-build-order/search/template-form.test.ts:201 a field no body line mentions is unchanged | F:166 start from `DEFAULT_SEARCH_FORM` instead of the given form | TF:205 |
| claim lib/aoe4-build-order/search/template-form.test.ts:201 the form passed in is not changed | F:166 `ageBy: form.ageBy` (shared object) | TF:206 |
| lib/aoe4-build-order/search/template-form.test.ts:205 | F:166 start from `DEFAULT_SEARCH_FORM` | TF:205 |
| lib/aoe4-build-order/search/template-form.test.ts:206 | F:166 `ageBy: form.ageBy` | TF:206 |
| lib/aoe4-build-order/search/template-form.test.ts:212 | data directory holds no `*.search.txt` (files moved out in the scratch) | TF:213 |
| lib/aoe4-build-order/search/template-form.test.ts:213 | same break | TF:213 |
| lib/aoe4-build-order/search/template-form.test.ts:216 | see claim rows | TF:219, TF:220, TF:223, TF:224, TF:231 |
| claim lib/aoe4-build-order/search/template-form.test.ts:216 the import reports no issue | F:161 every line unreadable | TF:219 |
| claim lib/aoe4-build-order/search/template-form.test.ts:216 no `#search` line is left in the body | F:170 `moved.add(0)` | TF:220 |
| claim lib/aoe4-build-order/search/template-form.test.ts:216 holes keep their order and none drops | F:103 new rows `unshift`ed | TF:223 |
| claim lib/aoe4-build-order/search/template-form.test.ts:216 stall, age, comma-listed hole, fields read like the parser | F:133 stall `'0'` | TF:224 |
| claim lib/aoe4-build-order/search/template-form.test.ts:216 the expansion at the start point is the same | F:180 returned body gets `start -> sheep` respaced | TF:231 |
| lib/aoe4-build-order/search/template-form.test.ts:219 | F:161 every line unreadable | TF:219 |
| lib/aoe4-build-order/search/template-form.test.ts:220 | F:170 `moved.add(0)` | TF:220 |
| lib/aoe4-build-order/search/template-form.test.ts:223 | F:103 new rows `unshift`ed (misordered holes) | TF:223 |
| lib/aoe4-build-order/search/template-form.test.ts:224 | F:133 stall `'0'`; also F:118 from/to swapped | TF:224 |
| lib/aoe4-build-order/search/template-form.test.ts:231 | F:180 body returned with `start -> sheep` respaced | TF:231 |
| lib/aoe4-build-order/search/template-form.test.ts:252 | rows: field written at the wrong location, one break per row: F:70 `budget`, F:77 `seed`, F:78 `seed`, F:79 `budget`, F:71 `category`, F:75 `name`; hole rows F:68 `index + 1` and `index` replaced by 0 and by a written-hole counter; F:206 `>=` for the seed row (alt: issue line equal to formLines taken as body) | TF:252 |
| lib/aoe4-build-order/search/template-form.test.ts:255 | see claim row | TF:257 |
| lib/aoe4-build-order/search/template-form.test.ts:257 | F:64 name entry located at `seed` | TF:257 |
| lib/aoe4-build-order/search/template-form.test.ts:260 | see claim rows | TF:263, TF:264 |
| claim lib/aoe4-build-order/search/template-form.test.ts:260 the hole index is the row in form.holes | F:68 index replaced by a counter of written hole rows | TF:264 |
| claim lib/aoe4-build-order/search/template-form.test.ts:260 an earlier blank row is skipped (line is not the index) | F:64 name always written (extra first line) | TF:263 |
| lib/aoe4-build-order/search/template-form.test.ts:263 | F:64 name always written (`name || 'x'`), so the unused-hole issue sits on line 2 | TF:263 |
| lib/aoe4-build-order/search/template-form.test.ts:264 | F:68 index replaced by a counter of written hole rows | TF:264 |
| lib/aoe4-build-order/search/template-form.test.ts:267 | see claim row | TF:269 |
| lib/aoe4-build-order/search/template-form.test.ts:269 | F:68 index replaced by 0 | TF:269 |
| lib/aoe4-build-order/search/template-form.test.ts:279 | per row: F:206 body line `+ 1` (all four); F:206 `issue.line > formLines + 1` (row undeclared name, first body line); form check placed first for code `paste` (alt: paste is always the holes field); same for `hole`, `expr`, `block` (one break each, each fails its own row) | TF:279 |
| lib/aoe4-build-order/search/template-form.test.ts:282 | see claim rows | TF:284, TF:285 |
| claim lib/aoe4-build-order/search/template-form.test.ts:282 the empty issue is on form line 1 | T:512 empty issue `line: 2` | TF:284 |
| claim lib/aoe4-build-order/search/template-form.test.ts:282 it is located at holes | F:207 drop `issue.code === 'empty'` | TF:285 |
| lib/aoe4-build-order/search/template-form.test.ts:284 | T:512 empty issue `line: 2` | TF:284 |
| lib/aoe4-build-order/search/template-form.test.ts:285 | F:207 drop `issue.code === 'empty'` | TF:285 |
| lib/aoe4-build-order/search/template-form.test.ts:288 | see claim rows | TF:290, TF:291 |
| claim lib/aoe4-build-order/search/template-form.test.ts:288 line 1 is a written name line | F:64 name never written | TF:290 |
| claim lib/aoe4-build-order/search/template-form.test.ts:288 a start-point paste issue is located at holes | F:207 drop `issue.code === 'paste'` | TF:291 |
| lib/aoe4-build-order/search/template-form.test.ts:290 | F:64 name never written | TF:290 |
| lib/aoe4-build-order/search/template-form.test.ts:291 | F:207 drop `issue.code === 'paste'` | TF:291 |
| lib/aoe4-build-order/search/template-form.test.ts:310 | per row: F:195 empty-field rule removed (rows empty floatFrom, empty floatTo); F:196 window rule removed or answering `floatFrom` (rows window not after start, window end past duration; F:196 `end )` dropped fails the second only); F:197 weight rule removed (row weight quoted in floatFrom); F:199 from branch removed (rows malformed from, both fields, second token in floatFrom); F:200 to branch removed (rows malformed to, overflow, extra token in floatTo, too long to quote whole); F:199/200 swapped (alt: floatTo checked first, row both fields); F:184 overflow alternative dropped (row overflow); F:184 `unexpected` dropped (row extra token in floatTo); F:201 fallback `floatFrom` (row extra token in floatWeight); F:189 `token === quoted` without `shortText` (row too long to quote whole); F:209 refinement skipped (all rows) | TF:310 |
| lib/aoe4-build-order/search/template-form.test.ts:313 | see claim row | TF:316 |
| lib/aoe4-build-order/search/template-form.test.ts:316 | F:207 layout read at `[issue.line]` (shifted by the name line); also F:199 from branch removed | TF:316 |
| lib/aoe4-build-order/search/template-form.test.ts:324 | see claim rows | TF:327, TF:328 |
| claim lib/aoe4-build-order/search/template-form.test.ts:324 the parser's paste message names the template line | T:472 message not remapped through `templateLine` | TF:327 |
| claim lib/aoe4-build-order/search/template-form.test.ts:324 the shown number is the body line | F:215 rewrite replaced by the unchanged number | TF:328 |
| lib/aoe4-build-order/search/template-form.test.ts:327 | T:472 message not remapped | TF:327 |
| lib/aoe4-build-order/search/template-form.test.ts:328 | F:215 rewrite returns the number unchanged (alt: no rewrite); also `+ 1` offset | TF:328 |
| lib/aoe4-build-order/search/template-form.test.ts:331 | see rows 332-333 | TF:339, TF:340 |
| lib/aoe4-build-order/search/template-form.test.ts:332 | T:562 message without `on line`, and F:215 rewrite only when `issue.line > formLines` (alt: rewrite skipped for a form-located issue) | TF:339, TF:340 |
| lib/aoe4-build-order/search/template-form.test.ts:333 | T:544 message without `on line`, and the same form-located skip | TF:339, TF:340 |
| lib/aoe4-build-order/search/template-form.test.ts:337 | T:465 start-point failure issue `line: 2` | TF:337 |
| lib/aoe4-build-order/search/template-form.test.ts:338 | F:207 drop `issue.code === 'paste'` | TF:338 |
| lib/aoe4-build-order/search/template-form.test.ts:339 | T:562 message without `on line` (row repeat); T:544 (row negative time) | TF:339 |
| lib/aoe4-build-order/search/template-form.test.ts:340 | F:215 rewrite only when `issue.line > formLines` (form-located skipped) | TF:340 |
| lib/aoe4-build-order/search/template-form.test.ts:343 | see claim rows | TF:346, TF:347 |
| claim lib/aoe4-build-order/search/template-form.test.ts:343 a duplicate hole message names the earlier hole line | T:296 message without `on line` | TF:346 |
| claim lib/aoe4-build-order/search/template-form.test.ts:343 a form line number is not rewritten | F:215 rewrite for every number (`> 0`) | TF:347 |
| lib/aoe4-build-order/search/template-form.test.ts:346 | T:296 message without `on line` | TF:346 |
| lib/aoe4-build-order/search/template-form.test.ts:347 | F:215 rewrite for every number (`> 0`) | TF:347 |
| lib/aoe4-build-order/search/template.test.ts:194 | T:335 `must be 2, 3 or 4` to `should be 2, 3 or 4` | TT:194 |
| lib/aoe4-build-order/search/template.test.ts:198 | T:307 `more than N holes` to `over N holes` | TT:198 |
| lib/aoe4-build-order/search/template.test.ts:208 | T:457 unused-hole issue `line + 1` | TT:208 |
| lib/aoe4-build-order/search/template.test.ts:230 | T:219 `expression ends early` to `expression stops early` | TT:230 |
| lib/aoe4-build-order/search/template.test.ts:240 | T:405 `'#end' with no open block` to `'#end' without a block` | TT:240 |
| lib/aoe4-build-order/search/template.test.ts:244 | T:73 `depth: 8` to `depth: 7` (nesting 8 deep now issues) | TT:244 |
| lib/aoe4-build-order/search/template.test.ts:252 | T:512 empty issue `line: 2` | TT:252 |
| lib/aoe4-build-order/search/template.test.ts:257 | T:514 issues returned unsorted | TT:257 |
| lib/aoe4-build-order/search/template.test.ts:267 | T:473 `line: found.line` (not mapped through `templateLine`; row 272 fails too) | TT:267 |
| lib/aoe4-build-order/search/template.test.ts:272 | T:472 message remapped without the `g` flag (only the first `line N`) | TT:272 |
| lib/aoe4-build-order/search/template.test.ts:277 | T:473 issue with no build line gets `line: 2` | TT:277 |
| lib/aoe4-build-order/search/template.test.ts:281 | T:233 `division by zero` to `divide by zero` | TT:281 |
| lib/aoe4-build-order/search/template.test.ts:285 | T:531 `expansion work passes` to `expansion work exceeds` | TT:285 |
| lib/aoe4-build-order/search/template.test.ts:454 | see claim rows | TT:456 |
| claim lib/aoe4-build-order/search/template.test.ts:454 line, word and argument text | T:379 `line: index` (zero based) | TT:456 |
| claim lib/aoe4-build-order/search/template.test.ts:454 inner spacing of a name kept | T:379 args collapse runs of whitespace | TT:456 |
| claim lib/aoe4-build-order/search/template.test.ts:454 a #search line inside an #if block is found | T:379 directives skipped while inside `#if` | TT:456 |
| claim lib/aoe4-build-order/search/template.test.ts:454 other lines unmodified | T:380 `rest.push(trimmed)` | TT:456 |
| claim lib/aoe4-build-order/search/template.test.ts:454 other lines in order | T:380 `rest.unshift(raw)` | TT:456 |
| lib/aoe4-build-order/search/template.test.ts:456 | T:380 `rest.push(trimmed)` | TT:456 |
| lib/aoe4-build-order/search/template.test.ts:466 | see claim rows | TT:467, TT:469 |
| claim lib/aoe4-build-order/search/template.test.ts:466 a #search line after body text is found | T:379 `line: index` | TT:467 |
| claim lib/aoe4-build-order/search/template.test.ts:466 a text with none returns no directives and rest equal to its lines | T:379 `head.startsWith('#search')` (alt: prefix match) | TT:469 |
| lib/aoe4-build-order/search/template.test.ts:467 | T:379 `line: index` | TT:467 |
| lib/aoe4-build-order/search/template.test.ts:469 | T:379 `head.startsWith('#search')` | TT:469 |
| claim lib/aoe4-build-order/search/template.test.ts:472 issue lines of #search lines after body text and inside a block stay the original template lines | T:379 `line: index` (zero-based directive line) | TT:474 |
| lib/aoe4-build-order/search/template.test.ts:472 | see claim row | TT:474 |
| lib/aoe4-build-order/search/template.test.ts:474 | T:379 `line: index + 1` to `line: index` (zero-based line; every row fails, the assertion is its own) | TT:474 |

## Codegen, build, lint

- codegen: not configured (`commands.codegen` empty).
- build: not re-run; this pass changes test files and one doc comment only (the previous report's `next build` passed on the production code, which is unchanged).
- lint: `npx tsc --noEmit && npm run lint:dup` passed at the tip (0 clones, both jscpd configs).
- No stage skipped.

## Invariant check

- A3, A1, A2 and browser-safety: unchanged from the previous report; production code is untouched except a doc comment.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- The copied parse helper in `template-form.test.ts` (review finding), now the shared `templateIssues`.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 727b5ca085bdce035072a0644db3f7f911c5f990
