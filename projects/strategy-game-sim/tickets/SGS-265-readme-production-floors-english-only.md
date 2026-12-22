# SGS-265: Say the production floor checks cover the English prebuilt builds in the aoe4-build-order README

- **Type**: Docs
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (paths match; a doc-only change touches none of them)
- **Unverified assumptions**: none
- **LOC estimate**: 1 (one sentence in `lib/aoe4-build-order/README.md`; no code)
- **Depends on**: SGS-262
- **On merge**: none
- **Source**: BACKLOG follow-up of SGS-262, reported by its review

## Context

`lib/aoe4-build-order/README.md`, section "Test support", says `production-floors.ts` holds "the production floor checks for the prebuilt orders". Once SGS-262 merges, the shipped builds include an Abbasid Dark Age build that has no `PRODUCTION_FLOORS` row and is not held to the 1200 s bars, so the sentence no longer matches the code. The sentence stays true until then, so this ticket waits for SGS-262.

## Scope

- `lib/aoe4-build-order/README.md`, "Test support" paragraph on `test-helpers.ts`, `route-test-support.ts`, `blob-fake-test-helpers.ts`, `cap-test-helpers.ts` and `production-floors.ts`: the claim to fix is "the production floor checks for the prebuilt orders". It describes `PRODUCTION_FLOORS` and its checks in `lib/aoe4-build-order/production-floors.ts`, which at main after SGS-262 hold a floor row for each English prebuilt build only (its doc comments already say "English prebuilt build"). The README must say the checks cover the English builds, not every prebuilt build.
- Other mentions found by search in that README: the `builds.ts` line ("the prebuilt build orders from `data/aoe4-build-order/builds/`") stays true; no edit.
- `docs/aoe4-build-order-ui.md` and `data/aoe4-build-order/README.md` state the same bar and are fixed by SGS-262; no edit here.

**Out of scope:** any code, test or data change; the other docs above; adding a floor row for the Abbasid build.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `lib/aoe4-build-order/README.md` no longer says the production floor checks are for the prebuilt orders in general; it says they cover the English builds. Review reads it against `production-floors.ts` (`PRODUCTION_FLOORS` rows are English builds only).
- [ ] No other line of that README changes, and no code, test or data file changes.
- [ ] No INVARIANTS.md regressions

## Open questions

none
