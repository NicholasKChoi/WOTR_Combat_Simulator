# SGS-231 review 8

- Branch `sgs-231-builds-test-run-gold-and-blacksmith-checks`, tip `faaea2bdc0ff808153b5abae254ab3c486c55047`, base `origin/main`. Full review (first review of this ticket).
- Diff: `lib/aoe4-build-order/builds.test.ts` only (+33/-7).

## Blocking findings

1. `lib/aoe4-build-order/builds.test.ts:18-23,31` - convention - The predicate block declares its own `type Build = ReturnType<typeof listBuilds>[number]` and uses `Build['steps'][number]` for the step type. `./model` already exports `BuildOrder` and `BuildStep`, and this file already imports `NodeRef` from there (line 6). Because `movesAll` is a plain boolean function and not a type guard, both callers repeat `step.action === 'move'` right after `movesAll(step)` (line 22 `movesAll(step) && step.action === 'move' && step.from === 'gold'`, line 31 the same) only to narrow the type. To a reader that looks like a redundant or mistaken check. Sibling tests import the model types (`repeat.test.ts:2` `import type { BuildOrder, BuildStep } from './model'`, `model.acceptance.test.ts:2`) and name the move variant as `Extract<BuildStep, { action: 'move' }>` (`repeat.test.ts:6`, `simulate-depletion.test.ts:14`, `parse-text.ts:11`). - why it matters: these predicates decide which checks run on which build. Each one has to be readable at a glance, and a human reviewer would flag the duplicated `action` check and the home-made type alias. - direction: change line 6 to `import type { BuildOrder, BuildStep, NodeRef } from './model'`, delete the `Build` alias, and type the helpers with `BuildOrder`/`BuildStep`. Make `movesAll` a type guard, `const movesAll = (step: BuildStep): step is Extract<BuildStep, { action: 'move' }> => step.reaction === true && step.action === 'move' && step.count === 'all'`, and drop the repeated `step.action === 'move'` from lines 22 and 31. Predicate behavior stays the same, so the run/skip table and the mutation record still hold. Rerun `mutation-items.sh` and quote the new `at` hash.

## Acceptance criteria

1. pass - No `it.runIf` reads `build.name` (lines 75, 124, 132, 137, 149, 163 all read `CHECKS[...]`). Each predicate (lines 25-33) translates its Scope rule: print and first-gold use `move all` from `gold` to `gold#2`; second-deposit adds "no reaction moving from `gold#2`"; blacksmith uses a `build` step of `kings-palace`; several-gold needs more than one `move all` gold-kind to gold-kind reaction; sheep needs a reaction moving from `sheep`. My verbose run shows each check runs on every build its rule selects.
2. pass - `npx vitest run lib/aoe4-build-order/builds.test.ts --reporter=verbose` in the review scratch gave 73 passed and 7 skipped. Spear/Longbow runs print, first-gold, blacksmith and several-gold, and skips only second-deposit and sheep. The implementer's run/skip table matches my run row for row.
3. pass - The guard is `describe('build check predicates')` at lines 53-57, outside the `describe.each`. It iterates `Object.entries(CHECKS)`, the same object the `it.runIf` calls read, and its message names the check. The implementer record breaks the blacksmith predicate (`kings-palace` -> `nothing`) and the second-deposit predicate (-> `false`), and both fail at :55.
4. pass - The second-deposit test runs for `ENG 1TC` and `ENG 1TC Council Hall` (verbose run). The implementer record holds the rejected-alternative break (drop `&& !movesOffNode(build, 'gold#2')`), which fails at :134 on Spear/Longbow (1932.47) and Knight/Longbow (1475.47).
5. pass - The only pre-existing assertion change is the move of `expect(second?.depletedAt).toBeNull()` from the first-gold test into the new test at line 134. Every other pre-existing test changes only its `runIf` argument. The first-gold test name still describes what it asserts. `git diff --stat` lists one file.
6. pass - No INVARIANTS.md regressions (see below).

## Invariants touched

- A1 (game numbers from data files): holds. Test-only change; no simulation code or data touched.
- A2 (resources never negative): holds. No engine change.
- A3 (deterministic timings): holds. No engine change; the test adds no randomness or timers.

## Chore check

No behavior the owner sees changes: the diff touches only a test file. The one pre-existing assertion change is the move that criterion 5 allows.

## Mutation record

`mutation-items.sh <task checkout> origin/main` printed `at faaea2bdc0ff808153b5abae254ab3c486c55047 8a3ddef2361446e6`, the same hash quoted in implementer-7. There is no earlier acceptance-test report, so I made the comparison. It printed two items, the guard test at :54 and its assertion at :55. Both have rows with failing breaks at :55, the guard's own assertion. The implementer also recorded a row for the second-deposit test at :132-134, which the script does not list, with the rejected alternative failing at :134.

## Lint

`npx tsc --noEmit && npm run lint:dup`: zero issues (jscpd found 0 clones in both configs).

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so nothing ran and there is nothing to reconcile.

## Spec checklist

- Contracts (lib/**): no names, fields or API surfaces changed.
- Scope: no Out-of-scope item is implemented (no build JSON, no engine, no `golang/`). No open question is answered with a constant.
- Naming: the check keys state what each check tests.
- A1-A3: hold, as above.

## Non-blocking notes

- `builds.test.ts:117` (pre-existing, untouched) inlines the same `reaction && move && count === 'all' && from === node` test that `movesAll` now names. It could reuse `movesAll` in a later cleanup, but the ticket does not call for it.
- `hasReaction` has one call site (`movesOffNode`). It is a short helper with no doc comment, so this is fine.

## Coverage

- Reviewed: `lib/aoe4-build-order/builds.test.ts` (whole file). For type and helper conventions I compared it with `repeat.test.ts`, `simulate-depletion.test.ts`, `model.acceptance.test.ts`, `test-helpers.ts` and `builds.ts`.
- UI inspection: not run. The diff changes no UI.
- REPO.md checklist "Every diff" (`next build` and loading touched pages): the diff touches no page. The implementer reports a successful `next build`, and I did not repeat it. "AoE4 build order" section: no helper or constant copied from another module; no engine rule or doc change; no UI.
- LESSONS.md: its one entry is scoped to `acceptance/**` and does not apply.
- I ran no acceptance, browser or end-to-end tests.

## Required fixes

- [ ] lib/aoe4-build-order/builds.test.ts:18-23,31 - Import `BuildOrder` and `BuildStep` from `./model` (line 6 becomes `import type { BuildOrder, BuildStep, NodeRef } from './model'`) and delete the `type Build = ReturnType<typeof listBuilds>[number]` alias. Make `movesAll` a type guard `(step: BuildStep): step is Extract<BuildStep, { action: 'move' }>` and drop the repeated `step.action === 'move'` after `movesAll(step)` on lines 22 and 31. Keep the predicate behavior unchanged and re-quote the `mutation-items.sh` `at` hash.

## Verdict
verdict: REQUEST_CHANGES
tip: faaea2bdc0ff808153b5abae254ab3c486c55047
text-only: no
