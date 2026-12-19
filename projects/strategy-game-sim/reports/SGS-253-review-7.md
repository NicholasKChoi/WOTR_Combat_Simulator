# SGS-253 review 7

- Ticket: SGS-253 (Search form model), Type Feature, risk standard, milestone M17
- Branch `sgs-253-search-form-model`, tip `29e520f8a5f15316deb0bdd3607021d587153c9f`, base `origin/main` (full review, first review of this ticket)
- Scratch: `worktrees/review-sgs-253-search-form-model` (removed after this report)

## Blocking findings

1. `lib/aoe4-build-order/search/template-form.test.ts:18-22` - convention / checklist(AoE4 build order: copied helper) - `parseComposed` re-implements the parse-for-issues helper `issues` in `template.test.ts:14-17` (`parseSearchTemplate(text, ENGLISH)` then `result.ok ? [] : result.issues`). The ticket says in Scope "do not define another parse helper", and the REPO.md AoE4 checklist makes a helper copied from another `lib/aoe4-build-order/` module blocking. Two copies of the same "parse and give me the issues" helper drift, which is the exact failure that checklist rule exists for. Direction: move `issues` out of `template.test.ts` into `lib/aoe4-build-order/search/test-helpers.ts` beside `templateOf` as an export (for example `templateIssues(text: string): TemplateIssue[]`), import it in `template.test.ts` (rename its call sites, no assertion changes) and in `template-form.test.ts`, and have `parseComposed` return `{ formLines, text, issues: templateIssues(text) }` (no caller reads its `result` field). Re-record the mutation rows for the lines that move.

2. `lib/aoe4-build-order/search/template-form.ts:15` - contract (text) - the doc comment "Every field is the text as typed; the parser decides validity at Run." says more than the code does: `category` is a `SpendCategory` (a fixed choice, not typed text), `holes` is an array of rows and `ageBy` an object. Facts to keep: the values are text as typed; nothing validates them before Run; the parser decides validity at Run. Replacement, verbatim:
   `/** Every text field holds the text as typed; nothing checks it until the parser decides validity at Run. */`

## Acceptance criteria

1. pass - `template.test.ts:460` (directive inside `#if`, inner `name` spacing kept, untrimmed rest lines in order, bare `#search`) and `:472` (directive after body text; no directive gives `rest` equal to the lines, `#searching` not matched). Mutation rows cover line, args, rest order and the prefix-match alternative.
2. pass - `git diff origin/main...HEAD -- lib/aoe4-build-order/search/template.test.ts` adds only; the existing search tests pass (9 files, 446 tests). `template.test.ts:478` pins issue lines 4 (inside `#if`) and 7 (after body text). Reading the refactor: tokens, `word`, name text (`args` equals the old `raw.replace(/^\s*\S+\s+\S+/, '').trim()`) and the unknown-word quote (`quote(undefined)` for a bare `#search`) are the same as at the base.
3. pass - `template-form.test.ts:214` asserts at least one file, `:218` loops over every `*.search.txt`, checks no issues, no `#search` left, hole order, `fieldsOf` equality and the expanded text at the start point. Both shipped files contain age, stall and comma-listed holes; stall, age and comma-hole reads are also pinned independently by the table rows at `:128-133`.
4. pass - `template-form.test.ts:42`, breaks on each form default and each parser default recorded as failing at `:45`.
5. pass - `:72` table, `:83`, `:88`, `:106`, `:115` (body issue at `formLines + 2`, form name holding a line break).
6. pass - `:127` readable table, `:145` unreadable table (every listed case plus more), `:172` later-wins for all five fields, `:191` replace in place, append, and a name earlier in the same body.
7. pass - `:242` form-field table (directive per field, hole index after a blank row, score and age lines), `:262` unused hole at index 1 behind a blank row, `:274` body rows for `hole`, `expr`, `block`, `paste`, `:284` `empty`, `:290` start-point `paste` at `holes`. All from real parses.
8. pass - `:297` table: one row per rule and every case the criterion lists (empty floatFrom, window not after start, end past duration, weight not a number, malformed from, malformed to, same token in both, extra token in floatWeight), plus extras.
9. pass - `:326` body paste, `:333` start-point failures (`#repeat` count, negative time) located at `holes` with the body line shown, `:345` duplicate hole keeps form line 1.
10. pass - `npx tsc --noEmit` clean; `npm test` at the tip: 124 files passed, 1 skipped, 4129 passed, 2 skipped (the known live-blob skips). The new test imports only `node:fs`, vitest and lib modules; no DOM global.
11. pass - see Invariants.

## Invariants

