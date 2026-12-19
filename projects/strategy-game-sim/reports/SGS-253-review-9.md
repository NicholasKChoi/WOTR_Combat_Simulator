# SGS-253 review 9

- Ticket: SGS-253 (Search form model), Type Feature, risk standard, milestone M17
- Branch `sgs-253-search-form-model`, tip `727b5ca085bdce035072a0644db3f7f911c5f990`, base `origin/main` (full review, after Rework 1; prior bounce `reports/SGS-253-review-7.md` at `29e520f8`)
- Scratch: `worktrees/review-sgs-253-search-form-model` (removed after this report)

## Blocking findings

None.

## Rework 1 required fixes

1. Parse helper: landed. `templateIssues(text): TemplateIssue[]` is exported from `lib/aoe4-build-order/search/test-helpers.ts:11-14` beside `templateOf`, body identical to the deleted `issues` helper of `template.test.ts`. `template.test.ts` imports it; `git diff 29e520f8..HEAD` on that file shows only the import change, the helper deletion and the 15 `issues(` to `templateIssues(` call renames, with no assertion changed. `template-form.test.ts:17-20` `parseComposed` now returns `{ formLines, text, issues: templateIssues(text) }` and no longer parses itself; the unused `ENGLISH`/`parseSearchTemplate` imports are gone. `lint:dup` reports 0 clones.
2. `SearchForm` doc (text): landed verbatim at `template-form.ts:15`: `/** Every text field holds the text as typed; nothing checks it until the parser decides validity at Run. */`. The facts it had to keep (values are text as typed, nothing validates them before Run, the parser decides validity at Run) are all there. It is true of the code: `searchFormLines` only trims and collapses whitespace.
3. The rework commit touches nothing else (four files: the two tests, `test-helpers.ts`, one comment line in `template-form.ts`).

## Acceptance criteria

1. pass - `template.test.ts` `readSearchDirectives` describe (directive inside `#if`, `name` inner spacing kept, rest lines untrimmed and in order, a bare `#search`, a directive after body text, no-directive text gives `rest` equal to its lines, `#searching` not matched).
2. pass - `git diff origin/main...HEAD -- lib/aoe4-build-order/search/template.test.ts` changes only call names (allowed by the Rework 1 required fix, named in implementer-8 "Pre-existing tests edited") and adds tests; no assertion changed. All search tests pass. `template.test.ts:472-475` pins issue lines 4 (inside `#if`) and 7 (after body text). Reading the refactor: `args` from `trimmed.replace(/^\S+\s*\S*\s*/, '')` equals the old `raw.replace(/^\s*\S+\s+\S+/, '').trim()` for the name text, the unknown-word quote is unchanged (`quote(undefined)` for a bare `#search`), and directives are routed by line before `readLine`, so issue lines are the original lines.
3. pass - `template-form.test.ts:212` asserts at least one file; `:216` loops over every `*.search.txt`, checks no issues, no `#search` left in the body, hole order, `fieldsOf` equality and the expanded text at the start point.
4. pass - `template-form.test.ts:40-44`; breaks on each form default and each parser default are recorded failing at `:43`.
5. pass - `:70` table, `:81`, `:86`, `:104`, `:113` (body issue at `formLines + 2`, a form name with a line break).
6. pass - `:125` readable table, `:143` unreadable table (every listed case and more), `:170` later-wins for duration, budget, seed, name, stall, `:182`, `:189` replace in place / append / earlier-in-same-body, `:201` input not changed.
7. pass - `:240` form-field table (directive per field, hole index after a blank row, score and age lines), `:260` unused hole at index 1 behind a blank row, `:272` body rows for `hole`, `expr`, `block`, `paste`, `:282` `empty`, `:288` start-point `paste` at `holes`. All from real parses.
8. pass - `:295` table: one row per Scope rule and each case the criterion names (empty floatFrom, window not after start, end past duration, weight not a number, malformed from, malformed to, same token in both, extra token in floatWeight), plus extras; `:313` float line read between name and age lines.
9. pass - `:324` body paste shows the body line, `:331` start-point failures (`#repeat` count, negative time) located at `holes` with the body line shown, `:343` duplicate hole keeps form line 1.
10. pass - `npx tsc --noEmit` clean; `npm test` in the scratch at the tip: 124 files passed, 1 skipped; 4129 passed, 2 skipped (the known live-blob skips). The new test imports only `node:fs`, vitest and lib modules; no DOM global.
11. pass - see Invariants.

## Invariants

- A3 (same input, same timings): holds. `searchFormLines`, `composeSearchTemplate`, `locateTemplateIssue`, `bodyIssueMessage` are pure; `importSearchDirectives` copies `holes` rows and `ageBy` before writing (`template-form.ts:166`), pinned by `template-form.test.ts:198` and `:206`. No randomness or clock.
- A1 (game numbers only from data): holds. The form's constants are the parser's defaults as text (20:00, 1500, 120s, seed 1), pinned to the parser by `:40`; no cost, time or rate literal.
- A2: not touched.
- Browser-safe module rule (ticket Scope): holds. `template-form.ts` imports only `../model`, `../parse-text`, `./template`; no module-level mutable state is written.

