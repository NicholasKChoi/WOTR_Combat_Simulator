# Tech-lead report: batch SGS-227-SGS-227

Decision: no blockers, no untested hotspots. Draft PR opened.

## PR

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/238 - base main, new, head b2c917b3d830bef968a566aa78f815d5263761ba

### Merge risk
**medium** - changes the page's public UI surface (the compare table replaces the pin flow and its help text) and drops a stored-pin feature, but stays backward-compatible and a revert undoes it.

### Review focus
- `components/apps/aoe4-build-order/compare.ts:63-68` - a wrong best rule (lower military, later time, a lone run, or a run that is not ok marked best) shows the wrong build as the winner - check the higher-is-better flag per row and the two-valued threshold - pinned by `compare.test.ts`: marks every tied position of three runs and not the worse one
- `components/apps/aoe4-build-order/set-open.ts:120-134` - after a member switch the new active column could show the previous member's result - check the shown result is used only when it was produced for that member's entry - pinned by `set-open.test.ts`: does not give the new active member the shown result of the member just left

## Reviewed

Range origin/main...b2c917b (6 commits), 27 files, +675/-1090 (including deleted pin spec, pin-storage and its test). Read the production diff of compare.ts, compare-panel.tsx, set-open.ts, the page, workbench.module.css; checked the tests that pin each focus entry.

## Notes (non-blocking)

- `workbench.module.css` adds `position: relative` to `.column`, beyond the commit message's table scope; it supports the layout fix for the taller results column and is covered by the passing suite.
- The old `aoe4-build-order.pinned-run` key is orphaned in users' storage by design (ticket scope).
- Stack footer lists only #238: SGS-230, SGS-232 and SGS-234 have no PR yet.

## Verdict

verdict: OPENED
pr: SGS-227 238 b2c917b3d830bef968a566aa78f815d5263761ba new
