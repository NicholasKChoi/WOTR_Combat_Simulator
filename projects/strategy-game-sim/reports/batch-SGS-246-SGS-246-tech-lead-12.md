# Tech-lead gate: batch SGS-246-SGS-246

## Decision

No blockers and no untested hotspots. I pushed the branch and opened the draft PR.

## Opened PRs (bottom to top)

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/253, base `main`, new, head 5117aabd7dc843881f1f2430f33b2bbc452431b4

### Merge risk
**high** - a revert does not undo saved builds that use the new field (the old schema silently strips `skipAfterSeconds` from records already in Blob storage), and it changes critical event-loop symbols (`simulateBuildOrder`, `runInstant`, `offerSteps`, `nextWake`)

### Review focus
- [`lib/aoe4-build-order/simulate.ts:1128-1138`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/253/files#diff-310305ffeb6ab9fa1ee43274c0609a8023b9c6106a9fbd1c97b9847949ad34f6R1128-R1138) - if the skip pass runs before the instant's last run, or reaction skips run before a cursor skip's zero-second walk, a step that should start at exactly `armedAt + N` is skipped instead. If the `continue` condition is wrong, the reaction skip is lost or the loop stalls at one time - check that every path either moves time forward or leaves nothing due to skip - pinned by [`lib/aoe4-build-order/simulate-skip.test.ts`: decides a reaction skip after a cursor skip in the same instant, whose next step walks zero seconds to free the reaction; skips a reaction due in the same instant as a cursor skip at that instant](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/253/files#diff-199632085bca173dbd596c0210f02586e550c7d2a63597da302780592d9e0d72R39-R60)
- [`lib/aoe4-build-order/simulate.ts:614-635`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/253/files#diff-310305ffeb6ab9fa1ee43274c0609a8023b9c6106a9fbd1c97b9847949ad34f6R614-R635) - if a skipped step left its reserve or hold set, a producer order would stay held back after the skip and every later timing would shift - check that a `'skipped'` outcome sets no reserve or hold and the loop offers the next step - pinned by [`lib/aoe4-build-order/simulate-skip.test.ts`: is released at the skip instant, so a held producer order pays then and nothing goes negative](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/253/files#diff-199632085bca173dbd596c0210f02586e550c7d2a63597da302780592d9e0d72R126-R150)
- [`lib/aoe4-build-order/simulate.ts:869-876`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/253/files#diff-310305ffeb6ab9fa1ee43274c0609a8023b9c6106a9fbd1c97b9847949ad34f6R869-R876) - if the wake left out `armedAt + N`, the skip would land at the next unrelated event or sample, and the step's wait and the next step's start time would be wrong - check that the wake and the skip test use the same `skipDueAt` sum - pinned by [`lib/aoe4-build-order/simulate-skip.test.ts`: skips a move off a node with too few villagers at exactly armedAt + N and starts the next step in that instant](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/253/files#diff-199632085bca173dbd596c0210f02586e550c7d2a63597da302780592d9e0d72R16-R20)

## What I reviewed

- Commit range `27aa0bb510d0d25d4ecf69c557562f37369cdd50...5117aabd7dc843881f1f2430f33b2bbc452431b4` (8 commits), 32 files, +896/-114. Hand-written business logic is +151/-51 (simulate.ts, schema.ts, model.ts, parse-text.ts, depletion.ts, step-annotations.ts, step-annotation.tsx, step-table-model.ts, page-help.tsx).
- Read against INVARIANTS.md A1, A2, A3, S3 and S1, the M16 Safety and contracts section, and PROJECT.md Open questions (none).
- A1: `skipAfterSeconds` is a request input bounded in `SIM_INPUT_BOUNDS`. It is not a game number.
- A2: a skipped step returns `'skipped'` from `offerStep` before any spend. `offerSteps` sets no reserve or hold for it, and `offerReactions` pushes no need for it.
- A3: no clock and no randomness. The skip instant is `armedAt + N`, and the wake and the skip test share `skipDueAt`.
- S3: the field is bounded 1..3600, and `textChars` rose from 100000 to 120000. The implementer measured the worst-case saved record at 205,927 bytes against the unchanged 262,144 cap, and the request body at 205,868 bytes against the 512 kB route limits.
- Loop termination: only the cursor can be a waiting non-reaction step, and any newly armed step's skip is at least 1 s ahead. So the `skips === 'cursor' && skipPassDue === 'reactions'` re-run happens at most once per instant before time moves on.
- Backward compatibility: without the field, `skipPassDue` is always `'none'`, so the loop matches the base. The preset test in `simulate-skip.test.ts` checks this deep-equal, including with a timer past the run end.
- Contract: `StepTiming.skippedAt` (required, nullable), the `skipped` status and the `step-skipped` warning are additive. The only consumer is the app's own UI, which is updated in this diff. OpenAPI moves to 2.11.0.
- Stack check: a single task on `main`, with `origin/main` an ancestor of the tip. No PR existed before.

## Non-blocking notes

- The `SkipPass` comment says "A reaction skip lets no other step start". That is loose: a skipped reaction's reserve stops counting against the cursor step. Behavior is still correct, because `offerReactions` runs before the cursor offer in the same `offerSteps`, so the cursor sees the freed resources in that pass.
- A skip pass runs `runInstant` a second time at the same time, including `runHousePass` and `startProduction`. The loop already re-runs at one time for due events, so this is an existing pattern, not a new risk.
- Nothing names a GitHub issue in the ticket's `Source`, so the PR has no Fixes or Refs line. Every ticket has `Unverified assumptions: none`, so the PR has no Preview checks section.
- The dependent SGS-247 has no PR yet, so the stack footer lists only #253.

## Verdict

verdict: OPENED
pr: SGS-246 253 5117aabd7dc843881f1f2430f33b2bbc452431b4 new
