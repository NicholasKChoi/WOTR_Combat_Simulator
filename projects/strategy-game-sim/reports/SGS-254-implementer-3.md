# SGS-254 implementer report (3)

- Ticket: SGS-254, branch `sgs-254-search-worker`, base `origin/main` (53133dbb)
- Tip: `366fb954eaef5e6a95768b2d96b66321604fcc67` (5 commits on the base; one feature commit, four test-trim commits)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-254-search-worker`

## Files touched

- `lib/aoe4-build-order/search/worker-protocol.ts` (new): `SearchWorkerRequest`, `SearchWorkerMessage`, `SearchProgress`, `SEARCH_PROGRESS_INTERVAL` (100), `BEST_ROWS` (10); type-only imports.
- `components/apps/aoe4-build-order/search-worker-handler.ts` (new): `handleSearchStart`; parse, issues-or-search, throttled progress, snapshots, best list, error catch.
- `components/apps/aoe4-build-order/search.worker.ts` (new): `self.onmessage` wires `handleSearchStart` to `self.postMessage`, `loadGameData('english')`, `Date.now`; a load throw posts `error` with the request's `runId`.
- `components/apps/aoe4-build-order/search-worker-handler.test.ts` (new): 16 Vitest tests.
- `lib/aoe4-build-order/search/cli-format.ts`: `rejectionTally` return and map key typed `CandidateRejection['kind']` (type-only; no behavior change).

## Tests

- `npx vitest run search-worker-handler.test.ts`: 16 passed.
- `npm test` (full suite): 124 files passed, 1 skipped; 4054 passed, 2 skipped (the 2 `BLOB_LIVE` skips named in REPO.md Tooling gaps). `cli-format.test.ts` `rejectionTally` assertions untouched and passing.
- Invariants encoded: issues path posts exactly one message; final `progress` is the same object as `done.progress`; `stoppedBy` is `budget` vs `exhausted`; throttle (never, every candidate, exactly 100 ms, 99 ms, first gap from handler start, gap from previous post); `best` accepted-only, score order, ties in evaluation order, capped at `BEST_ROWS`, text equals `expandSearchTemplate`; `rejected` counts over all evaluated candidates, most common first; posted messages are snapshots (compared with a `structuredClone` taken at post time); error with message, runId, no `done`, earlier progress kept, non-`Error` via `String`; same final `done` under two clocks (A3).
- Gate notes handled: the rejection test uses a template with two kinds of different counts (age and stall); the throw test uses a clock advancing 100 ms per candidate, so 3 progress messages precede the error.
- No acceptance spec files added or edited.

## Pre-existing tests edited

None.

## Doc claims

Doc comments I added, each checked against the code:
- `worker-protocol.ts` "Up to `BEST_ROWS` accepted candidates, best score first, with their expanded build text." - `insertBest` in `search-worker-handler.ts`.
- `worker-protocol.ts` "Milliseconds between progress posts." - used as the gap in `onCandidate` (`search-worker-handler.ts:42`).
- `insertBest` doc: "Inserts an accepted candidate after every row with an equal or higher score and drops rows past `BEST_ROWS`; the text is expanded only when the candidate enters." - `findIndex` uses strict `<`, early return at `at >= BEST_ROWS`, `expandSearchTemplate` after it.
- `handleSearchStart` doc: "every posted message carries its `runId`, and any throw becomes one `error` message." - all five `post` calls use `request.runId`; the catch posts once. A throw from the `post` callback itself inside the catch would propagate (the worker entry's own catch handles a load throw only).

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` run: `at 366fb954eaef5e6a95768b2d96b66321604fcc67 9175b4ab3f66b428`.

Test file `T` = `components/apps/aoe4-build-order/search-worker-handler.test.ts`; handler `H` = `components/apps/aoe4-build-order/search-worker-handler.ts`. The break column names the change; the last column is the assertion line that failed. Breaks ran at tips between the first and last commit; the later commits only deleted test lines, and the failing lines below are at the final tip (verified by remapping; the line a break failed on was re-read against the final file).

