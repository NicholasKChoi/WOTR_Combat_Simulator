# Tech-lead gate: SGS-250 (batch SGS-250-SGS-250)

Decision: no blockers, no untested hotspots. Draft PR opened.

## PRs

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/256, base `main`, new, head ae435297cb34c21d3af7e7d9718915bab6d56a68 (branch sgs-250-example-search-templates)

### Merge risk
**low** - data files, a test and a README only; a revert undoes it, no public surface or `criticalPaths` symbol is touched, and the new test pins the templates.

### Review focus
No hotspots: new data files with no production consumer yet, and the test file pins each template's grids, start point, hand-best validity, tail length and guide checks.

## Reviewed

`origin/main...ae43529`: 4 files, +374/-0 (two `search/*.search.txt` templates, `lib/aoe4-build-order/search/examples.test.ts`, `data/aoe4-build-order/README.md`). No `lib/` production code changed. Invariants: A1 (templates hold tuning, not game data), A3 (seeded search) not violated. No schema, contract, concurrency or security surface. Stack is a single task on `main`; no stack check issue.

## Notes

- The templates hardcode tuning thresholds (`food >= 400`, `stone >= 300`, `farms*37`); these are build parameters copied from the hand search, not game data, so A1 holds. Non-blocking.

## Verdict
verdict: OPENED
pr: SGS-250 256 ae435297cb34c21d3af7e7d9718915bab6d56a68 new
