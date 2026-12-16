# SGS-247 implementer 9 (Re-spec 2 pass)

- Ticket: SGS-247, Parse and expand build-search templates (Feature, risk high).
- Branch: `sgs-247-search-template`. Tip: `7f20c1251f5e693e4d422c7f92d0fe93716648eb`.
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-247-search-template`.
- Base: `origin/main`, which now holds SGS-246 (`a218725 feat: Add the skip after Ns step marker`).

## What this pass did

1. `checkout.sh task` reused the checkout at `166d634`. The checkout had no `origin/sgs-247-search-template` ref, so there was no pre-call record and no own-commit check (common.md Skips). The tip did not change.
2. SGS-246 has been merged to `origin/main`, and the branch was based on `27aa0bb`. I merged `origin/main` into the branch (`3dcf82c`, a merge with no conflicts). I did not rebase.
3. `3dcf82c` -> `59c199d`: the Re-spec 2 changes listed below.
4. `7f20c12`: a test-only commit that pins the work-bound reason to its limit, so that a changed limit fails a row on its assertion.

The work at `166d634` stands. Re-spec 2 changed only these:
- `quote` and `STALL` were local copies. They are replaced by imports.
- The work bound now charges expression items.
- `MAX_LINE_VISITS` is renamed `MAX_EXPANSION_WORK`.
- Finiteness checks are added to the float weight and the time reader.
- Test rows are added.

## Files touched

- `lib/aoe4-build-order/parse-text.ts`: adds the `export` keyword to `SECONDS` and to `quote`. The bodies are unchanged.
- `lib/aoe4-build-order/search/template.ts`:
  - imports `quote` and `SECONDS` from `../parse-text`, and the local `quote` and `STALL` are deleted;
  - every hole name and every quoted expression or line in an issue message now goes through `quote`;
  - `charge(out, cost)` and `chargedValue` replace `visit`, so evaluating an expression charges `expr.length`;
  - `MAX_EXPANSION_WORK` replaces `MAX_LINE_VISITS`, with a new reason text;
  - `seconds()` rejects a total that is not a safe integer;
  - `readFloat` rejects a weight that is not finite.
- `lib/aoe4-build-order/search/template.test.ts`:
  - 3 directive rows: non-finite weight, unsafe `age by` time, capped quote;
  - the reason table is rebuilt as 4 rows (two of them new: the 20000-term `#if` in `#repeat N` plus three `#repeat 200`, and the 20000-term `#if` evaluated 200 times);
  - a new parse test: the paste issue on line 1 for the same 20000-term template at N = 200;
  - the helpers `SUM_20000`, `WORK_REASON`, `repeat200` and `repeatNText`.

## Tests run

- `npx vitest run lib/aoe4-build-order/search/`: 161 passed, 0 failed (at `7f20c12`).
- `npm test` (the full suite) at `7f20c12`: 116 files passed and 1 skipped; 3844 tests passed and 2 skipped. The 2 skips are the `blob-build-store.live.test.ts` tests, which REPO.md Tooling gaps accepts.
- Invariants the new tests encode:
  - S3 bounded time: expansion work counts expression items evaluated as well as lines visited. The 20000-term template returns `{ok: false}` within vitest's default timeout, both from `expandSearchTemplate` and through `parseSearchTemplate`'s start-point check.
  - Every stored `#search` number is finite, and every stored time is a safe integer.
  - A quoted token is capped the same way paste-text issues cap it.
- No acceptance spec was added or edited.

## Pre-existing tests edited

None outside this branch's own new test file. `parse-text.test.ts` and every other existing test are unchanged.

## Doc claims

- `template.ts` comment on `MAX_EXPANSION_WORK`: "Lines that write nothing count too, so nested `#repeat` blocks with empty bodies stay bounded; expression items count because the template text has no length cap, so one visit can cost as much as its expression."
  - True by `template.ts:writeNodes`: `charge(out, 1)` per node visited and per `#repeat` copy, whether or not anything is written.
  - True by `chargedValue`: `charge(out, expr.length)` before every `evaluate`, in a text hole, an `#if` and a `#repeat`.
- `template.test.ts` comment on `repeatNText`: "The outer count is the hole N, so a start point of N = 0 writes no copies." True by the helper: `#repeat N` wraps `inner`, and `= ${start}` sets the start value.

## Pinned outputs

None pinned from engine output.

