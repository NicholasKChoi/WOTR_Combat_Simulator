# Tech-lead report: SGS-232

Decision: no blockers, no untested hotspots. Draft PR opened.

PR: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/242 (base main), new, head 4e7bfd2eaba8f972562515102d76f537f4b7b473.

## Merge risk
**low** - a data-only change to one prebuilt build file, no engine or `criticalPaths` symbol touched, no public surface changed, and a revert fully undoes it.

## Review focus
- `data/aoe4-build-order/builds/english-1tc.json:364-375` - a wrong destination leaves villagers idle or starves farms at the sheep run-out, and the later finite run shifts - check the reaction fires at the sheep `depletedAt` and no `farm-idle` warning appears - pinned by `builds.test.ts` sheep check (lines 147-155, asserts reaction startedAt equals sheep depletedAt) and the no-idle-through-1800 s test (lines 157-162).

## Reviewed
Range origin/main merge-base..4e7bfd2 (2 commits), 9 files, +48/-30: english-1tc.json, README and UI doc, builds.test.ts, simulate-triggers.test.ts, simulate-house-gate.test.ts, three acceptance specs. Invariants A1-A3 checked: no number in code, no engine change, no randomness.

## Notes (non-blocking)
- The Spear/Longbow sheep run-out test is among the six owner-accepted skips (data predicate); this change does not touch that build, and the new no-idle test has no runIf, so it still checks every build.
- `simulate-triggers.test.ts` hardcodes `sheep: 3000` for the sheep-only run; a change to the default sheep amount would need a matching edit.

## Verdict
verdict: OPENED
pr: SGS-232 242 4e7bfd2eaba8f972562515102d76f537f4b7b473 new
