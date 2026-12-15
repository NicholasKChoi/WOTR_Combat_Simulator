# SGS-247 implementer report

- Ticket: SGS-247 (Parse and expand build-search templates), first pass (no Rework or Re-spec section to apply beyond Re-spec 1, which is already folded into Scope and Acceptance).
- Branch: `sgs-247-search-template`, base `origin/main` (27aa0bb).
- Tip: `166d634a65bdfa8fae265901ee601dce15cf6e8c`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-247-search-template`
- The checkout was new (no pre-call record or own-commit check needed).
- Commits: 29fa6f3 feat (module and tests), 6a623a9 and 5ec3fed test (helpers changed so each check fails on its own assertion), 166d634 docs (three doc comments narrowed).

## Files touched

- `lib/aoe4-build-order/search/template.ts` (new, 556 lines; about 430 of business logic). Holds the line classifier, `#search` directive reader, shunting-yard expression compiler and postfix evaluator, `#if`/`#repeat` block tree, issue collection and sorting, the start-point paste check with `lineMap` rewriting, and bounded expansion. It is browser-safe. It imports only `../data` (type), `../format-time`, `../model` (type), `../schema` (`SIM_INPUT_BOUNDS`, `buildOrderCatalog`) and `../text-to-build`, and has no module-level mutable state.
- `lib/aoe4-build-order/search/template.test.ts` (new, 444 lines): the unit tests, 155 cases.

No other file changed. `git diff --stat origin/main` lists only these two files.

## Tests

- `npx vitest run lib/aoe4-build-order/search/template.test.ts`: 155 passed, 0 failed.
- `npm test` (full suite): 115 files passed and 1 skipped; 3768 tests passed and 2 skipped. The skips are the pre-existing `blob-build-store.live.test.ts` ones listed in REPO.md Tooling gaps.
- Invariants the tests encode:
  - **Defaults** (criterion 1): every field the template leaves unset takes the design default.
  - **Directives** (criteria 2 and 3): each `#search` form sets its field, and each design-table rule and ticket decision gives a `directive` issue on its own line. Both sides of each bound are tested.
  - **Holes** (criterion 4): `hole` issues for undeclared and unused holes. Names are case-sensitive, and a hole may be declared after its use.
  - **Expression errors** (criterion 5): `expr` issues.
  - **Blocks** (criterion 6): `block` issues. The depth limit counts `#if` and `#repeat` together.
  - **Empty** (criterion 7): an `empty` issue, sorted with the other issues by line.
  - **Issue collection** (criterion 8): every issue is returned, sorted by line, and the paste check does not run while any other issue exists.
  - **Paste issues** (criteria 9 and 10) are mapped to template lines, including the cross-step `by line M` reference. Issues with no line, and expansion failures, go on line 1.
  - **Operators** (criterion 11): precedence, associativity and division toward zero are pinned.
  - **Expansion** (criteria 12 to 14): holes are written as integers or as `m:ss` after `@`, comments are written as is, `#repeat` counts are respected, and `lineMap` is checked.
  - **Expansion failures** (criteria 15 and 16): bounded failures with a reason, and a throw for a point that is not on the grid.
  - **Purity** (criterion 17): parse and expand give the same results each time, a `structuredClone` or a deeply frozen template expands the same, and expanding leaves the template unchanged.
  - **1TC example** (criterion 18): it parses, its start text passes `textToBuildOrder`, and moving a hole changes exactly the expected text.
- No acceptance spec was added or edited (no criterion names one).

## Pre-existing tests edited

None.

## Decisions the ticket left open (each covered by a test or noted here)

