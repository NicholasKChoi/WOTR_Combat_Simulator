# SGS-248 implementer report

- Ticket: SGS-248 (score build-search candidates and run the seeded optimizer)
- Branch: `sgs-248-search-score-optimizer`, one commit on `origin/main` (441a273)
- Tip: `10f52f92664d3412f79d738dc1120ce6a1a44f96`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-248-search-score-optimizer`
- New checkout, so no own-commit check was needed (no pre-call record; the checkout did not exist before the call).

## Files touched

- `lib/aoe4-build-order/search/random.ts` (new, 10 lines): `seededRandom`, mulberry32.
- `lib/aoe4-build-order/search/score.ts` (new, 79 lines): `scoreSearchResult`, `invalidBreakdown`, `ScoreBreakdown`, `CandidateRejection`.
- `lib/aoe4-build-order/search/optimize.ts` (new, 202 lines): `searchBuilds`, `drawRestartPoint`, `SearchOptions`, `SearchCandidate`, `SearchOutcome`.
- `lib/aoe4-build-order/search/random.test.ts`, `score.test.ts`, `optimize.test.ts` (new): unit tests.

No existing file changed. About 290 lines of business logic, under the 360 estimate. None of the three modules imports `node:*`, `fs`, `process`, React or `components/`, and none holds module-level mutable state.

## Design notes

- The search is a `Search` class that lives for one call. A private `SearchEnd` error carries the stop reason (`budget`, `exhausted`, `stopped`) out of the phase loops. `searchBuilds` catches only `SearchEnd`, so engine and `expandSearchTemplate` exceptions propagate.
- Stop order inside `evaluate`: cache lookup first (a hit returns its stored breakdown with no budget charge, no candidate and no `shouldStop` call), then the budget check, then `shouldStop`. `restart` checks the budget, then whether the grid is fully evaluated (`cache.size >= gridSize`), then calls `drawRestartPoint`. So a budget that equals the grid size ends `'budget'`.
- `gridSize` stops multiplying once it passes the budget.
- The pair draw takes the first hole as `floor(r * holes)` and the second as `floor(r * (holes - 1))`, shifted past the first. Pairs are skipped (and draw no PRNG values) when there are fewer than 2 holes.
- `bestText` is kept from the expansion of the candidate that became best, so there is no second expansion.

## Tests run

- `npx vitest run lib/aoe4-build-order/search/`: 4 files, 219 passed (template.test.ts already had 159; this ticket adds 60).
  - random.test.ts (4): the mulberry32 sequence for seed 1, and `Math.random` is never called. Same seed gives the same values; another seed gives different ones. Every value is in [0, 1). Two streams from one seed are independent.
  - score.test.ts (22, built on hand fixtures plus one real run):
    - spend terms follow the written order;
    - the float window is inclusive, and the samples at 7:55 and 16:05 are left out;
    - the end float and the weighted penalty are checked, and weight 0 still reports the averages;
    - a score time between samples reads the last sample at or before it (15:02, 15:04 and 15:05 rows);
    - age deadline rows;
    - stall rows on a fixture whose `durationSeconds` (1000) differs from the template's (1200): the boundary, one second later, each non-waiting status including `skipped`, a null `armedAt` at 0 s, 0 s, the lower step index, and a null `waitingOn`;
    - an age rejection is reported before a stall and every term is kept;
    - `invalidBreakdown`;
    - one real `textToBuildOrder` plus `simulateBuildOrder` run, scored against values recomputed from its own samples.
  - optimize.test.ts (34). The templates are synthetic score landscapes: a 5:00 run on wood scores 50 per house from 3 houses up, a step that can never start makes the stall rule reject a point, `#repeat 201` makes it invalid, and an unknown id makes the text rejected. Covered:
    - evaluation (invalid candidates; an engine exception propagates);
    - the start point and the sweep order;
    - an exact 23-candidate trace of the round control flow (hole order, down before up, restarting at the first improvement, pairs only after the single moves, the pair sign order), followed by a restart;
    - accepting over a rejected current point;
    - neighbour and pair moves are one index away from the current point, on a flat 3-hole grid;
    - `improved` against the global best;
    - a rejected restart point becomes the current point;
    - a cached move that beats the current point is taken;
    - the cache;
    - budget rows 1, 7 and 60 on a 1000-point grid;
    - options override the template's budget and seed;
    - budget 0;
    - budget equal to the grid size ends `'budget'`;
    - `'exhausted'` on a 9-point grid;
    - a grid of 64^9 = 2^54 points still hits its budget;
    - `drawRestartPoint` gives up at the 50-draw cap and returns the 50th draw's indices;
    - restart points are fresh;
    - `shouldStop` timing, including the budget winning over it;
    - determinism;
    - `best` and `bestText`.
