# SGS-231 implementer report

- Ticket SGS-231, branch `sgs-231-builds-test-run-gold-and-blacksmith-checks`, tip `faaea2bdc0ff808153b5abae254ab3c486c55047`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-231-builds-test-run-gold-and-blacksmith-checks`

## Files touched
- `lib/aoe4-build-order/builds.test.ts`: step-based `CHECKS` predicate table (one entry per check) read by each `it.runIf`; new second-deposit test; null assertion moved out of the first-gold test; new `build check predicates` guard describe.

No other file changed (`git diff --stat origin/main`: 1 file, +33/-7).

## Tests
- `npx vitest run lib/aoe4-build-order/builds.test.ts`: 73 passed, 7 skipped, 0 failed.
- `npm test` (full): 3423 passed, 9 skipped (7 from this file by rule, 2 `blob-build-store.live.test.ts`, accepted in REPO.md), 0 failed.
- Invariants encoded: each check runs on every build having what it tests; guard fails when a predicate selects no build.

Per-build run/skip table (R = runs, S = skips by step rule):

| check | ENG 1TC | ENG Spear/Longbow | ENG Knight/Longbow (King's Palace) | ENG 1TC Council Hall |
|---|---|---|---|---|
| whenever-line print | R | R | R | R |
| first gold deposit dry | R | R | R | R |
| second gold deposit stocked | R | S | S | R |
| blacksmith after palace | S | R | R | S |
| several gold deposits dry | S | R | R | R |
| sheep move-off | S | S | R | R |

Matches the criterion: Spear/Longbow skips only sheep and second-deposit.

## Pre-existing tests edited
- `builds.test.ts:` first-gold-deposit test: the `second?.depletedAt` null assertion moved to the new second-deposit test (the one exception criterion 5 allows). Only the `runIf` argument changed on the other tests.

## Doc claims
None added. The new test names and the guard message are strings only (`no prebuilt build selected by the "<check>" check`, produced by `builds.test.ts` guard).

## Pinned outputs
None.

## Mutation checks
`mutation-items.sh` at `at faaea2bdc0ff808153b5abae254ab3c486c55047 8a3ddef2361446e6` (re-run at final tip: same hash). It lists two items; the second-deposit test is a claimed case and added as a row.

| item | break | alternative | failing assertion |
|---|---|---|---|
| builds.test.ts:54-55 guard (blacksmith) | line 29: `kings-palace` -> `nothing` (predicate matches nothing) | - | builds.test.ts:55 "no prebuilt build selected by the "blacksmith techs after the palace" check" |
| builds.test.ts:54-55 guard (second deposit) | line 28: predicate -> `false` | - | builds.test.ts:55 names "second gold deposit stays stocked" |
| builds.test.ts:132-134 second-deposit test (claimed: step rule, not "every gold to gold#2 reaction") | line 28: drop `&& !movesOffNode(build, 'gold#2')` | rejected alternative "every build with a gold to gold#2 reaction" | builds.test.ts:134 on Spear/Longbow (`expected 1932.47 to be null`) and Knight/Longbow (`1475.47`) |

Ran in the `mutate-sgs-231` scratch (removed afterwards). `tree-record.sh` of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, empty status listing (all committed). Provisioning: `link-node-modules.sh .` via run.sh.

## Codegen, build, lint
- codegen: not set.
- build (`link-node-modules.sh . && npx next build`): succeeded.
- lint (`npx tsc --noEmit && npm run lint:dup`): zero issues.

## Invariant check
A1-A3: test-only change, no engine or data touched; upheld.

## Unverified assumptions added
None.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: faaea2bdc0ff808153b5abae254ab3c486c55047