The reason strings are built from `SIM_INPUT_BOUNDS.textChars.max`:
- the text bound: `expanded text passes ${max} characters`;
- the work bound: `expansion work passes ${10 * max} (template lines visited plus expression items evaluated)`.

At this base `max` is 120000, because SGS-246 raised it from 100000. That is why the old literal `100000` row no longer held after the merge.

## Mutation checks

Item list the table was built from (`mutation-items.sh` on the task checkout against `origin/main`):

`at 7f20c1251f5e693e4d422c7f92d0fe93716648eb 65d9877396bd6fc8`

- **Final tip check**: I re-ran it at the final tip and got the same line (`at 7f20c12… 65d9877396bd6fc8`), so no test file changed after the table run.
- **Earlier run**: a first run at `59c199d` (hash `fd7bb9bfb3452d2b`) was discarded before any break ran. I changed `WORK_REASON` and committed `7f20c12`, then rebuilt the scratch. The item line numbers are identical between the two runs.
- **Where the breaks ran**: in the `mutate-SGS-247` scratch (`checkout.sh scratch "$PROJECT_DIR" mutate-SGS-247 sgs-247-search-template sgs-247-search-template`, created at `7f20c12`). The task checkout was clean, so nothing was copied in.
- **Provisioning**: `bash .../bin/link-node-modules.sh .` through `run.sh`. That is the repo's lockfile-hash `node_modules` install. There is no `commands.codegen`.
- **How each break ran**:
  - The break was an exact-text edit of `lib/aoe4-build-order/search/template.ts` in the scratch. Each old text was checked to occur exactly once.
  - Then `timeout 200 npx vitest run lib/aoe4-build-order/search/template.test.ts --reporter=json` ran through `run.sh`.
  - The failing test's first stack frame in the test file was read.
  - `git checkout -- <file>` reset the file, and `git diff --exit-code` was confirmed clean before the next break. All 124 breaks reset clean.
  - One break, `charge(out, 0)` (expression items not charged, the rejected alternative), ran with `-t 'evaluated 200 times'` on its own row. Without the filter, the other 20000-term row and the parse test spin for minutes under that break, which is the defect being fixed.
- **`tree-record.sh` on the task checkout**:
  - before the scratch: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing;
  - after `checkout.sh remove ... mutate-SGS-247`: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing;
  - the two records match.

How to read the table:
- `T` = `lib/aoe4-build-order/search/template.test.ts`; `S` = `lib/aoe4-build-order/search/template.ts`.
- S line numbers are at `7f20c12`.
- "Failed at" is the assertion line in T where the item's own test failed. For a table row, that is the row's own test name.

