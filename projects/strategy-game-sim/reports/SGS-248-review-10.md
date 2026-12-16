# SGS-248 review 10

- Branch: `sgs-248-search-score-optimizer`, tip `10f52f92664d3412f79d738dc1120ce6a1a44f96`. One commit on `origin/main` (441a273). Not stacked, because SGS-247 is integrated.
- Diff: `git diff origin/main...HEAD`. It adds 6 new files under `lib/aoe4-build-order/search/` and changes no existing file.
- Mode: full review. This is the first review of the ticket.

## Blocking findings

- `lib/aoe4-build-order/search/score.ts:63` and `:68` (`mean` at `:38`) - correctness, caused by a spec gap - a float window that holds no 5 s sample makes `score` NaN, and that NaN candidate becomes `best`.
  - Reproduced with a probe test in the review scratch (deleted afterwards). `parseSearchTemplate` accepts this template, which states its float window as `#search float weight 1 from 0:01 to 0:04` (`from < to <= duration` holds):
    ```
    #search hole F 1,2
    #search duration 1:00
    #search score villagers at 1:00
    #search float weight 1 from 0:01 to 0:04
    start -> sheep
    #if F
    #end
    ```
  - `searchBuilds(template, ENGLISH, {budget: 5})` then returns these candidates:
    - `{F:1}`: score NaN, floatPenalty NaN, `improved: true`;
    - `{F:2}`: score NaN, `improved: false`.
  - `outcome.best.breakdown.score` is NaN.
  - Why the search breaks: `beats` (`optimize.ts:143-146`) lets a NaN score beat a null holder, and `x > NaN` is always false. So the first NaN candidate is the global best and the current point for good. No later candidate can improve on it, and the CLI would print a NaN best.
  - Design M16 "Behavior rules" row `score | no samples in the float window` says this "Cannot occur: the window is validated `from < to <= duration`, and samples are every 5 s". That is false for any window that falls between two 5 s samples.
  - The code follows the stated contract (the mean over the window's samples). The right behavior is not specified, and the likely fix is in `search/template.ts` (SGS-247's parser), outside this ticket's "new files only" Scope. So this is a spec gap (see `## Spec gaps`), not an implementer fix.

## Acceptance criteria

1. seededRandom - pass.
   - `random.test.ts:13` pins the mulberry32 values for seed 1.
   - `:14` spies on `Math.random`.
   - `:19`/`:20` cover same seed and different seed; `:25`/`:26` cover the [0, 1) range; `:33` covers independent streams.
2. Score terms - pass.
   - `score.test.ts:70` checks written order (20:00 before 15:00), the inclusive window with samples at 7:55 and 16:05 left out, the end float, the weighted penalty and the score.
   - `:86` checks weight 0.
3. Off-grid score time - pass. `score.test.ts:90-92` covers 15:02 (not the next sample), 15:04 (not the nearest) and 15:05 (on a sample). The code is `findLastIndex(time <= at)`.
4. Age constraints - pass. The `score.test.ts:101` table has rows for on the deadline, late, never reached, and lowest of two failing ages; `:109` checks one `ages` entry per constraint.
5. Stall - pass.
   - The `score.test.ts:118` table uses `durationSeconds` 1000 against a template duration of 1200.
   - The 880 row rejects and the 881 row accepts; the 881 row fails if the template's duration is read.
   - Rows cover every non-waiting status, null `armedAt` at 0 s (fails if null is compared as a number), 0 s with a numeric `armedAt`, the lower of two step indices, and a null `waitingOn` carried as it is.
   - The code (`score.ts:49-55`) reads `result.durationSeconds` and only `status` and `armedAt`.
