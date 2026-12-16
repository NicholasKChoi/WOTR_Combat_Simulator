# SGS-252 review 3

Branch `sgs-252-share-search-test-helper`, tip 56293d0c11829dc7689033798908316469ca0695, base origin/main. Full review. Type: Chore, risk low.

## Blocking findings

None.

## Acceptance criteria

1. Pre-existing assertions unchanged: pass. The diff in the six search test files only removes local parse helpers, adjusts imports, and renames `template(` / `parsed(` to `templateOf(` at call sites. `score.test.ts` `template(directives)` and `cli-format.test.ts` `template(lines)` keep building their text and call the shared helper; `examples.test.ts` `load()` keeps reading the file. `issues()` and `expanded()` are untouched. No assertion or expected value changed. This also satisfies the Chore rule (no behavior change, no assertion change).
2. Helper test fails on a non-returned valid template and on a missing or incomplete issues message: pass. `test-helpers.test.ts:13` compares with `toStrictEqual` against the parser's own template. `:19` expects the message to contain `JSON.stringify(parsed.issues)`. Both fixtures are guarded (`must parse` and `must not parse`). The implementer's mutation rows cover `holes: []`, `return undefined`, and `String(issues)`.
3. `npm test` and tsc: pass. `npx tsc --noEmit` is clean. `vitest run lib/aoe4-build-order/search` gave 8 files and 355 tests passed. The implementer recorded the full suite as passing.
4. `npm run lint:dup`: pass. 0 clones found, run in the scratch.
5. No INVARIANTS.md regressions: pass. The change is test-only. A1 to A3 (lib/aoe4-build-order) are untouched in production code.

## Mutation record

`mutation-items.sh` at the full range prints `at 56293d0c11829dc7689033798908316469ca0695 337144316fa4fb09`. The implementer-2 report quotes the same hash, so the record is not stale. Every item the script prints (template.test.ts:147, :368, :381; test-helpers.test.ts:10, :13, :16, :19) has a row. Each row's failing line is the item's own assertion. Name claims: "returns the template the parser produced" is covered by the `holes: []` break at :13. "throws" and "issues as JSON in the message" are covered by the `return undefined` and `String(issues)` breaks at :19. There is no `acceptance-test` report for this ticket, so the row-by-row check applies.

## Contract and conventions

- The helper `lib/aoe4-build-order/search/test-helpers.ts` matches the ticket: it uses `parseSearchTemplate` with `ENGLISH` and throws with the issues as JSON. The filename matches the `**/*test-helpers.ts` jscpd pattern and is not a Vitest suite.
- No unused imports remain. `ENGLISH` is still used where imported, since tsc is clean. The ticket allows rewording the error message.
- The sibling `cap-test-helpers.test.ts` has the same helper-plus-test layout. The new test has two cases, which are not a table candidate.
- There are no comments or docs, so there are no doc claims to check. There are no ticket ids or factory pointers in the code.
- The three kept wrappers (`score`, `cli-format`, `examples`) still build text or read a file, so none is a pure alias. `optimize.test.ts` `parsed()` and `cli-run.test.ts` `templateOf()` were removed as pure copies, as the ticket says.

## Bot reconciliation

`REPO.md` has no `reviewBot` cli, so this section did not apply.

## UI inspection

Not applicable. The diff changes no UI.

## Non-blocking notes

None.

## Coverage

Reviewed every file in the diff: six search test files plus the new `test-helpers.ts` and `test-helpers.test.ts`. Ran tsc, `lint:dup`, and the search-directory Vitest run in the scratch. I did not re-run the full `npm test`, and I ran no acceptance or browser tests. The `REPO.md` review checklist was not separately loaded beyond the steps above. LESSONS.md and INVARIANTS.md did not name any entry touching these paths beyond A1 to A3.

## Verdict

verdict: APPROVE
tip: 56293d0c11829dc7689033798908316469ca0695
