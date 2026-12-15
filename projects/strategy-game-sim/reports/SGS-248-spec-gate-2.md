# SGS-248 spec-gate report 2

Ticket: `tickets/SGS-248-search-score-optimizer.md` (M16, high, depends on SGS-247, not integrated; judged against the SGS-247 ticket text and design/M16.md). Base `origin/main`.

Lint: `ticket-lint.py` gave 0 errors and 1 warning (`sibling-overlap` with SGS-246 on `model.ts`). Judged: no real overlap. SGS-248 only imports types from `model.ts` and edits no existing file, and SGS-246 only adds a `skipped` member to `StepTiming.status`. The ticket's stall rule (`status === 'waiting'`) compiles and behaves the same with or without that member. No Depends-on is needed.

## Checks that passed

- 1 Grounded scope: `ResourceKind`, `StepWait`, `SimulationResult`, `resolveSimInputs`, `buildOrderCatalog`, `textToBuildOrder`, `simulateBuildOrder` and `ENGLISH` (`test-helpers.ts`) all exist at `origin/main` with the used shapes. `resolveSimInputs` returns `{ok, inputs}`, so the "not-ok throws" rule is well defined. The `search/` files are new. `ScoreBreakdown` and `CandidateRejection` match design Contracts. The `SearchTemplate`, `ScoreSpec` and `SearchConstraints` names match SGS-247.
- 3, 8 Open questions: none, and no Decisions conflict.
- 4 Invariants: A1, A3 and A2 handled correctly. S3 (bounded time) is covered by the budget cap.
- 6 Size: 350 LOC is under the limit.
- 7 Diagram: present.
- 9 On merge: `none`.
- 10 Risk: `high` is right (over 250 lines of business logic).
- 11 Docs: new files only, and I found no existing doc, test or README that names `search/`. No test enumerates the lib files against the README module map.
- 12 Input validation: no new trust-boundary input.
- 14 No throwaway work: no overlap with other open tickets.
- 15 Unverified assumptions: `none` is correct, since the tests run the real engine.
- 16 Hotspots: each has a failing-test criterion. They are the budget never exceeded, cache hits free, `shouldStop` skipped on a cache hit, engine exceptions propagating, grid-size overflow, the bounded restart, the budget vs exhausted tie, improved vs local acceptance, the rejected-current comparison, the stall and age boundaries, and the window inclusivity.
- 17 Rule exceptions: none added.

## Notes (non-blocking)

- When `shouldStop` is true and the budget is reached at the same moment, the precedence of `'stopped'` and `'budget'` is unstated. The ticket checks the budget as soon as `evaluated` reaches it, so `'budget'` is the natural reading.
- `armedAt` is `number | null` in `StepTiming`. A `waiting` step always has it set, so the stall rule is safe, but the implementer should treat a null `armedAt` as not stalled.
- The restart criterion ("a grid with more than one local region") leaves the template to the implementer. That is acceptable, because the test can assert that a `restart` candidate exists.

## Spec gaps

- Optimizer "Order" step 3 and 4 - the round's control flow is not stated. Does a round end at the first accepted move and a new round start from the new current point, or does the round keep iterating its remaining moves with the new current point? It also does not say whether the random pairs are drawn only after every single move has failed or in the same round after accepted singles, nor the order of the single moves (down before up) and of the four sign combinations. When a round counts as "no improvement", and so when a restart fires, depends on this, and so do the contents and order of `candidates`. The PRNG is also drawn at different moments. Two implementers get different searches, which matters because SGS-250 requires best >= hand-best within a fixed budget. Proposed fix: state the loop. For example: a round walks the single moves in hole order, down then up. It stops at the first strict improvement, which becomes current and starts a new round. After all singles fail it draws up to `2 x holes` pairs, in the sign-combination order given, and stops at the first improvement. A round that accepts nothing is a local optimum. Add one criterion pinning that the candidate after an accepted neighbour differs from the new current point, not the old one, in one hole.
- Acceptance criterion "Budget" - "`evaluated` equals the budget when the grid is larger" does not always hold under the ticket's own restart rule. When the grid is only slightly larger than the budget, 50 uniform draws can all land on evaluated points and the search ends `'exhausted'` before the budget. A test on a just-larger grid would fail on a correct implementation. Proposed fix: reword the criterion to "when the grid is far larger than the budget (Scope fixes the test's grid size and seed)", keeping the "never exceeds it" and `stoppedBy 'budget'` parts, and keep the separate criterion that a budget equal to the grid size gives `'budget'`. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