- A3 (same input, same timings): holds. `searchFormLines`, `composeSearchTemplate`, `locateTemplateIssue`, `bodyIssueMessage` are pure; `importSearchDirectives` copies the form (holes rows and `ageBy`) before writing, and `:203` pins that the input is not changed. No randomness or clock.
- A1 (game numbers only from data): holds. The new constants are the parser's own defaults as text (20:00, 1500, 120, seed 1), not game numbers; `:42` pins them to the parser.
- A2: not touched.
- Browser-safe rule (ARCHITECTURE.md build search row): holds. `template-form.ts` imports only `../model`, `../parse-text`, `./template`.

## Contract checks

- Names match design/M17.md Contracts: `SearchFormHole`, `SearchForm` (fields and types exact), `DEFAULT_SEARCH_FORM`, `searchFormLines`, `composeSearchTemplate`, `importSearchDirectives`, `TemplateIssueLocation`, `locateTemplateIssue`, `bodyIssueMessage`, `readSearchDirectives`. Extra exports `SearchDirective` and `isSpendCategory` add no seam conflict; `SPEND_CATEGORIES` is exported and read, not copied.
- Out of scope respected: no worker, controller, panel, page, CLI or `EditorView` change; no `golang/`.
- No open question answered with a constant (PROJECT.md has none; ticket has none).
- spec-checklist: Contracts (names match), Scope, Naming, A1-A3 items applied; all hold.
- Pre-existing tests edited: none (only additions to `template.test.ts`).
- `mutation-items.sh check` over `origin/main` with `reports/SGS-253-implementer-6.md`: no output (every item has a row, hash current). Read the claim rows against the test names; each failing line is the item's own assertion. No break was run against code changed after the record (the record is at the tip).

## Lint

`npx tsc --noEmit && npm run lint:dup`: clean (0 clones in both jscpd configs).

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md; section skipped.

## Non-blocking notes

- Name spacing round trip: `importSearchDirectives` keeps `#search name My   build` as `My   build` in the form (as Scope requires), but `searchFormLines` collapses it to `My build` (also as Scope requires). Probe: import then compose then parse gives template name `My build` while the form keeps `My   build`; the design passes the form name to Add to set, so the saved name and the template name can differ by spacing. Both behaviors are what the ticket states; the spec owner may want one rule for the name field.
- `DEFAULT_SEARCH_FORM` is a mutable module-level object (its `holes` array and `ageBy` object). This module never mutates it, but a later panel that edits a form in place after `useState(DEFAULT_SEARCH_FORM)` would change the default. Typing it `Readonly` (or the controller always copying it) would close that off.
- The round-trip test's power to catch a mis-read age or comma-listed hole depends on the shipped files containing those lines, and it does not assert that first; the import table rows at `:128-133` cover those reads independently, so no criterion is left uncovered.

## Coverage

- Files reviewed: `lib/aoe4-build-order/search/template.ts`, `template-form.ts`, `template-form.test.ts`, `template.test.ts` (whole diff); siblings compared: `search/test-helpers.ts`, `template.test.ts` (helper `issues` at :14), `builds.test.ts:13-20` (data-dir loop pattern, matched), `score.ts`/`optimize.ts` headers (header-comment style, matched), `parse-text.ts` (`SECONDS`, `quote`), `model.ts` (`shortText`).
- Probes (tsx script against the branch): name spacing round trip (note above); CRLF body import (directives read, `\r` kept on rest lines, as before); a form plus body with a bad float weight and an undeclared hole (located at `floatWeight` and body line 4, message untouched); a `#search seed` in the body duplicating the form line (message "the first is on line 7" keeps the form line, as specified).
- Commands: `npx next build` passed in the scratch (REPO.md Every diff step). No page or component changes, so there was no page to load and no UI inspection (the diff renders nothing in a browser).
- REPO.md Review checklist: Every diff and AoE4 build order sections applied; the UI, layout and Bootstrap items do not apply (no UI in the diff).
- No LSP tool available; callers of the changed `readSetting`/`readDirective` are module-private and only `parseSearchTemplate` calls them.

## Required fixes

- [ ] lib/aoe4-build-order/search/template-form.test.ts:18 - Move the `issues` helper from `template.test.ts:14-17` into `lib/aoe4-build-order/search/test-helpers.ts` as an export beside `templateOf` (for example `templateIssues(text: string): TemplateIssue[]`), import it in `template.test.ts` (call sites renamed, no assertion changed) and in `template-form.test.ts`, and make `parseComposed` take its `issues` from that helper called on the composed text instead of parsing itself. Re-record mutation rows for moved lines.
- [ ] lib/aoe4-build-order/search/template-form.ts:15 - (text) Replace the `SearchForm` doc comment with exactly: `/** Every text field holds the text as typed; nothing checks it until the parser decides validity at Run. */`

## Verdict
verdict: REQUEST_CHANGES
tip: 29e520f8a5f15316deb0bdd3607021d587153c9f
text-only: no