## Contract checks

- Names match design/M17.md Contracts and the ticket: `SearchFormHole`, `SearchForm` (fields and types), `DEFAULT_SEARCH_FORM`, `searchFormLines`, `composeSearchTemplate`, `importSearchDirectives`, `TemplateIssueLocation`, `locateTemplateIssue`, `bodyIssueMessage`, `readSearchDirectives`, exported `SPEND_CATEGORIES` (typed `readonly SpendCategory[]`, read, not copied). Extra exports `SearchDirective` and `isSpendCategory` close no seam. CONTEXT.md Key surfaces names none of these; no conflict.
- Scope: no worker, controller, panel, page, CLI or `EditorView` change; no `golang/`; nothing from CONTEXT.md, PROJECT.md or ticket Out of scope.
- No open question answered with a constant (ticket and PROJECT.md have none for this).
- spec-checklist: Contracts, Scope, Naming, A1-A3 applied; all hold. Site-wide, WOTR and StarCraft sections not touched.
- Pre-existing tests edited: `template.test.ts` call renames only, allowed by the Rework 1 required fix.
- Mutation record: `mutation-items.sh check worktrees/sgs-253-search-form-model origin/main reports/SGS-253-implementer-6.md reports/SGS-253-implementer-8.md` (no `--skip-hash`, no acceptance-test report exists) printed nothing, exit 0: every item has a row with a real failing line and the newest hash is current. The task checkout is at the reviewed tip with a clean status. implementer-8 re-ran the 14 renamed `template.test.ts` assertions (each fails at its own line) and the carried `template-form.test.ts` rows touched by the helper move; the rest were renumbered against byte-identical production code and test bodies, so no break was run against code that changed after it was recorded. Claim rows read in review 7 are unchanged apart from line shifts.

## Lint

`npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md; section skipped.

## UI inspection

Not run: the diff changes no component, style or page (pure `lib/` module and tests), so nothing renders in a browser.

## Non-blocking notes

- `lib/aoe4-build-order/search/test-helpers.test.ts` tests `templateOf` but not its new neighbor `templateIssues` (`test-helpers.ts:11`). Sibling shared test-helper files carry their own tests (`cap-test-helpers.test.ts`, `blob-fake-test-helpers.test.ts`), though `lib/aoe4-build-order/test-helpers.ts` does not; `templateIssues` is exercised by every row that calls it (the implementer's break of it returning `[]` fails `template-form.test.ts:25` and `:117`). A two-row test there (valid text gives `[]`, invalid text gives the parser's issues) would keep the helper file's own test complete.
- Carried from review 7, still open and both as the ticket specifies: the name field keeps `My   build` on import but `searchFormLines` writes `My build`, so the saved name and the template name can differ by spacing; and `DEFAULT_SEARCH_FORM` is a mutable module-level object a later panel could mutate in place (a `Readonly` type or copying in the controller would close that off).
- The round-trip test's power to catch a mis-read age or comma-listed hole depends on the shipped files holding those lines; the import table rows at `:126-131` cover those reads independently.

## Coverage

- Files reviewed: whole branch diff `origin/main...HEAD`: `search/template.ts`, `search/template-form.ts`, `search/template-form.test.ts`, `search/template.test.ts`, `search/test-helpers.ts`; and the Rework 1 delta `29e520f8..HEAD` line by line.
- Siblings compared: `search/test-helpers.ts` and `test-helpers.test.ts` (helper and its test), `template.test.ts` (4-space, no-semicolon, `it.each` style, matched), `template.ts` (2-space, semicolons, header and doc-comment style, matched), `parse-text.ts` (`SECONDS`, `quote`), `model.ts` (`shortText`), `schema.test.ts` (other local issue helpers parse a different input, not the search template; not copies).
- Commands: `npx next build` passed in the scratch (REPO.md Every diff); no page to load since no page or component changed.
- REPO.md Review checklist: Every diff and AoE4 build order sections applied; the UI, layout, Bootstrap and screenshot items do not apply (no UI in the diff). Docs-made-untrue: the ticket assigns the module-map rows to a later M17 ticket; no doc sentence in the listed files states how `parseSearchTemplate` splits lines or that the category list is private.
- No LSP tool available; `readSetting`/`readDirective` are module-private and only `parseSearchTemplate` calls them; `SPEND_CATEGORIES` and `isSpendCategory` importers are `template.ts` and `template-form.ts` only.

## Verdict
verdict: APPROVE
tip: 727b5ca085bdce035072a0644db3f7f911c5f990
