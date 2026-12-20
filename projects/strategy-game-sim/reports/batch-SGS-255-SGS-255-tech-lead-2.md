# Tech-lead report: SGS-255

Decision: no blockers, no untested hotspots. Draft PR opened.

## PR
- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/261, base main, new, head 7a563e2f4e0699e3f89fcf24c26343d9611b5fb3

### Merge risk
**low** - new unmounted components plus two small additive library exports; a revert undoes it, no public surface or critical path changes, and unit tests pin the run states and the table model.

### Review focus
No hotspots: the panel is unmounted, and the one ordering-sensitive piece (ignoring messages from a replaced, stopped or disposed worker) is pinned by `search-run.test.ts` "createSearchRun stale messages".

## Reviewed
Range 759ac2f..7a563e2 (5 commits), 11 files, +1372/-2. Checked invariants (S1/S3/A1-A3 untouched: no simulate.ts or data change), irreversibility, security, worker concurrency (runId guard, terminate on end/dispose).

## Notes (non-blocking)
- Preview checks are only doable once SGS-256 mounts the panel.
- `search-panel.tsx` is large (450 lines); no action.

## Verdict
verdict: OPENED
pr: SGS-255 261 7a563e2f4e0699e3f89fcf24c26343d9611b5fb3 new