6. Rejection order and `invalidBreakdown` - pass. `score.test.ts:137-138` and `:153` cover them; `score.ts:66` checks age before stall.
7. One real run - pass. `score.test.ts:182-184` asserts that the spend times differ and that the window mean differs from the whole-run mean.
8. Evaluation - pass.
   - `optimize.test.ts:129-134` covers the `#repeat 201` expansion failure and the `nonsense` text rejection: both are invalid, counted, logged and never best.
   - `:140` covers an engine throw through the mocked `simulateBuildOrder`.
   - `optimize.ts:272-279` catches nothing.
9. Start point and sweep - pass. `optimize.test.ts:150-151` covers it, including the sweep of the second hole starting from (2,0).
10. `improved` - pass. `optimize.test.ts:196-197` covers a rejected start, an invalid point, a first accepted point and an equal score; `:205`/`:209` cover a local improvement after a restart.
11. Rejected current point - pass. `optimize.test.ts:177-178` covers it.
12. Rejected restart point - pass. `optimize.test.ts:220-227` covers it.
13. Cache hits in local acceptance - pass.
    - `optimize.test.ts:238` asserts that the case occurs, `:242` checks the move, and `:244` checks the log.
    - "no candidate is `improved` because of it" holds by construction: a cache hit makes no candidate (`optimize.ts:256`).
14. Neighbour and pair moves - pass. `optimize.test.ts:183`/`:188` cover them on the flat 3-hole CUBE grid.
15. Round control flow - pass.
    - The exact 23-candidate trace in `optimize.test.ts:156` covers hole order, down before up, ending the round at the first improvement, and pairs only after the single moves.
    - One hole gives no pair: `optimize.test.ts:129` lists the whole run of a one-hole template as `['start 0', 'sweep 1', 'sweep 2']` with no pair. Removing the `holes < 2` guard (`optimize.ts:208`) makes that test throw on an off-list point.
16. Cache - pass. `optimize.test.ts:254-257` covers it.
17. Budget - pass.
    - Rows 1, 7 and 60 on the 1000-point CUBE (`:262`).
    - Options override: `:267` for the budget, `:352-353` for the seed.
    - Budget 0: `:272`. Budget equal to the grid size ends `'budget'`: `:277`.
18. Exhaustion - pass.
    - `:282` covers a 9-point grid. `:291-292` covers a 64^9 grid.
    - `drawRestartPoint` is covered by `:299-300` (the 150 calls) and `:309` (the 50th draw and `floor`).
19. Restarts - pass. `optimize.test.ts:317-318` covers them.
20. Cancel - pass. `optimize.test.ts:323`, `:329`, `:335-336` and `:342` cover it, with `:346` for identical outcomes.
21. Determinism - pass. `optimize.test.ts:346` and `:352-353` cover it.
22. `best` and `bestText` - pass. `optimize.test.ts:362-364` covers it, with a tie at A=3 and a later accepted A=4; `:369-370` covers the case where every candidate is rejected.
23. Lint - pass. `npx tsc --noEmit` and `npm run lint:dup` (0 clones) were rerun in the review scratch. The tests are only in the three named files, and no existing file changed.
24. No INVARIANTS.md regressions - pass (see below).

## Invariants touched

- A3 (determinism): holds.
  - The only randomness is one `seededRandom(options.seed ?? template.seed)` per call (`optimize.ts:177`, `:284`), used only for pair draws (`:210-211`) and restart draws (`:225`).
  - There is no `Math.random` or clock and no module-level mutable state; the `Search` instance lives for one call.
  - The engine is unchanged.
- A1 (no game numbers): holds. The score reads only template directives and `SimulationResult` fields. The constants are the 50-draw cap (from the design) and the mulberry32 parameters.
- A2: not touched; nothing spends.
- S3 / ARCHITECTURE "Every simulation is bounded": holds on the template path.
  - The parser caps the budget at 1..20000, and every simulation is counted against it before it runs (`optimize.ts:257`).
  - Rounds made only of cache hits strictly improve over a finite set, and restart draws are capped at 50.
  - `options.budget` is not capped (see the notes).

## Mutation record

