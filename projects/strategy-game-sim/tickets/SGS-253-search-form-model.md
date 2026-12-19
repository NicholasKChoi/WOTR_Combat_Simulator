# SGS-253: Search form model: write `#search` lines from a form, compose with the body, import body directives, locate issues

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M17
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator: A3 (the new functions are pure: the same form, body and issue always give the same result) is adjacent by path (`lib/aoe4-build-order/**`) and A1 (the form's defaults mirror the parser's defaults and the new code adds no game number: validity stays with `parseSearchTemplate`). A2 is not touched.
- **Unverified assumptions**: none (every behavior used is the repo's own parser, run for real in the tests against `ENGLISH` game data)
- **LOC estimate**: 240 (`search/template.ts`: `readSearchDirectives` plus the `parseSearchTemplate` refactor onto it and one export, about 30; new `search/template-form.ts`: form types and default, `searchFormLines`, `composeSearchTemplate`, `importSearchDirectives`, `locateTemplateIssue`, the body-message line rewrite, about 210; business logic only, tests excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: design/M17.md "Contracts" (`template-form.ts`, `template.ts`), "Behavior rules" rows `Move #search lines to the form`, `issue mapping`, `Run | #search line in the body`; criterion M17.1 (form and template); plans/M17-20261218.md outline A and Design questions Q2, Q3, Q4

## Context

M17 puts a search form on the build-order page that writes the M16 `#search` lines for the user and runs them above the template body. This ticket is the pure model under that form, with no UI and no worker: it writes the form as `#search` lines, joins them to the body, moves `#search` lines from a body back into the form, and maps each `TemplateIssue` of the composed text back to the form field or body line it came from. The later tickets (controller and panel) read the names fixed in Scope.

## Scope

All new code is browser-safe: no `node:*`, `fs`, `process`, React or `components/` import, no module-level mutable state. Names are the design's.

- `lib/aoe4-build-order/search/template.ts` (changed, no behavior change):
  - New export `readSearchDirectives(text: string): { directives: { line: number; word: string; args: string }[]; rest: string[] }`. A directive is a line whose first whitespace-separated token is `#search`, wherever it sits (including inside `#if` or `#repeat` blocks, as `parseSearchTemplate` reads it today). `line` is the 1-based line in `text`; `word` is the second token (empty when there is none); `args` is the text after the word with its inner spacing kept and the ends trimmed (`#search name` takes its value from this text, so spacing inside a name must survive); `rest` holds every other line in order, unmodified.
  - `parseSearchTemplate` reads its directive lines through `readSearchDirectives` instead of its own line split for them. Its signature, results, issue messages and issue line numbers (original template lines, including for directives inside blocks and for `#search` lines after body text) do not change.
  - Export the spend category list that `readScore` checks against (`SPEND_CATEGORIES`, today module-private), typed so it is a list of `SpendCategory`. `importSearchDirectives` reads it from here; nothing copies it.
- `lib/aoe4-build-order/search/template-form.ts` (new), exports named in the design:
  - `SearchFormHole { name; values; start }` and `SearchForm` exactly as in design/M17.md Contracts (string fields except `holes`, `category: SpendCategory` and `ageBy: { 2; 3; 4 }`).
  - `DEFAULT_SEARCH_FORM`: no holes, no name, no age constraints, and the values the parser uses when a template omits the line: duration 20:00, spend category military at 15:00 and 20:00, float weight 4 from 8:00 to 16:00, stall 120, budget 1500, seed 1. The parser's defaults are module-private numbers in `template.ts` (`DEFAULT_DURATION`, `DEFAULT_SCORE`, and the literal stall, budget and seed in `parseSearchTemplate`); the form holds them as text, so a criterion pins that the two agree.
  - `searchFormLines(form): string[]`: one `#search` line per field that is set, in the design's fixed order: name, holes (declaration order), duration, score, float, ages (2, 3, 4), stall, budget, seed. Skips: a hole row with an empty name and empty values; an age with an empty time; an empty name. `duration`, `score`, `float`, `stall`, `budget` and `seed` always write their line (the filled default is never "blank means default"). A hole line writes `= <start>` only when `start` is non-empty. The `stall` line appends the `s` suffix to `stallSeconds`; `score` writes its times separated by single spaces whether the field used spaces or commas. Every written field is trimmed, and any line break or run of whitespace inside a field value collapses to one space, so one form field is always exactly one template line. No validation of values: the text goes out as typed and `parseSearchTemplate` decides validity at Run.
  - `composeSearchTemplate(form, body)`: `{ text, formLines }` with `text` the form lines then the body, one line each, and `formLines` the number of form lines. Body line `n` is template line `formLines + n`.
  - `importSearchDirectives(form, body)`: reads the body with `readSearchDirectives`; a readable line overwrites its form field and leaves the body, an unreadable line stays in the returned body and is returned as a `directive` `TemplateIssue` whose `line` is its 1-based line in the body passed in (this is a body line, not a template line). Returns the new form, the body with the readable lines removed, and the issues. Readable (plan Q4), shape only, with no value validation:
    - `hole <Name> <values...> [= <v>]`: name; values text is the tokens before `=` joined by single spaces (a bare name or no values is unreadable); start is the one token after `=` (`=` with no token or more than one token is unreadable). The row is appended; a hole name already in the form replaces that row in place, and so does a name earlier in the same body.
    - `score <category> at <times...>`: category must be in the exported spend category list (an unknown category is unreadable), at least one time token; `scoreTimes` is the times joined by single spaces.
    - `float weight <w> from <a> to <b>`: exactly this shape.
    - `age <n> by <t>` with `n` 2, 3 or 4: sets `ageBy[n]`.
    - `stall <digits>s`: sets `stallSeconds` to the digits without the `s`.
    - `duration <t>`, `budget <x>`, `seed <x>` with exactly one argument token; `name <text>` with non-empty text (its text is the line's `args`, spacing kept).
    - Any other word, or a missing or extra argument, is unreadable. For a single-valued field written twice in the body the later line wins (both lines leave the body). A form field no body line mentions is unchanged.
  - `TemplateIssueLocation` and `locateTemplateIssue(issue, formLines, form)` per the design. Rules: an issue on template line `<= formLines` is a form location, a later line is `{ where: 'body', line: issue.line - formLines }`. Plan Q2: an `empty` issue, and any other issue whose line is on a form line but not on a line a form field wrote (the parser puts `empty` and a start-point `paste` issue with no build line on line 1 by fallback), is located at `holes`. Otherwise the form field that wrote that line: a hole line is `{ field: 'hole', hole: <index of the row in form.holes> }` (the index into `form.holes`, so skipped blank rows do not shift it); name, duration (`durationText`), stall, budget and seed lines are their field; the score line is `scoreTimes`; the age line is `ageBy`. An issue on the float line is located at one of `floatWeight`, `floatFrom`, `floatTo` by the first of these rules that applies (the parser's float messages are pointers: `readFloat`, `seconds`, `Args`, and `fitIssues` for the window end):
    1. When one of `floatWeight`, `floatFrom`, `floatTo` is empty after trimming, the first empty one in that order (an empty field shifts the line's tokens, so the parser's message names a neighbor's token).
    2. An issue about the window end: the window must end after it starts (`readFloat`), or the window end is past the duration (`fitIssues`), is `floatTo`.
    3. An issue about the weight (the weight is not a number, or is missing) is `floatWeight`.
    4. An issue that quotes a token (`got "<token>"`, `unexpected "<token>"`): `floatFrom` when the token is one of `floatFrom`'s whitespace-separated tokens, else `floatTo` when it is one of `floatTo`'s (so a token both fields hold goes to `floatFrom`).
    5. Otherwise `floatWeight`.
  - The mapping reads `form` the same way `searchFormLines` skips and orders rows, so the two cannot drift.
  - Plan Q3 and design "issue mapping" (`paste` message text): a message can embed template line numbers, both on a body-located issue (`at start point: line 12: ...`, from the parser's `paste` rewriting in `pasteIssues`) and on a form-located one (a start-point expansion failure is a `paste` issue on line 1, located at `holes` by the rule above, whose message names a body line: the `#repeat` count and negative-time failures of `writeNodes` and `partText`). The exported `bodyIssueMessage(issue: TemplateIssue, formLines: number): string` in this file returns the display text of any issue, whatever its location, with each `line <k>` where `k > formLines` rewritten to `line <k - formLines>`; a `line <k>` with `k <= formLines` names a form line and is left as written (so a duplicate hole name keeps the parser's template line, which is the earlier hole's form line). `parseSearchTemplate` and its messages are not changed.
- `lib/aoe4-build-order/search/template-form.test.ts` (new) and `lib/aoe4-build-order/search/template.test.ts` (extend with `readSearchDirectives` cases). Tests follow `template.test.ts` style (4-space indent, no semicolons, `it.each` tables for cases that differ only in input and expected value) and parse through `parseSearchTemplate` with `ENGLISH` from `lib/aoe4-build-order/test-helpers.ts` and `templateOf` from `search/test-helpers.ts` (do not define another parse helper; `lint:dup` counts test files).
- Searches run for docs and tests this changes: no test pins the export set of `template.ts` (importers name individual exports: `cli-format.ts`, `cli-run.ts`, `optimize.ts`, `score.ts` and their tests), and no doc or comment states how `parseSearchTemplate` splits its lines or that the spend category list is private, so no existing test needs a new expected value and no doc is untrue after this change. The module-map rows for `template-form.ts`, `lib/aoe4-build-order/README.md` and `ARCHITECTURE.md` are written by a later M17 ticket that mounts the feature, not here.

**Out of scope:** the worker, its protocol, the run controller, the panel, the page and `EditorView` (later M17 tickets); the producer of the "Move this line into the search form" `directive` issue for `#search` lines typed in the body (the run controller calls `readSearchDirectives` before composing); validating field values in the browser; the CLI (`cli-run.ts`) and any other change to `parseSearchTemplate`; rewriting a `line <k>` that names a form line (`k <= formLines`) in any message.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `readSearchDirectives` returns every `#search` line with its 1-based line, word and argument text (inner spacing of a `name` kept) and returns every other line in `rest` in order, including a `#search` line inside an `#if` block and one placed after body text; a text with no `#search` line returns no directives and `rest` equal to its lines. A unit test covers these cases.
- [ ] `parseSearchTemplate` is unchanged in behavior: `template.test.ts` and the other existing search tests pass with no assertion edited, and a test in this ticket pins that issue lines for a template with `#search` lines after body text and inside a block are still the original template lines.
- [ ] Round trip: for every file in `data/aoe4-build-order/search/` ending `.search.txt` (the test lists the directory and loops, and first asserts the directory holds at least one file), `importSearchDirectives(DEFAULT_SEARCH_FORM, fileText)` returns no issues, and composing the returned form and body then parsing gives a template with the same name, holes (names, values, start in declaration order), duration, score, constraints, budget and seed as parsing the file text, and `expandSearchTemplate` at the start point gives the same text for both. A test fails if import drops or misorders a hole, or mis-reads `stall`, `age` or a comma-listed hole.
- [ ] A template composed from `DEFAULT_SEARCH_FORM` with one hole row and a body that uses it parses, and its duration, score, constraints, budget and seed equal those the parser gives a template that omits every such line (the parser's defaults); a test fails if either default changes alone.
- [ ] `searchFormLines` skip rules: a hole row with empty name and values writes no line while a row with only a name or only values still does; an empty `ageBy` entry writes no `age` line and a set one writes it; an empty `name` writes no `name` line; the always-written fields write their line even with an empty value. A form field holding a line break writes exactly one template line, and `composeSearchTemplate`'s `formLines` equals the number of lines it put before the body, so body line `n` parses as template line `formLines + n` (a test places a body issue and checks its line).
- [ ] `importSearchDirectives`: each readable shape in Scope overwrites its field and leaves the body; an unknown category, an unknown word, a hole with no values, `=` with no start, a `stall` without the `s` suffix, `age 5`, and a missing or extra argument are unreadable: the line stays in the returned body and is returned as one `directive` issue at its line in the input body. For `duration`, `budget`, `seed`, `name` and `stall`, two lines in one body leave the later value in the form. A hole whose name is already in the form replaces that row in place (the row keeps its index); a new name is appended after the existing rows. A test fails if a readable line is left in the body, an unreadable one is removed, or the first of two lines wins.
- [ ] `locateTemplateIssue`, one case per parser issue code, each from a real `parseSearchTemplate` run on a composed template: `directive` on a form line (for example a bad duration) is located at that field; `hole` on a hole line (an unused hole) is located at `{ field: 'hole', hole: i }` where `i` is the row's index in `form.holes` even when an earlier blank row was skipped; `hole` on a body line (an undeclared name) and `expr` and `block` on body lines are `{ where: 'body', line }` with `line` the body line; `empty` (no holes) and a start-point `paste` issue with no build line are located at `holes`; a `paste` issue on a body line is a body location. A score-line issue and an age-line issue are located at the fields in Scope. A test fails if a form line is reported as a body line, or the reverse.
- [ ] (respec 2) Float-line issues, each from a real `parseSearchTemplate` run on a composed template, one case per rule in Scope: an empty `floatFrom` is located at `floatFrom`; a window that does not end after it starts, and a window end past the duration, are located at `floatTo`; a weight that is not a number is located at `floatWeight`; a malformed `floatFrom` time is located at `floatFrom` and a malformed `floatTo` time at `floatTo`; the same malformed token in both `floatFrom` and `floatTo` is located at `floatFrom`; an extra token in `floatWeight` is located at `floatWeight`. A test fails if a from-time issue is located at `floatTo` or the reverse, or a window-end issue at `floatFrom`.
- [ ] (respec 2) `bodyIssueMessage` rewrites each `line <k>` with `k > formLines` in any issue's message to `line <k - formLines>`, whatever the issue's location, and leaves a `line <k>` with `k <= formLines` as written. A test builds real issues from composed templates: a `paste` issue on a body line whose body has a bad build line, and a start-point expansion failure (a `paste` issue located at `holes`, for example a `#repeat` count outside its range) whose message names a body line; in each the number shown equals that line in the body, which differs from the template line the parser wrote. A duplicate hole name keeps the earlier hole's form line in its message. A test fails if the rewrite is skipped for the form-located issue or applied to a form line number.
- [ ] `npx tsc --noEmit` and `npm test` pass, and every new test runs in the Node-only Vitest setup with no DOM or browser global.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-18

- Underspecified: the display-text helper name was left to the implementer; the design now names it.
- Changed: Scope and the helper criterion use `bodyIssueMessage(issue, formLines)`; the "name left to the implementer" wording is gone.
- No branch work exists yet.

## Re-spec 2 - 2026-12-19

- Underspecified: a float-line issue's field was left to the implementer for the time cases, whose parser messages do not name from or to; and the body-line rewrite skipped form-located issues, though a start-point expansion failure located at `holes` embeds a body line.
- Changed: Scope gives an ordered float-line rule (empty field, window end, weight, quoted token, fallback) and a new criterion has one case per rule; `bodyIssueMessage` rewrites body line numbers in every issue's message and leaves form line numbers, with its criterion covering the expansion-failure case; Out of scope no longer excludes form-located messages.
- No branch work exists yet.

## Rework 1 - 2026-12-19 (review)

Source: reports/SGS-253-review-7.md; passed tips: none; bounced tip: 29e520f8a5f15316deb0bdd3607021d587153c9f

### Findings

- `template-form.test.ts:18-22`: `parseComposed` copies the `issues` parse helper from `template.test.ts:14-17`; the ticket says not to define another parse helper.
- `template-form.ts:15`: the `SearchForm` doc says more than the code does.

### Required fixes

- [ ] lib/aoe4-build-order/search/template-form.test.ts:18 - Move the `issues` helper from `template.test.ts:14-17` into `lib/aoe4-build-order/search/test-helpers.ts` as an export beside `templateOf` (for example `templateIssues(text: string): TemplateIssue[]`), import it in `template.test.ts` (call sites renamed, no assertion changed) and in `template-form.test.ts`, and make `parseComposed` take its `issues` from that helper called on the composed text instead of parsing itself. Re-record mutation rows for moved lines.
- [ ] lib/aoe4-build-order/search/template-form.ts:15 - (text) Replace the `SearchForm` doc comment with exactly: `/** Every text field holds the text as typed; nothing checks it until the parser decides validity at Run. */`
