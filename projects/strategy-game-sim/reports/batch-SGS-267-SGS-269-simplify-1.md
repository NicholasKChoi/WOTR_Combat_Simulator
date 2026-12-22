# Batch SGS-267..SGS-269 simplify, run 1

Members are independent (no stacking), so no rebase step ran and nothing was pushed.

Skipped trims:
- sgs-269-berries-no-boar: skip (as instructed)

/simplify ran as a single-pass inline review (the Agent tool was unavailable, so no 4-agent fan-out) over each trim member's source diff. It found nothing worth changing: both diffs already carry earlier trim commits, and the source changes are small, share their helpers, and have no dead code. No commit was made.

simplify-proof: sgs-267-cost-effects no-change /simplify reviewed the branch's source diff (effects.ts, engine-common.ts, data.ts and call sites) for reuse, simplification, efficiency and altitude and found nothing to change.
simplify-proof: sgs-268-wing-gating-grants no-change /simplify reviewed the branch's source diff (data.ts, research.ts, wait-detail.ts, simulate.ts) for reuse, simplification, efficiency and altitude and found nothing to change.
