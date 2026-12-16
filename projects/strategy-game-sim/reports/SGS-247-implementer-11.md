# SGS-247 implementer 11 (Rework 1 pass)

- Ticket: SGS-247, Parse and expand build-search templates (Feature, risk high).
- Branch: `sgs-247-search-template`. Tip: `ce6691f7e4dc8845ff5f996480db504146b68691`.
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-247-search-template`.
- Base: `origin/main`.

## What this pass did

1. `checkout.sh task` reused the checkout at `7f20c12` (printed `reused ... 7f20c1251f5e693e4d422c7f92d0fe93716648eb`). The checkout holds no `origin/sgs-247-search-template` ref (`git rev-parse --verify -q` exit 1), so no pre-call record and no own-commit check apply (common.md Skips); the tip did not change.
2. Rework 1 required fix, done and ticked in the ticket:
   - `template.ts:168` `listValues`: `spec.join('').split(',')` -> `spec.join(' ').split(',').map((token) => token.trim())`. A whitespace-only separator now reaches `integer` as `'1 2'` and becomes a `directive` issue; `6, 8` still gives `[6, 8]`.
   - Added the directive-table row given verbatim: `['a list with values separated by spaces', '#search hole G 1 2', 2, "a hole value must be an integer, got '1 2'"]` (T:183).
   - Added a reads-table row for the second half of criterion (rework 1): `['an explicit list with a space after each comma', '#search hole F 6, 8', (t) => t.holes[0].values, [6, 8]]` (T:127).
3. Commit `ce6691f` on top of `7f20c12`. Nothing else changed.

## Files touched

- `lib/aoe4-build-order/search/template.ts`: `listValues` keeps token boundaries when splitting the value list.
- `lib/aoe4-build-order/search/template.test.ts`: one directive row (space-separated list) and one reads row (space after each comma).
- Ticket `SGS-247-search-template.md`: ticked the Rework 1 Required-fixes box.

## Tests run

- `npx vitest run lib/aoe4-build-order/search/`: 163 passed, 0 failed.
- `npm test` (full suite): 116 files passed, 1 skipped; 3846 tests passed, 2 skipped (the `blob-build-store.live.test.ts` skips REPO.md Tooling gaps accepts).
- Invariants encoded by the new rows: a hole value list never merges two whitespace-separated numbers into one value (it is a `directive` issue on its line); a comma followed by a space still separates two values.
- No acceptance spec added or edited.

## Pre-existing tests edited

None (the test file is this branch's own new file).

## Doc claims

None added or changed.

## Pinned outputs

None.

## Mutation checks

Table built from: `at ce6691f7e4dc8845ff5f996480db504146b68691 2ce532f1b0ed35d4`. Re-run at the final tip gave the same line, so no test file changed after the table run.

- Where: the `mutate-SGS-247` scratch (`checkout.sh scratch "$PROJECT_DIR" mutate-SGS-247 sgs-247-search-template sgs-247-search-template`, created at `ce6691f`). The task checkout was clean (everything committed), so nothing was copied in.
- Provisioning: `bash .../bin/link-node-modules.sh .` through `run.sh` (the repo's lockfile-hash `node_modules` install); no `commands.codegen`. Unbroken run in the scratch: 163 passed.
- Every break (all 127 of report 9's set, re-run at this tip because every item at or after T:126 moved line, plus 4 new breaks for the changed `listValues`) was an exact-text edit of `template.ts` (old text checked to occur exactly once), then `timeout 200 npx vitest run lib/aoe4-build-order/search/template.test.ts --reporter=json` through `run.sh`, reading the failing test's first test-file stack frame, then `git checkout -- <file>` and `git diff --exit-code` (all reset clean). `charge(out, 0)` ran filtered with `-t 'evaluated 200 times'` as in report 9 (the unfiltered run spins on the other 20000-term rows under that break).
- `tree-record.sh` on the task checkout: before the scratch `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing; after `checkout.sh remove ... mutate-SGS-247`, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status listing. The two match.

`T` = `lib/aoe4-build-order/search/template.test.ts`, `S` = `lib/aoe4-build-order/search/template.ts` (S line numbers at `ce6691f`; S line count is unchanged from `7f20c12`). Columns: item, break, alternative substituted (stated choice), failed at.

