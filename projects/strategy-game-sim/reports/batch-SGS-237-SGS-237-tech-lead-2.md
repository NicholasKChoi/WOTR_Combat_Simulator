# Tech-lead report: batch-SGS-237-SGS-237

Decision: no blockers, no untested hotspots. Draft PR opened.

## PRs

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/244 - base main, new, head be1a8c648ac2bfad49dbee9af3683f54da256444

## Merge risk
**low** - UI-only control swap in one component and its CSS; no public surface or `criticalPaths` symbol touched, a revert undoes it, and unit and acceptance tests pin the behavior.

## Review focus
No hotspots: the one subtle behavior (a cancelled discard leaves the controlled select on the active member) is pinned by acceptance/aoe4-build-sets.spec.ts (member switch test asserts the active position is still 1 after the dismissed confirm).

## Reviewed
Range origin/main merge-base...be1a8c6, 14 files, +206/-217. Invariants A1-A3 untouched (no game numbers, spending, randomness). No open questions. Stack check: standalone, diff holds only this task.

## Notes
None.

## Verdict
verdict: OPENED
pr: SGS-237 244 be1a8c648ac2bfad49dbee9af3683f54da256444 new
