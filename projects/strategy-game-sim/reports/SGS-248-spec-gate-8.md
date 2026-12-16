# SGS-248 spec gate 8

Base `origin/main` (fetched). SGS-247 is not integrated, so I read its names at the tip of `worktrees/sgs-247-search-template` (166d634). `ticket-lint.py` printed no errors or warnings.

The one gap from gate 6 is closed. `CandidateRejection`'s stall `waitingOn` is `StepWait | null`, which matches `StepTiming.waitingOn` in `model.ts` at base and design M16 Contracts line 170. Scope states that the rule reads only `status` and `armedAt`. The Stall criterion has a case for a `waiting` step with `waitingOn: null`. Design Modules lists `invalidBreakdown` and `drawRestartPoint`.

## Checks that passed

- 1 Grounded scope: `SimulationResult` (`times`, `spent`, `floating`, `ages`, `durationSeconds`), `SpendCategory`, `ResourceKind`, `StepWait`, `resolveSimInputs`, `buildOrderCatalog`, `textToBuildOrder`, `simulateBuildOrder` and `ENGLISH` in `test-helpers.ts` exist at base. The `search/` files are new. `SearchTemplate`, `ScoreSpec` (`category`, `times`, `floatWeight`, `floatFrom`, `floatTo`), `SearchConstraints` (`ages: {age, by}[]`, `stallSeconds`), `SearchPoint`, `SearchHole`, `parseSearchTemplate` and `expandSearchTemplate` match at the SGS-247 tip. The 1000-step bound exists in `schema.ts`.
- 2 Testable criteria: every criterion has an observable outcome. None is a search over code, a stale count or a quoted function name. The 50-draw cap and mulberry32 come from the design. No existing test depends on the new files.
- 3, 8 Open questions: none, and no conflict with the design.
- 4 Invariants: A1 and A3 are named, A2 is not touched.
- 5 Contracts: match design Contracts and SGS-247.
- 6, 7 Size and diagram: 360 LOC, state diagram present.
- 9 On merge: `none`.
- 10 Risk: `high` is right (over 250 lines of business logic).
- 11 Docs: new files only, so no doc goes stale.
- 12 Input validation: no new trust boundary.
- 13 Correct as written: the quoted names and types match the code. The Chore rule does not apply, since this is a Feature.
- 14 No throwaway work: no overlap with open tickets. SGS-246 touches `model.ts`, and this ticket does not depend on its skip marker.
- 15 Unverified assumptions: `none` is correct, because the tests run the real engine.
- 16 Untested hotspots: each has a criterion that can fail. These are the stall comparison against `result.durationSeconds`, null `armedAt` and null `waitingOn`, budget before `shouldStop`, PRNG seeding, the 50-draw cap, a rejected restart point, cache hits in acceptance, the `improved` rule, round control flow and engine exceptions propagating.
- 17 Rule exceptions: none added.

## Notes (non-blocking)

- `invalidBreakdown` and `drawRestartPoint` are now in the design Modules table. CONTEXT.md does not list them, and SGS-249 and SGS-250 do not use them.

## Verdict
verdict: READY
