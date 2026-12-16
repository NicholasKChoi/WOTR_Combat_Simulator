# SGS-247: Parse and expand build-search templates

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M16
- **Priority**: medium
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator: A1 (the template holds no game numbers; it only substitutes text that `textToBuildOrder` then checks against the data), A3 (parse and expand are pure: the same text or point always gives the same result); both adjacent by path (`lib/aoe4-build-order/**`). A2 is not touched.
- **Unverified assumptions**: none (the `paste` check runs the real `textToBuildOrder` against `loadGameData('english')` in the tests)
- **LOC estimate**: 500 (`lib/aoe4-build-order/search/template.ts`: line classifier, expression tokenizer and evaluator with comparisons and `and`/`or`, `#if`/`#repeat` block tree with nesting, the ten `#search` forms of the design table, six issue codes, `@{expr}` time holes, `lineMap`, expansion work bound counting lines and expression items; plus two `export` keywords in `parse-text.ts`; business logic only). This stays one ticket: the one-pass parser and the expansion it runs for the `paste` check share the block tree and the expression evaluator, and a split would tear that one contract.
- **Depends on**: SGS-246
- **On merge**: none
- **Source**: design/M16.md "Template (M16.1)", "Behavior rules" rows `template parse` and `expand`, criterion M16.1; plans/M16-20261215.md outline B

## Context

M16 searches a build's free parameters (counts, trigger times, how many farms) with an optimizer that re-expands one text template per candidate point. This ticket owns the template: its grammar, its validation, and the expansion of one point into paste text, with no scoring and no optimizer. The score and optimizer ticket reads the names defined here, so they are fixed in Scope.

## Scope

Two new files and one export-only change to an existing file. (respec 2)