| Item | Break (S line: change) | Alternative substituted (stated choice) | Failed at |
|---|---|---|---|
| T:105 test | S:478 default budget 1500 -> 1000 |  | T:108 |
| T:105 claim "every field ... the design default" | S:477 default stall 120 -> 60 |  | T:108 |
| T:108 assertion | S:478 default budget 1500 -> 1000 |  | T:108 |
| T:151 assertion (reads table) | S:164 `from + index * step` -> `from + index` |  | T:151 |
| T:154 test | S:306 cap check `>= LIMITS.holes - 1` then silent `return` |  | T:156 |
| T:156 assertion | same |  | T:156 |
| T:159 test (directive table) | S:378 unknown word -> `else return;` |  | T:203 |
| T:159 claim "as a directive issue" | S:103 `directiveError` code 'directive' -> 'expr' |  | T:203 |
| T:159 claim "on its line" | S:487 issue line `index + 1` -> `index + 2` |  | T:203 |
| T:160 row | S:378 -> `else return;` |  | T:203 |
| T:161 row | S:82 TIME `(\d\d)` -> `(\d\d?)` | one-digit seconds accepted | T:203 |
| T:162 row | S:141 drop `Number(match[2]) >= 60` |  | T:203 |
| T:163 row | S:135 drop `!INTEGER.test(token)` |  | T:203 |
| T:164 row | S:294 a later declaration replaces the earlier one | last declaration wins | T:203 |
| T:165 row | S:335 `ages.has` check -> `false` |  | T:203 |
| T:166 row | S:304 includes check -> `false` |  | T:203 |
| T:167 row | S:160 -> `if (to < from) return [];` |  | T:203 |
| T:168 row | S:161 `step <= 0` -> `step < 0` |  | T:203 |
| T:169 row | S:158 `step = Math.abs(...)` | sign ignored | T:203 |
| T:170 row | S:370 repeat check -> `false` | a repeat is last-wins | T:203 |
| T:171 row | S:370 repeat check -> `false` | last-wins | T:203 |
| T:172 row | S:370 repeat check -> `false` | last-wins | T:203 |
| T:173 row | S:370 repeat check -> `false` | last-wins | T:203 |
| T:174 row | S:370 repeat check -> `false` | last-wins | T:203 |
| T:175 row | S:370 repeat check -> `false` | last-wins | T:203 |
| T:176 row | S:370 repeat check -> `false` | last-wins | T:203 |
| T:177 row | S:293 drop `KEYWORDS.has(name)` |  | T:203 |
| T:178 row | S:293 drop `KEYWORDS.has(name)` |  | T:203 |
| T:179 row | S:293 `NAME` -> `/^\w+$/` | `\w` names | T:203 |
| T:180 row | S:293 `NAME` -> `/^\w+$/` | `\w` names | T:203 |
| T:181 row | S:173 duplicate check -> `false` (the Set drops it silently) |  | T:203 |
| T:182 row | S:163 `> LIMITS.values` -> `> LIMITS.values + 1` |  | T:203 |
| T:183 row | S:169 `> LIMITS.values` -> `> LIMITS.values + 1` |  | T:203 |
| T:184 row | S:71 budget min 1 -> 0 |  | T:203 |
| T:185 row | S:71 budget max 20000 -> 20001 |  | T:203 |
| T:186 row | S:347 `min` -> `min - 1` |  | T:203 |
| T:187 row | S:347 `max` -> `max + 1` |  | T:203 |
| T:188 row | S:315 `> LIMITS.scoreTimes` -> `+ 1` |  | T:203 |
| T:189 row | S:412 `at > durationSeconds` -> `> durationSeconds + 1` |  | T:203 |
| T:190 row | S:418 skip every default (`line === undefined` -> continue) | defaults not checked against a shorter duration | T:203 |
| T:191 row | S:413 `floatTo > durationSeconds` -> `> durationSeconds + 60` |  | T:203 |
| T:192 row | S:328 `from >= to` -> `from > to` |  | T:203 |
| T:193 row | S:328 `from >= to` -> `from === to` |  | T:203 |
| T:194 row | S:413 float fit -> `undefined` |  | T:203 |
| T:195 row | S:413 float fit -> `undefined`, plus a check in `readFloat` (S:328) against the duration read so far | check at the float line with the duration read so far | T:203 |
| T:196 row | S:81 DECIMAL -> `/^-?\d+(\.\d+)?$/` |  | T:203 |
| T:197 row | S:334 -> `age < 1 \|\| age > 4` |  | T:203 |
| T:198 row | S:334 -> `age < 2 \|\| age > 5` |  | T:203 |
| T:199 row | S:322 drop `\|\| !Number.isFinite(Number(weight))` | DECIMAL check only (the `166d634` behavior) | T:203 |
| T:200 row | S:143 safe-integer check -> `false` |  | T:203 |
| T:201 row | S:5 import `quote` -> a local `quote` with no `shortText` cap (the `166d634` copy) | a local quoting copy without the cap | T:203 |
| T:201 claim "shortened" | same | a local quoting copy without the cap | T:203 |
| T:203 assertion | S:378 -> `else return;` |  | T:203 |
| T:206 test | S:306 `>=` -> `>` |  | T:207 |
| T:206 claim "on its line" | S:306 cap issue pushed on line 1 instead of thrown |  | T:207 |
| T:207 assertion | S:306 `>=` -> `>` |  | T:207 |
| T:210 test (hole table) | S:284 body `{}` uses not recorded |  | T:217 |
| T:210 claim "as a hole issue" | S:434 undeclared code 'hole' -> 'expr' |  | T:217 |
| T:211 row | S:284 body uses not recorded |  | T:217 |
| T:212 row | S:392 `#if` expression uses not recorded |  | T:217 |
| T:213 row | S:392 `#repeat` expression uses not recorded |  | T:217 |
| T:214 row | S:438 unused check -> `false` |  | T:217 |
| T:214 claim "on its declaration line" | S:438 unused issue line -> 1 |  | T:217 |
| T:215 row | S:432 names compared without case | case-insensitive names | T:217 |
| T:217 assertion | S:438 unused check -> `false` |  | T:217 |
| T:220 test (accepts a hole) | S:392 `#if` uses not recorded |  | T:225 |
| T:221 row | S:392 `#if` uses not recorded |  | T:225 |
| T:222 row | S:273 an undeclared name rejected at the moment of use | names checked during the pass, not after it | T:225 |
| T:225 assertion | S:273 undeclared-at-use rejection |  | T:225 |
| T:228 test (expr table) | S:216 drop `expression ends early` |  | T:239 |
| T:228 claim "as an expr issue" | S:190 `fail` code 'expr' -> 'directive' |  | T:239 |
| T:229 row | S:216 drop the check |  | T:239 |
| T:230 row | S:218 `throw` -> `continue` |  | T:239 |
| T:231 row | S:206 drop the throw |  | T:239 |
| T:232 row | S:210 `<=` -> `<` | comparisons allowed in `{}` | T:239 |
| T:233 row | S:210 `<=` -> `===` | only comparisons rejected | T:239 |
| T:234 row | S:392 `kind === 'repeat'` -> `false` | `#repeat` takes the full expression | T:239 |
| T:235 row | S:282 `throw` -> `break` |  | T:239 |
| T:236 row | S:191 an empty expression compiles to `[]` |  | T:239 |
| T:237 row | S:191 an empty expression compiles to `[]` |  | T:239 |
| T:239 assertion | S:216 drop the check |  | T:239 |
| T:244 test (block table) | S:385 `#end` with no open block popped silently |  | T:249 |
| T:244 claim "as a block issue" | S:385 code 'block' -> 'expr' |  | T:249 |
| T:245 row | S:385 silent pop |  | T:249 |
| T:246 row | S:490 unclosed-block loop over `[]` |  | T:249 |
| T:246 claim "on its opening line" | S:490 issue line -> last file line |  | T:249 |
| T:247 row | S:393 `> LIMITS.depth` -> `> LIMITS.depth + 1` |  | T:249 |
| T:247 claim "#if and #repeat counted together" | S:393 count only `#if` blocks | each kind counted on its own | T:249 |
| T:249 assertion | S:393 `+ 1` |  | T:249 |
| T:252 test | S:393 `>` -> `>=` |  | T:253 |
| T:253 assertion | S:393 `>` -> `>=` |  | T:253 |
| T:256 test (empty table) | S:492 empty check -> `false` |  | T:261 |
| T:256 claim "as an empty issue" | S:492 code 'empty' -> 'hole' |  | T:261 |
| T:257 row | S:492 -> `false` |  | T:261 |
| T:258 row | S:492 -> `false` |  | T:261 |
| T:259 row | S:492 -> `false` |  | T:261 |
| T:261 assertion | S:492 -> `false` |  | T:261 |
| T:264 test | S:494 no sort |  | T:266 |
| T:264 claim "every issue" | S:494 `.slice(0, 1)` | first issue only | T:266 |
| T:264 claim "sorted by line" | S:494 no sort | detection order | T:266 |
| T:264 claim "skips the paste check while any exists" | S:494 append `pasteIssues(...)` to the issue list | paste check runs anyway | T:266 |
| T:266 assertion | S:494 no sort |  | T:266 |
| T:274 test | S:455 `line: found.line ?? 1` | output line, as textToBuildOrder gives it | T:276 |
| T:274 claim "paste issue" | S:453 code 'paste' -> 'expr' |  | T:276 |
| T:274 claim "template line of the offending text" | S:454 message not rewritten | output line in the label | T:276 |
| T:276 assertion | S:455 output line |  | T:276 |
| T:279 test | S:454 regex `/\bline (\d+)\b/g` -> `/^line (\d+)\b/` | only the leading label rewritten | T:281 |
| T:279 claim "names template lines only" | S:454 message not rewritten |  | T:281 |
| T:281 assertion | S:454 leading label only |  | T:281 |
| T:284 test | S:455 `templateLine(found.line ?? 1)` | a line-less issue taken as output line 1 | T:286 |
| T:284 claim "paste issue" | S:453 code -> 'expr' |  | T:286 |
| T:284 claim "on line 1" | S:455 line-less issue mapped from output line 1 |  | T:286 |
| T:286 assertion | S:455 line-less issue mapped from output line 1 |  | T:286 |
| T:289 test | S:446 failure -> `return []` |  | T:290 |
| T:289 claim "paste issue" | S:446 code -> 'expr' |  | T:290 |
| T:289 claim "on line 1" | S:446 line -> last template node's line |  | T:290 |
| T:290 assertion | S:446 failure ignored |  | T:290 |
| T:293 test | S:446 failure -> `return []` |  | T:294 |
| T:293 claim "paste issue" | S:446 code -> 'expr' |  | T:294 |
| T:293 claim "on line 1" | S:446 line -> last template node's line |  | T:294 |
| T:293 claim "passes the expansion work bound" | S:511 work-bound reason -> the old `expansion visits more than` text |  | T:294 |
| T:294 assertion | S:446 failure ignored |  | T:294 |
| T:299 test | S:479 default seed -> `Math.random()` |  | T:300 |
| T:300 assertion | S:479 `Math.random()` |  | T:300 |
| T:334 assertion (evaluates table) | S:87 `*`/`/` precedence 5 -> 4 | `*` same as `+` | T:334 |
| T:349 assertion (writes table) | S:523 always `String(value)` | `@{}` written as a plain integer | T:349 |
| T:352 test | S:403 comments parsed as body |  | T:354 |
| T:352 claim "verbatim" | S:403 comment -> `tokens.join(' ')` | whitespace normalised | T:354 |
| T:352 claim "without reading its holes" | S:403 comments parsed as body |  | T:354 |
| T:354 assertion | S:403 comments parsed as body |  | T:354 |
| T:361 test | S:543 `copy < Math.max(count, 1)` |  | T:365 |
| T:362 row | S:543 `Math.max(count, 1)` |  | T:365 |
| T:363 row | S:542 `count > max` -> `count >= max` |  | T:365 |
| T:365 assertion | S:543 `Math.max(count, 1)` |  | T:365 |
| T:368 test | S:543 `copy < Math.min(count, 3)` |  | T:369 |
| T:369 assertion | S:543 `Math.min(count, 3)` |  | T:369 |
| T:372 test | S:536 `lineMap.push(out.lines.length)` | identity map | T:374 |
| T:372 claim "each output line to its template line" | S:536 identity map |  | T:374 |
| T:372 claim "without directive lines" | S:537 write `#if` lines into the output |  | T:374 |
| T:374 assertion | S:536 identity map |  | T:374 |
| T:387 assertion (reason table, nested repeat) | S:534 text bound -> `false` |  | T:387 |
| T:397 assertion (reason table) | S:230 division by zero -> `return 0` |  | T:397 |
| T:400 test | S:564 `lineMap` gets a random entry |  | T:402 |
| T:400 claim "text" | S:564 text gets a random trailing comment line |  | T:402 |
| T:400 claim "lineMap" | S:564 random `lineMap` entry |  | T:402 |
| T:402 assertion | S:564 random `lineMap` entry |  | T:402 |
| T:410 assertion not.toThrow | S:555 last list value rejected (`values.slice(0, -1)`) |  | T:410 |
| T:411 assertion toThrow | S:555 point check -> `false` |  | T:411 |
| T:416 test | S:496, S:559 template lines kept in a module WeakMap keyed by the template object | state outside the plain data | T:418 |
| T:418 assertion | same |  | T:418 |
| T:421 test | S:532 expansion pushes and pops on `node.parts` |  | T:423 |
| T:423 assertion | same |  | T:423 |
| T:426 test | S:536 expansion caches `node.cached = text` |  | T:430 |
| T:430 assertion | same |  | T:430 |
| T:437 test | S:78 `NAME` -> `/^[A-Za-z]$/` |  | T:439 |
| T:437 claim "parses" | S:78 single-letter names |  | T:439 |
| T:437 claim "the start point its = values name" | S:303 `= v` read but not stored |  | T:442 |
| T:439 assertion | S:78 single-letter names |  | T:439 |
| T:441 assertion | S:357 name -> first token only |  | T:441 |
| T:442 assertion | S:303 `= v` ignored |  | T:442 |
| T:445 test | S:497 paste check skipped plus S:523 time holes written as plain integers |  | T:447 |
| T:445 claim "text the paste check accepts" | same |  | T:447 |
| T:447 assertion | same |  | T:447 |
| T:460 assertion toContain | S:228 `*` -> `+` |  | T:460 |
| T:463 assertion | S:559 always expand at the start point | holes not substituted per point | T:463 |

