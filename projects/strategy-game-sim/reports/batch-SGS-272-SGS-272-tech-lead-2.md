# Tech-lead gate: batch SGS-272-SGS-272

Decision: no blockers, no untested hotspots. Draft PR opened.

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/280, base main, new, head 9b5a09ee52ea05c7ea160fae3cdbad36c246139f

## Merge risk
**low** - a one-row data addition read by the existing `stoneCost` effect; a revert fully undoes it, no public surface or `criticalPaths` symbol changes, and tests pin the new price.

## Review focus
No hotspots: the change is one data row selecting `town-center` only, and the `engine-common.test.ts` town center test and table beside it fail if the stone discount reaches another building.

## Reviewed
`origin/main...sgs-272-fertile-crescent-stone-cost`: 6 files, +40/-17 (data row +15/-1; tests, docs, acceptance spec). Invariants A1-A3 hold: data-only, engine untouched, no randomness. No irreversibility, concurrency, or security surface. The Eco Wing 2TC reference check passed per the implementer (Feudal 241.07 s, 18 villagers).

## Notes
- Non-blocking: the new doc/README lines are long (cosmetic).

## Verdict
verdict: OPENED
pr: SGS-272 280 9b5a09ee52ea05c7ea160fae3cdbad36c246139f new
