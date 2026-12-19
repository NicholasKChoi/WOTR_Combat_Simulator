# SGS-254 implementer report (5)

Rework 1 (text): the one Required fix is applied.

- Ticket: SGS-254, branch `sgs-254-search-worker`, base `origin/main`
- Tip: `939de52437000d3857b992b07cf03a19381fb5c8` (one commit on top of `366fb954`)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-254-search-worker`

## Rework checklist

- [x] `components/apps/aoe4-build-order/search-worker-handler.test.ts:32` - comment now reads `// Scores 100 for A = 0..2 and 50 more per house after that; B changes nothing, so every score occurs at least twice` (line 33 unchanged).

## Files touched

- `components/apps/aoe4-build-order/search-worker-handler.test.ts`: one comment line (32) reworded. No code, assertion, or test changed. Everything else from report 3 stands (`worker-protocol.ts`, `search-worker-handler.ts`, `search.worker.ts`, `cli-format.ts` type-only narrowing).

## Tests

Comment-only change; line numbers are unchanged. The full test, tsc, and lint results from report 3 stand for the code; no code changed. I did not re-run them.

## Pre-existing tests edited

None.

## Doc claims

`search-worker-handler.test.ts:32` "so every score occurs at least twice": `HOUSES` repeats `A + 0 * B`, B in 0..1, so each A yields two points with the same score; score 100 occurs six times (A = 0..2), so "at least twice" holds.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` run: `at 939de52437000d3857b992b07cf03a19381fb5c8 0cabdfac42ed653b`.

The item list is identical to the one of report 3 (same lines and texts); the only diff since is a comment on line 32 that is not an item, so the breaks and failing lines below are those run for report 3 and remain valid. Test file `T` = `components/apps/aoe4-build-order/search-worker-handler.test.ts`; handler `H` = `components/apps/aoe4-build-order/search-worker-handler.ts`.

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

The breaks ran in the scratch `mutate-sgs-254` for report 3 (provisioned with `bin/link-node-modules.sh .`; no codegen), each reset with `git checkout -- <file>` and `git diff --exit-code`. `tree-record.sh` before and after matched (hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`, empty status) at that run. This pass made no break and created no scratch, since only a comment changed; the mutation-items run above shows the same items.

## Codegen, build, lint

No code changed in this pass; results of report 3 stand (codegen none; `tsc`, `lint:dup`, `next build` passed).

## Invariant check

Unchanged from report 3 (A1, A2, A3 upheld).

## Unverified assumptions

None added.

## Defects fixed in code this ticket adds or changes

None.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 939de52437000d3857b992b07cf03a19381fb5c8