- `npm test` (full suite): 119 files passed, 1 skipped (the documented `blob-build-store.live.test.ts` skip); 3902 passed, 2 skipped.
- No acceptance spec was added or edited.

## Pre-existing tests edited

None.

## Doc claims

Each sentence below was checked against the code it describes.

- `random.ts:seededRandom`: "A mulberry32 stream of floats in [0, 1); the same seed always gives the same sequence, and each call makes an independent stream." The state is a closure local, and the function divides an unsigned 32-bit value by 2^32.
- `score.ts` file: "The score and constraints of one build-search candidate."
- `score.ts:CandidateRejection`: "Why a candidate lost: no result, an age reached late or never, or a step stalled at the end of the run." These are the three variants.
- `score.ts:ScoreBreakdown`: "Every term of a candidate's score; `score` is null when the candidate is rejected, and the terms are kept either way." See `scoreSearchResult`'s return.
- `score.ts:scoreSearchResult`: "Scores one simulation against the template's spend times, float window and constraints; times in seconds."
- `score.ts:invalidBreakdown`: "The breakdown of a candidate that has no result (its expansion failed or its text was rejected): rejected, every term 0, every age unreached."
- `optimize.ts` file: "The seeded build search: a line sweep from the start point, then rounds of neighbour and pair moves, then random restarts." See `Search.run`.
- `optimize.ts:SearchCandidate`: "One evaluated point; `index` is its position in `SearchOutcome.candidates`, `improved` whether it became the global best when scored." See `Search.evaluate`.
- `optimize.ts:SearchOutcome`: "What a search found: `best` is null when no candidate was accepted, and `bestText` is its expanded paste text." `best` is set only for `improved` candidates, which `beats` limits to accepted ones.
- `optimize.ts` constants: "Down before up, signs for the two holes in declaration order." These are `SINGLE_STEPS` and `PAIR_STEPS`; `round` sorts the pair as `[low, high]`.
- `optimize.ts:drawRestartPoint`: "Draws index lists (one `random()` per hole, `floor(value x size)`) until one is not yet evaluated; null after 50 evaluated draws."
- `optimize.ts:beats`: "An accepted breakdown beats no holder, a rejected one or a lower score; a rejected one beats nothing."
- `optimize.ts` constructor: "Only "grid size <= budget" matters, so the product stops growing once it passes the budget."
- `optimize.ts:round`: "Ends at the first strict improvement over the current point, which becomes the current point." This is `tryMove` followed by `return true`.
- `optimize.ts:shifted`: "The current point with each listed hole moved by its step, or null when a move falls off its hole's list."
- `optimize.ts:evaluate`: "A cached point answers from the cache: no budget, no candidate, no stop check." The early return comes before both checks.
- `optimize.ts:searchBuilds`: "Runs the seeded search over the template's holes until the budget is spent, no unevaluated restart point is found, or `shouldStop` returns true; keeps nothing between calls." These are the three `SearchEnd` throws, and all state is per call.
- Test-file comments describe the test fixtures only.

## Pinned outputs

- `random.test.ts` 'gives the mulberry32 sequence of its seed, never reading Math.random': `seededRandom(1)` gives `[0.6270739405881613, 0.002735721180215478, 0.5274470399599522]`, the published mulberry32 values for seed 1.
- `optimize.test.ts` 'makes a failed expansion and rejected text invalid candidates...': the reason `'#repeat count 201 on line 7 is outside 0..200'`. This is `expandSearchTemplate`'s message for the A = 1 point of that template.

## Mutation checks

The table was built from the run that printed `at b8c1f567f1d4e0744f669f9afa9d1c9fa446ba4a eacbbd7d7d43ced3`. At the final tip it prints `at 10f52f92664d3412f79d738dc1120ce6a1a44f96 eacbbd7d7d43ced3`; the hash is the same, and the only change after the breaks is two doc-comment sentences in `optimize.ts`.

