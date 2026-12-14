# SGS-244 implementer report

- Ticket: SGS-244, branch `sgs-244-delete-conditional-builds-tests`, tip `954d7f4aa9cceba6fa39b5fa68a9664fe7b810bb` (base 33a08aa, origin/main)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-244-delete-conditional-builds-tests`

## Files touched

- `lib/aoe4-build-order/builds.test.ts`: deleted the six `it.runIf(CHECKS[...](build))` tests, the `CHECKS` table, the `build check predicates` describe, and the helpers `movesAll`, `hasReaction`, `movesAllGold`, `movesOffNode`. The type import is now `import type { NodeRef }` (`BuildOrder` and `BuildStep` were unused). `nodeKindOf` and `NodeRef` stay for the remaining gold run-out test. The only added line is that import. No remaining test is edited.

## Coverage statement

By owner decision (Q173), the six tests' per-build assertions are removed, so coverage of those behaviors for the matching builds drops. The behaviors are the gold whenever-line print, the first gold deposit running dry and the move at that instant, the second gold deposit staying stocked, the blacksmith techs after the King's Palace, the sheep run-out move, and several gold deposits running dry. No replacement coverage was added (out of scope).

## Tests

- `npx vitest run --reporter=verbose lib/aoe4-build-order/builds.test.ts`: 54 passed, no skipped test (grep for skipped markers returned 0), and no deleted test name remains.
- `npm test`: 108 files passed, 1 skipped (the live blob test, an accepted gap in REPO.md); 3517 tests passed, 2 skipped (the live blob test's two tests).
- Pre-existing tests edited: none.
- Acceptance specs added or edited: none.
- Pinned outputs: none added.
- Doc claims: none added.

## Mutation checks

`mutation-items.sh` at the final tip: `at 33a08aa14996091b27a4ab0a69c74f51d12ac92c 957be4f6f9f0ae53`. It lists no added or changed test, row, or assertion, because the diff only deletes tests and changes one import line. No break is needed and no scratch checkout was made.

## Codegen, build, lint

- Codegen: not set.
- Build (`link-node-modules.sh . && npx next build`): passed.
- Lint (`npx tsc --noEmit && npm run lint:dup`): passed.

## Invariant check

A1, A2, and A3 are untouched. Only a test file changed and no simulated result moved.

## Unverified assumptions added

None.

## Defects fixed

None.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 954d7f4aa9cceba6fa39b5fa68a9664fe7b810bb
