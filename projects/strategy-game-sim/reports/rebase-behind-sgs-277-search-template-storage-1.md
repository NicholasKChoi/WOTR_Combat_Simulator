# Rebase report: sgs-277-search-template-storage (base-behind-conflict)

| branch | new tip | own commits | PR base | footer updated |
|---|---|---|---|---|
| sgs-277-search-template-storage | 8aed6a7 (was 0bad9f9) | 2 | main | n/a (single PR, no stack) |

Replayed onto origin/main (d758cfe) from old parent tip d758cfe. origin/main is an ancestor of the new tip.

Conflicts resolved, all mechanical (both sides added content), minimally:
- acceptance/aoe4-page-search.spec.ts: kept the new `hole uses` block from main and the `the saved template` block from the branch, each in its own describe.
- components/apps/aoe4-build-order/search-panel.test.ts: import now lists both `combinationSummary` and `initialTemplate`.
- docs/aoe4-build-order-ui.md: took main's rewritten paragraph and applied the branch's reload sentence to its last line.

No build or tests were run; CI validates.

## Verdict
verdict: DONE
pushed: sgs-277-search-template-storage 8aed6a7
