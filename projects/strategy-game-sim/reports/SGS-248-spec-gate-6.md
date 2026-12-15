# SGS-248 spec gate 6

Base `origin/main` (fetched). SGS-247 is not merged, so I read its names at the branch tip in `worktrees/sgs-247-search-template`: `parseSearchTemplate`, `expandSearchTemplate`, `SearchPoint`, `SearchHole`, `ScoreSpec` and `SearchConstraints` match what this ticket uses. `ticket-lint.py` printed one warning, `sibling-overlap` with SGS-246 on `model.ts`. SGS-248 only imports types from `model.ts`, and the stall rule tests only `status === 'waiting'`, so the two can run in parallel.

All three gate-4 gaps are closed. The stall rule reads `result.durationSeconds`. The four uncovered rules each have a criterion. The 50-draw cap sits in the exported `drawRestartPoint`, which a test can call directly.

## Checks that passed

- 1 Grounded scope: `SimulationResult` (`times`, `spent`, `floating`, `ages`, `durationSeconds`, `steps`), `StepTiming` (`status`, `armedAt`), `ResourceKind`, `StepWait`, `resolveSimInputs`, `buildOrderCatalog`, `textToBuildOrder` and `simulateBuildOrder` exist at base. The `search/` files are new.
- 2 Testable criteria: every criterion has an observable outcome. No search-over-code criterion, no stale counts, no quoted function names beyond the contract. The 50 and the mulberry32 choice come from the design.
- 3, 8 Open questions and decisions: none open, and no conflict with the design "Behavior rules" rows.
- 4 Invariants: A1, A3 and A2 are handled.
- 5 Contracts: `ScoreBreakdown`, `CandidateRejection`, `SearchOptions`, `SearchCandidate`, `SearchOutcome` and `seededRandom` match design Contracts. One deviation is in the gap below.
- 6, 7 Size and diagram: 360 LOC, diagram present.
- 9 On merge: `none`. 10 Risk: `high` is right.
- 11 Docs: new files only, no stale doc.
- 12 Input validation: no new trust boundary.
- 14 No throwaway work: no overlap.
- 15 Unverified assumptions: `none` is correct, because the tests run the real engine.
- 16 Untested hotspots: every hotspot has a test criterion that can fail. These are the stall comparison against `result.durationSeconds`, null `armedAt`, budget before `shouldStop`, PRNG seeding, the cap in `drawRestartPoint`, a rejected restart point, cache hits in acceptance, the `improved` rule and engine exceptions propagating.
- 17 Rule exceptions: none added.

## Notes (non-blocking)

- The Exhaustion criterion says a grid smaller than the budget ends `'exhausted'` with every grid point evaluated once. A correct search can end `'exhausted'` earlier, when 50 restart draws all hit evaluated points while one unevaluated point remains. That is likely on a grid of 20 or more points. The implementer should use a grid of a few points for that test.
- `invalidBreakdown` is a new export that is in neither design Contracts nor CONTEXT.md. SGS-249 and SGS-250 do not use it.

## Spec gaps

- Scope "Stall" and `CandidateRejection` - the stall rejection is typed `waitingOn: StepWait`, but `StepTiming.waitingOn` at base is `StepWait | null`. Scope handles a null `armedAt` but not a `waiting` step whose `waitingOn` is null, which a hand-built fixture can produce. The implementer must guess between a cast, a fallback value and not rejecting. Fix: Scope states the rule. For example, widen the field to `waitingOn: StepWait | null` and carry the step's value as is, and update the design Contracts or CONTEXT.md line to match. Add a Stall criterion row for a `waiting` step with `waitingOn: null` and a numeric stalled `armedAt`.

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=0