- A `#search hole` line whose name is valid but whose values are bad still counts as declared. Its later uses therefore raise no extra undeclared-hole issue, and `empty` is reported only when the file has no `#search hole` line with a valid name.
- An explicit list may be written with spaces after the commas (`0, 180, 240`); the tokens are joined before splitting on commas. Hole values and seeds may be negative integers. `stall` has no upper bound beyond a safe integer, since the design gives none.
- The `#if`/`#repeat` expression is the rest of the line after the keyword. Tokens after `#end` are ignored (not tested; the design is silent).
- A `#search name` line with no text is a `directive` issue.
- The fit check skips a `duration` line that is itself invalid. A score or float line that has its own issue is not checked again.
- The text-hole upper repeat bound uses `SIM_INPUT_BOUNDS.repeat.max` (200, the same cap `xN` uses) instead of a new 200 literal. The other template caps (16 holes, 100 values, depth 8, 8 score times, budget 1..20000) are local `LIMITS`, since the design gives them only for templates.
- `MAX_LINE_VISITS = 10 * SIM_INPUT_BOUNDS.textChars.max` (1,000,000). It counts every node visit and every `#repeat` copy, so eight nested `#repeat 200` with an empty body stop within a fraction of a second.
- Expressions compile to postfix with an iterative shunting-yard, and evaluation uses a stack. Neither recurses, so a very long or deeply parenthesised expression cannot overflow the call stack. Operator lookup uses a `Map`, so a hole named `constructor` is never read as an operator.

## Doc claims

Each comment sentence added, with the code that makes it true:

- template.ts header: "Build-search templates: paste text with `{expr}` holes, `#search` directive lines and `#if`/`#repeat` blocks." True by `readLine` (classification), `textParts` (holes), `readDirective` and `readBlockLine`.
- `SearchPoint`: "One value per declared hole, keyed by hole name." True by `expandSearchTemplate`'s check loop over `template.holes`.
- `SearchHole`: "A declared hole: the values it may take, in the order written, and its starting value." True by `listValues` (insertion order kept) and `rangeValues` (ascending as written `a..b`), and `readHole` (`start`).
- `TemplateIssue`: "A problem that rejects a template; `line` is the 1-based template line." True by `parseSearchTemplate` (`line: index + 1`) and `pasteIssues` (template line through `lineMap`).
- `ScoreSpec`: "The spend term and float penalty of a candidate's score; times in seconds, `times` in the order written." True by `readScore` (`times.map(seconds)`, no sort).
- `SearchConstraints`: "The constraints a candidate must meet; `ages` sorted by age ascending, times in seconds." True by `parseSearchTemplate`'s `constraints.ages.sort((a, b) => a.age - b.age)` and `readAge`/`readSetting`.
- `ExprItem`: "Postfix order, so evaluation needs no recursion however long the expression is." True by `compileExpr` (shunting-yard output) and `evaluate` (one loop over a stack).
- `SearchTemplate`: "A parsed template: plain data, so it survives structuredClone." True because `parseSearchTemplate` builds it from object and array literals only. The test 'expands a structuredClone of a template to the same text' checks this.
- `MAX_LINE_VISITS`: "Visits count lines that write nothing too, so nested `#repeat` blocks with empty bodies stay bounded." True by `writeNodes`, which calls `visit(out)` per node and per `#repeat` copy. The test 'returns a reason for eight nested #repeat 200 with a body that writes nothing' checks it.
- `PRECEDENCE`: "A Map, not an object, so a hole-shaped token like `constructor` is never read as an operator." True by `PRECEDENCE.get` on a `Map` (no prototype lookup).
- `Args`: "Reads `#search` arguments in order, throwing a `directive` issue for a missing, wrong or extra one." True by `next`, `word` and `end`.
- `compileExpr`: "Turns expression text into postfix order (shunting-yard), or throws an `expr` issue." True by the `fail` helper (`LineIssue('expr', ...)`).
- `fitIssues`: "A default that no longer fits is reported on the `duration` line; a written score or float line on its own line." True by `line: line ?? state.seen.get('duration') ?? 1`.
- `parseSearchTemplate`: "Parses a search template in one pass, returning it or its issues sorted by template line; `data` gives the catalog for the start-point paste check, which runs only when no other issue was found." True by the single `text.split('\n').forEach`, the early return before `pasteIssues`, and `buildOrderCatalog(data)`.
- `expandSearchTemplate`: "Writes a template out for one point; throws for a point that is not on the template's grid, and returns the first failure reason otherwise." True by the `throw new Error` check loop and the `ExpandFailure` catch, which returns on the first failure.
- Test comments:
  - `BODY`: "Uses F only in an #if condition, so the start-point paste check sees nothing but the start line."
  - `issues`: "A template that parses has no issues, so a check that wrongly accepts fails the caller's assertion."
  - `probeText`: "Lines inside `#if T` are dropped at the start point (T = 0) ..."
  - `probeLines`: "The lines `body` writes (the trailing start line dropped), or the failure reason as the only line."
  - The nested repeat test: "The outer count is a hole starting at 0, so the start-point paste check writes no copies." Each matches its helper's code.

