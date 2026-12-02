# Tech-lead gate: batch SGS-224

Decision: no blockers, no untested hotspots. Draft PR opened.

## PR
- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/231, base main, new, head 4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd

### Merge risk
**low** - client-only modules with no caller yet; the one shared change (My builds storage moved onto a common list helper) is pinned by its existing tests and a revert undoes it.

### Review focus
No hotspots: the new modules are unused by any page, and the My builds refactor keeps its existing test table, which covers ordering, de-duplication, the cap and the backup-once behavior.

## Reviewed
Range merge-base(origin/main)..4c6ce7c (2 commits), 12 files, +578/-95 total; non-test +236/-78. Checked invariants (none apply: no path under a covered glob except aoe4 paths A1-A3, untouched), irreversibility, security (edit secret only in the Authorization header and localStorage, as My builds already does; no logging), contract (loadJson result mapping unchanged for existing callers), concurrency (none), open questions (None).

## Notes
- The 412 message in build-set-client.ts:35 has no trailing period, unlike its siblings; pinned by a test, so left alone (non-blocking).

## Verdict
verdict: OPENED
pr: SGS-224 231 4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd new
