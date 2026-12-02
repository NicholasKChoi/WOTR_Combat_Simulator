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
- `lib/aoe4-build-order/builds.test.ts`: add a test inside the `describe.each` over `listBuilds()`, not gated by any `it.runIf`, that every `node-depleted` warning through 1800 s has `idleVillagers` 0. The sheep check's own idle assertion then duplicates it: keep one copy (move it, do not copy it) and keep the sheep check's reaction-fires-at-the-run-out assertion.
- Existing tests that pin `ENG 1TC`'s run after the sheep run-out depend on this change. Rule: a test of the changed behavior gets the new expected value; the implementer lists every test it edits and why. Examples found by running the unit suite with the reaction added: the four `ENG 1TC` rows in `lib/aoe4-build-order/simulate-house-gate.test.ts` (timeline digests; the implementer records each old and new digest and shows the old digest returns when the new reaction is removed, so the delta is the reaction alone) and `keeps every ENG 1TC start time` in `lib/aoe4-build-order/simulate-triggers.test.ts` (step count, and which trailing steps stay unstarted when the nodes are infinite). In the acceptance specs, `acceptance/aoe4-simulate-api-triggers.spec.ts` asserts the last step starts at the gold run-out and pins a gold run-out time: it finds the gold reaction by what it moves instead of by position. Search the other acceptance specs that import `english-1tc.json` for values a later reaction or changed gathering shifts (examples: `aoe4-simulate-api-prebuilt-farms.spec.ts`, `aoe4-simulate-api-production-buildings.spec.ts`, `aoe4-simulate-api-spend-population.spec.ts`); the implementer runs each edited spec alone, and lists any other spec it could not run for acceptance-test.
- Docs made untrue: `data/aoe4-build-order/README.md`, `english-1tc` entry (it names only the gold reaction, "The gold reaction stays the first reaction step", and no sheep reaction, while the `english-knight-longbow` and `english-1tc-council-hall` entries do); `docs/aoe4-build-order-ui.md` prebuilt builds bar paragraph (it lists the bar every prebuilt build meets and has no idle-at-run-out statement, which is now met by all four builds). Measured times are not written in either.

**Out of scope:** the sheep run-out of `ENG Spear/Longbow into MAA/Crossbow`, whose sheep are not depleted by 3600 s at the base; engine code; changing the sheep check's predicate rule.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A new unit test in `builds.test.ts` runs on every prebuilt build and asserts no `node-depleted` warning through 1800 s has idle villagers; it fails at the base on `ENG 1TC` (8 idle at the sheep run-out) and passes on all four builds after the change, with no `it.runIf` on it.
- [ ] The sheep check (`builds.test.ts`) now runs, not skips, on `ENG 1TC`: its step rule selects the build, and the check passes there. The implementer records the per-build run/skip result for the sheep check.
- [ ] At default inputs `ENG 1TC` has no `farm-idle` warning at 1200 s, 1800 s or 3600 s and still meets its production floors and floating cap; the existing tests for these pass without their assertions changing.
- [ ] The gold reaction is still the first reaction step of `ENG 1TC`, and the build still round-trips through the paste format (existing `builds.test.ts` tests, unchanged).
- [ ] Every test the change shifts (the Scope rule above) is edited only in expected values or in how it locates the gold reaction, and the implementer's report lists each with the reason; the full unit suite passes.
- [ ] No doc paragraph named in Scope contradicts the build file, and `data/aoe4-build-order/README.md` states the new sheep reaction for `english-1tc` without a measured time.
- [ ] No INVARIANTS.md regressions

## Open questions

none
