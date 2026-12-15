# SGS-248 ticket 5 (re-spec 2)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md`

## Summary

SGS-248 "Score build-search candidates and run the seeded optimizer" (component aoe4-build-order, M16, risk high, about 360 business-logic LOC, depends on SGS-247). It adds three new modules: `search/random.ts`, `search/score.ts` and `search/optimize.ts`. This re-spec folds in all three gaps from `reports/SGS-248-spec-gate-4.md`. None of them was owner-tagged.

- **Gap 1 [mechanical], stall duration.** I read `lib/aoe4-build-order/model.ts` at `origin/main`, and `SimulationResult` has its own `durationSeconds`. Scope's stall rule now reads `result.durationSeconds`, never `template.durationSeconds`. The Stall criterion now uses a fixture where the result's duration differs from the template's, so a test fails if the template's duration is read.
- **Gap 2 [mechanical], four uncovered cases.**
  - Null `armedAt`: the Stall criterion now covers a `waiting` step with `armedAt: null`, which is not stalled even with `stallSeconds` 0.
  - Budget before `shouldStop`: the Cancel criterion now covers budget N with a `shouldStop` that turns true after N calls. The search must end `'budget'` with exactly N calls.
  - Rejected restart point: a new criterion says it still becomes the current point, and an accepted neighbour then replaces it.
  - Cache hits: a new criterion says a cached better move moves the current point. The hit adds no candidate, no `onCandidate` call and no `improved`.
- **Gap 3 (untagged), exhaustion cap no test could fail.** I took the gate's second option. The restart draw loop is now an exported helper, `drawRestartPoint(sizes, random, isEvaluated)`, and Scope states its contract: one `random()` per hole per draw, index `floor(value x size)`, and `null` after 50 evaluated draws having called `random` exactly `50 x sizes.length` times. `searchBuilds` draws every restart through it. The Exhaustion criterion drops the clause no test could fail and tests the cap on the helper directly: an all-evaluated case returns `null` after exactly that many calls, and a case where only the 50th draw is unevaluated returns that draw. Any other cap fails it.

I ran the pattern search for gap 1 over the ticket. The only other `durationSeconds` use is Evaluation's `resolveSimInputs({durationSeconds: template.durationSeconds}, data)`, which is already explicit.

The Scope searches for existing tests, docs and comments still stand (new files only). Nothing at `origin/main` names `search/`, `scoreSearchResult`, `searchBuilds` or `drawRestartPoint`.

**Diagrams:** the existing state diagram is unchanged. Its `restart --> exhausted` edge already covers the helper returning `null`.

**Open questions:** none.

**Overlap:** none with open tickets.
- `drawRestartPoint` is a new export that is neither in design Contracts nor used by other tickets, like `invalidBreakdown`, so I did not send it to the designer.
- `ticket-lint.py --graph` leaves one warning standing: `sibling-overlap` with SGS-246 on `lib/aoe4-build-order/model.ts`. SGS-248 only imports types from `model.ts` and edits no existing file, so the two can run in parallel (spec-gate 4 reached the same conclusion). The stall rule tests `status === 'waiting'`, which SGS-246's `skipped` status does not change.

Lint: `ticket-lint.py --spec` reports no errors. It reported one `path` error (a bare `optimize.ts` mention), which I fixed. The sibling-overlap warning above remains.

The self-check against spec-gate items does not apply: the ticket is `high`, so spec-gate runs it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md
risk: high
questions: 0
