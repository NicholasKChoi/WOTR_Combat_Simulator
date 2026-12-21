# Tech-lead report: batch SGS-258-SGS-258

Decision: no blockers, no untested hotspots. Opened the draft PR.

## PR
- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/264, base main, new, head b5335a5a8ced9b653585abfbb8809b17fcd5a25c (SGS-258)

### Merge risk
**medium** - changes the refresh and freshness script CLIs and the overlay schema (public surfaces) and widens `CivId`, but it is backward-compatible for English and a revert undoes it; no `criticalPaths` symbol changes.

### Review focus
- `data/aoe4-build-order/refresh-snapshot.mjs:49-58` - a check moved after a write would leave one civ's file new and the other's old - pinned by `refresh-snapshot.test.ts`: refuses an unknown cost key ... and writes no file
- `data/aoe4-build-order/check-freshness.mjs:46-76` - wrong civ filter or stale masking unreachable gives a false green or wrong exit - pinned by `check-freshness.test.ts`: exits with the unreachable code even when a civ is also stale
- `lib/aoe4-build-order/data.ts:147-156` - an age override applied to one index only or in place makes the indexes disagree - pinned by `abbasid-data.test.ts`: reports age 1 for the House of Wisdom in both indexes ...

## Reviewed
Range e418e0a..b5335a5 (3 commits), 22 files, +13966/-160 (13331 of it generated abbasid.json; about 190/110 hand-written logic, excluding tests and docs). INVARIANTS A1-A3 checked: no number enters code; English snapshot changes only in fetchedAt.

## Notes (non-blocking)
- `select` made optional in `data-schema.ts`, `data.ts` and `effects.ts` (selects()) because some upstream Abbasid effects omit it; this is not in the ticket Scope but is backward-compatible for English and has a test (`effects.test.ts` modifiedValue). An effect with no select selects nothing.
- Stack check: single task, no base-only branch.

## Verdict
verdict: OPENED
pr: SGS-258 264 b5335a5a8ced9b653585abfbb8809b17fcd5a25c new