- `lib/aoe4-build-order/search/template.ts` (new). Browser-safe: no `node:*`, `fs`, `process`, React or `components/` import, no module-level mutable state. It may import `textToBuildOrder` (`text-to-build.ts`), `buildOrderCatalog` and `SIM_INPUT_BOUNDS` (`schema.ts`), `SpendCategory` and types (`model.ts`), `GameData` (`data.ts`), `formatMinSec` (`format-time.ts`), and `quote` and `SECONDS` (`parse-text.ts`). (respec 2) It keeps no local copy of a helper or pattern another `lib/aoe4-build-order/` module already has (REPO.md AoE4 checklist): the token quoting in issue messages uses `parse-text.ts` `quote` (which caps a long token with `model.ts` `shortText`), and the `#search stall <n>s` value uses `parse-text.ts` `SECONDS`.
- `lib/aoe4-build-order/parse-text.ts` (respec 2): export the existing `quote` function and `SECONDS` pattern, unchanged in body. SGS-246 also edits this file (the `skip after Ns` suffix, which reads `SECONDS`) and leaves both unexported and unchanged at its tip, so this ticket depends on it and adds the two `export` keywords on top of its end state. No other change to the file; its behavior and its existing tests stay as they are. Searches run: no test or doc enumerates `parse-text.ts` exports (`saved-builds.test.ts` mocks the module by spreading `importOriginal`, so an added export reaches it unchanged), and `lib/aoe4-build-order/README.md`'s `parse-text.ts` line names its main functions only, so it stays true.
- `lib/aoe4-build-order/search/template.test.ts` (new). Unit tests use `ENGLISH` from `lib/aoe4-build-order/test-helpers.ts` for `data`. Cases that differ only in input and expected value are rows of one `it.each` table (the repo's `jscpd` check also runs over test files, so copied blocks fail `npm run lint`).

### Exports and shapes (the names the score and optimizer ticket reads)

- `parseSearchTemplate(text: string, data: GameData): { ok: true; template: SearchTemplate } | { ok: false; issues: TemplateIssue[] }`. `data` supplies the catalog for the `paste` check (`buildOrderCatalog(data)`).
- `expandSearchTemplate(template: SearchTemplate, point: SearchPoint): { ok: true; text: string; lineMap: number[] } | { ok: false; reason: string }`. `lineMap[i]` is the 1-based template line of output line `i + 1`.
- `SearchPoint = Readonly<Record<string, number>>`.
- `SearchHole { name: string; values: number[]; start: number }`.
- `TemplateIssue { code: 'directive' | 'hole' | 'expr' | 'block' | 'paste' | 'empty'; message: string; line: number }`, `line` the 1-based template line.
- `SearchTemplate { name: string; lines; holes: SearchHole[]; durationSeconds: number; score: ScoreSpec; constraints: SearchConstraints; budget: number; seed: number }`, plus:
  - `ScoreSpec { category: SpendCategory; times: number[]; floatWeight: number; floatFrom: number; floatTo: number }` (seconds; `times` in the order written).
  - `SearchConstraints { ages: { age: 2 | 3 | 4; by: number }[]; stallSeconds: number }` (`ages` sorted by age ascending; seconds).
  - `lines` is the parsed template body as the parser keeps it, with each entry's template line number; no caller outside this module reads it. It is plain data (no functions, no class instances), so a template survives `structuredClone`.
  - `name` is the `#search name` text, or the empty string when there is none: `parseSearchTemplate` receives no file name, so the runner supplies the file name as the default (design: "default: the file name").
  - `holes` keep declaration order.

### Grammar (design/M16.md Template table is the contract; this list only adds the decisions it leaves open)

- Every line is classified by its first whitespace-separated token, as paste text does: `#search`, `#if`, `#repeat`, `#end` are directives; any other line starting with `#` is a comment; every other line (blank lines included) is body text. Directive and block lines are dropped from the expanded text; comment, blank and body lines are kept, in order. Comment lines are never scanned for holes and expand verbatim. Holes are found only in body lines (a `start` line included).
- Defaults and bounds are those of the design table: duration 20:00 within `SIM_INPUT_BOUNDS.durationSeconds`; score `military` at 15:00 and 20:00; float weight 4 from 8:00 to 16:00; stall 120 s; budget 1500 within 1..20000; seed 1; `#search score` takes 1..8 times; holes 1..100 values, at most 16 holes; blocks nest at most 8 deep, `#if` and `#repeat` counted together. A time is `m:ss` with seconds below 60. The design table's rules each give a `directive` issue on the offending `#search` line: a hole name that does not match `[A-Za-z][A-Za-z0-9]*`; a float weight that is not a number >= 0 (the weight is a decimal number, so 0 and a fraction such as 2.5 are accepted; the score ticket relies on weight 0), including one whose digits are too many to give a finite number (respec 2); a float window with `from >= to` or `to` past the duration; an `age` other than 2, 3 or 4. An explicit `score` or `float` line that does not fit the duration is reported on its own line, whether the `duration` line comes before or after it. Hole names are case-sensitive (`F` and `f` are two holes).
- Decisions this ticket adds, each a `directive` issue on the repeated or offending line: a second `#search duration`, `score`, `float`, `stall`, `budget`, `seed` or `name` line (a repeat is never silently last-wins); a hole named `and` or `or`; a duplicate value inside one explicit value list; a default `score` or `float` window that no longer fits a shorter explicit `#search duration` (reported on the `duration` line). A hole value range is integers `a..b` with optional `step k`; it lists `a, a+k, …` up to and including `b` only when reached. (respec 2) Every number a `#search` line stores is finite and every stored time or integer is a safe integer: a `m:ss` time whose seconds are not a safe integer is a `directive` issue on its line wherever it appears (this matters most for `age N by <m:ss>`, which has no duration bound to catch it), as is a float weight that is not finite.
- `#repeat <expr>` takes an arithmetic expression; a comparison or `and`/`or` there is an `expr` issue, as in `{}`. `#if` takes the full expression and keeps its lines when the value is non-zero. An unclosed `{` in a body line, or a missing expression after `#if` or `#repeat`, is an `expr` issue.
- Operator rules (a reviewer cannot check these by eye; tests pin them): `* /` bind tighter than `+ -`, all left associative; comparisons bind looser than arithmetic and yield 1 or 0; `and` binds tighter than `or`; `/` is integer division toward zero.
- Parsing reads the file in one pass, collects every issue it finds (not only the first), and returns them sorted by `line`, equal lines in detection order. A hole may be declared after its use. The `empty` issue (no holes declared) is reported on line 1. A hole declared but never used in any body line, `#if` or `#repeat` expression is a `hole` issue on its declaration line; a use only inside a block that is never kept at the start point still counts as used. An unclosed block is a `block` issue on the line that opened it.
- The `paste` check runs only when parsing found no other issue. It expands the start point (each hole at `start`) and runs `textToBuildOrder(text, buildOrderCatalog(data))`. Each issue it returns becomes a `paste` issue whose message starts `at start point: `, whose `line` is the template line the output line came from (through `lineMap`), and whose message quotes no output line number: every `line N` the message names is rewritten to the template line of output line N, since directive lines shift the numbering. At the base that covers both forms `textToBuildOrder` writes: the leading `line N: ` label (`parse-text.ts` `parseBuildOrderText`, `schema.ts` `located`), and the later step reference `toOrderIssue` appends for a cross-step issue (`schema.ts` `crossStepProblems`, the `earlier` param: `… is already researched by line M`). An issue with no line, and an expansion failure at the start point (the `reason` of `expandSearchTemplate`), are `paste` issues on line 1.

### Expansion

- `expandSearchTemplate` throws when `point` lacks a declared hole or holds a value not in that hole's list (a programming error: the optimizer only makes valid points). It returns `{ok: false, reason}` instead of throwing for: division by zero; an intermediate or final value that is not a safe integer; a `#repeat` count outside 0..200; a negative value in an `@{expr}` time position; and a text or work bound.
- Time holes: an `@` immediately followed by `{expr}` writes the value as `m:ss` (`@{B}` with B = 240 gives `@4:00`). Every other hole writes a plain integer.
- Work bound (S3: every run takes bounded time): expansion fails with a reason as soon as the output would pass `SIM_INPUT_BOUNDS.textChars.max` characters (`textToBuildOrder` rejects longer text anyway) or its work count passes a constant in the new module that is at least that many. It must not build a huge string or loop for minutes on nested `#repeat 200` blocks, including blocks whose bodies write nothing. (respec 2) The work count charges every template line visited and every expression item evaluated (in a body-line `{}` hole, an `#if` and a `#repeat` expression), so one long expression evaluated many times is bounded like many lines: the template text has no length cap of its own, so counting visits alone lets a single visit cost as much as its expression. The constant's name and the reason text say what is counted. `parseSearchTemplate` inherits the bound through its start-point expansion.
- The number of written-out steps is not checked by expansion: more than 1000 steps is the paste check's `paste` issue at parse time and the optimizer's `invalid` candidate later.

**Out of scope:** the score, the optimizer, the seeded PRNG, the runner and its `cli-format`, the two example templates, `skip after` (the skip marker is SGS-246's; no test in this ticket uses it), `docs/aoe4-build-order-search.md`, `ARCHITECTURE.md`, and the `lib/aoe4-build-order/README.md` module map (the runner ticket writes those), `package.json`.

Searches run: no existing test pins the files of `lib/aoe4-build-order/` (`builds.test.ts` reads only `data/aoe4-build-order/builds/`); no doc, README or source comment names the search module or a template, so none becomes untrue.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A template with only the holes it needs and no other `#search` line parses with exactly the design's defaults: duration 1200, spend `military` at 900 and 1200, float weight 4 over 480..960, no age constraints, stall 120, budget 1500, seed 1, empty `name`. Each hole's `start` is its first value unless `= v` names another.
- [ ] Each `#search` directive sets its field, one row per directive in a table test: a range with and without `step` (`12..20 step 2` gives 12,14,16,18,20; a range whose last step overshoots `b` stops before it), an explicit list kept in the written order, `= v` start, `duration`, `score` with one and several times, `float`, `age` lines in any order stored sorted ascending, `stall 0s`, `budget`, `seed`, `name` (text with spaces kept).
- [ ] `directive` issues, each case on its own row with the expected template line: an unknown `#search` word, a bad time (`4:7`, `4:75`), a bad number, a duplicate hole name, a duplicate `age`, a start value not in the list, a range with `b < a` or step 0 or negative, a second line of each single-valued directive, a hole named `and`, a duplicate value in a list, and a default score or float window that does not fit a short `duration`. Boundaries both sides: 100 values accepted and 101 rejected; 16 holes accepted and 17 rejected; budget 1 and 20000 accepted, 0 and 20001 rejected; duration 60 and 3600 accepted, 59 and 3601 rejected; 8 score times accepted and 9 rejected, a score time past the duration rejected. Design-table rows (respec 1), each with its expected template line: a hole name that breaks `[A-Za-z][A-Za-z0-9]*` (a leading digit, a character outside letters and digits); a float window with `from` equal to `to` and with `from` after `to`; a float `to` past an explicit duration, once with the `duration` line before the `float` line and once after it (reported on the `float` line both times); a negative float weight rejected while weight 0 and weight 2.5 are accepted and stored as given; an `age` of 1 and of 5 rejected.
- [ ] `hole` issues: a body-line `{name}`, an `#if` expression and a `#repeat` expression each naming an undeclared hole; a hole declared but used nowhere (on its declaration line); a hole used only inside an `#if` condition is not reported; a hole declared after the line that uses it is accepted. (respec 1) Names are case-sensitive: with only `F` declared, `{f}` is a `hole` issue.
- [ ] `expr` issues: `{F+}`, unbalanced parentheses, a comparison or `and` inside `{}`, a comparison inside `#repeat`, an unclosed `{`, `#if` or `#repeat` with no expression.
- [ ] `block` issues: `#end` with no open block, a block left open at end of file (reported on the opening line), nesting of 8 accepted and 9 rejected with a mix of `#if` and `#repeat`.
- [ ] `empty`: an empty file and a file of comments only each give an `empty` issue. A file with `{F}` and no declared hole gives both its `hole` and its `empty` issue, sorted by line.
- [ ] A file with several problems of different codes returns every issue, sorted by line, not only the first; the `paste` check does not run (no `paste` issue) while any other issue exists.
- [ ] A `paste` issue: a template whose start point expands to a line that `textToBuildOrder` rejects returns `paste` with the `at start point: ` prefix and the template line (not the output line) of the offending text, with at least one directive or comment line before it so the two numbers differ; a start point that expands to more than 1000 steps through nested `#repeat` gives a `paste` issue on line 1; a start point whose expansion fails (for example `{F/0}`) gives a `paste` issue on line 1 carrying the reason.
- [ ] (respec 1) A `paste` issue that cites a second step names template lines only: a template with a directive or comment line before its body, whose start point researches the same tech on two different body lines, gives one `paste` issue whose `line` is the second research's template line and whose message names the first research's template line as the earlier step; neither number in the message is an output line number (a test fails if the trailing `by line M` reference is left as the output line, or if the leading label is).
- [ ] Operators (rows of one table, each pinning a rule a wrong implementation breaks): `{2+3*4}` and `{(2+3)*4}` differ; `{10-4-3}` and `{8/2/2}` evaluate left to right; `{7/2}` and a negative quotient (for example `{(0-7)/2}`) divide toward zero; `#if A == 1 or B == 2 and C == 3` with A = 1, B = 0, C = 0 keeps its lines (`and` before `or`); every comparison operator in `#if` over equal, smaller and larger operands; a bare `#if B` keeps its lines for any non-zero B and drops them for 0; `#if` blocks nested in `#repeat` and the reverse.
- [ ] Expansion of holes: `at {F+1} vils`, `x{farms}`, `wood >= {farms*37}` and two holes on one line each write plain integers; `@{B}` writes `m:ss` for B = 240, 65, 0 and 3600, while `at {F} vils` with F = 65 stays `65`; a `{name}` inside a comment line expands verbatim and is not replaced; directive lines are absent from `text`.
- [ ] `#repeat`: a count of 0 writes nothing, 200 writes 200 copies, nested repeats multiply, and an `#if` inside a repeat is evaluated per copy.
- [ ] `lineMap`: `lineMap.length` equals the number of output lines, each entry is the template line of that output line, every copy of a repeated line maps to the same template line, and lines after a dropped directive line map to their own template line (a test fails if the map is the identity).
- [ ] `expandSearchTemplate` returns `{ok: false, reason}` with a non-empty reason, and does not throw, for: division by zero (`{F/(F-F)}`); a `#repeat` count of -1 and of 201 (while 0 and 200 succeed); a negative `@{expr}` time; a value past the safe integer range; and a work-bound breach from eight nested `#repeat 200` blocks, once with a body line and once with a body that writes nothing, each returning within the test's default timeout. The same point on the same template always gives the same text and `lineMap`.
- [ ] `expandSearchTemplate` throws for a point missing a declared hole and for a point whose value is not in the hole's list; a valid point does not throw.
- [ ] Purity: parsing the same text twice gives deeply equal results; the parsed template survives `structuredClone` and still expands to the same text; expanding a deeply frozen template does not throw or change it.
- [ ] A template shaped like the design's 1TC header example (its `#search` lines, `#if`, `#repeat barracks`, nested `#repeat 40`, `@{B}` and `at {F+1} vils` lines, minus the `skip after 30s` line), run through `parseSearchTemplate` with `ENGLISH`, returns `ok: true`; its expansion at the start point passes `textToBuildOrder`; moving a hole to another value in its list changes the text in the expected places (a test fails if holes are not substituted per point).
- [ ] (respec 2) `expandSearchTemplate` returns `{ok: false, reason}` within the test's default timeout for an `#if` whose expression sums 20000 hole terms, nested in `#repeat N` and three `#repeat 200` with an empty body (N = 200); expansion work counts expression items evaluated, not only template lines visited (a test fails if the bound counts visited lines only). `parseSearchTemplate` on the same template with N starting at 200 returns a `paste` issue on line 1 within the same timeout.
- [ ] (respec 2) A float weight whose value is not a finite number (for example 400 digits) is a `directive` issue on its `#search float` line; an `age N by` time whose seconds are not a safe integer is a `directive` issue on its `#search age` line.
- [ ] (respec 2) A `directive` issue whose message quotes a token longer than the cap `model.ts` `shortText` applies quotes it shortened the same way paste-text issues do (a test fails if the whole token is quoted, as a local quoting copy without the cap would).
- [ ] `npx tsc --noEmit` and `npm run lint:dup` pass; every new test is in `template.test.ts`; existing tests keep their expected values.
- [ ] No INVARIANTS.md regressions
- [ ] (rework 1) An explicit hole value list whose values are separated by whitespace instead of a comma (`#search hole G 1 2`) is a `directive` issue on its line, not one merged value; a comma followed by a space (`6, 8`) still gives two values.

## Open questions

none

## Re-spec 1 - 2026-12-15

- Underspecified: the `paste` message rule named only the leading `line N:` label, missing the cross-step `by line M` reference `toOrderIssue` appends; the design table's float, age and hole-name rules had no stated issue line or test row; hole-name case was unstated.
- Changed: Scope now rewrites every `line N` a paste message names to its template line, and lists the design-table `directive` rules with their lines, decimal float weights, and case-sensitive names; criteria 3, 4 and a new cross-step `paste` criterion carry the cases; the LOC estimate counts the design's ten `#search` forms.
- Branch work: none yet (no branch exists).

## Re-spec 2 - 2026-12-15

- Underspecified: Scope said "new files only" with an import list that left out `parse-text.ts`, so review's copied-helper checklist rule could not be met (`quote`, already drifted without the `shortText` cap, and the stall pattern equal to `SECONDS`); the work bound counted visited lines but not expression cost; finiteness of stored `#search` numbers was unstated (a 400-digit float weight gave `Infinity`, and an `age by` time has no duration bound to catch a huge value).
- Changed: `parse-text.ts` exports `quote` and `SECONDS` and `template.ts` imports them; the work count charges evaluated expression items; every stored `#search` number must be finite and every time a safe integer; three `(respec 2)` criteria cover the long-expression bound (expand and parse), the non-finite weight and age time, and the capped quote.
- Branch work: everything at `166d634` on `sgs-247-search-template` stands; rework replaces the local `quote` and `STALL` with the imports, adds expression cost to `visit` and renames `MAX_LINE_VISITS`, adds the finiteness checks in `readFloat` and the time reader, and adds the test rows. Depends on is now SGS-246, which also edits `parse-text.ts`, so the rework waits for it and adds the two exports on top of its end state.

## Rework 1 - 2026-12-15 (review)

Source: reports/SGS-247-review-10.md; passed tips: none; bounced tip: 7f20c1251f5e693e4d422c7f92d0fe93716648eb

### Findings

- `lib/aoe4-build-order/search/template.ts:168`: `listValues` joins value tokens with `spec.join('')`, so `#search hole F 6 8` parses as `[68]` with no issue.

### Required fixes

- [ ] lib/aoe4-build-order/search/template.ts:168 - In `listValues`, keep token boundaries when splitting the value list, for example `spec.join(' ').split(',').map((token) => token.trim())`. A whitespace-only separator then reaches `integer` and becomes a `directive` issue instead of merging two numbers into one. Add the directive-table row `['a list with values separated by spaces', '#search hole G 1 2', 2, "a hole value must be an integer, got '1 2'"]` to `template.test.ts:159-202`. After the fix it gets the single `directive` issue on line 2.
