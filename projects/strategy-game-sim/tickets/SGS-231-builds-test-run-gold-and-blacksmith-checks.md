# SGS-231: Run the prebuilt-build gold, blacksmith and sheep checks on every build they apply to

- **Type**: Chore
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: A1, A2, A3
- **Unverified assumptions**: none
- **LOC estimate**: 50 (`lib/aoe4-build-order/builds.test.ts`: the shared step predicates, the `it.runIf` gates, the first-gold-deposit test body, the new second-deposit test and the predicate guard; tests only, no business logic)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md (standalone chore) "builds.test.ts: 13 `it.runIf` tests skip for the Spear/Longbow build" (owner Q161, 2026-12-01)

## Context

In `lib/aoe4-build-order/builds.test.ts`, five tests in the `describe.each` over `listBuilds()` are gated by `it.runIf(build.name.includes('1TC'))` or `includes('King')`, so 13 cases skip across the four prebuilt builds, including the gold, blacksmith and sheep checks on `ENG Spear/Longbow into MAA/Crossbow`. A skipped test is not a pass, and a name test says which build was meant, not what the check needs. This ticket changes test code only.

Running all five tests on all four builds at the base (predicates removed in a scratch checkout) passes the 1TC-named gold-print test everywhere, and fails seven cases, each because the check states a fact true of some builds, not of every build:

- "researches its blacksmith techs after the King's Palace starts": `ENG 1TC` and `ENG 1TC Council Hall` have no `kings-palace` step (the test's `palace` index is -1).
- "runs several gold deposits dry by 3600 s": `ENG 1TC` has one gold reaction, so one deposit runs dry.
- "runs its first gold deposit dry by 3600 s and moves off it at that instant": passes on every build once its `second?.depletedAt` null assertion is dropped; that assertion is false for `ENG Spear/Longbow into MAA/Crossbow` and `ENG Knight/Longbow (King's Palace)`, which deplete `gold#2` before 3600 s and have a reaction that moves gatherers off `gold#2`. The two 1TC builds have no reaction off `gold#2`, so for them a dry `gold#2` would strand its gatherers; that is what the null assertion guards.
- "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out": neither `ENG Spear/Longbow into MAA/Crossbow` nor `ENG 1TC` has a reaction that moves gatherers `from` `sheep` (only `ENG 1TC Council Hall` and `ENG Knight/Longbow (King's Palace)` do), so the test's sheep-reaction lookup fails on both.

## Scope

- Replace each name-based predicate with a predicate on what the check needs, computed from the build's own steps, so a check runs on every build that has what it tests. Each predicate is defined once (for example a table keyed by check) and read by both its `it.runIf` and the guard below. Rules, where "gold-to-gold" means `nodeKindOf` of both `from` and `to` is `gold`:
  - the whenever-line print test runs on every build whose steps have a `move all` reaction from `gold` to `gold#2`;
  - the first-gold-deposit test runs on every build with such a reaction, and no longer asserts that the second deposit is stocked at 3600 s; its depletion-at-reaction-instant assertion stays;
  - a new test, split out of the first-gold-deposit test, asserts the second deposit (`gold#2`) is not depleted at 3600 s, and runs on every build that has a `move all` reaction from `gold` to `gold#2` and no reaction that moves gatherers `from` `gold#2`;
  - the blacksmith-after-palace test runs on every build with a `build` step of `kings-palace`;
  - the several-gold-deposits test runs on every build with more than one `move all` gold-to-gold reaction;
  - the sheep test runs on every build with a reaction that moves gatherers `from` `sheep`.
  No predicate reads the build's name. Do not change build JSON or engine code to make a check pass.
- Add a guard test, outside the `describe.each`, that fails when any check's predicate selects none of `listBuilds()`, with a failure message that names the check, so a future build change cannot silently skip a check everywhere.
- Docs: searched `docs`, the data README and `lib` for statements these predicates make untrue; none do (the doc sentence that builds named `1TC` start with the gold reaction stays true), so no doc is edited. `simulate-triggers.test.ts` selects a build with `name.includes('1TC')` for its own purpose and is not touched.
- Existing tests: no other test depends on these predicates (searched `lib`, `acceptance`, `docs` for `runIf` and the two name tests). Every other test in the file keeps its assertions.

**Out of scope:** changing any build JSON or engine code; giving `ENG 1TC` a sheep reaction or fixing the idle villagers its base run shows at the sheep run-out (build tuning, not test gating); `blob-build-store.live.test.ts` skips (accepted in REPO.md).

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] No `it.runIf` in `builds.test.ts` selects a build by its name; each decides from the build's steps by the Scope rule for its check, and every check runs, not skips, on every build its rule selects. (respec 1)
- [ ] A test run of `builds.test.ts` passes. With the build files as they are at the base, `ENG Spear/Longbow into MAA/Crossbow` runs the print, first-gold-deposit, blacksmith-after-palace and several-gold-deposits checks and skips only the sheep and second-deposit checks; the implementer records the per-build run/skip table for every check in the report. (respec 1)
- [ ] A guard test fails, naming the check, when that check's predicate selects none of the prebuilt builds. The guard reads the same predicate object the `it.runIf` reads, and a mutation making the blacksmith-after-palace predicate, or the second-deposit predicate, match nothing fails the guard. (respec 1)
- [ ] The second-deposit-not-depleted assertion runs for `ENG 1TC` and `ENG 1TC Council Hall` (shown in the run/skip table), selected by its step rule, not by name; a mutation that writes its predicate as the rejected alternative "every build with a `gold` to `gold#2` reaction" makes the test fail on a build that runs `gold#2` dry before 3600 s. (respec 1)
- [ ] Pre-existing tests keep their assertions (Chore), except the one moved assertion: the `second?.depletedAt` null assertion leaves the first-gold-deposit test for the new second-deposit test; every other pre-existing assertion is unchanged. The diff touches no file other than `builds.test.ts`. (respec 2)
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-01