## Pinned outputs

These message texts come from the real `textToBuildOrder` (run against `ENGLISH`), rewritten to template lines:

- 'reports a paste issue on the template line of the offending text': `at start point: line 4: unknown unit "knigt"`. Input: `#search hole F 6..10`, `# knights`, `start -> sheep`, `at {F} vils produce knigt from stable`.
- 'names template lines only in a paste issue that cites an earlier step': `at start point: line 5: wheelbarrow is already researched by line 4`. Input: `#search hole F 6..10`, `# eco`, `start -> sheep`, `at {F} vils research wheelbarrow`, `research wheelbarrow`. At the base, output lines 4 and 3 would be named.
- 'reports more than 1000 written-out steps as a paste issue on line 1': `at start point: steps: 1200 steps, more than 1000`. Input: `#repeat 40` / `#repeat 30` / `pause capital-town-center`.

## Bug ticket

Not a Bug ticket (Feature), so there is no regression-at-base run.

## Mutation checks

Item list the table was built from (run on the task checkout against `origin/main`):

`at 5ec3fed2c9640d958264fe11afb22fdd1fa0731d 49eee29c140e7119`

I re-ran `mutation-items.sh` at the final tip and got `at 166d634a65bdfa8fae265901ee601dce15cf6e8c 49eee29c140e7119`. The hash is the same, so no test file changed after the table run; 166d634 changes only three doc comments in template.ts, and no line numbers moved.

- **Where the breaks ran**: in the `mutate-SGS-247` scratch (`checkout.sh scratch ... mutate-SGS-247 sgs-247-search-template sgs-247-search-template`) at 5ec3fed. The task checkout was clean, so nothing needed copying in.
- **Provisioning in the scratch**: `bash .../bin/link-node-modules.sh .` (the repo's lockfile-hash node_modules cache install). There is no `commands.codegen`.
- **How each break ran**: each break was applied to `lib/aoe4-build-order/search/template.ts` in the scratch. Then `timeout 120 npx vitest run lib/aoe4-build-order/search/template.test.ts --reporter=json` ran through `run.sh`, and the failing test's first stack frame in the test file was read. The file was reset with `git checkout -- <file>` and `git diff --exit-code` was confirmed clean before the next break. All 117 breaks reset clean.
- **Earlier scratch**: an earlier scratch at 6a623a9 was discarded, because I edited the test file in the task checkout mid-run. The run was then redone at 5ec3fed with fresh records.
- **`tree-record.sh` on the task checkout**: before the scratch it printed `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing. After `checkout.sh remove ... mutate-SGS-247` it printed `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing. The two records match.

How to read the table:
- `T` = `lib/aoe4-build-order/search/template.test.ts`; `S` = `lib/aoe4-build-order/search/template.ts`.
- "Failed at" is the assertion line in T where the item's own test (and, for a row, that row's own test name) failed.
- Claim rows are marked `claim` and carry the test item's line.

