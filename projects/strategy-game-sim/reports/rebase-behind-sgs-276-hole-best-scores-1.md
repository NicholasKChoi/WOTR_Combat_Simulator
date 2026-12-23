# Rebase report: sgs-276-hole-best-scores (base-behind-conflict)

| branch | new tip | own commits | PR base | footer updated |
|--------|---------|-------------|---------|----------------|
| sgs-276-hole-best-scores | 042f9555a488e1d34c5ef226fa6e73a33e80e970 | 2 | main (#284) | skipped (no stack) |

Rebased onto origin/main with old parent tip d758cfe (the merge-base). PR was open, DIRTY, based on main, no merge commits.

Conflicts, all mechanical (adjacent edits from both sides kept):
- components/apps/aoe4-build-order/search-panel.tsx: imports (Fragment plus ReactNode), the Combinations component alongside the new HoleValueScores, HoleRows takes both `run` and the focus/uses props, each hole row wrapped in a Fragment with the focus handlers, uses count, and the score list.
- components/apps/aoe4-build-order/search-run.test.ts: RUN_TEMPLATE kept, `holeScores: []` added to the progress fixtures.
- docs/aoe4-build-order-ui.md: kept main's uses and combinations paragraphs, then this branch's Run paragraph.

Verified origin/main is an ancestor of HEAD and both commits replayed in order. Pushed with force-with-lease through push.sh. No builds run; CI validates.

## Verdict
verdict: DONE
pushed: sgs-276-hole-best-scores 042f9555a488e1d34c5ef226fa6e73a33e80e970
