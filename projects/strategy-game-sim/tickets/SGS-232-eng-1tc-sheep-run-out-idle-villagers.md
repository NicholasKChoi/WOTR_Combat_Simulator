# SGS-232: Move the ENG 1TC sheep gatherers off at the sheep run-out so none idle

- **Type**: Bug
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: low
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: none
- **LOC estimate**: 60 (`data/aoe4-build-order/builds/english-1tc.json`: one reaction step; one new unit test in `lib/aoe4-build-order/builds.test.ts`; repinned values in two existing unit tests and one acceptance spec; two doc paragraphs; business logic is data only)
- **Depends on**: SGS-225, SGS-226, SGS-227
- **On merge**: none
- **Source**: BACKLOG.md (standalone bug) "ENG 1TC build leaves 8 villagers idle at the sheep run-out" (follow-up of SGS-231)

## Context

The prebuilt `ENG 1TC` (`data/aoe4-build-order/builds/english-1tc.json`) has one reaction, `whenever gold runs out move all gold to gold#2`, and none for the starting sheep. At default inputs the sheep run out at about 617 s (not ~1800 s as the backlog item says) and the engine reports a `node-depleted` warning of severity `warning` with `idleVillagers: 8`, which those villagers stay for the rest of the run. No test caught it: the sheep check in `builds.test.ts` selects builds by "has a reaction that moves gatherers off `sheep`", so it skips `ENG 1TC` (SGS-231 removed the by-name exclusion, leaving the step rule), and no other test asserts a depletion leaves nobody idle on every build.

### Cause

`english-1tc.json` has no reaction step with `from` `sheep`; `ENG 1TC Council Hall` and `ENG Knight/Longbow (King's Palace)` have one and report `idleVillagers: 0`. A probe in a scratch checkout showed the destination matters: appending `whenever sheep runs out move all sheep to farm` removes the idle warning but causes a `farm-idle` warning at 1200, 1800 and 3600 s (no free farm), while a move to `wood` leaves every pre-existing `builds.test.ts` check passing. The ticket does not dictate the destination.

Docs: `data/aoe4-build-order/README.md` (the `english-1tc` entry), `docs/aoe4-build-order-ui.md` (the prebuilt builds bar)

## Scope

