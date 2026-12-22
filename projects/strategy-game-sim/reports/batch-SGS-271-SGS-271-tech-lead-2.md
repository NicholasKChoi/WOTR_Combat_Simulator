# Tech-lead gate: batch SGS-271-SGS-271

Decision: no blockers, no untested hotspots. Opened one draft PR.

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/278, base `main`, new, head e2fffd6cb8a8377fca90adcc7936c6211eedbb34

Merge risk: **low** - one data file, one import and list entry, docs and tests; no schema, API or critical-path symbol changes, and a revert removes the build cleanly.

Review focus: No hotspots: the change is a data file plus a registry entry, and the reference check, the no-stuck-step check and the age-up step check in `lib/aoe4-build-order/builds.test.ts` pin its behavior.

Reviewed: `origin/main...sgs-271-eco-wing-2tc`, 5 commits, 7 files, +342/-31 (build JSON +129, builds.ts +2, rest tests and docs). SGS-266 to SGS-270 are integrated on main. Invariants A1 to A3 are not touched: no engine or data rule changes. The mill step is the owner-approved addition from the ticket, so no open question is answered unilaterally (PROJECT.md Open questions: none). The stack is a single task, so the stack check passes. The PR body was set with the stack footer and no issue line (the ticket names no GitHub issue).

Non-blocking notes:
- The wing spec's zero `Age up` count is asserted right after `showView` with no row wait (carried from review).
- The README entry runs long.

## Verdict

verdict: OPENED
pr: SGS-271 278 e2fffd6cb8a8377fca90adcc7936c6211eedbb34 new
