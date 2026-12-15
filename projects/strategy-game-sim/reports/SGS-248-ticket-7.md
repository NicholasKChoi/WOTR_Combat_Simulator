# SGS-248 ticket 7 (re-spec 3)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md`

## Summary

SGS-248, "Score build-search candidates and run the seeded optimizer" (component aoe4-build-order, M16, risk high, about 360 business-logic LOC, depends on SGS-247). It adds three new modules: `search/random.ts`, `search/score.ts` and `search/optimize.ts`. The ticket covers criteria M16.2 and M16.4, plus the score and optimizer tests of M16.7. This re-spec folds in spec-gate 6's one gap and its two non-blocking notes:

- **Stall typing (the gap).** The stall variant of `CandidateRejection` now has `waitingOn: StepWait | null`. That matches `StepTiming.waitingOn` in `model.ts` at `origin/main`. Scope says the stall rule reads only `status` and `armedAt`. The rejection carries the step's `waitingOn` unchanged, `null` included, with no cast or fallback. A `waiting` step with a null `waitingOn` and a numeric `armedAt` that meets the rule rejects like any other step. The Stall criterion, now tagged `(respec 3)`, adds a case for exactly that step, and it fails if the step is not rejected or its `waitingOn` is replaced.
- **Exhaustion grid (note).** The Exhaustion criterion `(respec 3)` and the Scope test rule now require a grid of a few points for the "every grid point evaluated, `'exhausted'`" test. On a large grid a correct search can also end `'exhausted'` early, when 50 restart draws all hit evaluated points.
- **Contracts (note).** I edited the design doc `design/M16.md`:
  - Contracts "Score (M16.2)": the stall `waitingOn` is widened to `StepWait | null`, plus a bullet stating the carry-as-is rule.
  - The same section gets a bullet defining `invalidBreakdown(template, reason)`.
  - The Modules table lists `invalidBreakdown` (score.ts) and `drawRestartPoint` (optimize.ts, also a new export missing from the design).
  - CONTEXT.md has no line for these names, so it was not changed.

I appended `## Re-spec 3 - 2026-12-15`. No branch work exists.

## Diagrams

The existing state diagram of the optimizer phases is unchanged. This re-spec does not change the control flow.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main` gave no errors and one warning that stands: `sibling-overlap` with SGS-246 on `lib/aoe4-build-order/model.ts`. SGS-248 only imports types from `model.ts` and changes no existing file. SGS-246 adds the `'skipped'` status and `skippedAt` but leaves the `waitingOn` type alone (its Scope says `waitingOn` keeps its last value). The stall rule tests only `status === 'waiting'`. Spec-gate 6 reached the same conclusion, so the two can run in parallel.

The self-check of items 1-15 and 17 was skipped because the ticket is `high`; spec-gate runs it. Searches:
- **Contract names in other tickets.** No ticket other than SGS-248 names `CandidateRejection`'s `waitingOn`, `invalidBreakdown` or `drawRestartPoint`.
- **SGS-249.** Its log line prints "the rejection (kind and its details)". With this change, a stall rejection with a null `waitingOn` is a case its implementer formats. No SGS-249 criterion pins the `waitingOn` text, so nothing there becomes untrue.
- **Docs and tests.** No existing test or doc names the new modules.

## Open questions

none

## Overlap

None beyond the SGS-246 `model.ts` warning above.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md
risk: high
questions: 0