Extra breaks on rows the item list does not print (rows of the generic-typed `it.each` tables). Each one failed at its own row on the table's assertion line:
- **reads table**: the `step` break also failed the row `reads a range whose last step overshoots` at T:151.
- **evaluates table**, all at T:334:
  - `-` and `/` right-associative (S:211 `>=` -> `>`): rows `- left to right` and `/ left to right`;
  - floor division (S:231): `/ toward zero`;
  - `and` at the same precedence as `or` (S:87): `and before or`;
  - `==` yields 2 (S:232): `comparisons as 1 or 0`;
  - `!=` as `==` (S:233), `<` as `<=` (S:234), `<=` as `<` (S:235), `>` as `>=` (S:236), `>=` as `>` (S:237): the row for each operator;
  - a bare `#if` keeps its lines only for values > 0 (S:538): `a bare #if B for B = -2`;
  - one copy per `#repeat` (S:543): `#if per copy inside #repeat` and `#repeat inside #if`.
- **writes table**: every hole written as a time (S:284 `time: true`) failed `writes an offset hole` at T:349.
- **reason table, nested repeat**, all at T:387:
  - row 2 (empty body): work limit doubled (S:76 `10 *` -> `20 *`);
  - row 3 (20000 terms in `#repeat N` plus three `#repeat 200`): work limit doubled (S:76);
  - row 4 (20000 terms evaluated 200 times): expression items not charged (S:516 `charge(out, 0)`). This is the rejected alternative (count visited lines only). The row returns `ok: true` and fails on its assertion.