- `data/aoe4-build-order/builds/english-1tc.json`: add a reaction that moves all gatherers off `sheep` when the sheep run out, placed after the gold reaction so the gold reaction stays the first reaction step. Pick the destination so no villager idles at the sheep run-out and no `farm-idle` warning appears; keep the build's production floors and floating cap (`production-floors.ts`) met. No number outside the data files changes (A1).
- `lib/aoe4-build-order/builds.test.ts`: add a test inside the `describe.each` over `listBuilds()`, not gated by any `it.runIf`, that every `node-depleted` warning through 1800 s has `idleVillagers` 0. Its name states the 1800 s horizon ("through 1800 s"), since the run stops there and a later run-out (ENG 1TC's gold) is not checked. The sheep check's own idle assertion then duplicates it: keep one copy (move it, do not copy it) and keep the sheep check's reaction-fires-at-the-run-out assertion; the sheep check's name drops the idle claim it no longer asserts. The branch tip names the new test without the horizon; the rework restores it.
- Existing tests that pin `ENG 1TC`'s run after the sheep run-out depend on this change. Rule: a test of the changed behavior gets the new expected value; the implementer lists every test it edits and why. Examples found by running the unit suite with the reaction added: the `ENG 1TC` rows in `lib/aoe4-build-order/simulate-house-gate.test.ts` (timeline digests; the implementer records each old and new digest and shows the old digest returns when the new reaction is removed, so the delta is the reaction alone) and `keeps every ENG 1TC start time` in `lib/aoe4-build-order/simulate-triggers.test.ts`. In the acceptance specs, `acceptance/aoe4-simulate-api-triggers.spec.ts` asserts the last step starts at the gold run-out and pins a gold run-out time: it finds the gold reaction by what it moves instead of by position. Search the other acceptance specs that import `english-1tc.json` for values a later reaction or changed gathering shifts (examples: `aoe4-simulate-api-prebuilt-farms.spec.ts`, `aoe4-simulate-api-production-buildings.spec.ts`, `aoe4-simulate-api-spend-population.spec.ts`); the implementer runs each edited spec alone, and lists any other spec it could not run for acceptance-test.
- Two existing tests change form, not only expected values, because moving the sheep gatherers to wood changes every later step's timing in the finite run:
  - `simulate-triggers.test.ts` `keeps every ENG 1TC start time`: an all-infinite-nodes run no longer matches the shipped run after the sheep run-out (infinite sheep never run out, so those villagers never move to wood). The test instead compares the shipped run with a run where every finite node but `sheep` is infinite and `sheep` keeps its default amount: every step's start time matches except the gold reaction, which starts in the shipped run and stays unstarted in the comparison run (its gold never runs out). It keeps the check that with every node infinite both reactions stay unstarted. This replaces the branch tip's bounded comparison of only the steps that start before the sheep run-out. A scratch probe at the branch tip showed the two runs differ only on the gold reaction.
  - `simulate-house-gate.test.ts` `ENG 1TC at %i s, short of the cap, ...`: the cap instant moves earlier, so the old 1090 s row is past it and its `populationCapReachedAt` null assertion cannot hold. Delete that row (the branch tip moved it to 1064 s); the cap-instant row for `ENG 1TC` already runs at the last whole second short of the cap and checks the same timeline. The comment above the row describes only that row at a fixed time: delete it, or restate it for the cap-instant rows without a fixed time. The 1060 s row stays, with its new digest.
- acceptance-test runs, besides the specs the implementer edited, the browser specs that select `ENG 1TC` and that the implementer did not run: `acceptance/aoe4-build-order-m3-flow.spec.ts`, `acceptance/aoe4-build-order-m4-flow.spec.ts` and `acceptance/smoke-preview.spec.ts`.
- The implementation commit at the branch tip stands (data change, docs, repinned values, acceptance locator and values). The rework changes only the three test items above: the new test's name and its horizon mutation row, the triggers comparison form, and the house-gate row removal.
- Docs made untrue: `data/aoe4-build-order/README.md`, `english-1tc` entry (it names only the gold reaction, "The gold reaction stays the first reaction step", and no sheep reaction, while the `english-knight-longbow` and `english-1tc-council-hall` entries do); `docs/aoe4-build-order-ui.md` prebuilt builds bar paragraph (it lists the bar every prebuilt build meets and has no idle-at-run-out statement, which is now met by all four builds). Measured times are not written in either.

**Out of scope:** the sheep run-out of `ENG Spear/Longbow into MAA/Crossbow`, whose sheep are not depleted by 3600 s at the base; engine code; changing the sheep check's predicate rule.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] (respec 1) A new unit test in `builds.test.ts` runs on every prebuilt build and asserts no `node-depleted` warning through 1800 s has idle villagers, and its name states that horizon ("through 1800 s"); it fails at the base on `ENG 1TC` (8 idle at the sheep run-out) and passes on all four builds after the change, with no `it.runIf` on it. Its mutation record has a row for the horizon claim: a break that leaves villagers idle at a run-out between 1200 s and 1800 s (for example, no `ENG 1TC` sheep reaction and a larger default sheep amount) makes the test fail, so a test stopped short of 1800 s would be caught.
- [ ] The sheep check (`builds.test.ts`) now runs, not skips, on `ENG 1TC`: its step rule selects the build, and the check passes there. The implementer records the per-build run/skip result for the sheep check.
- [ ] At default inputs `ENG 1TC` has no `farm-idle` warning at 1200 s, 1800 s or 3600 s and still meets its production floors and floating cap; the existing tests for these pass without their assertions changing.
- [ ] The gold reaction is still the first reaction step of `ENG 1TC`, and the build still round-trips through the paste format (existing `builds.test.ts` tests, unchanged).
- [ ] (respec 1) Every test the change shifts (the Scope rule above) is edited only in expected values, in how it locates the gold reaction, or in one of the forms Scope names (the sheep check's name, the triggers comparison run, the removed house-gate row); the implementer's report lists each with the reason; the full unit suite passes.
- [ ] (respec 1) The `ENG 1TC` start-time test in `simulate-triggers.test.ts` compares the shipped run with a run where only `sheep` is finite and asserts every step but the gold reaction starts at the same time, the gold reaction starts in the shipped run but not in the comparison run, and with every node infinite both reactions stay unstarted. It fails when a step other than the gold reaction starts at a different time in the two runs (for example, the first gold deposit running out early in the shipped run); the mutation record shows each claim of the test's name failing.
- [ ] (respec 1) The `ENG 1TC` short-of-the-cap test has no row at or past the cap instant, and the cap-instant row for `ENG 1TC` still passes with the cap reached later than the last whole second it runs to.
- [ ] (respec 1) acceptance-test runs `acceptance/aoe4-build-order-m3-flow.spec.ts`, `acceptance/aoe4-build-order-m4-flow.spec.ts` and `acceptance/smoke-preview.spec.ts` at the tip, and they pass.
- [ ] No doc paragraph named in Scope contradicts the build file, and `data/aoe4-build-order/README.md` states the new sheep reaction for `english-1tc` without a measured time.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-07

- Underspecified: the shifted-test rule allowed only expected values, but the wood destination changes all later timing in the finite run, so the triggers infinite-node comparison and the house-gate 1090 s row could not stay in their old form; the new test's horizon claim had no required name or mutation row.
- Changed: the triggers test compares against a sheep-only-finite run (all steps but the gold reaction); the house-gate row past the cap is deleted, not moved; the new test's name keeps "through 1800 s" with a mutation row; AC5 allows those forms; acceptance-test runs the m3-flow, m4-flow and smoke-preview specs.
- Stands: the data change, docs, repinned digests and values, the acceptance spec edits and the sheep-check split in the branch tip commit `60d3f24`.
