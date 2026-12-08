# SGS-235: Remove the unused formatBuildOrderText import from set-open.test.ts

- **Type**: Chore
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: low
- **Risk**: low
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3; the path matches, but a test-only import removal touches none of them)
- **Unverified assumptions**: none
- **LOC estimate**: 1 (delete one import line in a test file; no business logic)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md item, found by the SGS-226 review-12

## Context

`components/apps/aoe4-build-order/set-open.test.ts` imports `formatBuildOrderText` from `lib/aoe4-build-order/parse-text` and never uses it (the name appears only on the import line at the base). Dead imports mislead readers about what the test exercises.

## Scope

Delete the unused `formatBuildOrderText` import from `components/apps/aoe4-build-order/set-open.test.ts`. No behavior changes and no test assertion is edited, added, or removed. Searched the tests, docs, and comments for other mentions of the name in this file: none besides the import. Other unused imports in other files are out of scope.

**Out of scope:** any other file, `parse-text.ts` itself, and enabling an unused-import lint rule.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `set-open.test.ts` no longer imports `formatBuildOrderText`; the typecheck and the unit suite pass with every pre-existing test keeping its assertions.
- [ ] No INVARIANTS.md regressions

## Open questions

none