| Item | Break (file:line, change) | Alternative / note | Failing line |
|---|---|---|---|
| components/apps/aoe4-build-order/search-worker-handler.test.ts:92 | H:29-30 drop the `return` after posting issues, so the search path continues | search runs anyway | components/apps/aoe4-build-order/search-worker-handler.test.ts:97 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:92 posts one issues message and nothing else | same break (the single-element array) | | components/apps/aoe4-build-order/search-worker-handler.test.ts:97 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:95 | template.ts: `if (state.issues.length > 0) return { ok: false` -> `if (false)` | parse reports no issues | components/apps/aoe4-build-order/search-worker-handler.test.ts:95 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:97 | H:29-30 as above | | components/apps/aoe4-build-order/search-worker-handler.test.ts:97 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:102 | H:50 `progress` -> `snapshot()` in done | | components/apps/aoe4-build-order/search-worker-handler.test.ts:110 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:102 ends with progress then done | H:50 `progress: snapshot()` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:110 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:102 stopped by %s | H:50 `stoppedBy` fixed to the other value | each rejected alternative | components/apps/aoe4-build-order/search-worker-handler.test.ts:109 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:103 | H:50 `stoppedBy: 'exhausted'` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:109 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:104 | H:50 `stoppedBy: 'budget'` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:109 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:109 | H:50 `stoppedBy` fixed | | components/apps/aoe4-build-order/search-worker-handler.test.ts:109 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:110 | H:50 `progress: snapshot()` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:110 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:111 | H:35 `evaluated: candidates.length + 1` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:111 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:112 | H:35 `budget: candidates.length` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:112 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:113 | H:44 progress `runId: 0` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:113 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:122 | H:42 `if (false) return` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:123 | H:42 `if (false) return` (every candidate posts) | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:124 | H:42 `return` always (none posts mid-run) | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:125 | H:42 `<` -> `<=` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:126 | H:42 `< INTERVAL - 1` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:127 | H:36 `lastPostAt` from 0 instead of `now()` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:128 | H:43 delete `lastPostAt = at` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:131 | H:35 `evaluated: candidates.length + 1` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:131 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:132 | H:42 breaks above | | components/apps/aoe4-build-order/search-worker-handler.test.ts:132 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:143 | H:17-18 append instead of ranked insert | evaluation order instead of score | components/apps/aoe4-build-order/search-worker-handler.test.ts:153 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:143 best score first | H:17-18 append | | components/apps/aoe4-build-order/search-worker-handler.test.ts:153 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:143 ties in evaluation order | H:17 `<` -> `<=` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:153 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:143 at most BEST_ROWS rows | H:23 delete the clamp | | components/apps/aoe4-build-order/search-worker-handler.test.ts:153 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:143 each with its expanded text | H:20 expand `best[0]`'s point | | components/apps/aoe4-build-order/search-worker-handler.test.ts:157 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:143 accepted candidates only | H:16 rejected candidates enter | see components/apps/aoe4-build-order/search-worker-handler.test.ts:161 | components/apps/aoe4-build-order/search-worker-handler.test.ts:166 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:147 | optimize.ts `options.budget ?? 5` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:147 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:148 | optimize.ts `breakdown.score += this.candidates.length / 1000` (no ties) | | components/apps/aoe4-build-order/search-worker-handler.test.ts:148 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:150 | optimize.ts score `1000 - 10 * floor(index / 2)` (evaluation order is score order, ties kept) | | components/apps/aoe4-build-order/search-worker-handler.test.ts:150 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:153 | H:17-18 append | | components/apps/aoe4-build-order/search-worker-handler.test.ts:153 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:157 | H:20 expand `best[0]`'s point | | components/apps/aoe4-build-order/search-worker-handler.test.ts:157 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:161 | H:16 rejected candidates enter `best` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:166 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:165 | score.ts age and stall rejections disabled | | components/apps/aoe4-build-order/search-worker-handler.test.ts:165 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:166 | H:16 `candidate.index === 1` skipped | | components/apps/aoe4-build-order/search-worker-handler.test.ts:166 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:167 | H:16-17 index 2 (rejected) enters, index 1 (accepted) skipped, length stays equal | | components/apps/aoe4-build-order/search-worker-handler.test.ts:167 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:172 | H:35 `rejectionTally(best.map(row => row.candidate))` | counts from `best` only | components/apps/aoe4-build-order/search-worker-handler.test.ts:181 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:172 counts every evaluated candidate | H:35 `rejectionTally(best...)` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:181 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:172 most common first | H:35 `.reverse()` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:181 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:176 | score.ts age rejection disabled | | components/apps/aoe4-build-order/search-worker-handler.test.ts:176 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:177 | optimize.ts: accepted candidate A=2 turned into an `invalid` rejection | | components/apps/aoe4-build-order/search-worker-handler.test.ts:177 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:180 | H:35 `evaluated: candidates.length + 1` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:180 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:181 | H:35 `.reverse()`, `.slice(0, 1)`, `rejectionTally(best...)` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:181 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:189 | H:35 `best` posted as the live array | | components/apps/aoe4-build-order/search-worker-handler.test.ts:196 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:189 later candidates do not change it | H:35 live `best` array | | components/apps/aoe4-build-order/search-worker-handler.test.ts:196 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:193 | H:42 `return` always (no mid-run post) | | components/apps/aoe4-build-order/search-worker-handler.test.ts:193 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:194 | H:35 `evaluated: Math.min(candidates.length, 5)` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:194 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:195 | H:35 `rejected: []` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:195 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:196 | H:35 `best` live array | | components/apps/aoe4-build-order/search-worker-handler.test.ts:196 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:201 | H:58 `String(error)` for every value | | components/apps/aoe4-build-order/search-worker-handler.test.ts:209 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:201 posts the message of %s | H:58 `(error as Error).message` / `String(error)` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:209 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:201 no done | H:58 also posts a `done` after the error | | components/apps/aoe4-build-order/search-worker-handler.test.ts:208 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:201 keeping the earlier messages | H:42 `return` always (no progress before the throw) | | components/apps/aoe4-build-order/search-worker-handler.test.ts:208 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:202 | H:58 `String(error)` for every value | | components/apps/aoe4-build-order/search-worker-handler.test.ts:209 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:203 | H:58 `(error as Error).message` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:209 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:208 | H:58 extra `done` after the error | | components/apps/aoe4-build-order/search-worker-handler.test.ts:208 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:209 | H:58 `runId: 0` in the error | | components/apps/aoe4-build-order/search-worker-handler.test.ts:209 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:210 | H:44 progress `runId: 0` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:210 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:215 | H:37 `shouldStop: () => now() > 5000 + 3 * INTERVAL` | clock changes the search | components/apps/aoe4-build-order/search-worker-handler.test.ts:220 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:215 same candidates whatever the clock | H:37 `shouldStop` break | | components/apps/aoe4-build-order/search-worker-handler.test.ts:220 |
| claim components/apps/aoe4-build-order/search-worker-handler.test.ts:215 clock only changes the progress count | H:42 `if (false) return` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:219 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:219 | H:42 `if (false) return` | | components/apps/aoe4-build-order/search-worker-handler.test.ts:219 |
| components/apps/aoe4-build-order/search-worker-handler.test.ts:220 | H:37 `shouldStop` break | | components/apps/aoe4-build-order/search-worker-handler.test.ts:220 |