| Item | Break (S line: change) | Alternative substituted (stated choice) | Failed at |
|---|---|---|---|
| T:93 test (defaults) | S:476 default budget 1500 -> 1000 | | T:96 |
| claim T:93 "every field ... design default" | S:475 default stall 120 -> 60 | | T:96 |
| T:96 assertion | S:476 default budget 1500 -> 1000 | | T:96 |
| T:139 assertion (reads table) | S:162 `from + index * step` -> `from + index` | | T:139 (row 'a range with step') |
| T:142 test 'accepts 16 holes' | S:304 cap check -> `>= LIMITS.holes - 1` then silently `return` | | T:144 |
| T:144 assertion | same as above | | T:144 |
| T:147 test (directive table) | S:376 unknown word -> `else return;` | | T:188 |
| claim T:147 "as a directive issue" | S:103 `directiveError` code 'directive' -> 'expr' | | T:188 ('an unknown #search word') |
| claim T:147 "on its line" | S:485 issue line `index + 1` -> `index + 2` | | T:188 ('a bad number') |
| T:148 row unknown word | S:376 -> `else return;` | | T:188 |
| T:149 row `4:7` | S:80 TIME `(\d\d)` -> `(\d\d?)` | one-digit seconds accepted | T:188 |
| T:150 row `4:75` | S:141 drop `Number(match[2]) >= 60` | | T:188 |
| T:151 row bad number | S:135 drop `!INTEGER.test(token)` (Number('1e3') accepted) | | T:188 |
| T:152 row duplicate hole | S:292 duplicate -> later declaration replaces earlier | last declaration wins | T:188 |
| T:153 row duplicate age | S:333 `ages.has` check -> `false` | | T:188 |
| T:154 row start not in list | S:302 includes check -> `false` | | T:188 |
| T:155 row b < a | S:158 -> `if (to < from) return [];` | | T:188 |
| T:156 row step 0 | S:159 `step <= 0` -> `step < 0` | | T:188 |
| T:157 row negative step | S:156 `step = Math.abs(...)` | sign ignored | T:188 |
| T:158 row second duration | S:368 repeat check -> `false` | a repeat is last-wins | T:188 |
| T:159 row second score | S:368 repeat check -> `false` | last-wins | T:188 |
| T:160 row second float | S:368 repeat check -> `false` | last-wins | T:188 |
| T:161 row second stall | S:368 repeat check -> `false` | last-wins | T:188 |
| T:162 row second budget | S:368 repeat check -> `false` | last-wins | T:188 |
| T:163 row second seed | S:368 repeat check -> `false` | last-wins | T:188 |
| T:164 row second name | S:368 repeat check -> `false` | last-wins | T:188 |
| T:165 row named `and` | S:291 drop `KEYWORDS.has(name)` | | T:188 |
| T:166 row named `or` | S:291 drop `KEYWORDS.has(name)` | | T:188 |
| T:167 row leading digit | S:291 `NAME` -> `/^\w+$/` | `\w` names | T:188 |
| T:168 row char outside letters/digits | S:291 `NAME` -> `/^\w+$/` | `\w` names | T:188 |
| T:169 row duplicate list value | S:171 duplicate check -> `false` (Set dedups silently) | | T:188 |
| T:170 row 101 range values | S:161 `> LIMITS.values` -> `> LIMITS.values + 1` | | T:188 |
| T:171 row 101 listed values | S:167 `> LIMITS.values` -> `> LIMITS.values + 1` | | T:188 |
| T:172 row budget 0 | S:70 budget min 1 -> 0 | | T:188 |
| T:173 row budget 20001 | S:70 budget max 20000 -> 20001 | | T:188 |
| T:174 row duration 0:59 | S:345 `min` -> `min - 1` | | T:188 |
| T:175 row duration 60:01 | S:345 `max` -> `max + 1` | | T:188 |
| T:176 row 9 score times | S:313 `> LIMITS.scoreTimes` -> `+ 1` | | T:188 |
| T:177 row score time past duration | S:410 `at > durationSeconds` -> `> durationSeconds + 1` | | T:188 |
| T:178 row default score past short duration | S:416 skip every default (`line === undefined` -> continue) | defaults not checked against a shorter duration | T:188 |
| T:179 row default float past short duration | S:411 `floatTo > durationSeconds` -> `> durationSeconds + 60` | | T:188 |
| T:180 row float from == to | S:326 `from >= to` -> `from > to` | | T:188 |
| T:181 row float from > to | S:326 `from >= to` -> `from === to` | | T:188 |
| T:182 row float end past duration before it | S:411 float fit -> `undefined` | | T:188 |
| T:183 row float end past duration after it | S:411 float fit -> `undefined`, plus a check in `readFloat` (S:327) against the duration known so far | check at the float line with the duration read so far | T:188 |
| T:184 row negative weight | S:79 DECIMAL -> `/^-?\d+(\.\d+)?$/` | | T:188 |
| T:185 row age 1 | S:332 -> `age < 1 \|\| age > 4` | | T:188 |
| T:186 row age 5 | S:332 -> `age < 2 \|\| age > 5` | | T:188 |
| T:188 assertion | S:376 -> `else return;` | | T:188 |
| T:191 test 17th hole | S:304 `>=` -> `>` | | T:192 |
| claim T:191 "on its line" | S:304 cap issue pushed on line 1 instead of thrown | | T:192 |
| T:192 assertion | S:304 `>=` -> `>` | | T:192 |
| T:195 test (hole table) | S:282 body `{}` uses not recorded | | T:202 |
| claim T:195 "as a hole issue" | S:432 undeclared code 'hole' -> 'expr' | | T:202 ('a body hole naming no declared hole') |
| T:196 row body hole undeclared | S:282 body uses not recorded | | T:202 |
| T:197 row `#if` undeclared | S:390 `#if` expression uses not recorded | | T:202 |
| T:198 row `#repeat` undeclared | S:390 `#repeat` expression uses not recorded | | T:202 |
| T:199 row unused hole | S:436 unused check -> `false` | | T:202 |
| claim T:199 "on its declaration line" | S:436 unused issue line -> 1 | | T:202 |
| T:200 row lowercase use | S:430 case-insensitive name match | names compared without case | T:202 |
| T:202 assertion | S:436 unused check -> `false` | | T:202 |
| T:205 test (accepts a hole) | S:390 `#if` uses not recorded | | T:210 |
| T:206 row used only in `#if` | S:390 `#if` uses not recorded | | T:210 |
| T:207 row declared after use | S:271 undeclared name rejected at the moment of use | names checked during the pass, not after it | T:210 |
| T:210 assertion | S:271 undeclared-at-use rejection | | T:210 |
| T:213 test (expr table) | S:214 drop `expression ends early` | | T:224 |
| claim T:213 "as an expr issue" | S:188 `fail` code 'expr' -> 'directive' | | T:224 ('{F+}') |
| T:214 row `{F+}` | S:214 drop the check | | T:224 |
| T:215 row unopened paren | S:216 `throw` -> `continue` | | T:224 |
| T:216 row unclosed paren | S:204 drop the throw | | T:224 |
| T:217 row comparison in `{}` | S:208 `<=` -> `<` | comparisons allowed in `{}` | T:224 |
| T:218 row `and` in `{}` | S:208 `<=` -> `===` | only comparisons rejected | T:224 |
| T:219 row comparison in `#repeat` | S:390 `kind === 'repeat'` -> `false` | `#repeat` takes the full expression | T:224 |
| T:220 row unclosed `{` | S:280 `throw` -> `break` | | T:224 |
| T:221 row `#if` with no expression | S:390 empty expression accepted as `[]` | | T:224 |
| T:222 row `#repeat` with no expression | S:390 empty expression accepted as `[]` | | T:224 |
| T:224 assertion | S:214 drop the check | | T:224 |
| T:229 test (block table) | S:383 `#end` with no open block silently popped | | T:234 |
| claim T:229 "as a block issue" | S:383 code 'block' -> 'expr' | | T:234 |
| T:230 row `#end` no open block | S:383 silent pop | | T:234 |
| T:231 row block left open | S:488 unclosed loop over `[]` | | T:234 |
| claim T:231 "on its opening line" | S:488 issue line -> last file line | | T:234 |
| T:232 row nesting 9 deep | S:391 `> LIMITS.depth` -> `> LIMITS.depth + 1` | | T:234 |
| claim T:232 "#if and #repeat counted together" | S:391 count only `#if` blocks | each kind counted on its own | T:234 |
| T:234 assertion | S:391 `+ 1` | | T:234 |
| T:237 test 8 deep accepted | S:391 `>` -> `>=` | | T:238 |
| T:238 assertion | S:391 `>` -> `>=` | | T:238 |
| T:241 test (empty table) | S:490 empty check -> `false` | | T:246 |
| claim T:241 "as an empty issue" | S:490 code 'empty' -> 'hole' | | T:246 |
| T:242 row empty file | S:490 -> `false` | | T:246 |
| T:243 row comments only | S:490 -> `false` | | T:246 |
| T:244 row hole with no hole declared | S:490 -> `false` | | T:246 |
| T:246 assertion | S:490 -> `false` | | T:246 |
| T:249 test every issue sorted | S:492 no sort | | T:251 |
| claim T:249 "every issue" | S:492 `.slice(0, 1)` | first issue only | T:251 |
| claim T:249 "sorted by line" | S:492 no sort | detection order | T:251 |
| claim T:249 "skips the paste check while any exists" | S:492 append `pasteIssues(...)` to the issue list | paste check runs anyway | T:251 |
| T:251 assertion | S:492 no sort | | T:251 |
| T:259 test paste on template line | S:453 `line: found.line ?? 1` | output line, as at the base | T:261 |
| claim T:259 "paste issue" | S:451 code 'paste' -> 'expr' | | T:261 |
| claim T:259 "template line" | S:452 message not rewritten | output line in the label | T:261 |
| T:261 assertion | S:453 output line | | T:261 |
| T:264 test cross-step | S:452 regex `/\bline (\d+)\b/g` -> `/^line (\d+)\b/` | only the leading label rewritten | T:266 |
| claim T:264 "names template lines only" | S:452 message not rewritten | | T:266 |
| T:266 assertion | S:452 leading label only | | T:266 |
| T:269 test >1000 steps on line 1 | S:453 `templateLine(found.line ?? 1)` | a line-less issue taken as output line 1 | T:271 |
| claim T:269 "paste issue" | S:451 code -> 'expr' | | T:271 |
| T:271 assertion | S:453 line-less issue mapped from output line 1 | | T:271 |
| T:274 test expansion fails | S:444 failure -> `return []` | | T:275 |
| claim T:274 "paste issue" | S:444 code -> 'expr' | | T:275 |
| claim T:274 "on line 1" | S:444 line -> last template node's line | | T:275 |
| T:275 assertion | S:444 failure ignored | | T:275 |
| T:278 test same text deeply equal | S:477 default seed -> `Math.random()` | | T:279 |
| T:279 assertion | S:477 `Math.random()` | | T:279 |
| T:313 assertion (evaluates table) | S:86 `*`/`/` precedence 5 -> 4 | `*` same as `+` | T:313 ('* before +') |
| T:328 assertion (writes table) | S:514 always `String(value)` | `@{}` written as a plain integer | T:328 ('@{B} as m:ss for 240') |
| T:331 test comment kept | S:401 comments parsed as body | | T:333 |
| claim T:331 "verbatim" | S:401 comment -> `tokens.join(' ')` | whitespace normalised | T:333 |
| claim T:331 "without reading its holes" | S:401 comments parsed as body | | T:333 |
| T:333 assertion | S:401 comments parsed as body | | T:333 |
| T:340 test repeat copies | S:534 `copy < Math.max(count, 1)` | | T:344 |
| T:341 row 0 copies | S:534 `Math.max(count, 1)` | | T:344 |
| T:342 row 200 copies | S:533 `count > max` -> `count >= max` | | T:344 |
| T:344 assertion | S:534 `Math.max(count, 1)` | | T:344 |
| T:347 test nested multiply | S:534 `copy < Math.min(count, 3)` | | T:348 |
| T:348 assertion | S:534 `Math.min(count, 3)` | | T:348 |
| T:351 test lineMap | S:527 `lineMap.push(out.lines.length)` | identity map | T:353 |
| claim T:351 "each output line to its template line" | S:527 identity map | | T:353 |
| claim T:351 "without directive lines" | S:528 write `#if` lines into the output | | T:353 |
| T:353 assertion | S:527 identity map | | T:353 |
| T:366 assertion (nested repeat bound) | S:525 text bound -> `false` | | T:366 ('with a body line') |
| T:376 assertion (reason table) | S:228 division by zero -> `return 0` | | T:376 ('division by zero') |
| T:379 test same text and lineMap | S:555 `lineMap` gets a random entry | | T:381 |
| claim T:379 "text" | S:555 text gets random trailing spaces | | T:381 |
| claim T:379 "lineMap" | S:555 random `lineMap` entry | | T:381 |
| T:381 assertion | S:555 random `lineMap` entry | | T:381 |
| T:389 assertion not.toThrow | S:546 last list value rejected (`values.slice(0, -1)`) | | T:389 |
| T:390 assertion toThrow | S:546 point check -> `false` | | T:390 (both rows) |
| T:395 test structuredClone | S:494 and S:550 expansion reads a non-enumerable `body` property that `structuredClone` drops | | T:397 |
| T:397 assertion | same | | T:397 |
| T:400 test deeply frozen | S:527 expansion pushes and pops on `node.parts` | | T:402 (TypeError: object is not extensible) |
| T:402 assertion | same | | T:402 |
| T:405 test unchanged | S:527 expansion caches `node.cached = text` | | T:409 |
| T:409 assertion | same | | T:409 |
| T:416 test 1TC parses | S:76 `NAME` -> `/^[A-Za-z]$/` | | T:418 |
| claim T:416 "parses" | S:76 single-letter names | | T:418 |
| claim T:416 "start point its = values name" | S:301 `= v` read but not stored | | T:421 |
| T:418 assertion | S:76 single-letter names | | T:418 |
| T:420 assertion | S:355 name -> first token only | | T:420 |
| T:421 assertion | S:301 `= v` ignored | | T:421 |
| T:424 test start text passes paste check | S:495 paste check skipped plus S:514 time holes written as plain integers | | T:426 |
| claim T:424 "text the paste check accepts" | same | | T:426 |
| T:426 assertion | same | | T:426 |
| T:439 assertion toContain | S:226 `*` -> `+` | | T:439 (row 'farms') |
| T:442 assertion | S:550 always expand at the start point | holes not substituted per point | T:442 (rows B, F, farms) |

