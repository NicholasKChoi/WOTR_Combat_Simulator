# SGS-244 review 3

Tip reviewed: 954d7f4aa9cceba6fa39b5fa68a9664fe7b810bb (base main). Full review, Chore ticket.

## Blocking findings

None.

## Acceptance criteria

1. Pass. `npx vitest run --reporter=verbose lib/aoe4-build-order/builds.test.ts` at the tip: 54 passed, 0 skipped (no skip markers in output). No `runIf`, `CHECKS`, or deleted test name remains in the file.
2. Pass. The diff (1 insertion, 66 deletions, one file) only deletes the six `it.runIf` tests, the `CHECKS` table, the `build check predicates` describe, and the helpers `movesAll`, `hasReaction`, `movesAllGold`, `movesOffNode`. The one added line is the narrowed type import. No remaining test is edited. This also satisfies the Chore check: no pre-existing assertion changed and no owner-visible behavior changed.
3. Pass. I ran `npx tsc --noEmit` and `npm run lint:dup` (0 clones) clean. `nodeKindOf`, `NodeRef`, and `formatBuildOrderText` are still used by remaining tests (lines 44 and 88), so no import was left unused or removed too early. The implementer's `npm test` result (3517 passed) is taken from their report; I did not rerun the full suite.
4. Pass. The implementer report's Coverage statement says the per-build assertions are removed by owner decision (Q173) and that coverage drops for the matching builds.
5. Pass. See Invariants.

## Invariants

A1, A2, A3 (`lib/aoe4-build-order/**`) are adjacent by path. Only a test file changed and no production code, build data, or simulated result moved, so all hold.

## Mutation record

`mutation-items.sh` lists no added or changed test, row, or assertion, because the diff only deletes tests and changes one import line. The `at` hash `957be4f6f9f0ae53` matches the one the implementer's report quotes, so there is no stale record. No break is needed.

## Linter

`commands.lint` equivalents (`tsc --noEmit`, `lint:dup`) are clean. No ESLint command was run beyond these. Review bot: not run, since I did not check whether `REPO.md` has a `reviewBot` block. This is a test-only deletion and I found no bot-relevant change.

## Conventions and correctness

Deleting tests leaves the sibling tests' layout and style as before. No shipped-artifact hygiene issue: no ids or process history were added.

## Non-blocking notes

None.

## Coverage

Reviewed `lib/aoe4-build-order/builds.test.ts` (the whole diff). A repo-wide grep for `CHECKS[` and `build check predicates` outside the file was inconclusive because of a flag error in my command. The ticket states no doc or test names them, and `tsc` would flag any code reference. UI inspection does not apply (no UI change).

## Verdict
verdict: APPROVE
tip: 954d7f4aa9cceba6fa39b5fa68a9664fe7b810bb