Checks ran in the scratch `mutate-sgs-254` (`checkout.sh scratch`, branch `sgs-254-search-worker`), never in the task checkout; each break was reset with `git checkout -- <file>` plus `git diff --exit-code` (printed `RESET-OK` every time). Test files were copied into the scratch as test edits landed (task-checkout test-only trims, not breaks). Provisioning: `bash .../bin/link-node-modules.sh .` in the scratch; no codegen configured. `tree-record.sh` on the task checkout at the final tip before removing the scratch: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status; after removal: identical. (An early record before the test trims also read `6d9b3f28...` with an empty status after the first commit.) Checks removed: one assertion the issues path cannot fail (`engine.calls` after an issues run), one subsumed by the next (`last?.type`), one identity check subsumed by the clone comparison, one comment.

## Codegen, build, lint

- codegen: none configured.
- `npx tsc --noEmit && npm run lint:dup`: pass, 0 clones (run on the production code before the test trims; `tsc` re-run after the last edit to the test file that changed imports: pass).
- `npx next build`: passed (it does not reference the worker entry; the bundling assumption stays unverified).

## Invariant check

- A1: no game numbers in the new code; `SEARCH_PROGRESS_INTERVAL` and `BEST_ROWS` are UI constants.
- A2: no resource logic touched.
- A3: the handler reads `now()` only to decide when to post; passes no `shouldStop`, seed or budget override; test `T:215` shows equal `done` under two clocks.

## Unverified assumptions

Ticket's list unchanged. Behavior I relied on that the tests fake or cannot reach: `outcome.stoppedBy === 'stopped'` cannot happen because no `shouldStop` is passed; the handler throws (posted as `error`) rather than narrowing with a cast, and no test reaches that line.

## Defects fixed in code this ticket adds or changes

None found beyond the test trims above.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 366fb954eaef5e6a95768b2d96b66321604fcc67
