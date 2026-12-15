# Tech-lead gate: batch SGS-245-SGS-245

Decision: no blockers and no untested hotspots. I pushed the branch and opened a draft PR.

## Opened and updated PRs (bottom to top)

- SGS-245: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/252, base `main`, new, head `6248f0a68cf4cfe60110c55995bbd887877623e2`

## Merge risk
**medium** - it changes the snapshot data schema (an additive, optional field) and the simulate API's results for builds that produce at the Council Hall; both stay backward-compatible and a revert undoes them.

## Review focus
No hotspots: the change is one cost lookup threaded through three payment call sites, and unit tests pin each path against the snapshot rows: first payment, the waiting step's reserve, multi-count queue payments on an exact bank, data-driven values that are not 90%, and the entry's time and popcap. An API acceptance test also pins the prebuilt build's military spending.

## What I reviewed

- Commit range: `6431b06..6248f0a` (merge-base with `origin/main` to the branch tip), 4 commits: 48759d5, 4786608, 3a537ac, 6248f0a.
- 13 files, +222/-28. The business logic is +41/-17 across `lib/aoe4-build-order/engine-common.ts`, `simulate.ts`, `data-schema.ts` and `data.ts`. The rest is tests, docs, the lib README and one acceptance comment.
- Invariants A1, A2 and A3 hold:
  - No multiplier is in code; the cost is read from the snapshot rows.
  - The produce handler's check, reserve and hold use `costOf(entry, n, step.producer)`. `payUnit` and `payOrder` use `instance.baseId`. `targetInstances` selects instances by that same baseId, so the checked amount equals the paid amount.
  - The change adds no randomness.
- The remaining `costOf` callers pay for buildings, houses and technologies and pass no producer, so their costs are unchanged.
- The only venue in `english.json` is `council-hall` (6 rows).
- `snapshotFileSchema` is used only by `data.test.ts`, so the schema change has no runtime consumer.
- The criticalPaths symbols are not touched. `payUnit`, `produce` and `payOrder` are not listed, and `costOf` is not one of the listed engine-common symbols.
- No security, concurrency or irreversibility concerns. No open questions apply (PROJECT.md has none).

## Non-blocking notes

- The runtime loader does not validate `productionVariations`. A malformed row could only come from the committed snapshot, which `data.test.ts` validates. This matches how `costs` is already handled.
- The ticket has no `GitHub issue #` source, so the PR body has no `Fixes`/`Refs` line.
- The scratch checkout is removed after this report.

## Verdict
verdict: OPENED
pr: SGS-245 252 6248f0a68cf4cfe60110c55995bbd887877623e2 new
