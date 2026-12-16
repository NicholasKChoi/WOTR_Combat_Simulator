# SGS-248 implementer report 13 (Re-spec 4: empty float window)

- Ticket: SGS-248, score build-search candidates and run the seeded optimizer (risk high).
- Branch: `sgs-248-search-score-optimizer`.
- Tip: `dfdf337a3b8798fcc4338693f54864bbc6aa2c26`. One new commit on top of 10f52f9, which still stands as Re-spec 4 says.
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-248-search-score-optimizer`.
- Base: `origin/main` at 441a273, which includes SGS-247. `checkout.sh task` reused the checkout and left the tip at 10f52f9.
- Own-commit check: skipped. The checkout had no `origin/sgs-248-search-score-optimizer` ref before the call (common.md Checkouts, Skips), and the tip did not move.

## What changed

Re-spec 4 asked for one rule change: a float window that holds no sample of the result is rejected as `invalid`. I made only that change, in `search/score.ts`, and added cases to `score.test.ts` and `optimize.test.ts`.

- `scoreSearchResult` now checks the window indices it already builds from `result.times`. There is no 5 s constant. When the window is empty:
  - every `floatAverages[r]` is 0 (no mean over no samples), so `floatPenalty` is 0 too;
  - the rejection is `{kind: 'invalid', reason: 'float window <m:ss> to <m:ss> holds no sample'}`, with the times formatted by `formatMinSec`, the same helper `template.ts` uses for its float-window error;
  - `spendTerms`, `endFloat` and `ages` are still read from the result.
- Rejection order is now: empty window, then age, then stall (`emptyWindow ?? ageRejection(...) ?? stallRejection(...)`).
- The parser and `optimize.ts` are unchanged.

## Files touched (this pass)

- `lib/aoe4-build-order/search/score.ts`: the empty-window rejection, zero float averages for an empty window, `invalid` first in the rejection order, and the `CandidateRejection` doc comment.
- `lib/aoe4-build-order/search/score.test.ts`: three new tests (empty window, one-sample window, empty window before a failing age).
- `lib/aoe4-build-order/search/optimize.test.ts`:
  - The `landscape` helper leaves out its default `#search float` line when the caller passes one, because a template allows only one.
  - The test 'gives no best when every candidate is rejected' is now a two-row `it.each`: an age never reached, and an empty float window.

Whole branch against `origin/main`: the 6 new files under `lib/aoe4-build-order/search/` (920 lines). No other file changed, and there are no lockfile or tool changes.

## Tests run

- `npx vitest run lib/aoe4-build-order/search`: 4 files, 223 passed, 0 failed.
- `npm test` (full suite): 119 files passed and 1 skipped; 3906 tests passed and 2 skipped. The skips are the accepted `blob-build-store.live.test.ts` skip that REPO.md Tooling gaps names.

Invariants the new cases encode:
- An empty window never gives NaN or an accepted score. The whole breakdown is pinned with `toStrictEqual`, and the expected averages and penalty are all 0.
- The other terms of an empty-window result are read from the result.
- A window holding exactly one sample is accepted and averages that one sample.
- `invalid` is reported before `age`.
- Through `searchBuilds`, an empty-window template ends with `best: null` and `bestText: null`, and every candidate is rejected `invalid`. A NaN or otherwise scored candidate becoming best fails it.

No acceptance spec was added or edited.

## Pre-existing tests edited

None on the base. `optimize.test.ts` is new on this branch. Within it I turned one branch test into an `it.each` and extended its helper, as listed above.

## Doc claims

- `score.ts` `CandidateRejection` doc: "Why a candidate lost: no result or no sample in the float window, an age reached late or never, or a step stalled at the end of the run."
  - "no result" is `invalidBreakdown`.
  - "no sample in the float window" is the `emptyWindow` rejection in `scoreSearchResult`.
  - The age and stall cases are `ageRejection` and `stallRejection`.