- **reason table**, all at T:397: `#repeat` -1 accepted (S:542); 201 accepted (S:542); the negative-time check removed (S:524); `isSafeInteger` -> `isFinite` (S:251).
- **throws table**, all at T:411: only a missing hole checked (S:555) fails the off-list row; no point check fails both rows.
- **1TC moved-hole table**: expand-at-start fails rows F and farms at T:463, as well as row B.

## Codegen, build, lint

- codegen: not set in REPO.md.
- build: `link-node-modules.sh . && npx next build` passed at `59c199d`. `7f20c12` changes only the test file.
- lint: `npx tsc --noEmit && npm run lint:dup` passed at `7f20c12`: tsc clean, and jscpd found 0 clones in both configurations.
- unit: `npm test` passed at `7f20c12` (figures above).
- `git diff --stat origin/main` lists only the three ticket files. No tool-made changes needed reverting.
- No acceptance spec was added or edited. No server or background process was started.

## Invariant check

- **A1 (game numbers only from data)**: upheld. The template holds no game numbers. Expanded text goes through `textToBuildOrder` with `buildOrderCatalog(data)`.
- **A3 (determinism)**: upheld.
  - There is no clock, no randomness, and no module-level mutable state.
  - The new `charge` and `chargedValue` mutate only the per-call `Output`.
  - The `SECONDS` regex has no `/g`, so `exec` keeps no `lastIndex` state.
