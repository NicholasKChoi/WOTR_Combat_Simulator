# Tech-lead report: SGS-242 (batch SGS-242-SGS-242)

Decision: no blockers, no untested hotspots. Draft PR opened.

PR: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/250, base main, new, head 2037df53c9c82e297ff1800066629e2c7d85d16f.

## Merge risk
**low** - UI-only change in the AoE4 page and components: no API, schema, config or `criticalPaths` symbol is touched, a revert undoes it, and unit and Playwright tests pin the notice and patch line.

## Review focus
- `pages/apps/aoe4-build-order.tsx:508` - a set save stamps the page patch on the open set; a stamp outside the success branch would hide a genuinely older set - check the stamp is only on the success branch - pinned by `acceptance/aoe4-data-patch.spec.ts`: a set save on a stale revision shows the notice the re-read set gives (lines 315-334)

## Reviewed
Commit 2037df5 over origin/main (merge-base 2f8e8cb), 13 files, +703/-25 (about +171/-12 hand-written source and docs; the rest is unit tests, the Playwright spec and a shared helper move). Invariants A1-A3 untouched: no simulation input or result changes. Stack check: single task on main, linear. SGS-241 is integrated.

## Notes
- The notice is `role="status"` with no controls, as specified.
- The `setStoredPatch` helper moved from `acceptance/aoe4-record-data-patch.spec.ts` to `acceptance/helpers.ts`, behavior unchanged.
- No GitHub issue is named by the ticket, so the PR carries no Fixes or Refs line.

## Verdict
verdict: OPENED
pr: SGS-242 250 2037df53c9c82e297ff1800066629e2c7d85d16f new