- The breaks ran in the scratch checkout `worktrees/mutate-SGS-248`, created with `checkout.sh scratch ... mutate-SGS-248 sgs-248-search-score-optimizer sgs-248-search-score-optimizer`.
- The task checkout was clean, so the scratch held its commit. One later test-file edit was copied in and committed in the scratch with an explicit path, and `diff -r` confirmed the scratch matched the task files.
- Provisioning in the scratch: `run.sh <scratch> "bash .../bin/link-node-modules.sh ."` (the repo's lockfile-hash `node_modules` install; there is no codegen).
- Each break was applied, then the test file was run with a `-t` filter for the test under check, then `git checkout -- <file>` and `git diff --exit-code` before the next break. A script in the agent scratch dir did this.
- `tree-record.sh` on the task checkout, before and after: an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, so the two match. The scratch was removed with `checkout.sh remove`.
- Rows marked "claim" carry a claim from a test name.
- The age and stall `it.each` tables (score.test.ts:101 and :119) are not printed by `mutation-items.sh`; their rows are listed anyway.

Paths are relative to `lib/aoe4-build-order/search/` unless they name `simulate.ts`. "O" is optimize.ts, "S" is score.ts, "R" is random.ts.

| item | break (file: change) | alternative substituted | failing assertion |
|---|---|---|---|
| random.test.ts:11 test | see claim rows | | random.test.ts:13 |
| claim random.test.ts:11 "mulberry32 sequence of its seed" | R: increment `0x6d2b79f5` changed to `0x6d2b79f6` | | random.test.ts:13 |
| claim random.test.ts:11 "never reading Math.random" | R: call `Math.random()` before the return, discarding it | | random.test.ts:14 |
| random.test.ts:13 assertion | R: increment changed to `0x6d2b79f6` | | random.test.ts:13 |
| random.test.ts:14 assertion | R: extra `Math.random()` call | | random.test.ts:14 |
| random.test.ts:17 test | see claim rows | | random.test.ts:19 |
| claim random.test.ts:17 "same values for the same seed" | R: module-level call counter added to the seed (`(seed + made++) >>> 0`) | seed mixed with call count | random.test.ts:19 |
| claim random.test.ts:17 "different values for another seed" | R: `let state = 1 >>> 0` (seed ignored) | | random.test.ts:20 |
| random.test.ts:19 assertion | R: seed plus call counter | | random.test.ts:19 |
| random.test.ts:20 assertion | R: seed ignored | | random.test.ts:20 |
| random.test.ts:23 test | see claim rows | | random.test.ts:25 |
| claim random.test.ts:23 "value >= 0" | R: drop the final `>>> 0` (signed result) | | random.test.ts:25 |
| claim random.test.ts:23 "value < 1" | R: divide by 2147483648 instead of 4294967296 | | random.test.ts:26 |
| random.test.ts:25 assertion | R: signed result | | random.test.ts:25 |
| random.test.ts:26 assertion | R: divide by 2^31 | | random.test.ts:26 |
| random.test.ts:29 test, claim "two streams from one seed do not affect each other" | R: `state` moved to module scope and reset per call | shared stream | random.test.ts:33 |
| random.test.ts:33 assertion | R: module-scope state | | random.test.ts:33 |
| score.test.ts:68 test | see claim rows | | score.test.ts:70 |
| claim score.test.ts:68 "spend terms in written order" | S: `[...times].sort((a, b) => a - b).map(` | sorted times | score.test.ts:70 |
| claim score.test.ts:68 "averages float" | S: `mean` drops `/ values.length` | sum instead of mean | score.test.ts:70 |
| claim score.test.ts:68 "inclusive window" (from end) | S: `time > floatFrom` | exclusive start | score.test.ts:70 |
| claim score.test.ts:68 "inclusive window" (to end) | S: `time < floatTo` | exclusive end | score.test.ts:70 |
| claim score.test.ts:68 "inclusive window" (sample just outside not counted) | S: `time >= floatFrom - 5` | | score.test.ts:70 |
| claim score.test.ts:68 "reads the end float" | S: endFloat at `times.length - 2` | | score.test.ts:70 |
| claim score.test.ts:68 "weighted penalty" | S: `floatPenalty =` sum with no weight | | score.test.ts:70 |
| claim score.test.ts:68 "subtracts" | S: `+ floatPenalty` | | score.test.ts:70 |
| score.test.ts:70 assertion | S: sorted times | | score.test.ts:70 |
| score.test.ts:84 test | see claim rows | | score.test.ts:86 |
| claim score.test.ts:84 "penalty of 0 at weight 0" | S: `(floatWeight \|\| 1) *` | | score.test.ts:86 |
| claim score.test.ts:84 "still reports the averages" | S: averages forced to 0 when `floatWeight === 0` | | score.test.ts:86 |
| score.test.ts:86 assertion | S: `(floatWeight \|\| 1)` | | score.test.ts:86 |
| score.test.ts:89 test | see rows | | score.test.ts:94 |
| score.test.ts:90 row (15:02, not the next) | S: `findIndex((time) => time >= at)` | next sample | score.test.ts:94 |
| score.test.ts:91 row (15:04, not the nearest) | S: index of the nearest sample (reduce on `\|time - at\|`) | nearest sample | score.test.ts:94 |
| score.test.ts:92 row (15:05, on a sample) | S: `time < at` | strictly before | score.test.ts:94 |
| score.test.ts:94 assertion | S: next-sample lookup | | score.test.ts:94 |
| score.test.ts:101 table row "accepts ages reached on their deadlines" | S: `reachedAt >= by` | | score.test.ts:108 |
| score.test.ts:101 table row "rejects an age reached after its deadline" | S: reject only `reachedAt === null` | | score.test.ts:108 |
| score.test.ts:101 table row "rejects an age never reached" | S: `reachedAt !== null && reachedAt > by` | | score.test.ts:108 |
| score.test.ts:101 table row "reports the lowest of two failing ages" | S: constraint entries iterated in reverse | highest age first | score.test.ts:108 |
| score.test.ts:108 assertion | S: `reachedAt >= by` | | score.test.ts:108 |
| score.test.ts:109 assertion | S: returned `ages` all `reachedAt: null` | | score.test.ts:109 |
| score.test.ts:118 table row "armed exactly stall seconds before the run ends" | S: `armedAt < latest` | | score.test.ts:130 |
| score.test.ts:118 table row "accepts a waiting step armed a second later" | S: stall end from `template.durationSeconds` (result passed with the template's duration) | template duration | score.test.ts:130 |
| score.test.ts:118 table row "completed step" | S: `(status === 'waiting' \|\| status === 'completed')` | | score.test.ts:130 |
| score.test.ts:118 table row "in-progress step" | S: `\|\| status === 'in-progress'` | | score.test.ts:130 |
| score.test.ts:118 table row "not-reached step" | S: `\|\| status === 'not-reached'` | | score.test.ts:130 |
| score.test.ts:118 table row "skipped step" | S: `\|\| status === 'skipped'` | | score.test.ts:130 |
| score.test.ts:118 table row "no armedAt at stall 0s" | S: null check dropped (`(armedAt as number) <= latest`) | null compared as a number | score.test.ts:130 |
| score.test.ts:118 table row "any waiting step with a numeric armedAt at stall 0s" | S: `latest = -Infinity` when `stallSeconds === 0` | 0 s turns the rule off | score.test.ts:130 |
| score.test.ts:118 table row "lower of two stalled steps" | S: steps iterated in reverse | last stalled step | score.test.ts:130 |
| score.test.ts:118 table row "waiting on nothing" (is rejected) | S: `waitingOn !== null &&` added to the rule | | score.test.ts:130 |
| score.test.ts:118 table row "waiting on nothing" (waitingOn null carried) | S: `waitingOn ?? 'resources'` | fallback value | score.test.ts:130 |
| score.test.ts:130 assertion | S: `armedAt < latest` | | score.test.ts:130 |
| score.test.ts:133 test | see claim rows | | score.test.ts:138 |
| claim score.test.ts:133 "failing age before a stall" | S: `stallRejection(...) ?? ageRejection(...)` | stall first | score.test.ts:138 |
| claim score.test.ts:133 "score null" | S: score computed whether or not rejected | | score.test.ts:138 |
| claim score.test.ts:133 "every term present" | S: `spendTerms: rejection === null ? spendTerms : []` | | score.test.ts:138 |
| score.test.ts:137 assertion | S: `+ floatPenalty` | | score.test.ts:137 |
| score.test.ts:138 assertion | S: stall first | | score.test.ts:138 |
| score.test.ts:151 test | see claim rows | | score.test.ts:153 |
| claim score.test.ts:151 "invalid with the reason" | S: `reason: ''` | | score.test.ts:153 |
| claim score.test.ts:151 "score null" | S: `score: 0` | | score.test.ts:153 |
| claim score.test.ts:151 "zero terms" | S: `spendTerms: []` | | score.test.ts:153 |
| claim score.test.ts:151 "every age unreached" | S: `ages: []` | | score.test.ts:153 |
| score.test.ts:153 assertion | S: `reason: ''` | | score.test.ts:153 |
| score.test.ts:172 test, claim "recomputed from the run's own samples" (window) | S: every sample counted in the float window (`[index]`) | window ignored | score.test.ts:184 |
| claim score.test.ts:172 (spend times) | S: spend read at the last sample for every time | spend times ignored | score.test.ts:184 |
| score.test.ts:182 assertion | simulate.ts: `spent[category].push(0)` | | score.test.ts:182 |
| score.test.ts:183 assertion | simulate.ts: `floating[kind].push(0)` | | score.test.ts:183 |
| score.test.ts:184 assertion | S: window ignored | | score.test.ts:184 |
| optimize.test.ts:126 test | see claim rows | | optimize.test.ts:130 |
| claim optimize.test.ts:126 "failed expansion ... invalid" | O: expansion reason replaced with `'invalid'` | | optimize.test.ts:130 |
| claim optimize.test.ts:126 "rejected text ... invalid" | O: text reason `'rejected'` instead of the first issue's message | | optimize.test.ts:131 |
| claim optimize.test.ts:126 "counted" | O: `evaluated` leaves out invalid candidates | | optimize.test.ts:132 |
| claim optimize.test.ts:126 "logged" | O: `onCandidate` skipped for invalid candidates | | optimize.test.ts:133 |
| claim optimize.test.ts:126 "never best" | O: `improved: kind === 'invalid' \|\| beats(...)` | | optimize.test.ts:134 |
| optimize.test.ts:129 assertion | O: invalid candidates not pushed to `candidates` | | optimize.test.ts:129 |
| optimize.test.ts:130 assertion | O: expansion reason `'invalid'` | | optimize.test.ts:130 |
| optimize.test.ts:131 assertion | O: text reason `'rejected'` | | optimize.test.ts:131 |
| optimize.test.ts:132 assertion | O: `evaluated` without invalid | | optimize.test.ts:132 |
| optimize.test.ts:133 assertion | O: no `onCandidate` for invalid | | optimize.test.ts:133 |
| optimize.test.ts:134 assertion | O: invalid becomes best | | optimize.test.ts:134 |
| optimize.test.ts:137 test, claim "propagate instead of making the candidate invalid" | O: simulate wrapped in try/catch returning `invalidBreakdown` | caught as invalid | optimize.test.ts:140 |
| optimize.test.ts:140 assertion | O: try/catch around simulate | | optimize.test.ts:140 |
| optimize.test.ts:148 test | see claim rows | | optimize.test.ts:150 |
| claim optimize.test.ts:148 "start point first" | O: start evaluation removed from `run` | | optimize.test.ts:150 |
| claim optimize.test.ts:148 "each hole in order" | O: holes swept in reverse | reverse order | optimize.test.ts:150 |
| claim optimize.test.ts:148 "from the point the previous hole moved to" | O: every sweep move built from the start indices | sweep from start | optimize.test.ts:150 |
| extra (Scope "every value in list order") | O: values swept from last to first | | optimize.test.ts:150 |
| optimize.test.ts:150 assertion | O: start not evaluated | | optimize.test.ts:150 |
| optimize.test.ts:151 assertion | O: `index: candidates.length + 1` | | optimize.test.ts:151 |
| optimize.test.ts:154 test | see claim rows | | optimize.test.ts:156 |
| claim optimize.test.ts:154 "hole by hole" | O: single moves walk holes last to first | | optimize.test.ts:156 |
| claim optimize.test.ts:154 "down before up" | O: `SINGLE_STEPS = [1, -1]` | up first | optimize.test.ts:156 |
| claim optimize.test.ts:154 "restarts the round at the first improvement" | O: the round keeps walking the old point's remaining moves and returns improved at the end | keep walking | optimize.test.ts:156 |
| claim optimize.test.ts:154 "pairs only after every single move" | O: pair draws run before the single moves (`pairRound` first) | pairs first | optimize.test.ts:156 |
| extra (criterion pair sign order) | O: `PAIR_STEPS` reversed | | optimize.test.ts:156 |
| optimize.test.ts:156 assertion | O: `SINGLE_STEPS = [1, -1]` | | optimize.test.ts:156 |
| optimize.test.ts:167 assertion | O: `restart` throws `'exhausted'` at once | | optimize.test.ts:167 |
| optimize.test.ts:170 test | see claim rows | | optimize.test.ts:178 |
| claim optimize.test.ts:170 "to an accepted candidate" | O: `beats` false over a rejected holder | rejected current kept | optimize.test.ts:178 |
| claim optimize.test.ts:170 "not to a rejected one" | O: a rejected challenger beats a rejected holder | | optimize.test.ts:178 |
| optimize.test.ts:177 assertion | S: stall rule disabled (`if (false)`) | | optimize.test.ts:177 |
| optimize.test.ts:178 assertion | O: rejected beats rejected | | optimize.test.ts:178 |
| optimize.test.ts:181 test | see claim rows | | optimize.test.ts:188 |
| claim optimize.test.ts:181 "neighbour one list index in one hole" | O: `SINGLE_STEPS = [-2, 2]` | | optimize.test.ts:188 |
| claim optimize.test.ts:181 "pair one index in each of two holes" | O: second pair hole drawn from all holes (can equal the first) | with replacement | optimize.test.ts:188 |
| claim optimize.test.ts:181 "from the current point" | O: `tryMove` sets the current point to every tried point | last tried point | optimize.test.ts:188 |
| extra (Scope "move off either end is skipped") | O: off-end index wraps around | wrap-around | optimize.test.ts:188 |
| optimize.test.ts:183 assertion | O: no pair draws (`return false` before pairs) | | optimize.test.ts:183 |
| optimize.test.ts:188 assertion | O: wrap-around | | optimize.test.ts:188 |
| optimize.test.ts:194 test | see claim rows | | optimize.test.ts:197 |
| claim optimize.test.ts:194 "exactly ... beat" (equal score not improved) | O: `>=` in `beats` | | optimize.test.ts:197 |
| claim optimize.test.ts:194 (rejected never improved) | O: a rejected challenger beats a null holder | | optimize.test.ts:197 |
| optimize.test.ts:196 assertion | S: stall rule disabled | | optimize.test.ts:196 |
| optimize.test.ts:197 assertion | O: `>=` | | optimize.test.ts:197 |
| optimize.test.ts:200 test, claim "local improvement after a restart ... not improved" | O: `improved: beats(breakdown, this.currentBreakdown)` | local acceptance as improved | optimize.test.ts:209 |
| optimize.test.ts:205 assertion | O: no restarts | | optimize.test.ts:205 |
| optimize.test.ts:209 assertion | O: improved against the current point | | optimize.test.ts:209 |
| optimize.test.ts:214 test | see claim rows | | optimize.test.ts:224 |
| claim optimize.test.ts:214 "rejected restart point the current point" | O: restart point kept as current only when accepted | discard rejected restart | optimize.test.ts:224 |
| claim optimize.test.ts:214 "until a neighbour of it is accepted" (the next move is from the accepted neighbour) | O: keep walking the old point's moves after an improvement | keep walking | optimize.test.ts:227 |
| optimize.test.ts:220 assertion | O: no restarts | | optimize.test.ts:220 |
| optimize.test.ts:221 assertion | O: a neighbour improvement ends the round as a local optimum (`return false`) | | optimize.test.ts:221 |
| optimize.test.ts:224 assertion | O: rejected restart discarded | | optimize.test.ts:224 |
| optimize.test.ts:231 test | see claim rows | | optimize.test.ts:242 |
| claim optimize.test.ts:231 "moves ... to a cached move that beats it" | O: a cache hit returns an invalid breakdown (hits never accepted) | cache hits skipped in acceptance | optimize.test.ts:242 |
| claim optimize.test.ts:231 "without listing" | O: a cache hit pushes a copy of the cached candidate | | optimize.test.ts:242 |
| claim optimize.test.ts:231 "or logging it" | O: a cache hit calls `onCandidate` | | optimize.test.ts:244 |
| optimize.test.ts:238 assertion | O: no restarts | | optimize.test.ts:238 |
| optimize.test.ts:242 assertion | O: hits never accepted | | optimize.test.ts:242 |
| optimize.test.ts:244 assertion | O: `onCandidate` on cache hits | | optimize.test.ts:244 |
| optimize.test.ts:251 test | see claim rows | | optimize.test.ts:254 |
| claim optimize.test.ts:251 "each point once" | O: cache lookup always misses | | optimize.test.ts:254 |
| claim optimize.test.ts:251 "logs each candidate once" | O: `onCandidate` called twice for improved candidates | | optimize.test.ts:256 |
| claim optimize.test.ts:251 "in order" (same objects as `candidates`) | O: `onCandidate({ ...candidate })` | | optimize.test.ts:257 |
| optimize.test.ts:254 assertion | O: no cache | | optimize.test.ts:254 |
| optimize.test.ts:255 assertion | O: `evaluated` counts every `evaluate` call | | optimize.test.ts:255 |
| optimize.test.ts:256 assertion | O: double log | | optimize.test.ts:256 |
| optimize.test.ts:260 test (rows 1, 7, 60) | O: evaluate budget check `>` instead of `>=` (all three rows fail) | | optimize.test.ts:262 |
| optimize.test.ts:262 assertion | O: `>` budget check | | optimize.test.ts:262 |
| optimize.test.ts:265 test, claim "budget from options over the template" | O: `template.budget` only | | optimize.test.ts:267 |
| optimize.test.ts:267 assertion | O: template budget only | | optimize.test.ts:267 |
| optimize.test.ts:270 test, claim "nothing for a budget of 0" | O: the start point skips the budget check | | optimize.test.ts:272 |
| optimize.test.ts:272 assertion | O: start free | | optimize.test.ts:272 |
| optimize.test.ts:275 test, claim "budget, not exhausted" | O: restart checks grid-full before budget | exhausted first | optimize.test.ts:277 |
| optimize.test.ts:277 assertion | O: checks swapped | | optimize.test.ts:277 |
| optimize.test.ts:280 test | see claim rows | | optimize.test.ts:282 |
| claim optimize.test.ts:280 "ends exhausted" | O: grid-full and null-draw ends report `'budget'` | | optimize.test.ts:282 |
| claim optimize.test.ts:280 "every point evaluated once" | O: cache lookup always misses | | optimize.test.ts:282 |
| optimize.test.ts:282 assertion | O: `'budget'` for exhaustion | | optimize.test.ts:282 |
| optimize.test.ts:285 test | see claim rows | | optimize.test.ts:291 |
| claim optimize.test.ts:285 "keeps restarting on a grid past the safe integer range" | O: grid size as `Math.imul(product, size)` (32-bit overflow to 0) | int32 product | optimize.test.ts:291 |
| claim optimize.test.ts:285 "until the budget" | O: the evaluate budget stop reports `'exhausted'` | | optimize.test.ts:292 |
| optimize.test.ts:291 assertion | O: `Math.imul` grid size | | optimize.test.ts:291 |
| optimize.test.ts:292 assertion | O: budget stop reported as exhausted | | optimize.test.ts:292 |
| optimize.test.ts:297 test | see claim rows | | optimize.test.ts:300 |
| claim optimize.test.ts:297 "gives up after 50 evaluated draws" | O: `MAX_RESTART_DRAWS = 51` | cap 51 | optimize.test.ts:300 |
| claim optimize.test.ts:297 "one random value per hole each" | O: two `random()` values per hole | | optimize.test.ts:300 |
| optimize.test.ts:299 assertion | O: the last draw returned instead of null | | optimize.test.ts:299 |
| optimize.test.ts:300 assertion | O: cap 51 | | optimize.test.ts:300 |
| optimize.test.ts:303 test, claim "indices of the 50th draw" | O: `MAX_RESTART_DRAWS = 49` | cap 49 | optimize.test.ts:309 |
| optimize.test.ts:309 assertion | O: `Math.round` instead of `Math.floor` | | optimize.test.ts:309 |
| optimize.test.ts:314 test, claim "a point not evaluated before" | O: restart skips the cache, and `isEvaluated` always reports false | | optimize.test.ts:318 |
| optimize.test.ts:317 assertion | O: no restarts | | optimize.test.ts:317 |
| optimize.test.ts:321 test, claim "before the first simulation" | O: `shouldStop` checked after the simulation | | optimize.test.ts:323 |
| optimize.test.ts:323 assertion | O: `shouldStop` after simulating | | optimize.test.ts:323 |
| optimize.test.ts:326 test, claim "after exactly N simulations" | O: `shouldStop` after simulating | | optimize.test.ts:329 |
| optimize.test.ts:329 assertion | O: `shouldStop` after simulating | | optimize.test.ts:329 |
| optimize.test.ts:332 test | see claim rows | | optimize.test.ts:336 |
| claim optimize.test.ts:332 "once per simulation" | O: `shouldStop` called twice per check | | optimize.test.ts:336 |
| claim optimize.test.ts:332 "never on a cache hit" | O: `shouldStop` checked before the cache lookup | | optimize.test.ts:336 |
| optimize.test.ts:335 assertion | O: exhaustion reported as `'budget'` | | optimize.test.ts:335 |
| optimize.test.ts:336 assertion | O: check before the cache lookup | | optimize.test.ts:336 |
| optimize.test.ts:339 test, claim "budget, without another shouldStop call" | O: `shouldStop` checked before the budget | stop check first | optimize.test.ts:342 |
| optimize.test.ts:342 assertion | O: checks swapped | | optimize.test.ts:342 |
| optimize.test.ts:345 test, claim "identical outcomes" | O: one module-level `seededRandom(1)` shared across calls | state kept between calls | optimize.test.ts:346 |
| optimize.test.ts:346 assertion | O: shared stream | | optimize.test.ts:346 |
| optimize.test.ts:349 test | see claim rows | | optimize.test.ts:352 |
| claim optimize.test.ts:349 "options.seed over the template seed" | O: `template.seed` only | | optimize.test.ts:353 |
| claim optimize.test.ts:349 (template seed used when options has none) | O: `options.seed ?? 1` | | optimize.test.ts:352 |
| optimize.test.ts:352 assertion | O: `options.seed ?? 1` | | optimize.test.ts:352 |
| optimize.test.ts:353 assertion | O: `template.seed` only | | optimize.test.ts:353 |
| optimize.test.ts:358 test | see claim rows | | optimize.test.ts:362 |
| claim optimize.test.ts:358 "first-found highest-scoring" | O: `>=` in `beats` | later equal wins | optimize.test.ts:362 |
| claim optimize.test.ts:358 "its expanded text" | O: `bestText` set from every accepted candidate | text of last accepted | optimize.test.ts:364 |
| optimize.test.ts:362 assertion | O: `>=` | | optimize.test.ts:362 |
| optimize.test.ts:364 assertion | O: last accepted text | | optimize.test.ts:364 |
| optimize.test.ts:367 test, claim "no best when every candidate is rejected" | O: `improved: this.best === null \|\| beats(...)` | | optimize.test.ts:370 |
| optimize.test.ts:369 assertion | S: age rule disabled (`if (false) return`) | | optimize.test.ts:369 |
| optimize.test.ts:370 assertion | O: first rejected candidate becomes best | | optimize.test.ts:370 |

Tests deleted or changed during the checks:
- I deleted the test 'draws no pair on a one-hole template'. No break can produce a one-hole pair candidate: the sweep evaluates every point of a one-hole grid, so every later move is a cache hit and the search ends `'exhausted'`.
- I deleted three assertions no production break could fail: a check of a test constant (`AVERAGES`), `100 ** 8 > MAX_SAFE_INTEGER`, and the `improved` check after a cached move (that move makes no candidate).
- The overflow test now uses a 64^9 grid instead of 100^8, so an int32 product wraps to 0. On 100^8 the `Math.imul` break survived.
- The best test now uses a 5-value hole so that a `bestText` taken from the last accepted candidate differs; on 4 values that break survived.

## Codegen, build, lint

- codegen: not set (`commands.codegen` is empty).
- build: `link-node-modules.sh . && npx next build` passed at the final test state (compiled, 6 static pages).
- lint: `npx tsc --noEmit` reports 0 errors; `npm run lint:dup` finds 0 clones (both runs).
- `git diff --stat origin/main` shows only the 6 new files, with no lockfile or other stray changes.

## Invariant check

- A3 (determinism): upheld.
  - The only randomness is one `seededRandom(options.seed ?? template.seed)` stream per call, used only for pair draws and restart draws.
  - No `Math.random` or clock is used, and there is no module-level state.
  - The engine is untouched.
  - Tests cover it: 'gives identical outcomes...' and the seed test.
- A1 (no game numbers): upheld.
  - The score reads only template directives and `SimulationResult` fields.
  - The constants are search constants: the 50-draw cap from the design, and the mulberry32 parameters.
- A2: not touched; resources and spending are not changed.
- S3 (bounded time): every simulation is counted against the budget. Restart draws are capped at 50. Cache-hit rounds strictly improve on a finite set of scores, so they cannot cycle.

## Unverified assumptions added

None. `optimize.test.ts` mocks `../simulate` as a passthrough to the real `simulateBuildOrder`, with a flag that makes it throw for the engine-exception test. Every other call runs the real engine.

## Defects fixed in code this ticket adds

None found beyond the test fixes listed under Mutation checks.

## Out-of-scope findings

None.

## Notes for review

- The criterion "a one-hole template produces no `pair` candidate" holds by construction and has no test, for the reason given under Mutation checks.
- The age and stall tables in score.test.ts use `it.each<...>([` with a type argument, which `mutation-items.sh` does not list as table rows. I checked each row anyway (rows above).

## Verdict
verdict: needs_review
tip: 10f52f92664d3412f79d738dc1120ce6a1a44f96
