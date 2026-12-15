# SGS-248 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md

Summary: "Score build-search candidates and run the seeded optimizer", component aoe4-build-order, Feature, M16, depends on SGS-247 (uses its ScoreSpec, SearchConstraints, SearchTemplate, SearchPoint, expandSearchTemplate names; parseSearchTemplate in tests). About 350 business-logic lines across `search/score.ts`, `search/optimize.ts`, `search/random.ts`, new files only, with `score.test.ts`, `optimize.test.ts`, `random.test.ts`. Criteria cover the PRNG, score terms, off-grid spend time, age/stall rejection and order, invalid candidates, sweep/neighbour/pair/restart rules, `improved`, rejected-current comparison, cache, budget vs exhausted, cancel, determinism, and propagation of engine exceptions.

Risk: high (the plan said standard but noted the over-250-line strong-model trigger, which makes it high under the template).

Diagram: a state diagram of the optimizer phases and stop states.

Decisions and deviations:
- The plan's Q13 answer (grid-size draw bound, then first unevaluated point) conflicts with the binding design (50 draws, then `exhausted`). I followed the design. Budget wins when the budget and the grid size are reached together.
- Plan Q10, Q11, Q12 and Q14 are written in as the design and plan imply them: last sample at or before the time, `improved` means new global best, any accepted beats rejected, `resolveSimInputs({durationSeconds}, data)`.
- Added `invalidBreakdown(template, reason)` in score.ts, which the design does not name. The optimizer needs it because `scoreSearchResult` takes a result and an invalid candidate has none. It is named in Scope.
- `index` is the position in `candidates` (start is 0).
- No skip-marker dependency: the stall rule counts only `waiting`; the skipped case is out of scope (no test with a skipped fixture).

Overlap: none. Searches: no existing test, doc or comment names the search module, so none becomes untrue. `sibling-overlap` lint: none.

Open questions: none. Lint: `ticket-lint.py --graph --spec` exits 0 with no warnings after rewording one criterion. No scratch checkout used.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-248-search-score-optimizer.md
risk: high
questions: 0
