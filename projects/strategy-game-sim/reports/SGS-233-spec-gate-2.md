# SGS-233 spec-gate report 2

Read at origin/main after `git fetch`. ticket-lint printed no errors or warnings.

## Checks

- Grounded scope: `line-chart.tsx` (`RING_Z_INDEX` 600, `DOT_Z_INDEX` 601, the two `ReferenceDot` branches with `zIndex={RING_Z_INDEX - position}` and `zIndex={DOT_Z_INDEX}`, the keys, the testids), `upgradeDotsInDrawOrder` in `result-series.ts`, `createSetFixture`, `setMemberBody`, `openBuildSetLink` in `acceptance/helpers.ts`, the `set-member` buttons with `data-position`, the exemplar `acceptance/aoe4-chart-views.spec.ts`, and the docs paragraph "Upgrade dots" all exist and match the quoted text. The new spec file is declared new.
- Testable criteria: the regression spec is a runnable test with counts and positions; the mutation criteria are runnable. Criterion 1 is about the implementer's report (prose), which a reviewer may confirm. A search of `components`, `acceptance`, `docs` and `lib` for `zIndex` and `z-index` finds no test or doc that depends on the layering mechanism, so the ticket's claim holds.
- Open questions: none. The cause is unconfirmed, but Scope item 1 makes confirming it the first step and defines the blocked exit, so the implementer does not guess.
- Invariants, contracts, dependencies, size (about 30 LOC), diagrams, On merge (`none`), risk (standard; no `criticalPaths` symbol touched), docs (nothing made untrue), input validation (none), no throwaway overlap (SGS-228 is handled by the explicit new-file split; SGS-227 does not touch `line-chart` dots), unverified assumptions (listed, covers the happy path), rule exceptions (none added): no gap.
- Item 16 does not apply (standard risk).

## Notes

- The ticket leaves open how the two members both research a longbowman upgrade: `setMemberBody` only varies duration and villager count. The implementer must build the steps (or use the Knight/Longbow template); the ticket allows either.
- "Against the run data" in the spec scope is loose; criterion 3 pins the method (centre within a pixel tolerance of the line path, as the existing dots spec reads it), which is enough.

## Verdict
verdict: READY