- **S3 (bounded time)**: upheld for the case review 6 found. One expansion now does at most `10 * textChars.max` work units, and each evaluated expression item counts as one unit. The 20000-term template returns in milliseconds.
- **A2, S1**: not touched; no cross-app import.

## Unverified assumptions added to the ticket

None. The paste check uses the real `textToBuildOrder` with `ENGLISH`.

## Defects fixed in code this ticket adds or changes

- `template.ts` work bound (`charge` and `chargedValue`): one long expression evaluated many times was unbounded per visit. Tests: T:387 rows 3 and 4, and T:293.
- `template.ts` `readFloat`: a 400-digit weight was stored as `Infinity`. Test: T:199 row.
- `template.ts` `seconds`: an `age N by` time past the safe integer range was accepted. Test: T:200 row.
- `template.ts` quoting: a long token was quoted whole. Test: T:201 row.

## Out-of-scope findings

- `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/mutdrive.py` and `mutbatch.py` are still stray mutation scratch scripts at the state-dir root. They name `mutate-SGS-229` and come from an earlier run. They are untouched.
- `$FACTORY_DIR/worktrees/` also holds loose files that are not checkouts: `mutate-run.sh` and several `suite-*.log` files.

## Verdict
verdict: needs_review
tip: 7f20c1251f5e693e4d422c7f92d0fe93716648eb