| Item | Break (S line: change) | Alternative substituted | Failed at |
|---|---|---|---|
| T:105 test | S:478 default budget 1500 -> 1000 |  | T:108 |
| T:105 claim "every field ... the design default" | S:477 default stall 120 -> 60 |  | T:108 |
| T:108 assertion | S:478 default budget 1500 -> 1000 |  | T:108 |
| T:152 assertion (reads table) | S:164 `from + index * step` -> `from + index` |  | T:152 |
| T:155 test | S:306 cap check `>= LIMITS.holes - 1` then silent `return` |  | T:157 |
| T:157 assertion | same |  | T:157 |
| T:160 test (directive table) | S:378 unknown word -> `else return;` |  | T:205 |
| T:160 claim "as a directive issue" | S:103 `directiveError` code 'directive' -> 'expr' |  | T:205 |
| T:160 claim "on its line" | S:487 issue line `index + 1` -> `index + 2` |  | T:205 |
| T:161 row | S:378 -> `else return;` |  | T:205 |
| T:162 row | S:82 TIME `(\d\d)` -> `(\d\d?)` | one-digit seconds accepted | T:205 |
| T:163 row | S:141 drop `Number(match[2]) >= 60` |  | T:205 |
| T:164 row | S:135 drop `!INTEGER.test(token)` |  | T:205 |
| T:165 row | S:294 a later declaration replaces the earlier one | last declaration wins | T:205 |
| T:166 row | S:335 `ages.has` check -> `false` |  | T:205 |
| T:167 row | S:304 includes check -> `false` |  | T:205 |
| T:168 row | S:160 -> `if (to < from) return [];` |  | T:205 |
| T:169 row | S:161 `step <= 0` -> `step < 0` |  | T:205 |
| T:170 row | S:158 `step = Math.abs(...)` | sign ignored | T:205 |
| T:171 row | S:370 repeat check -> `false` | a repeat is last-wins | T:205 |
| T:172 row | S:370 repeat check -> `false` | last-wins | T:205 |
| T:173 row | S:370 repeat check -> `false` | last-wins | T:205 |
| T:174 row | S:370 repeat check -> `false` | last-wins | T:205 |
| T:175 row | S:370 repeat check -> `false` | last-wins | T:205 |
| T:176 row | S:370 repeat check -> `false` | last-wins | T:205 |
| T:177 row | S:370 repeat check -> `false` | last-wins | T:205 |
| T:178 row | S:293 drop `KEYWORDS.has(name)` |  | T:205 |
| T:179 row | S:293 drop `KEYWORDS.has(name)` |  | T:205 |
| T:180 row | S:293 `NAME` -> `/^\w+$/` | `\w` names | T:205 |
| T:181 row | S:293 `NAME` -> `/^\w+$/` | `\w` names | T:205 |
| T:182 row | S:173 duplicate check -> `false` (the Set drops it silently) |  | T:205 |
| T:183 row (new) | S:168 `spec.join(' ').split(',').map(trim)` -> `spec.join('').split(',')` | tokens joined with no separator (the bounced tip's behavior: `1 2` read as 12) | T:205 |
| T:183 row (new) | S:168 split on `/[\s,]+/` | whitespace accepted as a value separator | T:205 |
| T:183 row (new) | S:168 `.map(trim)` -> `.filter((token) => INTEGER.test(token))` | malformed tokens silently dropped | T:205 |
| T:184 row | S:163 `> LIMITS.values` -> `> LIMITS.values + 1` |  | T:205 |
| T:185 row | S:169 `> LIMITS.values` -> `> LIMITS.values + 1` |  | T:205 |
| T:186 row | S:71 budget min 1 -> 0 |  | T:205 |
| T:187 row | S:71 budget max 20000 -> 20001 |  | T:205 |
| T:188 row | S:347 `min` -> `min - 1` |  | T:205 |
| T:189 row | S:347 `max` -> `max + 1` |  | T:205 |
| T:190 row | S:315 `> LIMITS.scoreTimes` -> `+ 1` |  | T:205 |
| T:191 row | S:412 `at > durationSeconds` -> `> durationSeconds + 1` |  | T:205 |
| T:192 row | S:418 skip every default (`line === undefined` -> continue) | defaults not checked against a shorter duration | T:205 |
| T:193 row | S:413 `floatTo > durationSeconds` -> `> durationSeconds + 60` |  | T:205 |
| T:194 row | S:328 `from >= to` -> `from > to` |  | T:205 |
| T:195 row | S:328 `from >= to` -> `from === to` |  | T:205 |
| T:196 row | S:413 float fit -> `undefined` |  | T:205 |
| T:197 row | S:413 float fit -> `undefined`, plus a check in `readFloat` (S:328) against the duration read so far | check at the float line with the duration read so far | T:205 |
| T:198 row | S:81 DECIMAL -> `/^-?\d+(\.\d+)?$/` |  | T:205 |
| T:199 row | S:334 -> `age < 1 \|\| age > 4` |  | T:205 |
| T:200 row | S:334 -> `age < 2 \|\| age > 5` |  | T:205 |
| T:201 row | S:322 drop `\|\| !Number.isFinite(Number(weight))` | DECIMAL check only | T:205 |
| T:202 row | S:143 safe-integer check -> `false` |  | T:205 |
| T:203 row | S:5 import `quote` -> a local `quote` with no `shortText` cap | a local quoting copy without the cap | T:205 |
| T:203 claim "shortened" | same | a local quoting copy without the cap | T:205 |
| T:205 assertion | S:378 -> `else return;` |  | T:205 |
| T:208 test | S:306 `>=` -> `>` |  | T:209 |
| T:208 claim "on its line" | S:306 cap issue pushed on line 1 instead of thrown |  | T:209 |
| T:209 assertion | S:306 `>=` -> `>` |  | T:209 |
| T:212 test (hole table) | S:284 body `{}` uses not recorded |  | T:219 |
| T:212 claim "as a hole issue" | S:434 undeclared code 'hole' -> 'expr' |  | T:219 |
| T:213 row | S:284 body uses not recorded |  | T:219 |
| T:214 row | S:392 `#if` expression uses not recorded |  | T:219 |
| T:215 row | S:392 `#repeat` expression uses not recorded |  | T:219 |
| T:216 row | S:438 unused check -> `false` |  | T:219 |
| T:216 claim "on its declaration line" | S:438 unused issue line -> 1 |  | T:219 |
| T:217 row | S:432 names compared without case | case-insensitive names | T:219 |
| T:219 assertion | S:438 unused check -> `false` |  | T:219 |
| T:222 test (accepts a hole) | S:392 `#if` uses not recorded |  | T:227 |
| T:223 row | S:392 `#if` uses not recorded |  | T:227 |
| T:224 row | S:273 an undeclared name rejected at the moment of use | names checked during the pass, not after it | T:227 |
| T:227 assertion | S:273 undeclared-at-use rejection |  | T:227 |
| T:230 test (expr table) | S:216 drop `expression ends early` |  | T:241 |
| T:230 claim "as an expr issue" | S:190 `fail` code 'expr' -> 'directive' |  | T:241 |
| T:231 row | S:216 drop the check |  | T:241 |
| T:232 row | S:218 `throw` -> `continue` |  | T:241 |
| T:233 row | S:206 drop the throw |  | T:241 |
| T:234 row | S:210 `<=` -> `<` | comparisons allowed in `{}` | T:241 |
| T:235 row | S:210 `<=` -> `===` | only comparisons rejected | T:241 |
| T:236 row | S:392 `kind === 'repeat'` -> `false` | `#repeat` takes the full expression | T:241 |
| T:237 row | S:282 `throw` -> `break` |  | T:241 |
| T:238 row | S:191 an empty expression compiles to `[]` |  | T:241 |
| T:239 row | S:191 an empty expression compiles to `[]` |  | T:241 |
| T:241 assertion | S:216 drop the check |  | T:241 |
| T:246 test (block table) | S:385 `#end` with no open block popped silently |  | T:251 |
| T:246 claim "as a block issue" | S:385 code 'block' -> 'expr' |  | T:251 |
| T:247 row | S:385 silent pop |  | T:251 |
| T:248 row | S:490 unclosed-block loop over `[]` |  | T:251 |
| T:248 claim "on its opening line" | S:490 issue line -> last file line |  | T:251 |
| T:249 row | S:393 `> LIMITS.depth` -> `> LIMITS.depth + 1` |  | T:251 |
| T:249 claim "#if and #repeat counted together" | S:393 count only `#if` blocks | each kind counted on its own | T:251 |
| T:251 assertion | S:393 `+ 1` |  | T:251 |
| T:254 test | S:393 `>` -> `>=` |  | T:255 |
| T:255 assertion | S:393 `>` -> `>=` |  | T:255 |
| T:258 test (empty table) | S:492 empty check -> `false` |  | T:263 |
| T:258 claim "as an empty issue" | S:492 code 'empty' -> 'hole' |  | T:263 |
| T:259 row | S:492 -> `false` |  | T:263 |
| T:260 row | S:492 -> `false` |  | T:263 |
| T:261 row | S:492 -> `false` |  | T:263 |
| T:263 assertion | S:492 -> `false` |  | T:263 |
| T:266 test | S:494 no sort |  | T:268 |
| T:266 claim "every issue" | S:494 `.slice(0, 1)` | first issue only | T:268 |
| T:266 claim "sorted by line" | S:494 no sort | detection order | T:268 |
| T:266 claim "skips the paste check while any exists" | S:494 append `pasteIssues(...)` to the issue list | paste check runs anyway | T:268 |
| T:268 assertion | S:494 no sort |  | T:268 |
| T:276 test | S:455 `line: found.line ?? 1` | output line, as textToBuildOrder gives it | T:278 |
| T:276 claim "paste issue" | S:453 code 'paste' -> 'expr' |  | T:278 |
| T:276 claim "template line of the offending text" | S:454 message not rewritten | output line in the label | T:278 |
| T:278 assertion | S:455 output line |  | T:278 |
| T:281 test | S:454 regex `/\bline (\d+)\b/g` -> `/^line (\d+)\b/` | only the leading label rewritten | T:283 |
| T:281 claim "names template lines only" | S:454 message not rewritten |  | T:283 |
| T:283 assertion | S:454 leading label only |  | T:283 |
| T:286 test | S:455 `templateLine(found.line ?? 1)` | a line-less issue taken as output line 1 | T:288 |
| T:286 claim "paste issue" | S:453 code -> 'expr' |  | T:288 |
| T:286 claim "on line 1" | S:455 line-less issue mapped from output line 1 |  | T:288 |
| T:288 assertion | S:455 line-less issue mapped from output line 1 |  | T:288 |
| T:291 test | S:446 failure -> `return []` |  | T:292 |
| T:291 claim "paste issue" | S:446 code -> 'expr' |  | T:292 |
| T:291 claim "on line 1" | S:446 line -> last template node's line |  | T:292 |
| T:292 assertion | S:446 failure ignored |  | T:292 |
| T:295 test | S:446 failure -> `return []` |  | T:296 |
| T:295 claim "paste issue" | S:446 code -> 'expr' |  | T:296 |
| T:295 claim "on line 1" | S:446 line -> last template node's line |  | T:296 |
| T:295 claim "passes the expansion work bound" | S:511 work-bound reason -> the old `expansion visits more than` text |  | T:296 |
| T:296 assertion | S:446 failure ignored |  | T:296 |
| T:301 test | S:479 default seed -> `Math.random()` |  | T:302 |
| T:302 assertion | S:479 `Math.random()` |  | T:302 |
| T:336 assertion (evaluates table) | S:87 `*`/`/` precedence 5 -> 4 | `*` same as `+` | T:336 |
| T:351 assertion (writes table) | S:523 always `String(value)` | `@{}` written as a plain integer | T:351 |
| T:354 test | S:403 comments parsed as body |  | T:356 |
| T:354 claim "verbatim" | S:403 comment -> `tokens.join(' ')` | whitespace normalised | T:356 |
| T:354 claim "without reading its holes" | S:403 comments parsed as body |  | T:356 |
| T:356 assertion | S:403 comments parsed as body |  | T:356 |
| T:363 test | S:543 `copy < Math.max(count, 1)` |  | T:367 |
| T:364 row | S:543 `Math.max(count, 1)` |  | T:367 |
| T:365 row | S:542 `count > max` -> `count >= max` |  | T:367 |
| T:367 assertion | S:543 `Math.max(count, 1)` |  | T:367 |
| T:370 test | S:543 `copy < Math.min(count, 3)` |  | T:371 |
| T:371 assertion | S:543 `Math.min(count, 3)` |  | T:371 |
| T:374 test | S:536 `lineMap.push(out.lines.length)` | identity map | T:376 |
| T:374 claim "each output line to its template line" | S:536 identity map |  | T:376 |
| T:374 claim "without directive lines" | S:537 write `#if` lines into the output |  | T:376 |
| T:376 assertion | S:536 identity map |  | T:376 |
| T:389 assertion (reason table, nested repeat) | S:534 text bound -> `false` |  | T:389 |
| T:399 assertion (reason table) | S:230 division by zero -> `return 0` |  | T:399 |
| T:402 test | S:564 `lineMap` gets a random entry |  | T:404 |
| T:402 claim "text" | S:564 text gets a random suffix |  | T:404 |
| T:402 claim "lineMap" | S:564 random `lineMap` entry |  | T:404 |
| T:404 assertion | S:564 random `lineMap` entry |  | T:404 |
| T:412 assertion not.toThrow | S:555 last list value rejected (`values.slice(0, -1)`) |  | T:412 |
| T:413 assertion toThrow | S:555 point check -> `false` |  | T:413 |
| T:418 test | S:496, S:559 template lines kept in a module WeakMap keyed by the template object | state outside the plain data | T:420 |
| T:420 assertion | same |  | T:420 |
| T:423 test | S:532 expansion pushes and pops on `node.parts` |  | T:425 |
| T:425 assertion | same |  | T:425 |
| T:428 test | S:536 expansion caches `node.cached = text` |  | T:432 |
| T:432 assertion | same |  | T:432 |
| T:439 test | S:78 `NAME` -> `/^[A-Za-z]$/` |  | T:441 |
| T:439 claim "parses" | S:78 single-letter names |  | T:441 |
| T:439 claim "the start point its = values name" | S:303 `= v` read but not stored |  | T:444 |
| T:441 assertion | S:78 single-letter names |  | T:441 |
| T:443 assertion | S:357 name -> first token only |  | T:443 |
| T:444 assertion | S:303 `= v` ignored |  | T:444 |
| T:447 test | S:497 paste check skipped plus S:523 time holes written as plain integers |  | T:449 |
| T:447 claim "text the paste check accepts" | same |  | T:449 |
| T:449 assertion | same |  | T:449 |
| T:462 assertion toContain | S:228 `*` -> `+` |  | T:462 |
| T:465 assertion | S:559 always expand at the start point | holes not substituted per point | T:465 |

Rows of generic-typed `it.each` tables that `mutation-items.sh` does not print, each failing on its own row:
- reads table, new row T:127 `an explicit list with a space after each comma`: values silently filtered to integers (S:168 `.filter((token) => INTEGER.test(token))`) failed at T:152 (`expected [ 6 ] to strictly equal [ 6, 8 ]`). The untrimmed-token break (S:168 drop `.map(trim)`) also fails this row, but inside the `template()` parse-ok helper (T:14) called from the row, so it is not counted for T:152.
- reads table: the `step` break also failed `reads a range whose last step overshoots` at T:152.
- evaluates table, all at T:336: `-`/`/` right-associative (S:211) failed `- left to right` and `/ left to right`; floor division (S:231) `/ toward zero`; `and` at `or` precedence (S:87) `and before or`; `==` yields 2 (S:232) `comparisons as 1 or 0`; `!=` as `==` (S:233), `<` as `<=` (S:234), `<=` as `<` (S:235), `>` as `>=` (S:236), `>=` as `>` (S:237) each its operator row; bare `#if` only for > 0 (S:538) `a bare #if B for B = -2`; one copy per `#repeat` (S:543) `#if per copy inside #repeat` and `#repeat inside #if`.
- writes table: every hole written as a time (S:284) failed `writes an offset hole` at T:351.
- reason table, nested repeat, all at T:389: work limit doubled (S:76) failed rows 2 and 3; expression items not charged (S:516 `charge(out, 0)`, the rejected alternative of counting visited lines only) failed row 4.
- reason table, all at T:399: `#repeat` -1 accepted (S:542); 201 accepted (S:542); negative-time check removed (S:524); `isSafeInteger` -> `isFinite` (S:251).
- throws table, all at T:413: only a missing hole checked (S:555) fails the off-list row; no point check fails both rows.
- 1TC moved-hole table, at T:465: expand-at-start fails rows F and farms.

## Codegen, build, lint

- codegen: not set.
- build: `link-node-modules.sh . && npx next build` passed at the working tree that became `ce6691f`.
- lint: `npx tsc --noEmit && npm run lint:dup` passed (tsc clean, jscpd 0 clones).
- unit: `npm test` passed (figures above).
- `git diff --stat origin/main`: only the three ticket files (`parse-text.ts`, `template.ts`, `template.test.ts`). No tool-made changes to revert.
- No server or background process started; none left running.

## Invariant check

- A1: upheld; the change touches only hole-value list splitting, no game numbers.
- A3: upheld; `listValues` stays pure (no state, clock or randomness).
- S3: unchanged; the value-count cap still applies to the split list.
- A2, S1: not touched.

## Unverified assumptions added to the ticket

None.

## Defects fixed in code this ticket adds or changes

- `template.ts` `listValues`: `#search hole F 6 8` parsed as `[68]` with no issue. Now a `directive` issue on its line. Test: T:183 row; T:127 row covers `6, 8` still giving two values.

## Out-of-scope findings

None new. (Report 9's stray `mutdrive.py`/`mutbatch.py` and loose `worktrees/*.log` files remain untouched.)

## Verdict
verdict: needs_review
tip: ce6691f7e4dc8845ff5f996480db504146b68691
