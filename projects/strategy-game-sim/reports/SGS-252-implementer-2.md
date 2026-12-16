# SGS-252 implementer report

- Ticket: SGS-252, branch `sgs-252-share-search-test-helper`, base `origin/main` (59802ef)
- Tip: 56293d0c11829dc7689033798908316469ca0695
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-252-share-search-test-helper
- Two commits: b63fe47 (helper plus six files) and 56293d0 (dropped two fixture-only assertions from the helper test).

## Files touched (lib/aoe4-build-order/search/)

- test-helpers.ts (new): exports `templateOf(text)`. It parses with `parseSearchTemplate` and `ENGLISH`, and throws `template did not parse: <JSON issues>` on failure.
- test-helpers.test.ts (new): one valid-template test and one invalid-template test.
- template.test.ts: removed the local `template()`. Its 12 callers, `probe()` among them, now call `templateOf`. `issues()` and `expanded()` are untouched.
- optimize.test.ts: removed `parsed()` and the unused `parseSearchTemplate` import. The one caller now calls `templateOf`.
- score.test.ts: `template(directives)` builds its text and calls `templateOf`. Unused import removed.
- cli-format.test.ts: `template(lines)` joins the lines and calls `templateOf`. Unused `parseSearchTemplate` and `ENGLISH` imports removed.
- cli-run.test.ts: removed `templateOf()` (now imported) and the `parseSearchTemplate` import.
- examples.test.ts: `load()` reads the file and calls `templateOf`. Unused import removed.

## Tests

- `npm test`: 123 files passed, 1 skipped. 4038 tests passed, 2 skipped. The skips are the blob-live tests that `REPO.md` already accepts. This run came before the final commit, which only removed two assertions from the new helper test. That test was re-run on its own under the mutation breaks.
- Invariants the helper tests encode:
  - A valid text returns exactly the parser's template.
  - An invalid text throws, and the message contains the issues as JSON.

## Pre-existing tests edited

No assertion or expected value changed. The edits are in the six search test files and only touch parse-helper definitions, their imports, and the call-site rename `template(` to `templateOf(` / `parsed(` to `templateOf(`.

## Doc claims

None added. There are no comments or docs in the new files.

## Mutation checks

`mutation-items.sh` line used for the table: `at 56293d0c11829dc7689033798908316469ca0695 337144316fa4fb09`. Re-run at the final tip, the hash is the same, so no rebuild was needed.

Ran in the `mutate-252` scratch. Provisioning: `link-node-modules.sh .` through run.sh. Codegen is not set. Each break was reset with `git checkout -- .` followed by `git diff --exit-code`.

`tree-record.sh` on the task checkout: before and after, the status listing was empty and the hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match.

| Item | Break | Failing line |
|---|---|---|
| test-helpers.test.ts:10 (valid returns the parsed template) | test-helpers.ts: `return { ...result.template, holes: [] }` | test-helpers.test.ts:13 |
| test-helpers.test.ts:13 assertion | same break | test-helpers.test.ts:13 |
| test-helpers.test.ts:16 (throws, issues as JSON in message) | test-helpers.ts: `throw new Error(...)` becomes `return undefined as never` | test-helpers.test.ts:19 |
| test-helpers.test.ts:16, claim row "issues as JSON" (rejected alternative: `String(result.issues)`) | test-helpers.ts: message built with `String(result.issues)` instead of `JSON.stringify` | test-helpers.test.ts:19 |
| test-helpers.test.ts:16, claim row "throws" | the `return undefined as never` break above | test-helpers.test.ts:19 |
| test-helpers.test.ts:19 assertion | the `String(...)` and `return undefined` breaks above | test-helpers.test.ts:19 |
| template.test.ts:147 assertion | test-helpers.ts: `holes: []` | template.test.ts:147 |
| template.test.ts:368 assertion | test-helpers.ts: `{ ...result.template, lines: [] }` | template.test.ts:368 |
| template.test.ts:381 assertion | same `lines: []` break | template.test.ts:381 |

## Build and lint

- Codegen: not set.
- Build: `npx next build` passed, and the checkout was clean afterwards.
- Lint: `npx tsc --noEmit && npm run lint:dup` passed with no type errors and 0 clones.

## Invariant check

A1 to A3 are untouched because the change is test-only. No production code changed.

## Other

- Unverified assumptions added: none.
- Defects fixed: none.
- Out-of-scope findings: none.
- Bug-ticket regression: not applicable, this is a Chore.

## Verdict

verdict: needs_review
tip: 56293d0c11829dc7689033798908316469ca0695
