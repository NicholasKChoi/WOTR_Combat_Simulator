# Rebase (base-behind-conflict): sgs-272-fertile-crescent-stone-cost (PR 280)

Conflict: lib/aoe4-build-order/abbasid-data.test.ts, the hand-value count assertion. Main raised it to 44; the branch changed 31 to 32 by adding one stoneCost row. Mechanical class: same count line. Resolved to 45 (main's 44 plus the branch's one row). A node count of `value` objects in the rebased abbasid.json gave 45 and in main's gave 44.

| branch | new tip | own commits | PR base | footer |
|---|---|---|---|---|
| sgs-272-fertile-crescent-stone-cost | 16d1704 (full sha not captured) | 1 | main | n/a (no stack) |

Verified: origin/main is an ancestor of HEAD, and `origin/main..HEAD` is the single own commit. Pushed with --force-with-lease through push.sh. No tests or builds were run.

## Verdict
verdict: DONE
pushed: sgs-272-fertile-crescent-stone-cost 16d1704
