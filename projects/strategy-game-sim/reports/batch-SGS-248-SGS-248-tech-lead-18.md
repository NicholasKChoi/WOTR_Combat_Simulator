# Tech-lead gate: batch SGS-248

Decision: no blockers and no untested hotspots. I pushed the branch and opened the draft PR.

## Opened PRs (bottom to top)

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/255: base `main`, new, head `dfdf337a3b8798fcc4338693f54864bbc6aa2c26`

## Merge risk
**low** - new files only, nothing in the app imports them yet, no public surface or engine symbol changes, a revert fully undoes it, and unit tests pin the score, ordering, cache, budget and stop rules

## Review focus
No hotspots: the change is new library code with no caller yet, and each rule (score terms, rejection order, move order, cache acceptance, budget before `shouldStop`, the 50-draw restart cap, determinism) has a test that fails when the rule breaks.

## What I reviewed

- Commit range: `441a273..dfdf337` (2 commits: 10f52f9 feat, dfdf337 fix for the empty float window).
- Files (all new): `lib/aoe4-build-order/search/{optimize,score,random}.ts` (+294 business logic), plus `optimize.test.ts`, `score.test.ts` and `random.test.ts` (+626 test lines). Total +920/-0.
- Stack check: the diff against `main` holds only this task's files. SGS-247 is integrated. The dependents SGS-249 and SGS-250 have no PR yet, so the stack footer lists only #255.
- Invariants:
  - A3: the only randomness is `seededRandom`, with no `Math.random` or clock reads, and the search keeps no state between calls.
  - A1: the only constants are search constants (50 restart draws, the move signs), not game numbers.
  - A2: not touched.
  - S3: every simulation is capped by the budget, which the parser limits to 1..20000. Every cache-only loop is bounded: a round only moves on a strict improvement among points already evaluated, and a restart always costs a simulation or ends the search.
  - No criticalPaths symbol changes. The engine, `textToBuildOrder` and `resolveSimInputs` are used unchanged.
- PR body: no `GitHub issue #<n>` in the ticket Source, so the body has no Fixes/Refs line. The ticket has `Unverified assumptions: none`, so there is no Preview checks section.

## Non-blocking notes

- `scoreSearchResult` reads `spent[findLastIndex(...)]` and `floating[r][times.length - 1]`. A score time before the first sample, or an empty `result.times`, would give `undefined`. I found no producer: the parser's `seconds()` returns times of 0 or more, and `sampleTimes` in `simulate.ts` always starts at 0 and includes the duration.
- The cache is keyed by value indices, so duplicate hole values would simulate the same point twice. I found no producer: `listValues` rejects duplicates, and ranges are strictly increasing.

## Verdict
verdict: OPENED
pr: SGS-248 255 dfdf337a3b8798fcc4338693f54864bbc6aa2c26 new