Extra breaks run on rows the item list does not print (the generic-typed `it.each` tables), all failing at their own row on the table's assertion line:
- **reads table (T:139)**: none beyond the break above.
- **evaluates table (T:313)**:
  - `-` and `/` made right-associative: `>= precedence` -> `> precedence` (S:209).
  - division by floor instead of toward zero (S:229).
  - `and` given the same precedence as `or` (S:86).
  - `==` yields 2 instead of 1 (S:230).
  - `<` acts as `<=` (S:232).
  - `>=` acts as `>` (S:235).
  - a bare `#if` keeps its lines only for values `> 0` (S:529).
  - one copy per `#repeat` (S:534).
- **writes table (T:328)**: every hole written as a time, `time: true` (S:282).
- **reason table (T:376)**: `#repeat` -1 accepted (S:533), 201 accepted (S:533), the negative-time check removed (S:515), and `isSafeInteger` replaced by `isFinite` (S:249).
- **nested repeat empty body (T:366)**: the visit bound doubled (S:74).
- **throws table (T:390)**: only a missing hole is checked (S:546).

## Codegen, build, lint

- codegen: not set in REPO.md.
- build: `link-node-modules.sh . && npx next build` passed at 29fa6f3. Since then only test files and three doc comments in template.ts have changed.
- lint: `npx tsc --noEmit && npm run lint:dup` gives 0 issues and 0 clones at the final tip (166d634).
- unit: `npm test` passed at 5ec3fed (115 files passed, 1 skipped, 3768 tests). The template test file alone was re-run at 166d634: 155 passed.
- No acceptance spec was added or edited, so no spec was left unrun.
- No server or background process was started.