- `mutation-items.sh <scratch> origin/main` prints `at 10f52f92664d3412f79d738dc1120ce6a1a44f96 eacbbd7d7d43ced3`. The newest implementer report (`SGS-248-implementer-9.md`) quotes the same hash, and no acceptance-test report exists.
- Every printed item has a row whose failing `file:line` is its own. The claim rows were checked against each test name.
- Some failing lines are not printed as items: `:227` (an assertion inside an `if`), `:257` (inside `forEach`) and `:318` (inside a `for`). Each is an assertion that checks the claim it is listed against.
- The rows of the score `it.each<...>` tables at `:101` and `:118` are listed by hand and match the table rows.
- The deleted test "draws no pair on a one-hole template" is covered in effect by `optimize.test.ts:129` (criterion 15 above).

## Bot reconciliation

`reviewBot.cli` is empty and there is no `rulesFile`, so this section was skipped.

## Non-blocking notes

- `optimize.test.ts:36-40` `parsed()` is a verbatim copy of `template.test.ts:12-16` `template()`.
  - The REPO.md AoE4 checklist says a copied helper is blocking. But the extraction (into `lib/aoe4-build-order/test-helpers.ts`) means editing existing files, which this ticket's Scope ("New files only; no existing file changes") rules out.
  - Left as a note; a BACKLOG item to extract a shared `searchTemplate(text)` test helper is suggested.
- `optimize.test.ts:321`, `:326` and `:339` share a shape (`search(CUBE, {shouldStop})` and then a tuple assertion). They assert different fields and claims, so they were not counted as copied blocks.
- `searchBuilds` does not cap `options.budget`. The parser caps the template's budget at 20000, but a caller's `options.budget` (the CLI's `--budget`, SGS-249) goes in unchecked. The CLI ticket should validate it against the same bound.
- `Search.evaluate` checks the budget before `shouldStop`, so a budget-0 search never calls `shouldStop`. That matches Scope.

## Coverage

- Files reviewed: `search/random.ts`, `search/score.ts`, `search/optimize.ts`, `search/random.test.ts`, `search/score.test.ts`, `search/optimize.test.ts`. Read for contract: `search/template.ts` (`expandSearchTemplate`, `readFloat`, `fitIssues`), design M16 Contracts and Behavior rules, `ARCHITECTURE.md` Rules.
- Ran: lint (tsc and jscpd), `npx vitest run lib/aoe4-build-order/search/` (5 files, 220 passed, the probe included), and the one probe for the empty float window.
- UI inspection: not run, because the diff changes no UI.
- REPO.md "Every diff":
  - `npx next build` was not rerun. No page imports the new modules, and the implementer recorded a passing build at this tip.
  - No touched page exists to load.
- The AoE4 section was applied: no engine rule change, and no helper copied from a production module (only the test helper above).
- There is no LSP tool, and the new exports have no callers yet.
- Out-of-scope finding: `lib/aoe4-build-order/search/template.ts` `readFloat` (`:317-328`) accepts a float window that holds no 5 s sample. See the spec gap.

## Spec gaps

- Design M16 Behavior rules row `score | no samples in the float window` says this cannot occur, but `parseSearchTemplate` accepts any `from < to <= duration` window, for example `from 0:01 to 0:04`, which holds no 5 s sample. Then `scoreSearchResult` gives NaN averages, penalty and score, and `searchBuilds` makes that NaN candidate `best` for good (reproduced). The spec must decide between two fixes:
  - (a) the template parser rejects a float window that contains no multiple of 5 s, as a `directive` issue. This changes `search/template.ts`, which is outside this ticket's new-files-only Scope, so it needs a Scope change here or a separate ticket.
  - (b) `scoreSearchResult` defines the empty-window case (for example a rejection, or an average of 0) with a criterion.

  The designer or tech-lead decides, then corrects the design row.

## Verdict
verdict: NEEDS_SPEC
tip: 10f52f92664d3412f79d738dc1120ce6a1a44f96