- `score.test.ts` comment: "7:56 to 7:59 lies between the samples at 7:55 and 8:00; 7:56 to 8:00 holds only the 8:00 sample." This holds because the fixture's `TIMES` is `[0, 475, 480, 900, ...]`.
- `optimize.test.ts` `landscape` comment: "A `#search float` directive replaces the default weight-0 window, since a template allows only one." This holds because `template.ts` rejects a second float line with "second '#search float' line; the first is on line N" (seen when the first version of the new test ran).

## Pinned outputs

- `score.test.ts` 'rejects a float window that holds no sample as invalid...' pins the reason `'float window 7:56 to 7:59 holds no sample'`. The wording is this module's own; the ticket leaves it to the implementer. It comes from the default fixture `result()` and the template line `#search float weight 2 from 7:56 to 7:59`.
- `score.test.ts` 'reports an empty float window before a failing age' pins the same reason.

## Mutation checks

The table was built from the run that printed `at dfdf337a3b8798fcc4338693f54864bbc6aa2c26 abf855f9ac3c3213`. I ran it again at the final tip, which is the same commit, and the hash was the same (`abf855f9ac3c3213`).

How the checks ran:
- Scratch checkout `worktrees/mutate-SGS-248`, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SGS-248 sgs-248-search-score-optimizer sgs-248-search-score-optimizer`. The task checkout was clean and committed, so the scratch held the tip and needed no copy-in commit.
- Provisioning: `run.sh <scratch> "bash .../bin/link-node-modules.sh ."` (the repo's lockfile-hash install; there is no codegen).
- The scratch was created twice. The second time ran the 4 cached-move cases (CB*) that the first session's prefix list left out. Both were removed with `checkout.sh remove`.
- A driver in `/tmp/claude-1000/implementer-SGS-248-13/` did each break: apply it, run `npx vitest run <test file> -t <test name>`, then `git checkout -- <file>` and `git diff --exit-code` before the next break. That is 132 breaks, every one reset, and both scratches showed a clean `git diff` before removal.
- `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` before the first scratch, after the first remove, and after the second remove. The records match.
- I re-ran every item, not only the new ones, because every item after line 89 of `score.test.ts` and line 43 of `optimize.test.ts` moved.
- The age and stall `it.each<...>` tables in `score.test.ts` are not printed by `mutation-items.sh`; their rows are listed anyway.

How to read the table:
- "O" is optimize.ts, "S" is score.ts, "R" is random.ts, and "sim" is `lib/aoe4-build-order/simulate.ts`. Test paths are relative to `lib/aoe4-build-order/search/`.
- Rows marked "claim" carry one claim from the named test's name.

| item | break (file: change) | alternative substituted | failing assertion |
|---|---|---|---|
| random.test.ts:11 test | see claim rows | | random.test.ts:13 |
| claim random.test.ts:11 "mulberry32 sequence of its seed" | R: increment `0x6d2b79f5` to `0x6d2b79f6` | | random.test.ts:13 |
| claim random.test.ts:11 "never reading Math.random" | R: `Math.random()` called before the return | | random.test.ts:14 |
| random.test.ts:13 assertion | R: increment changed | | random.test.ts:13 |
| random.test.ts:14 assertion | R: extra `Math.random()` | | random.test.ts:14 |
| random.test.ts:17 test | see claim rows | | random.test.ts:19 |
| claim random.test.ts:17 "same values for the same seed" | R: module-level call counter mixed into the seed | seed plus call count | random.test.ts:19 |
| claim random.test.ts:17 "different values for another seed" | R: `let state = 1 >>> 0` (seed ignored) | | random.test.ts:20 |
| random.test.ts:19 assertion | R: seed plus call counter | | random.test.ts:19 |
| random.test.ts:20 assertion | R: seed ignored | | random.test.ts:20 |
| random.test.ts:23 test | see claim rows | | random.test.ts:25 |
| claim random.test.ts:23 "value >= 0" | R: final `>>> 0` dropped (signed result) | | random.test.ts:25 |
| claim random.test.ts:23 "value < 1" | R: divide by 2147483648 | | random.test.ts:26 |
| random.test.ts:25 assertion | R: signed result | | random.test.ts:25 |
| random.test.ts:26 assertion | R: divide by 2^31 | | random.test.ts:26 |
| random.test.ts:29 test, claim "two streams from one seed do not affect each other" | R: `state` at module scope, reset per call | shared stream | random.test.ts:33 |
| random.test.ts:33 assertion | R: module-scope state | | random.test.ts:33 |
| score.test.ts:68 test | see claim rows | | score.test.ts:70 |
| claim score.test.ts:68 "spend terms in written order" | S: `[...times].sort((a, b) => a - b).map(` | sorted times | score.test.ts:70 |
| claim score.test.ts:68 "averages float" | S: `mean` drops `/ values.length` | sum, not mean | score.test.ts:70 |
| claim score.test.ts:68 "inclusive window" (start) | S: `time > floatFrom` | exclusive start | score.test.ts:70 |
| claim score.test.ts:68 "inclusive window" (end) | S: `time < floatTo` | exclusive end | score.test.ts:70 |
| claim score.test.ts:68 "inclusive window" (sample just outside not counted) | S: `time >= floatFrom - 5` | | score.test.ts:70 |
| claim score.test.ts:68 "reads the end float" | S: endFloat at `times.length - 2` | | score.test.ts:70 |
| claim score.test.ts:68 "weighted penalty" | S: penalty without `floatWeight *` | | score.test.ts:70 |
| claim score.test.ts:68 "subtracts" | S: `+ floatPenalty` | | score.test.ts:70 |
| score.test.ts:70 assertion | S: sorted times | | score.test.ts:70 |
| score.test.ts:84 test | see claim rows | | score.test.ts:86 |
| claim score.test.ts:84 "penalty of 0 at weight 0" | S: `(floatWeight \|\| 1) *` | | score.test.ts:86 |
| claim score.test.ts:84 "still reports the averages" | S: averages 0 when `floatWeight === 0` | | score.test.ts:86 |
| score.test.ts:86 assertion | S: `(floatWeight \|\| 1)` | | score.test.ts:86 |
| score.test.ts:90 test | see claim rows | | score.test.ts:92 |
| claim score.test.ts:90 "rejects a float window that holds no sample as invalid" | S: empty-window check `window.length === 0 ?` replaced by `false ?` (result accepted, score NaN) | empty window accepted (base behavior) | score.test.ts:92 |
| claim score.test.ts:90 (reason names the window) | S: reason `'empty float window'` | | score.test.ts:92 |
| claim score.test.ts:90 "zero float terms" (averages) | S: averages guard removed, mean over no samples (NaN) | mean over an empty window | score.test.ts:92 |
| claim score.test.ts:90 "zero float terms" (penalty) | S: `floatPenalty = window.length === 0 ? floatWeight : ...` | | score.test.ts:92 |
| claim score.test.ts:90 "other terms read from the result" (spend) | S: spend terms zeroed when the window is empty | | score.test.ts:92 |
| claim score.test.ts:90 "other terms read from the result" (end float) | S: endFloat 0 when the window is empty | | score.test.ts:92 |
| claim score.test.ts:90 (score null; Scope) | S: score computed when the rejection is `invalid` | | score.test.ts:92 |
| score.test.ts:92 assertion | S: empty window accepted | | score.test.ts:92 |
| score.test.ts:106 test | see claim rows | | score.test.ts:110 |
| claim score.test.ts:106 "accepts a float window holding exactly one sample" | S: `window.length <= 1` rejects | one sample treated as empty | score.test.ts:110 |
| claim score.test.ts:106 "averages that sample" | S: `time >= floatFrom - 1` (the 7:55 sample counted too) | | score.test.ts:110 |
| score.test.ts:110 assertion | S: `window.length <= 1` | | score.test.ts:110 |
| score.test.ts:113 test | see rows | | score.test.ts:118 |
| score.test.ts:114 row (15:02, not the next) | S: `findIndex((time) => time >= at)` | next sample | score.test.ts:118 |
| score.test.ts:115 row (15:04, not the nearest) | S: index of the nearest sample | nearest sample | score.test.ts:118 |
| score.test.ts:116 row (15:05, on a sample) | S: `time < at` | strictly before | score.test.ts:118 |
| score.test.ts:118 assertion | S: next-sample lookup | | score.test.ts:118 |
| score.test.ts age table row "accepts ages reached on their deadlines" | S: `reachedAt >= by` | | score.test.ts:132 |
| score.test.ts age table row "rejects an age reached after its deadline" | S: reject only `reachedAt === null` | | score.test.ts:132 |
| score.test.ts age table row "rejects an age never reached" | S: `reachedAt !== null && reachedAt > by` | | score.test.ts:132 |
| score.test.ts age table row "reports the lowest of two failing ages" | S: constraints iterated in reverse | highest age first | score.test.ts:132 |
| score.test.ts:132 assertion | S: `reachedAt >= by` | | score.test.ts:132 |
| score.test.ts:133 assertion | S: returned `ages` all `reachedAt: null` | | score.test.ts:133 |
| score.test.ts stall table row "armed exactly stall seconds before the run ends" | S: `armedAt < latest` | | score.test.ts:154 |
| score.test.ts stall table row "armed a second later" | S: stall end from `template.durationSeconds` | template duration | score.test.ts:154 |
| score.test.ts stall table row "completed step" | S: `status === 'waiting' \|\| status === 'completed'` | | score.test.ts:154 |
| score.test.ts stall table row "in-progress step" | S: `\|\| status === 'in-progress'` | | score.test.ts:154 |
| score.test.ts stall table row "not-reached step" | S: `\|\| status === 'not-reached'` | | score.test.ts:154 |
| score.test.ts stall table row "skipped step" | S: `\|\| status === 'skipped'` | | score.test.ts:154 |
| score.test.ts stall table row "no armedAt at stall 0s" | S: null check dropped (`(armedAt as number) <= latest`) | null compared as a number | score.test.ts:154 |
| score.test.ts stall table row "numeric armedAt at stall 0s" | S: `latest = -Infinity` at stall 0 | 0 s turns the rule off | score.test.ts:154 |
| score.test.ts stall table row "lower of two stalled steps" | S: steps iterated in reverse | last stalled step | score.test.ts:154 |
| score.test.ts stall table row "waiting on nothing" (rejected) | S: `waitingOn !== null &&` added | | score.test.ts:154 |
| score.test.ts stall table row "waiting on nothing" (null carried) | S: `waitingOn ?? 'resources'` | fallback value | score.test.ts:154 |
| score.test.ts:154 assertion | S: `armedAt < latest` | | score.test.ts:154 |
| score.test.ts:157 test | see claim rows | | score.test.ts:162 |
| claim score.test.ts:157 "failing age before a stall" | S: `stallRejection(...) ?? ageRejection(...)` | stall first | score.test.ts:162 |
| claim score.test.ts:157 "score null" | S: score computed when rejected | | score.test.ts:162 |
| claim score.test.ts:157 "every term present" | S: `spendTerms: rejection === null ? spendTerms : []` | | score.test.ts:162 |
| score.test.ts:161 assertion | S: `+ floatPenalty` | | score.test.ts:161 |
| score.test.ts:162 assertion | S: stall first | | score.test.ts:162 |
| score.test.ts:173 test, claim "empty float window before a failing age" | S: `ageRejection(...) ?? emptyWindow ?? stallRejection(...)` | age first | score.test.ts:175 |
| score.test.ts:175 assertion | S: age first | | score.test.ts:175 |
| score.test.ts:180 test | see claim rows | | score.test.ts:182 |
| claim score.test.ts:180 "invalid with the reason" | S: `reason: ''` | | score.test.ts:182 |
| claim score.test.ts:180 "score null" | S: `score: 0` | | score.test.ts:182 |
| claim score.test.ts:180 "zero terms" | S: `spendTerms: []` | | score.test.ts:182 |
| claim score.test.ts:180 "every age unreached" | S: `ages: []` | | score.test.ts:182 |
| score.test.ts:182 assertion | S: `reason: ''` | | score.test.ts:182 |
| score.test.ts:201 test, claim "recomputed from the run's own samples" (window) | S: every sample counted in the window | window ignored | score.test.ts:213 |
| claim score.test.ts:201 (spend times) | S: spend read at the last sample for every time | spend times ignored | score.test.ts:213 |
| score.test.ts:211 assertion | sim: `spent[category].push(0)` | | score.test.ts:211 |
| score.test.ts:212 assertion | sim: `floating[kind].push(0)` | | score.test.ts:212 |
| score.test.ts:213 assertion | S: window ignored | | score.test.ts:213 |
| optimize.test.ts:127 test | see claim rows | | optimize.test.ts:131 |
| claim optimize.test.ts:127 "failed expansion ... invalid" | O: expansion reason `'invalid'` | | optimize.test.ts:131 |
| claim optimize.test.ts:127 "rejected text ... invalid" | O: text reason `'rejected'` | | optimize.test.ts:132 |
| claim optimize.test.ts:127 "counted" | O: `evaluated` leaves out invalid candidates | | optimize.test.ts:133 |
| claim optimize.test.ts:127 "logged" | O: no `onCandidate` for invalid candidates | | optimize.test.ts:134 |
| claim optimize.test.ts:127 "never best" | O: invalid candidates marked improved | | optimize.test.ts:135 |
| optimize.test.ts:130 assertion | O: invalid candidates not pushed | | optimize.test.ts:130 |
| optimize.test.ts:131 assertion | O: expansion reason `'invalid'` | | optimize.test.ts:131 |
| optimize.test.ts:132 assertion | O: text reason `'rejected'` | | optimize.test.ts:132 |
| optimize.test.ts:133 assertion | O: `evaluated` without invalid | | optimize.test.ts:133 |
| optimize.test.ts:134 assertion | O: no log for invalid | | optimize.test.ts:134 |
| optimize.test.ts:135 assertion | O: invalid becomes best | | optimize.test.ts:135 |
| optimize.test.ts:138 test, claim "propagate instead of making the candidate invalid" | O: simulate in try/catch returning `invalidBreakdown` | caught as invalid | optimize.test.ts:141 |
| optimize.test.ts:141 assertion | O: try/catch | | optimize.test.ts:141 |
| optimize.test.ts:149 test | see claim rows | | optimize.test.ts:151 |
| claim optimize.test.ts:149 "start point first" | O: start evaluation removed | | optimize.test.ts:151 |
| claim optimize.test.ts:149 "each hole in order" | O: holes swept in reverse | reverse order | optimize.test.ts:151 |
| claim optimize.test.ts:149 "from the point the previous hole moved to" | O: sweep moves built from the start indices | sweep from start | optimize.test.ts:151 |
| optimize.test.ts:151 assertion | O: values swept last to first | | optimize.test.ts:151 |
| optimize.test.ts:152 assertion | O: `index: candidates.length + 1` | | optimize.test.ts:152 |
| optimize.test.ts:155 test | see claim rows | | optimize.test.ts:157 |
| claim optimize.test.ts:155 "hole by hole" | O: single moves walk holes last to first | | optimize.test.ts:157 |
| claim optimize.test.ts:155 "down before up" | O: `SINGLE_STEPS = [1, -1]` | up first | optimize.test.ts:157 |
| claim optimize.test.ts:155 "restarts the round at the first improvement" | O: round keeps walking the old point's moves | keep walking | optimize.test.ts:157 |
| claim optimize.test.ts:155 "pairs only after every single move" | O: pair draws before single moves | pairs first | optimize.test.ts:157 |
| optimize.test.ts:157 assertion | O: `PAIR_STEPS` reversed | | optimize.test.ts:157 |
| optimize.test.ts:168 assertion | O: restart ends the search `'exhausted'` at once | | optimize.test.ts:168 |
| optimize.test.ts:171 test | see claim rows | | optimize.test.ts:179 |
| claim optimize.test.ts:171 "to an accepted candidate" | O: an accepted challenger does not beat a rejected holder | rejected current kept | optimize.test.ts:179 |
| claim optimize.test.ts:171 "not to a rejected one" | O: a rejected challenger beats a rejected holder | | optimize.test.ts:179 |
| optimize.test.ts:178 assertion | S: stall rule off (`if (false)`) | | optimize.test.ts:178 |
| optimize.test.ts:179 assertion | O: accepted does not beat rejected | | optimize.test.ts:179 |
| optimize.test.ts:182 test | see claim rows | | optimize.test.ts:189 |
| claim optimize.test.ts:182 "neighbour one list index in one hole" | O: `SINGLE_STEPS = [-2, 2]` | | optimize.test.ts:189 |
| claim optimize.test.ts:182 "pair ... each of two holes" | O: second pair hole drawn from all holes | with replacement | optimize.test.ts:189 |
| claim optimize.test.ts:182 "from the current point" | O: current point set to every tried point | last tried point | optimize.test.ts:189 |
| optimize.test.ts:184 assertion | O: no pair draws | | optimize.test.ts:184 |
| optimize.test.ts:189 assertion | O: off-end index wraps | wrap-around | optimize.test.ts:189 |
| optimize.test.ts:195 test | see claim rows | | optimize.test.ts:198 |
| claim optimize.test.ts:195 "exactly ... beat" (equal not improved) | O: `>=` in `beats` | | optimize.test.ts:198 |
| claim optimize.test.ts:195 (rejected never improved) | O: rejected challenger beats a null holder | | optimize.test.ts:198 |
| optimize.test.ts:197 assertion | S: stall rule off | | optimize.test.ts:197 |
| optimize.test.ts:198 assertion | O: `>=` | | optimize.test.ts:198 |
| optimize.test.ts:201 test, claim "local improvement after a restart ... not improved" | O: `improved` against the current point | local acceptance as improved | optimize.test.ts:210 |
| optimize.test.ts:206 assertion | O: no restarts | | optimize.test.ts:206 |
| optimize.test.ts:210 assertion | O: improved against current | | optimize.test.ts:210 |
| optimize.test.ts:215 test | see claim rows | | optimize.test.ts:225 |
| claim optimize.test.ts:215 "rejected restart point the current point" | O: restart point kept only when accepted | discard rejected restart | optimize.test.ts:225 |
| claim optimize.test.ts:215 "until a neighbour of it is accepted" | O: round keeps walking the old point's moves | keep walking | optimize.test.ts:228 |
| optimize.test.ts:221 assertion | O: no restarts | | optimize.test.ts:221 |
| optimize.test.ts:222 assertion | O: neighbour improvement ends the round as a local optimum | | optimize.test.ts:222 |
| optimize.test.ts:225 assertion | O: rejected restart discarded | | optimize.test.ts:225 |
| optimize.test.ts:232 test | see claim rows | | optimize.test.ts:243 |
| claim optimize.test.ts:232 "moves ... to a cached move that beats it" | O: cache hit returns an invalid breakdown | cache hits skipped in acceptance | optimize.test.ts:243 |
| claim optimize.test.ts:232 "without listing" | O: cache hit pushes a copy of the cached candidate | | optimize.test.ts:243 |
| claim optimize.test.ts:232 "or logging it" | O: cache hit calls `onCandidate` | | optimize.test.ts:245 |
| optimize.test.ts:239 assertion | O: no restarts | | optimize.test.ts:239 |
| optimize.test.ts:243 assertion | O: hits never accepted | | optimize.test.ts:243 |
| optimize.test.ts:245 assertion | O: `onCandidate` on hits | | optimize.test.ts:245 |
| optimize.test.ts:252 test | see claim rows | | optimize.test.ts:255 |
| claim optimize.test.ts:252 "each point once" | O: cache always misses | | optimize.test.ts:255 |
| claim optimize.test.ts:252 "logs each candidate once" | O: `onCandidate` twice for improved | | optimize.test.ts:257 |
| claim optimize.test.ts:252 "in order" (same objects) | O: `onCandidate({ ...candidate })` | | optimize.test.ts:258 |
| optimize.test.ts:255 assertion | O: no cache | | optimize.test.ts:255 |
| optimize.test.ts:256 assertion | O: `evaluated` counts every `evaluate` call | | optimize.test.ts:256 |
| optimize.test.ts:257 assertion | O: double log | | optimize.test.ts:257 |
| optimize.test.ts:261 test (rows 1, 7, 60) | O: budget check `>` (all 3 rows fail) | | optimize.test.ts:263 |
| optimize.test.ts:263 assertion | O: `>` budget check | | optimize.test.ts:263 |
| optimize.test.ts:266 test, claim "budget from options over the template" | O: `template.budget` only | | optimize.test.ts:268 |
| optimize.test.ts:268 assertion | O: template budget only | | optimize.test.ts:268 |
| optimize.test.ts:271 test, claim "nothing for a budget of 0" | O: start skips the budget check | | optimize.test.ts:273 |
| optimize.test.ts:273 assertion | O: start free | | optimize.test.ts:273 |
| optimize.test.ts:276 test, claim "budget, not exhausted" | O: grid-full checked before budget | exhausted first | optimize.test.ts:278 |
| optimize.test.ts:278 assertion | O: checks swapped | | optimize.test.ts:278 |
| optimize.test.ts:281 test | see claim rows | | optimize.test.ts:283 |
| claim optimize.test.ts:281 "ends exhausted" | O: exhaustion ends report `'budget'` | | optimize.test.ts:283 |
| claim optimize.test.ts:281 "every point evaluated once" | O: cache always misses | | optimize.test.ts:283 |
| optimize.test.ts:283 assertion | O: `'budget'` for exhaustion | | optimize.test.ts:283 |
| optimize.test.ts:286 test | see claim rows | | optimize.test.ts:292 |
| claim optimize.test.ts:286 "past the safe integer range" | O: grid size `Math.imul(product, size)` | int32 product | optimize.test.ts:292 |
| claim optimize.test.ts:286 "until the budget" | O: budget stop reported `'exhausted'` | | optimize.test.ts:293 |
| optimize.test.ts:292 assertion | O: `Math.imul` | | optimize.test.ts:292 |
| optimize.test.ts:293 assertion | O: budget as exhausted | | optimize.test.ts:293 |
| optimize.test.ts:298 test | see claim rows | | optimize.test.ts:301 |
| claim optimize.test.ts:298 "gives up after 50 evaluated draws" | O: `MAX_RESTART_DRAWS = 51` | cap 51 | optimize.test.ts:301 |
| claim optimize.test.ts:298 "one random value per hole each" | O: two `random()` values per hole | | optimize.test.ts:301 |
| optimize.test.ts:300 assertion | O: last draw returned instead of null | | optimize.test.ts:300 |
| optimize.test.ts:301 assertion | O: cap 51 | | optimize.test.ts:301 |
| optimize.test.ts:304 test, claim "indices of the 50th draw" | O: `MAX_RESTART_DRAWS = 49` | cap 49 | optimize.test.ts:310 |
| optimize.test.ts:310 assertion | O: `Math.round` for `Math.floor` | | optimize.test.ts:310 |
| optimize.test.ts:315 test, claim "a point not evaluated before" | O: restart skips the cache; `isEvaluated` always false | | optimize.test.ts:319 |
| optimize.test.ts:318 assertion | O: no restarts | | optimize.test.ts:318 |
| optimize.test.ts:322 test, claim "before the first simulation" | O: `shouldStop` after simulating | | optimize.test.ts:324 |
| optimize.test.ts:324 assertion | O: `shouldStop` after simulating | | optimize.test.ts:324 |
| optimize.test.ts:327 test, claim "after exactly N simulations" | O: `shouldStop` after simulating | | optimize.test.ts:330 |
| optimize.test.ts:330 assertion | O: `shouldStop` after simulating | | optimize.test.ts:330 |
| optimize.test.ts:333 test | see claim rows | | optimize.test.ts:337 |
| claim optimize.test.ts:333 "once per simulation" | O: `shouldStop` called twice per check | | optimize.test.ts:337 |
| claim optimize.test.ts:333 "never on a cache hit" | O: `shouldStop` before the cache lookup | | optimize.test.ts:337 |
| optimize.test.ts:336 assertion | O: exhaustion as `'budget'` | | optimize.test.ts:336 |
| optimize.test.ts:337 assertion | O: check before cache lookup | | optimize.test.ts:337 |
| optimize.test.ts:340 test, claim "budget, without another shouldStop call" | O: `shouldStop` before budget | stop check first | optimize.test.ts:343 |
| optimize.test.ts:343 assertion | O: checks swapped | | optimize.test.ts:343 |
| optimize.test.ts:346 test, claim "identical outcomes" | O: one module-level `seededRandom(1)` shared | state kept between calls | optimize.test.ts:347 |
| optimize.test.ts:347 assertion | O: shared stream | | optimize.test.ts:347 |
| optimize.test.ts:350 test | see claim rows | | optimize.test.ts:353 |
| claim optimize.test.ts:350 "options.seed over the template seed" | O: `template.seed` only | | optimize.test.ts:354 |
| claim optimize.test.ts:350 (template seed when options has none) | O: `options.seed ?? 1` | | optimize.test.ts:353 |
| optimize.test.ts:353 assertion | O: `options.seed ?? 1` | | optimize.test.ts:353 |
| optimize.test.ts:354 assertion | O: `template.seed` only | | optimize.test.ts:354 |
| optimize.test.ts:359 test | see claim rows | | optimize.test.ts:363 |
| claim optimize.test.ts:359 "first-found highest-scoring" | O: `>=` in `beats` | later equal wins | optimize.test.ts:363 |
| claim optimize.test.ts:359 "its expanded text" | O: `bestText` from every accepted candidate | text of last accepted | optimize.test.ts:365 |
| optimize.test.ts:363 assertion | O: `>=` | | optimize.test.ts:363 |
| optimize.test.ts:365 assertion | O: last accepted text | | optimize.test.ts:365 |
| optimize.test.ts:368 test | see claim rows and rows | | optimize.test.ts:374 |
| claim optimize.test.ts:368 "gives no best" | O: first rejected candidate becomes best (both rows fail) | | optimize.test.ts:374 |
| claim optimize.test.ts:368 "every candidate is rejected" (empty window, no NaN best) | S: score computed when the rejection is `invalid` | scored invalid candidate | optimize.test.ts:374 |
| optimize.test.ts:369 row (age never reached) | S: age rule off (`if (false) return`) | | optimize.test.ts:373 |
| optimize.test.ts:370 row (float window holds no sample) | S: empty-window check off (`false ?`; NaN score, rejection null) | empty window accepted (base behavior) | optimize.test.ts:373 |
| optimize.test.ts:373 assertion | S: empty-window check off | | optimize.test.ts:373 |
| optimize.test.ts:374 assertion | O: first rejected becomes best | | optimize.test.ts:374 |

## Codegen, build, lint

- codegen: not set.
- build: `link-node-modules.sh . && npx next build` passed.
- lint: `npx tsc --noEmit` reports 0 errors, and `npm run lint:dup` finds 0 clones. Test files are included in both.
- `git diff --stat origin/main` shows only the 6 search files.
- There was no stage I could not run, and no acceptance spec.

## Invariant check

- A3: upheld. The change is a pure check on `result.times`, with no new randomness or state. The engine is untouched.
- A1: upheld. The window bounds come from the template and the samples come from the result. There is no 5 s constant.
- A2: not touched.
- S3: unchanged. The new rejection costs no extra simulation.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `search/score.ts` `scoreSearchResult`: a float window with no sample gave NaN averages, a NaN score, and a NaN candidate that could become `best`.
  - Covered in `score.test.ts` by 'rejects a float window that holds no sample as invalid...' and 'accepts a float window holding exactly one sample...'.
  - Covered in `optimize.test.ts` by the 'the float window holds no sample' row.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: dfdf337a3b8798fcc4338693f54864bbc6aa2c26
