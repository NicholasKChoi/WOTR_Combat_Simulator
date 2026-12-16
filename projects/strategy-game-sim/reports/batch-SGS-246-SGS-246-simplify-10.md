# Simplify, batch SGS-246 (member trim)

Ran /simplify with 4 cleanup agents (reuse, simplification, efficiency, altitude) on origin/main...HEAD.

Applied: `isDone` in step-annotations.ts now states `completed || skipped` directly.

Skipped (judged out of scope or behavior-risky in the critical-path simulate.ts loop): replacing SkipPass with a scheduled skip event, skipPassDue rescans/hasSkips flag, offerStep 'skipped' sentinel, widening simulateOk in acceptance helpers, acceptance spec table trimming, sheepReaction test helper, comment trims.

Checks: `npx tsc --noEmit && npm test` passed (3683 passed, 2 pre-existing skips).

simplify-proof: sgs-246-skip-after-step-marker commit 5117aabd7dc843881f1f2430f33b2bbc452431b4

New branch tip: 5117aabd7dc843881f1f2430f33b2bbc452431b4 (was 9fa62fb). Nothing pushed.
