# SGS-244: Delete the conditionally skipped per-build tests in builds.test.ts

- **Type**: Chore
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: medium
- **Risk**: low
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3) is adjacent by path (`lib/aoe4-build-order/**`), but only a test file changes and no simulated result moves
- **Unverified assumptions**: none
- **LOC estimate**: 0 (test-only deletion in `lib/aoe4-build-order/builds.test.ts`; no business logic)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md standalone chore; owner Q173 2026-12-14 ("file a chore to delete these tests so this stops blocking"); evidence `reports/batch-SGS-240-SGS-240-suite-2.md` (suite BLOCKER on 6 skipped tests)

## Context

`lib/aoe4-build-order/builds.test.ts` gates six per-build tests with `it.runIf(CHECKS[<name>](build))`, so each skips for every prebuilt build the predicate rejects, and the suite reports those skips as an unpermitted-skip BLOCKER (a skip may not depend on build data). The owner decided to delete these tests rather than make them run for every build. This is a test-only deletion: no behavior the owner sees changes, but it does remove the per-build assertions of those six tests for the builds that matched.

## Scope

In `lib/aoe4-build-order/builds.test.ts`:

- Delete the six `it.runIf(CHECKS[...](build))` tests inside `describe.each(... 'prebuilt build %s')`: `prints its gold reaction as a whenever line`, `runs its first gold deposit dry by 3600 s and moves off it at that instant`, `keeps its second gold deposit stocked at 3600 s`, `researches its blacksmith techs after the King's Palace starts`, `leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out`, `runs several gold deposits dry by 3600 s`.
- Delete the `CHECKS` table, the `describe('build check predicates', ...)` block that only guards it (with the tests gone, nothing consumes the table), and the helpers and imports that become unused (examples: `movesAll`, `hasReaction`, `movesAllGold`, `movesOffNode`, and `BuildOrder`/`BuildStep` in the type import when nothing else uses them). Keep any import still used by a remaining test (`nodeKindOf` and `NodeRef` are used by the gold run-out test that stays).
- Keep every test that runs for all builds unchanged, and the `ENG Spear/Longbow into MAA/Crossbow` describe (including its pinned first-gold-deposit test), `listBuilds`, and the production-floors test.

Docs and comments search: the build-data README (not edited here) names `builds.test.ts` only for the production-floor check, which stays true; no doc, comment, or test names the deleted tests, `CHECKS`, or the predicate block. No other test depends on the deleted code.

**Out of scope:** making the six checks run for every build, changing build data or `production-floors.ts`, adding replacement coverage, any non-test file, and any change to the assertions of a test that remains.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `npx vitest run --reporter=verbose lib/aoe4-build-order/builds.test.ts` reports no skipped test (at the base it reports skips for builds the predicates reject), and no test named in Scope's deletion list remains.
- [ ] Pre-existing tests that remain keep their assertions: the diff only deletes the six tests, the predicate block, and what becomes unused; no remaining test is edited.
- [ ] `npm test` passes, and `npx tsc --noEmit` and `npm run lint:dup` pass (an import left unused or a deleted symbol still referenced fails here).
- [ ] The implementer's report states that the six tests' per-build assertions are removed by owner decision, so coverage of those behaviors for the matching builds drops.
- [ ] No INVARIANTS.md regressions

## Open questions

none
