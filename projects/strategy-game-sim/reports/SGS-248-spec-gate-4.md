# SGS-248 spec gate 4

Base `origin/main` (fetched). The Depends-on ticket SGS-247 has no branch yet, so I read its names from its ticket file. `ticket-lint.py` printed one warning, `sibling-overlap` with SGS-246 on `model.ts`. SGS-248 only imports types from `model.ts` and never edits it, so the two can run in parallel. The stall rule tests `status === 'waiting'`, which a `skipped` member added by SGS-246 does not change.

Both gate-2 gaps are closed. The round control flow is now stated, and the Budget criterion uses a grid at least ten times the budget.

## Checks that passed

- 1 Grounded scope: `ResourceKind`, `StepWait`, `SimulationResult`, `StepTiming`, `resolveSimInputs`, `buildOrderCatalog`, `textToBuildOrder`, `simulateBuildOrder` and `ENGLISH` exist at base with the shapes the ticket uses. `result.ages` is `{age, reachedAt}[]`, `spent` and `floating` are per-sample series, and `armedAt` is `number | null`. The three `search/` files are new, and no existing source, doc or test names them.
- 3, 8 Open questions: none, and no conflict with PROJECT.md Decisions or the design.
- 4 Invariants: A1, A3 and A2 are handled.
- 5 Contracts: `ScoreBreakdown`, `CandidateRejection`, `SearchOptions`, `SearchCandidate`, `SearchOutcome` and `seededRandom` match design Contracts. The SGS-247 names match its ticket. SGS-249 and SGS-250 read `searchBuilds`, `SearchOutcome` and `bestText` as defined here.
- 6, 7 Size and diagram: 350 LOC, diagram present.
- 9 On merge: `none`.
- 10 Risk: `high` is right.
- 11 Docs: new files only. The README module map and docs are the runner ticket's, and no test pins the lib file list.
- 12 Input validation: no new trust boundary.
- 14 No throwaway work: no overlap with an open ticket.
- 15 Unverified assumptions: `none` is correct, because the tests run the real engine.
- 17 Rule exceptions: none added.

## Notes (non-blocking)

- `invalidBreakdown` is a new export that is in neither design Contracts nor CONTEXT.md. SGS-249 and SGS-250 do not use it, so I left it.
- The pair-draw timing (all draws up front, or one drawn after each pair's four moves) changes the PRNG consumption once a pair improves. Tests only compare a run with itself, so the choice does not matter.

## Spec gaps

- Acceptance criteria, Stall, and Scope "Stall" - the Scope rule `armedAt <= durationSeconds - stallSeconds` does not say whether `durationSeconds` is `result.durationSeconds` or `template.durationSeconds`. The two can differ in a hand-built fixture, so the boundary criterion ("armed exactly at duration - stallSeconds rejects") would depend on the implementer's pick. Fix: Scope states which of the two it is, and the Stall criterion's fixture uses that value. [mechanical]
- Acceptance criteria - four cases Scope states have no criterion, so no test fails when they break; add one criterion each: (1) a `waiting` step with `armedAt: null` is not stalled, since a naive `null <= x` is true in JS; (2) a search whose budget is reached ends `'budget'` without calling `shouldStop` again, pinned with a `shouldStop` that returns true from the call after the last allowed simulation and a budget of exactly that many; (3) a rejected restart point still becomes the current point and an accepted neighbour then replaces it, extending the "Comparing a rejected current point" criterion to a restart start; (4) a cache hit takes part in local acceptance, so the search moves to an already-evaluated better neighbour, and that hit is never `improved` and never added to `candidates`. [mechanical]
- Acceptance criteria, Exhaustion - "a restart with only cached draws ends `'exhausted'` instead of looping (a test fails if the restart loop has no bound)" cannot fail as written. The grid-complete check already ends a small fully evaluated grid, and an unbounded redraw on an incomplete grid still finds an unevaluated point, so nothing pins the 50-draw cap and a cap changed to 10000 passes every listed test. Fix: the criterion requires a case where `'exhausted'` is reported with `evaluated` below the grid size, for example a scan over seeds on a grid of about 60 points with a budget well above it asserting that at least one seed ends that way; or move the draw loop into a small exported helper taking the random function and the evaluated set, and test the cap on that helper.

## Verdict
verdict: NEEDS_SPEC
gaps: 3 owner=0 mechanical=2