- Underspecified: the kept second-deposit check was tied to "the 1TC-named builds" while criterion 1 forbade name selection, and the sheep check excluded `ENG 1TC` by name though `ENG 1TC` has no sheep reaction, so the step rule already skips it; the guard did not say which check it names or that it shares the gating predicate.
- Changed: the second-deposit check is its own test with a step rule (a `gold` to `gold#2` reaction and no reaction off `gold#2`); the name exclusion and its dangling backlog reference are gone; criteria 1-4 now state no name exception, the per-build run/skip expectation, a guard that names the failing check, and a rejected-alternative mutation for the new predicate.
- Branch work: none exists yet (the ticket never left `needs_spec`).

## Re-spec 2 - 2026-12-01

- Underspecified: criterion 5 said all pre-existing assertions stay, contradicting Scope moving the `second?.depletedAt` null assertion into the second-deposit test.
- Changed: criterion 5 names that one moved assertion as the exception; nothing else.
- Branch work: none exists yet.

## Rework 1 - 2026-12-01 (review)

Source: reports/SGS-231-review-8.md; passed tips: none; bounced tip: faaea2bdc0ff808153b5abae254ab3c486c55047

### Findings

- `lib/aoe4-build-order/builds.test.ts:18-23,31`: the file declares its own `Build` alias although `./model` exports `BuildOrder` and `BuildStep`; `movesAll` is not a type guard, so lines 22 and 31 repeat `step.action === 'move'` only to narrow the type.

### Required fixes

- [ ] lib/aoe4-build-order/builds.test.ts:18-23,31 - Import `BuildOrder` and `BuildStep` from `./model` (line 6 becomes `import type { BuildOrder, BuildStep, NodeRef } from './model'`) and delete the `type Build = ReturnType<typeof listBuilds>[number]` alias. Make `movesAll` a type guard `(step: BuildStep): step is Extract<BuildStep, { action: 'move' }>` and drop the repeated `step.action === 'move'` after `movesAll(step)` on lines 22 and 31. Keep the predicate behavior unchanged and re-quote the `mutation-items.sh` `at` hash.
