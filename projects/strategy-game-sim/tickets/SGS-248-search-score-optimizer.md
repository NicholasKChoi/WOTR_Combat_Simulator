# SGS-248: Score build-search candidates and run the seeded optimizer

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M16
- **Priority**: medium
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator: A3 (the same template, seed and budget always give the same candidates; the one randomness source is the seeded stream, the engine stays untouched), A1 (the score and constraints hold no game numbers; every number is a template directive or the engine's result), A2 not touched; adjacent by path (`lib/aoe4-build-order/**`).
- **Unverified assumptions**: none (the optimizer tests run the real `textToBuildOrder` and `simulateBuildOrder` against `loadGameData('english')`)
- **LOC estimate**: 350 (`search/score.ts` ~110: spend terms, float averages, age and stall rejection, the invalid breakdown; `search/optimize.ts` ~220: evaluation with cache, start, sweep, neighbour and pair rounds, restarts, budget and stop rules; `search/random.ts` ~15; business logic only). High because the plan's strong-model trigger (over 250 lines of business logic) applies.
- **Depends on**: SGS-247
- **On merge**: none
- **Source**: design/M16.md "Score (M16.2)", "Optimizer (M16.4)", "Behavior rules" rows `score` and `optimize`, criteria M16.2 and M16.4; plans/M16-20261215.md outline C

## Context

M16 searches a build's free parameters with a seeded optimizer that expands one template per point, simulates it and scores it. SGS-247 owns the template; this ticket owns what happens to a point afterwards: the score and constraints of one result, the PRNG, and the search loop with its budget, cache and stop rules. The runner and the examples read the names fixed here.

## Scope

New files only; no existing file changes. All three modules are browser-safe: no `node:*`, `fs`, `process`, React or `components/` import, no module-level mutable state (the search keeps nothing between calls).

- `lib/aoe4-build-order/search/random.ts` (new): `seededRandom(seed: number): () => number`, mulberry32 (design), returning floats in `[0, 1)`; the same seed gives the same sequence; two calls with the same seed give independent streams.
- `lib/aoe4-build-order/search/score.ts` (new), contract names from the design:
  - `scoreSearchResult(result: SimulationResult, template: SearchTemplate): ScoreBreakdown`, `ScoreBreakdown {score: number | null; rejection: CandidateRejection | null; spendTerms: {at: number; spent: number}[]; floatAverages: Record<ResourceKind, number>; floatPenalty: number; endFloat: Record<ResourceKind, number>; ages: {age: number; reachedAt: number | null}[]}` and `CandidateRejection = {kind: 'invalid'; reason: string} | {kind: 'age'; age: number; reachedAt: number | null; deadline: number} | {kind: 'stall'; step: number; waitingOn: StepWait; armedAt: number}`. `ResourceKind`, `SimulationResult`, `StepWait` are from `model.ts`; `SearchTemplate`, `ScoreSpec` (`category`, `times`, `floatWeight`, `floatFrom`, `floatTo`) and `SearchConstraints` (`ages`, `stallSeconds`) are SGS-247's, in seconds.
  - Spend terms: one per `template.score.times` entry, in the written order; `spent` is `result.spent[category]` at the last sample with `times[i] <= at` (spent is cumulative; a time off the 5 s grid such as 15:02 reads the 15:00 sample).
  - Float: each `floatAverages[r]` is the mean of `result.floating[r]` over samples with `floatFrom <= times[i] <= floatTo`, for all four resources always; `floatPenalty = floatWeight x sum of the four averages`; `endFloat[r]` is `floating[r]` at the last sample; `score = sum of spendTerms.spent - floatPenalty`.
  - Ages: one `ages` entry per `constraints.ages` entry, in its order (ascending age), `reachedAt` from the matching `result.ages` entry or `null`. An age constraint rejects when `reachedAt` is `null` or greater than its `by` (`deadline`).
  - Stall: a step with `status === 'waiting'` and `armedAt <= durationSeconds - stallSeconds` rejects (lowest step index first). Only `waiting` counts, so steps in any other status, including a skipped step the skip marker adds, are never stalls; this ticket does not depend on that marker. A `waiting` step whose `armedAt` is `null` (the type allows it) is not stalled.
  - Several rejections: the first in the order `invalid`, `age` (lowest age first), `stall`. A rejected breakdown has `score: null` and still carries every other term.
  - A second exported helper builds the `invalid` breakdown for a candidate with no result (expansion failure, text rejected by `textToBuildOrder`): `rejection` is `{kind: 'invalid', reason}`, `score` null, every spend term and float figure 0, `ages` as unreached. The optimizer uses it; name it `invalidBreakdown(template, reason)`.
- `lib/aoe4-build-order/search/optimize.ts` (new): `searchBuilds(template: SearchTemplate, data: GameData, options?: SearchOptions): SearchOutcome`, with
  - `SearchOptions {seed?: number; budget?: number; onCandidate?: (c: SearchCandidate) => void; shouldStop?: () => boolean}`; `seed` and `budget` override the template's.
  - `SearchCandidate {index: number; point: SearchPoint; phase: 'start' | 'sweep' | 'neighbour' | 'pair' | 'restart'; breakdown: ScoreBreakdown; improved: boolean}`; `index` is the candidate's position in `candidates`.
  - `SearchOutcome {best: SearchCandidate | null; bestText: string | null; evaluated: number; stoppedBy: 'budget' | 'exhausted' | 'stopped'; candidates: SearchCandidate[]}`. `bestText` is the expanded text of `best`.
  - **Evaluating a point**: `expandSearchTemplate` (SGS-247), then `textToBuildOrder` with `buildOrderCatalog(data)` built once per call, then `simulateBuildOrder(order, data, inputs)` with `inputs` from `resolveSimInputs({durationSeconds: template.durationSeconds}, data)` (the route's defaults; a not-ok result throws, it is a bug), then `scoreSearchResult`. An expansion `{ok: false}` or a `textToBuildOrder` failure (including more than 1000 steps) is an `invalid` candidate carrying the first reason. An exception from the engine or from `expandSearchTemplate` (invalid point) propagates; it is never caught as a rejection. The engine, `textToBuildOrder` and `simulateBuildOrder` are used unchanged.
  - **Cache**: keyed by the point's values in declaration order. A hit returns the stored candidate's breakdown, costs no budget, calls no `onCandidate`, and adds nothing to `candidates`.
  - **Order** (design rule `optimize ordering`): (1) evaluate the start point (`start` phase). (2) Sweep (`sweep`): for each hole in declaration order, try every value in list order with the other holes at the current point, moving the current point at each improvement as it is found. The sweep runs once, from the start point only. (3) Rounds, starting from the current point the sweep ends on (respec 1):
    - A round first walks the single moves (`neighbour`) of the current point: holes in declaration order, and for each hole the move one index down before the move one index up.
    - Only when every single move fails to improve does the round draw pairs (`pair`): up to `2 x holes` draws, each two distinct holes taken from the PRNG stream (the first uniformly from all holes, the second uniformly from the others), moved by one index each in the sign order (down, down), (down, up), (up, down), (up, up), signs given for the two holes in declaration order. A drawn pair that repeats an earlier draw of the round is tried again (its points are then cache hits). A search with one hole draws no pairs and consumes no PRNG values for them.
    - A move off either end of a hole's list is skipped without a candidate.
    - The round ends at the first move that strictly improves on the current point: that point becomes the current point and a new round starts from it (single moves first again), so no further move of the old point is tried.
    - A round in which no move improves is a local optimum. (4) Restart (`restart` phase): draw a point uniformly from the PRNG stream (one value per hole in declaration order, each an index uniform over that hole's list), redrawing per the restart-draw rule below. The restart point becomes the current point whatever its breakdown (rejected included), and the rounds continue from it.
    - A cache hit takes part in local acceptance like a fresh evaluation (its stored breakdown is compared with the current point); it is never `improved`, since an evaluated point cannot beat the global best it already took part in.
  - **Improvement**: a candidate is `improved` exactly when it becomes the global best at the moment it is scored; this is separate from local acceptance against the current point. Any accepted candidate beats a rejected one; two rejected candidates never improve on each other; the first accepted candidate of a local search becomes that search's current point; equal scores keep the earlier candidate. A rejected candidate is never `best`; with none accepted, `best` and `bestText` are `null`.
  - **Restart draws**: a restart point is drawn uniformly from the PRNG stream; when the draw is already evaluated it draws again, up to 50 draws. When all 50 are evaluated, or every point of the grid is already evaluated, the search ends with `stoppedBy: 'exhausted'`. The grid size (product of the hole list lengths) must be computed without overflow: stop multiplying once it passes the budget, since only "grid size <= budget" matters.
  - **Stop rules**: `evaluated` counts unique simulations, `invalid` included. The search stops with `'budget'` as soon as `evaluated` reaches the budget (checked before the next simulation, so `evaluated` never exceeds it), also when the grid is fully evaluated at the same moment; `'exhausted'` otherwise as above. `shouldStop` is checked before each simulation (not on a cache hit); when it returns true the search returns what it has with `'stopped'`. A budget of 0 returns `evaluated: 0`, `best: null`, `'budget'`. The budget check comes before the `shouldStop` check, so a search whose budget is reached ends `'budget'` without calling `shouldStop` again.
  - **Determinism**: one `seededRandom(seed)` stream drives every random choice (pairs, restart draws); the same template, seed and budget give an identical `candidates` list.
- Tests: `lib/aoe4-build-order/search/score.test.ts`, `optimize.test.ts`, and `random.test.ts` (new). Cases that differ only in input and expected value are rows of one `it.each` table (the repo's `jscpd` check also runs over test files). Score tests use hand-built `SimulationResult` fixtures with a few samples (`ENGLISH` from `test-helpers.ts` where a real run is needed) and one real run through `textToBuildOrder` and `simulateBuildOrder`; templates come from `parseSearchTemplate(text, ENGLISH)`, not hand-built objects, so SGS-247's end state defines the shape. Optimizer tests keep each template short (small grid, `#search duration 1:00`-scale runs) so the file stays fast. The test that expects `evaluated` to equal the budget uses a grid at least ten times its budget, so restart draws can never run out of unevaluated points before the budget (respec 1).

**Out of scope:** the template parser and expansion (SGS-247), the CLI runner, `cli-format`, the example templates and `examples.test.ts`, the skip marker (a test for a `skipped` step status would need that marker's type; this ticket's stall rule is by construction `waiting` only and the test uses an ordinary non-waiting step), `docs/aoe4-build-order-search.md`, `ARCHITECTURE.md`, the `lib/aoe4-build-order/README.md` module map (the runner ticket writes those), `package.json`.

Searches run: no existing test, doc, README or source comment names `search/`, `scoreSearchResult` or `searchBuilds`, so no existing assertion or doc becomes untrue; `builds.test.ts` and `schema.test.ts` use `resolveSimInputs` and `simulateBuildOrder` unchanged. No rule exception is introduced.

## Diagrams

The optimizer is a new state machine over search phases.

```mermaid
stateDiagram-v2
    [*] --> start: evaluate start point
    start --> sweep
    sweep --> rounds: every hole swept
    rounds --> rounds: strict improvement over current
    rounds --> restart: round with no improvement
    restart --> rounds: unevaluated point found
    restart --> exhausted: 50 cached draws or grid done
    start --> budget: evaluated == budget
    sweep --> budget
    rounds --> budget
    restart --> budget
    start --> stopped: shouldStop
    sweep --> stopped
    rounds --> stopped
    restart --> stopped
    budget --> [*]
    exhausted --> [*]
    stopped --> [*]
```

## Acceptance criteria

- [ ] `seededRandom`: the same seed gives the same first values; two different seeds give different sequences; every value is in `[0, 1)`; two streams from one seed do not affect each other; a test fails if the stream uses `Math.random`.
- [ ] Score terms: with a fixture whose `spent` and `floating` differ per sample, `scoreSearchResult` gives `spendTerms` in the template's written time order, `floatAverages` for all four resources over the inclusive window (a sample exactly at `floatFrom` and at `floatTo` is counted, one just outside is not), `floatPenalty = weight x sum of averages`, `endFloat` at the last sample, and `score = sum of spend - penalty`. A weight of 0 gives a penalty of 0 while the averages remain reported.
- [ ] A score time not on the sample grid (15:02) reads the last sample at or before it, not the next sample and not the nearest; a time exactly on a sample reads that sample.
- [ ] Age constraints: an age reached by its deadline is accepted; an age reached after it, and an age never reached (`reachedAt: null`), each reject with `kind 'age'` carrying the age, `reachedAt` and `deadline`; with two failing ages the lowest age is reported; `ages` has one entry per constraint.
- [ ] Stall: a step that is `waiting` with `armedAt` exactly at `duration - stallSeconds` rejects; one armed a second later does not; a non-`waiting` step never rejects whatever its `armedAt`; `stallSeconds` 0 rejects any waiting step; with two stalled steps the lower step index is reported with its `waitingOn` and `armedAt`.
- [ ] Rejection order: a result that fails both an age and a stall reports the age; a rejected result has `score: null` and every term present; `invalidBreakdown` has `kind 'invalid'` with the given reason, `score: null`, and zero terms.
- [ ] One real run: a template parsed from text and run through the real `textToBuildOrder` and `simulateBuildOrder` scores to the value recomputed from that result's own samples (a test fails if the score ignores the window or the spend times).
- [ ] Evaluation: a point whose expansion fails (for example a `#repeat` count above 200) and a point whose text `textToBuildOrder` rejects are each an `invalid` candidate with a non-empty reason, are counted in `evaluated`, are logged through `onCandidate`, and are never `best`; an exception thrown by the engine propagates out of `searchBuilds` (a test makes `simulateBuildOrder` or the data throw and expects the throw, not an `invalid` candidate).
- [ ] The start point is the first candidate (`phase 'start'`, `index` 0) and `index` equals each candidate's position in `candidates`; the sweep visits each hole in declaration order with the others at the current point, and a sweep improvement moves the current point before the next hole is swept (a test fails if the sweep keeps the start point for every hole).
- [ ] `improved` is true exactly for candidates that beat the global best when scored: a first accepted candidate after a rejected start is improved; a rejected candidate is never improved; an equal score is not improved; after a restart, a local improvement that does not beat the global best is not `improved`.
- [ ] Comparing a rejected current point: an accepted candidate becomes the current point over a rejected one, and a rejected neighbour of a rejected current point is not accepted (a test on a template whose start point is rejected, for example by a stall constraint, and whose neighbours are accepted).
- [ ] Neighbour and pair moves: in a template with at least two holes, candidates with `phase 'neighbour'` differ from the current point in one hole by one list index; `phase 'pair'` candidates differ in exactly two distinct holes by one index each; no candidate has a hole value off the ends of its list.
- [ ] (respec 1) Round control flow: after an accepted `neighbour` candidate, the next `neighbour` candidate listed (before any restart) differs from the accepted point, not from the old current point, in one hole by one index (a test fails if the round keeps walking the old point's remaining moves); within a round the single moves run in hole declaration order, down before up (a test fails if up is tried first); no `pair` candidate is drawn while an untried single move of the current point remains (a test fails if pairs are drawn before or interleaved with the single moves); a one-hole template produces no `pair` candidate.
- [ ] Cache: no two entries of `candidates` have the same point; a run that revisits points (small grid, large budget) reports each point once, and `evaluated` equals `candidates.length`; `onCandidate` is called once per candidate, in order, with the candidate that appears in `candidates`.
- [ ] (respec 1) Budget: on a grid at least ten times the budget (Scope's test rule), `evaluated` equals the budget; on every run it never exceeds it; `stoppedBy` is `'budget'`; `options.budget` overrides the template's, and `options.seed` overrides the template's seed; budget 0 returns no candidate, `best: null`, `bestText: null`. When the budget equals the grid size, `stoppedBy` is `'budget'`, not `'exhausted'`.
- [ ] Exhaustion: a grid smaller than the budget ends `'exhausted'` with every grid point evaluated once; a grid whose hole lists multiply past the safe integer range does not overflow or hang (the test uses a budget far below the grid size); a restart with only cached draws ends `'exhausted'` instead of looping (a test fails if the restart loop has no bound).
- [ ] Restarts: with a budget large enough to pass the first local optimum on a grid with more than one local region, at least one candidate has `phase 'restart'` and it is not a previously evaluated point.
- [ ] Cancel: `shouldStop` returning true before the first simulation gives `stoppedBy 'stopped'`, `evaluated` 0, `best` null; returning true after N simulations stops with exactly N candidates; a cache hit does not call it; two `searchBuilds` calls on the same template give identical outcomes (nothing is kept between calls).
- [ ] Determinism: the same template, seed and budget give a deeply equal `candidates` list on two calls; a different seed gives a different `candidates` list on a template where restarts or pairs run (a test fails if the PRNG is not seeded from `options.seed ?? template.seed`).
- [ ] `best` is the first-found highest-scoring accepted candidate, `bestText` equals `expandSearchTemplate(template, best.point).text`, and with every candidate rejected `best` and `bestText` are `null` while `candidates` lists them all.
- [ ] `npx tsc --noEmit` and `npm run lint:dup` pass; every new test is in `random.test.ts`, `score.test.ts` or `optimize.test.ts`; existing tests keep their expected values.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-15

- Underspecified: the neighbour/pair round's control flow (when a round ends, when pairs are drawn, move and sign order, how pairs and restart points use the PRNG), and a Budget criterion that a correct search could fail on a grid only slightly larger than the budget.
- Changed: Scope's Order rule now states the round loop, move order, pair draws, restart draws and cache-hit acceptance; budget-before-`shouldStop` precedence and the null `armedAt` stall case are stated; a new round control-flow criterion; the Budget criterion and the test rule use a grid at least ten times the budget.
- No branch work exists yet.
