# SGS-231 review 10

- Branch `sgs-231-builds-test-run-gold-and-blacksmith-checks`, tip `1a62e8321de43b4c13249b2d582380fd30063ba0`, base `origin/main`. Full review, as the manager asked (Rework 1 is the fix review-8 asked for).
- Diff: `lib/aoe4-build-order/builds.test.ts` only (+32/-8), two commits (`faaea2b`, `1a62e83`).

## Blocking findings

None.

## Rework 1 check

review-8's Required fix landed as written:
- Line 6 is `import type { BuildOrder, BuildStep, NodeRef } from './model'`, and the `Build` alias is gone.
- `movesAll` (line 18) is now the type guard `(step: BuildStep): step is Extract<BuildStep, { action: 'move' }>`.
- The repeated `step.action === 'move'` after `movesAll(step)` is gone from `movesAllGold` (line 20) and from the several-gold predicate (line 29).

The predicate behavior is unchanged: the removed conjunct was already implied by `movesAll`. The `step.action === 'move'` that is still in `movesOffNode` (line 21) is needed, because its callback takes a plain `BuildStep` with no guard. Commit `1a62e83` touches nothing else.

## Acceptance criteria

1. pass - No `it.runIf` reads `build.name`. Lines 73, 122, 130, 135, 147 and 161 each read `CHECKS[...]` (lines 23-31), and each predicate is the Scope rule for its check:
   - print and first-gold: a `move all` reaction from `gold` to `gold#2`;
   - second-deposit: that reaction, and no reaction that moves from `gold#2`;
   - blacksmith: a `build` step of `kings-palace`;
   - several-gold: more than one `move all` reaction whose `from` and `to` are both gold-kind;
   - sheep: a reaction that moves from `sheep`.
   My verbose run shows every check running on every build its rule selects.
2. pass - `npx vitest run lib/aoe4-build-order/builds.test.ts --reporter=verbose` in the review scratch gave 73 passed and 7 skipped.
   - The 7 skips: `ENG 1TC` skips blacksmith, sheep and several-gold. `ENG Spear/Longbow into MAA/Crossbow` skips second-deposit and sheep. `ENG Knight/Longbow (King's Palace)` skips second-deposit. `ENG 1TC Council Hall` skips blacksmith.
   - So Spear/Longbow runs print, first-gold, blacksmith and several-gold, and skips only sheep and second-deposit. This matches the run/skip table in implementer-7, which implementer-9 says is unchanged.
3. pass - The guard is `describe('build check predicates')` at lines 51-55, outside the `describe.each`. It iterates `Object.entries(CHECKS)`, the same object the `runIf` calls read, and its message names the check. In the implementer-9 record, the blacksmith break (`'kings-palace'` -> `'nothing'`) and the second-deposit break (-> `false`) both fail at :53.
4. pass - The second-deposit test runs for `ENG 1TC` and `ENG 1TC Council Hall` (verbose run). The implementer-9 record has the rejected-alternative break: dropping `&& !movesOffNode(build, 'gold#2')` fails at :132 on Spear/Longbow (1932.47) and Knight/Longbow (1475.47).
5. pass - The only change to a pre-existing assertion is the move of `expect(second?.depletedAt).toBeNull()` from the first-gold test to line 132. Every other pre-existing test changes only its `runIf` argument, and `git diff --stat` lists one file.
   - The first-gold test now also runs on Spear/Longbow and Knight/Longbow, and its kept `reactionIndex = findIndex(step.reaction)` assertion still means what it says there. In all four build JSONs, the first reaction step is the `gold` -> `gold#2` move (steps 41, 56, 68, 73).
6. pass - No INVARIANTS.md regressions (see below).

## Invariants touched

- A1 (game numbers come from data files): holds. This is a test-only change; no simulation code or data file changes.
- A2 (resources never go negative): holds. No engine change.
- A3 (deterministic timings): holds. No engine change, and the tests add no randomness or wall-clock reads.

## Chore check

Nothing the owner sees changes, since only a test file changes. The one change to a pre-existing assertion is the move that criterion 5 allows.

## Mutation record

- `mutation-items.sh <task checkout> origin/main` printed `at 1a62e8321de43b4c13249b2d582380fd30063ba0 033d78057a56de09`. This is the same hash implementer-9 quotes. No acceptance-test report exists for this ticket, so the comparison applies.
- The script lists two items: the guard test at :52 and its assertion at :53. Both have implementer-9 rows whose failing breaks are at :53, the guard's own assertion.
- The claimed rejected-alternative case of the second-deposit test also has a row, failing at its own assertion (:132).

## Lint

`npx tsc --noEmit && npm run lint:dup`: tsc is clean and jscpd found 0 clones.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so no bot ran and there are no findings to reconcile.

## Spec checklist

- Contracts (`lib/**`): no names, fields or API surfaces change.
- Scope: no Out-of-scope item is implemented (no build JSON, engine or `golang/` change), and no open question is answered with a constant.
- Naming: the `CHECKS` keys say what each check tests.
- A1-A3: hold, as above.

## Non-blocking notes

- `builds.test.ts:18`: `movesAll` returns false for move steps that are not `count: 'all'` reactions. Under the type guard, TypeScript would wrongly treat those steps as non-move in a false branch. No caller uses the false branch, so this has no effect today. The same idiom is used in `repeat.test.ts:6`.
- `builds.test.ts:115` (pre-existing, untouched) inlines the same reaction/move/`all` test that `movesAll` now names. A later cleanup could reuse `movesAll`; this ticket does not call for it.

## Coverage

- Reviewed: `lib/aoe4-build-order/builds.test.ts` (the whole file) and the reaction steps of all four build JSONs. For conventions I compared against `repeat.test.ts:2,6`, `simulate-depletion.test.ts:14` and other long-line test files in `lib/aoe4-build-order/` (the repo has no formatter config).
- UI inspection: not run, because the diff changes no UI.
- REPO.md checklist:
  - "Every diff": no page is touched. The implementer reports a successful `next build`, and I did not repeat it.
  - "AoE4 build order": no helper or constant is copied from another module, and there is no engine rule change, doc change or UI.
- LESSONS.md: its one entry is scoped to `acceptance/**` and does not apply.
- I ran no acceptance, browser or end-to-end tests.

## Verdict
verdict: APPROVE
tip: 1a62e8321de43b4c13249b2d582380fd30063ba0