## Invariant check

- **A1 (game numbers only from data)**: upheld. The template holds no game numbers. Every expanded text goes through `textToBuildOrder` with `buildOrderCatalog(data)`. The defaults (20:00, `military` at 15:00 and 20:00, weight 4 over 8:00..16:00, stall 120, budget 1500, seed 1) are the design's search settings, not game data.
- **A3 (determinism)**: upheld. Parse and expand read no clock and no randomness, and keep no module-level mutable state. Tested by 'gives deeply equal results for the same text', 'gives the same text and lineMap for the same point', and the three structuredClone/frozen/unchanged tests.
- **A2**: not touched.
- **S3 (bounded time)**:
  - Expansion stops at `SIM_INPUT_BOUNDS.textChars.max` characters or 1,000,000 visits.
  - Range sizes are computed before any array is built, so `0..999999999` is rejected without being built.
  - Expressions compile and evaluate without recursion.
- **S1**: no cross-app import.

## Unverified assumptions added to the ticket

None. The `paste` check runs the real `textToBuildOrder` against `ENGLISH` in the tests, with no fake.

## Defects fixed in code this ticket adds

None. All the code is new, and no committed version carried a defect that a later commit fixed.

## Out-of-scope findings

- `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/mutdrive.py` and `mutbatch.py` are mutation scratch scripts from an earlier run (they name `mutate-SGS-229`). They sit at the root of the state directory, which the state commit tracks. common.md says scratch files never go under the state dir outside `worktreeRoot`. I left them untouched.

## Verdict
verdict: needs_review
tip: 166d634a65bdfa8fae265901ee601dce15cf6e8c
