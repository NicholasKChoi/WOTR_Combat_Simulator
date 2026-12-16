# SGS-248 review 14

- Branch: `sgs-248-search-score-optimizer`, tip `dfdf337a3b8798fcc4338693f54864bbc6aa2c26`. Base: `origin/main` at 441a273, which includes SGS-247, so the task is not stacked.
- Diff: `git diff origin/main...HEAD`, two commits: 10f52f9 (the feature) and dfdf337 (Re-spec 4, empty float window). It adds 6 new files under `lib/aoe4-build-order/search/` and changes no existing file.
- Mode: full review of the whole branch, as the caller asked. Review 10 (at 10f52f9) returned NEEDS_SPEC on the empty float window alone. Re-spec 4 settled it, and this review checks the fix against the new rule and re-checks everything else.

## Blocking findings

None.

## Acceptance criteria

1. seededRandom - pass.
   - `random.test.ts:13` pins the mulberry32 values for seed 1, and `:14` spies on `Math.random`.
   - `:19` and `:20` cover the same seed and a different seed.
   - `:25` and `:26` cover the [0, 1) range, and `:33` covers independent streams.
2. Score terms - pass.
   - `score.test.ts:70` checks the written order (20:00 before 15:00), the inclusive window (samples at 7:55 and 16:05 left out, samples on both ends counted), the end float, the weighted penalty and the score.
   - `:86` covers weight 0.
3. (respec 4) Empty float window - pass.
   - `score.ts:53-58`: the window is built from `result.times`, with no 5 s constant. An empty window gives every average 0 (`:54`), so the penalty is 0 (`:55`). The rejection is `{kind: 'invalid', reason: 'float window <from> to <to> holds no sample'}`, formatted with the same `formatMinSec` that `template.ts:326` uses. `spendTerms`, `endFloat` and `ages` are computed as usual.
   - `score.test.ts:92` pins the whole breakdown with `toStrictEqual`: averages 0 (NaN fails it), penalty 0, `score: null`, the reason naming 7:56 to 7:59, and `spendTerms` and `endFloat` holding the fixture's non-zero values.
   - `:110` covers a window holding exactly one sample (8:00): it is accepted and averages that sample.
   - `optimize.test.ts:370` (the `0:01 to 0:04` row) covers `best: null`, `bestText: null` and every candidate `invalid`. If the check is off, the NaN candidate has `rejection: null` and becomes best, so `:373` and `:374` fail.
   - No breakdown field can be NaN. The averages are guarded, every score time is at least 0 and `times[0]` is 0, so `findLastIndex` always finds a sample, and `endFloat` reads the last sample.
4. Off-grid score time - pass. The `score.test.ts:113` table covers 15:02 (not the next sample), 15:04 (not the nearest) and 15:05 (on a sample).
5. Age constraints - pass. The `score.test.ts:125` table rows, with `:132` and `:133`.
6. (respec 3) Stall - pass.
   - The `score.test.ts:142` table runs a fixture with `durationSeconds` 1000 against a template duration of 20:00. The 880 row rejects and the 881 row accepts.
   - Rows cover every non-waiting status, a null `armedAt` at 0 s, a numeric `armedAt` at 0 s, the lower of two stalled steps, and a `waitingOn: null` that is carried as it is.
   - The code (`score.ts:40-45`) reads only `status` and `armedAt`, and the end of the run is `result.durationSeconds`.
7. (respec 4) Rejection order and `invalidBreakdown` - pass.
   - `score.ts:59` checks in the order empty window, then age, then stall.
   - `score.test.ts:162` covers age before stall. `:175` covers an empty window before a failing age: the fixture fails age 3, and the "age first" break fails `:175`.
   - `:182` covers `invalidBreakdown`.
8. One real run - pass. `score.test.ts:211-213`.
9. Evaluation - pass.
   - `optimize.test.ts:130-135` covers the `#repeat 201` expansion failure and the rejected text.
   - `:141` covers an engine throw. `optimize.ts:183-190` catches nothing.
10. Start point and sweep - pass. `optimize.test.ts:151-152`.
11. `improved` - pass. `optimize.test.ts:197-198` and `:206`/`:210`.
12. Rejected current point - pass. `optimize.test.ts:178-179`.
13. (respec 2) Rejected restart point - pass. `optimize.test.ts:221-228`.
14. (respec 2) Cache hits in local acceptance - pass.
    - `optimize.test.ts:239` asserts that the case occurs. `:243` checks the next move and `:245` the log.
    - A cache hit makes no candidate (`optimize.ts:167`), so no candidate can be `improved` because of one.
15. Neighbour and pair moves - pass. `optimize.test.ts:184` and `:189`.
16. (respec 1) Round control flow - pass.
    - The 23-candidate trace at `optimize.test.ts:157` covers it.
    - The one-hole run at `:130` lists no pair, and the `holes < 2` guard is at `optimize.ts:119`.
17. Cache - pass. `optimize.test.ts:255-258`.
18. (respec 1) Budget - pass.
    - `optimize.test.ts:263` (rows 1, 7 and 60 on the 1000-point CUBE) and `:268` (`options.budget`).
    - `:273` covers budget 0, `:278` a budget equal to the grid size, and `:353-354` `options.seed`.
