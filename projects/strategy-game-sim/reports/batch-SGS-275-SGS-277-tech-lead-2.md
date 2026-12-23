# Tech-lead report: batch SGS-275 to SGS-277

Decision: no blockers, no untested hotspots. Three independent draft PRs opened against main (the branches are not stacked; each diff against main holds only its own task).

## PRs (all new, base main)

- #283 https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/283 - sgs-275-hole-uses-combinations - head 40ea45bc02c16aa61ddae85420c03be85dc362d4
  - Merge risk: **low** - UI-only change in the Search panel plus two read-only exports in `template.ts`; no public surface, no `criticalPaths` symbol, a revert undoes it.
  - Review focus: `lib/aoe4-build-order/search/template.ts:437-478` - `holeUses` re-reads each body line apart from the others, so a use count could drift from what `parseSearchTemplate` counts - pinned by `template.test.ts` holeUses parser agreement (line 587).
- #284 https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/284 - sgs-276-hole-best-scores - head 887ba3fbcf88d61d83d59569dd5226e81e5e481b
  - Merge risk: **low** - adds a `holeScores` field to the search progress message and a read-only aggregation; the Search panel is the only reader.
  - Review focus: No hotspots: `holeScores` is a small pure fold, and `hole-scores.test.ts` asserts highest score per value, rejected candidates ignored, and order kept. Preview check: the real worker clones `holeScores`.
- #285 https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/285 - sgs-277-search-template-storage - head 0bad9f9cab0193428a0ffb6f8b2334bc894c16b4
  - Merge risk: **low** - client-only persistence under a new storage key; a revert leaves an unread key.
  - Review focus: `components/apps/aoe4-build-order/search-panel.tsx:430-454` - restore overwriting editor text with a stale template, or a write timer surviving unmount - pinned by `search-panel.test.ts` "restores the stored template over the editor text and the page duration" (line 254). Preview check: edit, wait, reload.

## Reviewed
Three branches against origin/main: SGS-275 +490/-21 (8 files), SGS-276 +287/-27 (16 files), SGS-277 +324/-5 (6 files). Suite report PASS.

## Notes (non-blocking)
- All three edit `search-panel.tsx`, `search-panel.module.css` (275, 276) and `acceptance/aoe4-page-search.spec.ts`, so the later merges will conflict textually; the rebase agent resolves it.
- Hydration: `SearchPanel` mounts only after `searchOpened` on the client, so the localStorage read in `useState` adds no SSR mismatch.
- `readSearchTemplate` relies on a throwing parse for a missing entry and a missing storage; the comment says so.
- `holeScores` is recomputed over all candidates on each progress post; the post throttle bounds it.

## Verdict

verdict: OPENED
pr: SGS-275 283 40ea45bc02c16aa61ddae85420c03be85dc362d4 new
pr: SGS-276 284 887ba3fbcf88d61d83d59569dd5226e81e5e481b new
pr: SGS-277 285 0bad9f9cab0193428a0ffb6f8b2334bc894c16b4 new
