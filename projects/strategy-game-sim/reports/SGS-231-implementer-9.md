# SGS-231 implementer report (Rework 1)

- Ticket SGS-231, branch `sgs-231-builds-test-run-gold-and-blacksmith-checks`, tip `1a62e8321de43b4c13249b2d582380fd30063ba0`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-231-builds-test-run-gold-and-blacksmith-checks`
- `checkout.sh task` reused the checkout at the old tip; no `origin/<branch>` ref existed, so the own-commit check was skipped.

## Files touched
- `lib/aoe4-build-order/builds.test.ts`: imports `BuildOrder`, `BuildStep` from `./model`; `Build` alias deleted; `movesAll` is a type guard `step is Extract<BuildStep, { action: 'move' }>`; the repeated `step.action === 'move'` after `movesAll(step)` is dropped (in `movesAllGold` and the several-gold predicate). Predicate behavior is unchanged.

`git diff --stat origin/main`: 1 file, +32/-8.

## Rework checklist
- [x] builds.test.ts:18-23,31 - done as specified.

## Tests
- `npx vitest run lib/aoe4-build-order/builds.test.ts`: 73 passed, 7 skipped, 0 failed. The run/skip table is unchanged from implementer-7 (Spear/Longbow skips only sheep and second-deposit).
- `npm test`: 3423 passed, 9 skipped (7 from this file by step rule, 2 `blob-build-store.live.test.ts` accepted in REPO.md), 0 failed.

## Pre-existing tests edited
None this pass.

## Doc claims
None added.

## Pinned outputs
None.

## Mutation checks
`mutation-items.sh` at `at 1a62e8321de43b4c13249b2d582380fd30063ba0 033d78057a56de09` (re-run at final tip: same hash). Items: the guard test and its assertion (lines 52-53), plus the claimed second-deposit case.

| item | break | alternative | failing assertion |
|---|---|---|---|
| builds.test.ts:52-53 guard (blacksmith) | line 27: `'kings-palace'` -> `'nothing'` | - | builds.test.ts:53 "no prebuilt build selected by the "blacksmith techs after the palace" check" |
| builds.test.ts:52-53 guard (second deposit) | line 26: predicate -> `false` | - | builds.test.ts:53 "no prebuilt build selected by the "second gold deposit stays stocked" check" |
| second-deposit test, claimed case (step rule, not "every gold to gold#2 reaction") (builds.test.ts:130-132) | line 26: drop `&& !movesOffNode(build, 'gold#2')` | rejected alternative: every build with a gold to gold#2 reaction | builds.test.ts:132 `expected 1932.47 to be null` (Spear/Longbow) and `1475.47` (Knight/Longbow) |

The blacksmith break's sed also changed the same string in the test body (line 137); that test then skips and the guard is the only failure, so the guard row stands on its own.

Ran in the `mutate-sgs-231` scratch (removed afterwards), each break reset with `git checkout -- lib` and `git diff --exit-code`. `tree-record.sh` of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, empty status listing. Provisioning: `link-node-modules.sh .` via run.sh.

## Codegen, build, lint
- codegen: not set.
- build (`link-node-modules.sh . && npx next build`): succeeded.
- lint (`npx tsc --noEmit && npm run lint:dup`): zero issues, 0 clones.

## Invariant check
A1-A3: test-only change, no engine or data touched; upheld.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 1a62e8321de43b4c13249b2d582380fd30063ba0