19. (respec 3) Exhaustion - pass. `optimize.test.ts:283` (the 9-point grid), `:292-293` (a 64^9 grid), and `:300-301` and `:310` (`drawRestartPoint`).
20. Restarts - pass. `optimize.test.ts:318-319`.
21. (respec 2) Cancel - pass.
    - `optimize.test.ts:324`, `:330` and `:337` cover the stop cases.
    - `:343` covers budget before `shouldStop`, and `:347` covers identical outcomes.
22. Determinism - pass. `optimize.test.ts:347` and `:353-354`.
23. `best` and `bestText` - pass. `optimize.test.ts:363-365` and `:373-374` (both rows).
24. Lint, test placement, existing tests - pass.
    - `npx tsc --noEmit` passed and `npm run lint:dup` found 0 clones, both rerun in the review scratch.
    - The tests are only in the three named files, and no existing file changed.
25. No INVARIANTS.md regressions - pass (see below).

## Invariants touched

- A3 (determinism): holds.
  - The only randomness is one `seededRandom(options.seed ?? template.seed)` per call (`optimize.ts:88` and `:195`), used for pair draws (`:121-122`) and restart draws (`:136`).
  - There is no `Math.random`, clock or module-level mutable state.
  - The empty-window check is a pure read of `result.times`, and the engine is unchanged.
- A1 (no game numbers): holds.
  - The window bounds come from the template and the samples from the result; there is no 5 s literal.
  - The only constants are the 50-draw cap from the design and the mulberry32 parameters.
- A2: not touched.
- S3 (bounded simulation): holds on the template path.
  - Every simulation is counted against the budget before it runs (`optimize.ts:168`), and restart draws are capped at 50.
  - The new rejection adds no simulation.

## spec-checklist and contract

- Contracts:
  - The names match design M16 Modules and Contracts: `scoreSearchResult`, `ScoreBreakdown`, `CandidateRejection` (stall `waitingOn: StepWait | null`), `invalidBreakdown`, `searchBuilds`, `SearchOptions`, `SearchOutcome`, `SearchCandidate`, `drawRestartPoint` and `seededRandom`.
  - The design row `score | no samples in the float window` (M16.md:297) now states the rule the code implements.
- Scope:
  - Only new files changed; the parser is unchanged, as Re-spec 4 requires.
  - Nothing out of scope is implemented, and nothing touches `golang/`.
  - No open question is answered with an invented constant; the reason wording was left to the implementer.
- Naming: no dead enum values.
- A1-A3: see above.

## Mutation record

- `mutation-items.sh <scratch> origin/main` prints `at dfdf337a3b8798fcc4338693f54864bbc6aa2c26 abf855f9ac3c3213`. That is the same hash that `SGS-248-implementer-13.md` quotes, and no acceptance-test report exists.
- Every printed item has a row whose failing `file:line` is its own. Every claim in each test name has a claim row whose failing assertion checks that claim. That includes the new tests at `score.test.ts:90`, `:106` and `:173` and the new `optimize.test.ts:368` rows.
- The rows of the age and stall `it.each<...>` tables, which the script does not print, are listed by hand and match the tables.
- Three failing lines are not printed as items, because each sits inside a conditional or a loop: `optimize.test.ts:228`, `:258` and `:319`. Each is an assertion that checks the claim it is listed against.
- The rejected alternatives were run as working implementations: the base behavior (empty window accepted), age before the empty window, and one sample treated as empty.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so this section was skipped.

## Non-blocking notes

- `optimize.test.ts:36-40` `parsed()` copies `template.test.ts:12-16` `template()`. This was already noted in review 10. Extracting it means editing an existing file, which the Scope (new files only) rules out. A BACKLOG item could extract a shared `searchTemplate(text)` test helper.
- `searchBuilds` does not cap `options.budget`; the parser caps only the template's budget at 20000. The CLI ticket (SGS-249) should validate `--budget` against the same bound.
- The `landscape` helper drops its default float line whenever any directive starts with `#search float` (`optimize.test.ts:51`). This is correct for the one caller that passes one.

## Coverage

- Files reviewed in full:
  - `search/random.ts`, `search/score.ts`, `search/optimize.ts`;
  - `search/random.test.ts`, `search/score.test.ts`, `search/optimize.test.ts`.
- Read for contract:
  - design M16 Modules, Contracts and Behavior rules;
  - `search/template.ts` (`readFloat`, `formatMinSec` use);
  - `format-time.ts`, INVARIANTS.md, spec-checklist.md, LESSONS.md. The only LESSONS entry covers `acceptance/**` and does not apply.
- Ran in the review scratch:
  - `npx tsc --noEmit` and `npm run lint:dup`: clean;
  - `npx vitest run lib/aoe4-build-order/search`: 4 files, 223 passed;
  - `npx next build`: passed;
  - `mutation-items.sh`.
- REPO.md checklist:
  - "Every diff": the build passed. No page imports the new modules, so there was no touched page to load.
  - "AoE4 build order": no engine rule change, and no production helper or constant copied (`formatMinSec` is imported, not copied).
- UI inspection: not run, because the diff changes no UI.
- No LSP tool, and the new exports have no callers yet.

## Verdict
verdict: APPROVE
tip: dfdf337a3b8798fcc4338693f54864bbc6aa2c26
