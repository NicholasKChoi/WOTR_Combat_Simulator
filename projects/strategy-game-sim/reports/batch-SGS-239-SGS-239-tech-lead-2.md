# Tech-lead gate: batch SGS-239-SGS-239

Decision: no blockers, no untested hotspots. Draft PR opened.

## PR

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/246, base main, new, head 909c50554636029009cb8e28f0ec2c3b643d8b2a

### Merge risk
**low** - a dev-only refresh script, a test-only schema and a data guard; no `criticalPaths` symbol or simulation value changes, and a revert undoes it.

### Review focus
No hotspots: the guard and the write decision are covered by tests that assert the output file is byte-identical on a hit and on bad arguments, and holds the snapshot on a clean run.

## Reviewed

`origin/main...sgs-239-snapshot-cost-key-guard` (909c505): 8 files, about +63/-26 LoC excluding tests and docs. Files: refresh-snapshot.mjs, snapshot-source.mjs, data-schema.ts, data.test.ts, refresh-snapshot.test.ts, refresh-snapshot-cli.test.ts, the data README, docs/aoe4-build-order.md.

## Notes (non-blocking)

- `data-schema.ts` is imported only by `data.test.ts`, so the strict `costs` object cannot break the runtime loader.
- The ticket's Source names no GitHub issue, so the PR body has no Fixes or Refs line.
- The PR body carries no Claude Code attribution footer, because `pr.sh body` replaces the whole body.

## Verdict
verdict: OPENED
pr: SGS-239 246 909c50554636029009cb8e28f0ec2c3b643d8b2a new
