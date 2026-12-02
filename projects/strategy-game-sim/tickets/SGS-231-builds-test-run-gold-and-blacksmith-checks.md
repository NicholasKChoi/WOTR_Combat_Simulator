# SGS-231: Run the prebuilt-build gold, blacksmith and sheep checks on every build they apply to

- **Type**: Chore
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: A1, A2, A3
- **Unverified assumptions**: none
- **LOC estimate**: 40 (`lib/aoe4-build-order/builds.test.ts`: the `it.runIf` predicates and the first-gold-deposit test body; tests only, no business logic)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md (standalone chore) "builds.test.ts: 13 `it.runIf` tests skip for the Spear/Longbow build" (owner Q161, 2026-12-01)

## Context

In `lib/aoe4-build-order/builds.test.ts`, five tests in the `describe.each` over `listBuilds()` are gated by `it.runIf(build.name.includes('1TC'))` or `includes('King')`, so 13 cases skip across the four prebuilt builds, including the gold, blacksmith and sheep checks on `ENG Spear/Longbow into MAA/Crossbow`. A skipped test is not a pass, and a name test says which build was meant, not what the check needs. This ticket changes test code only.

Running all five tests on all four builds at the base (predicates removed in a scratch checkout) passes the 1TC-named gold-print test everywhere, and fails seven cases, each because the check states a fact true of one build, not of every build:

- "researches its blacksmith techs after the King's Palace starts": `ENG 1TC` and `ENG 1TC Council Hall` have no `kings-palace` step (the test's `palace` index is -1).
- "runs several gold deposits dry by 3600 s": `ENG 1TC` has one gold reaction, so one deposit runs dry.
- "runs its first gold deposit dry by 3600 s and moves off it at that instant": passes on every build once its `second?.depletedAt` null assertion is dropped; that assertion is false for `ENG Spear/Longbow into MAA/Crossbow` and `ENG Knight/Longbow (King's Palace)`, which deplete `gold#2` before 3600 s by design. The null check for the second deposit stays covered only for the 1TC builds by this test today; the Spear/Longbow build already pins its own deposits in its own `describe`.
- "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out": the Spear/Longbow build has no `sheep` reaction and no `sheep` depletion; `ENG 1TC` depletes `sheep` with idle villagers (the base run reports 8 at the sheep run-out), a result of the build file, not of this ticket.

## Scope

- Replace each name-based predicate with a predicate on what the check needs, computed from the build's own steps, so a check runs on every build that has what it tests. Cases, as rules:
  - the whenever-line print test runs on every build whose steps have a `move all` reaction from `gold` to `gold#2` (all four prebuilt builds today);
  - the first-gold-deposit test runs on every build with such a reaction, and no longer asserts that the second deposit is stocked at 3600 s (that fact belongs to the 1TC builds and the Spear/Longbow build's own test); the depletion-at-reaction-instant assertion stays;
  - the blacksmith-after-palace test runs on every build with a `build kings-palace` step;
  - the several-gold-deposits test runs on every build with more than one `move all` gold-to-gold reaction;
  - the sheep test runs on every build with a reaction that moves gatherers `from` `sheep`, except `ENG 1TC`, which is excluded by name in the predicate with a one-line comment that its base run leaves villagers idle at the sheep run-out (build tuning, backlog item below). Do not change build JSON or engine code to make it pass.
- The "second deposit stays stocked at 3600 s" assertion removed from the first-gold-deposit test is kept for the builds it was true for (the 1TC-named builds) as a build-specific check, so no assertion that ran at the base stops running.
- Docs: searched `docs`, the data README and `lib` for statements these predicates make untrue; none do (the doc sentence that builds named `1TC` start with the gold reaction stays true), so no doc is edited. `simulate-triggers.test.ts` selects a build with `name.includes('1TC')` for its own purpose and is not touched.
- Existing tests: no other test depends on these predicates (searched `lib`, `acceptance`, `docs` for `runIf` and the two name tests). Every other test in the file keeps its assertions.

**Out of scope:** changing any build JSON or engine code; making `ENG 1TC` pass the sheep check (report the idle villagers as a backlog item); `blob-build-store.live.test.ts` skips (accepted in REPO.md); the first-gold-deposit assertions for the 1TC builds beyond what is above.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] No `it.runIf` in `builds.test.ts` selects a build by a name substring; each decides from the build's steps (or, for the one sheep exclusion, an explicit build name with a comment), and every named check runs, not skips, on every build that has what it tests.
- [ ] A test run of `builds.test.ts` passes, and it reports no more skipped tests than builds a check legitimately does not apply to; Spear/Longbow runs the print, first-gold-deposit, blacksmith-after-palace and several-gold-deposits checks and skips only the sheep check. A skipped-count assertion is not needed; the implementer records the per-build run/skip table in the report.
- [ ] A predicate fails loudly when it matches nothing: a test fails if the predicate for a check selects none of the four builds (for example a table or guard in the file asserting each check applies to at least one build), so a future rename cannot silently re-skip a check. A mutation changing the palace predicate to match nothing fails that guard.
- [ ] The second-deposit-stocked assertion still runs for `ENG 1TC` and `ENG 1TC Council Hall`; a mutation making their second gold deposit deplete before 3600 s (for example lowering `gold#2` amount in the test's inputs) fails it.
- [ ] Pre-existing tests keep their assertions (Chore); the diff touches no file other than `builds.test.ts`.
- [ ] No INVARIANTS.md regressions

## Open questions

none
