# SGS-254 review (4)

- Branch `sgs-254-search-worker`, tip `366fb954eaef5e6a95768b2d96b66321604fcc67`, base `origin/main`. First review of this ticket (full branch diff, not delta mode).
- Scratch: `worktrees/review-sgs-254-search-worker` (removed after this report).

## Blocking findings

- components/apps/aoe4-build-order/search-worker-handler.test.ts:32 - contract (text) - the `HOUSES` comment says "every score occurs twice", but the template it describes scores A = 0, 1 and 2 all at 100, so score 100 occurs six times (probe over the 30-point grid at budget 100: `A0B0..A2B1 = 100`, then `A3 = 150` ... `A14 = 700`, each of those twice). The comment contradicts its own first clause and the data. A comment sentence the diff adds that the code contradicts is always blocking. Direction: replace line 32 with exactly
  `// Scores 100 for A = 0..2 and 50 more per house after that; B changes nothing, so every score occurs at least twice`
  (line 33 stays as it is). Facts kept: score 100 for A = 0..2; 50 more per house after that; B changes nothing; each score repeats (the tie the best test relies on); line 33's "the grid (15 x 2 points) holds 30 accepted candidates".

## Acceptance criteria

1. Issues template posts exactly one `issues` message with the issues and `runId`, no search - **pass**. `search-worker-handler.ts:28-31` posts then returns; test `:92` asserts the whole message list with `toStrictEqual` (a search that ran would add a final `progress` and `done`), recorded break H:29-30 fails at `:97`.
2. Final `progress` then `done` with that same progress; `budget` vs `exhausted`; every message carries `runId` - **pass**. `:47-50`; test `:102` table rows budget 6 (evaluated 6 of 30 points) and budget 100 (evaluated 30), `toBe` identity on `done.progress`, runId over every message.
3. Throttle - **pass**. `:41-43` (`at - lastPostAt < SEARCH_PROGRESS_INTERVAL` returns, so exactly 100 posts); `lastPostAt` starts at `now()` at handler start. Table `:122-128` covers never-advancing (1), full interval per candidate (7), exactly 100 (2), 99 (1), first gap from start (1), gap from previous post (4). I traced each row's expected count against the clock helper; all match.
4. `best` accepted only, score order, ties in evaluation order, capped, text equals expansion - **pass**. `insertBest` `:14-24` (strict `<` keeps ties in arrival order, early return at `BEST_ROWS`, expansion only on entry, throws on a failed expansion). Test `:143` asserts the preconditions (more than `BEST_ROWS` accepted, a tie at the cut, evaluation order differs from score order) and compares indices with a stable sort; `:161` covers a rejected candidate staying out.
5. `rejected` over every evaluated candidate, most common first - **pass**. `rejectionTally(candidates)` imported from `cli-format.ts`, not copied. Test `:172` asserts age > stall > 0 first. Probe: in the FEUDAL run the first rejection seen is `stall` (the less common kind), so an unsorted tally would also fail the test, not only a reversed one.
6. Progress is a snapshot - **pass**. `snapshot()` builds new `best` (row copies) and a new `rejected` array each post; test `:189` compares the live posted objects with `structuredClone`s taken at post time over 41 posts, with a mid-run post that has non-empty `best` and `rejected`.
7. Simulator throws mid-search: `error` with message and `runId`, no `done`, earlier messages kept - **pass**. Catch at `:56-58`; test `:201` (Error and non-Error rows) asserts `['progress','progress','progress','error']`.
8. A3: two clocks give the same final `done` - **pass**. Test `:215` asserts the message counts differ and the `done` messages are strictly equal (evaluated, best, rejected, stoppedBy).
9. `npx tsc --noEmit` passes with the worker entry; `cli-format.test.ts` `rejectionTally` assertions unchanged and pass - **pass**. I ran `tsc` (clean) and `cli-format.test.ts` (passes); the diff does not touch `cli-format.test.ts`.
10. No INVARIANTS.md regressions - **pass** (below).

## Invariants touched

- A1 (game numbers from data): holds. The diff adds only UI constants (`SEARCH_PROGRESS_INTERVAL`, `BEST_ROWS`) and no costs, times or rates.
- A2 (resources never negative): holds. No resource or spend logic touched.
- A3 (same input, same timings): holds. `now()` feeds only the throttle (`:36`, `:41`). The handler passes no `shouldStop`, `seed` or `budget` override (`:37`), so the clock cannot change what the search evaluates. `Date.now` appears only in the worker entry as the injected clock.
- S1-S3: no matching paths touched.

## Contract

- Protocol types and constants in `worker-protocol.ts` match `design/M17.md` Contracts exactly (names, union members, `stoppedBy: 'budget' | 'exhausted'`, 100 and 10). The `handleSearchStart` signature matches the design.
- `rejectionTally` narrowing in `cli-format.ts` is type-only (return type and Map key); the behavior is unchanged.
- The worker entry wires `self.postMessage`, `loadGameData('english')` and `Date.now` as the design states. A data-load throw posts `error` with `runId`. There are no exports.
- Scope: no form model, `search-run.ts`, panel, page, `new Worker`, docs, `ARCHITECTURE.md`, acceptance specs or `next.config.*` changes. No change to `searchBuilds`, `parseSearchTemplate` or the CLI. Nothing touches `golang/`.
- No open question was answered with an invented constant (the ticket lists none, and both constants come from the design).
- Pre-existing tests edited: none.
- Mutation record: `mutation-items.sh check` over `origin/main` with `SGS-254-implementer-3.md` printed nothing (exit 0). I read the claim rows for every test name: each claim has a row whose failing line is an assertion that checks it (for example "ties in evaluation order" uses `<` to `<=`, failing at `:153`, and "at most BEST_ROWS rows" deletes the clamp, failing at `:153`). The later four commits only delete test lines, and the implementer says it re-mapped the failing lines to the final file. I spot-read them, and each is the item's own assertion.
- Doc claims: each item in the implementer's list holds against the code. The one comment it leaves out that is false is the finding above.

## Linter

- `npx tsc --noEmit`: clean. `npm run lint:dup` (jscpd): 0 clones across 234 files. No ESLint config in the repo (REPO.md Tooling gaps).

## Bot reconciliation

- No `reviewBot` CLI or rules file is configured; nothing to reconcile.

## Conventions

- Production files use 2-space indentation, semicolons and a one-line header comment, like `lib/aoe4-build-order/search/cli-format.ts:1` and `components/apps/aoe4-build-order/compare.ts:1`. The test file uses 4-space indentation with no semicolons, like `components/apps/aoe4-build-order/compare.test.ts:1-12` and `lib/aoe4-build-order/search/optimize.test.ts:1-20`.
- The simulator mock follows `optimize.test.ts:9-20` (`vi.hoisted` state plus `vi.mock` with `importOriginal`), as the ticket asks. Templates come from the shared `templateOf` (`lib/aoe4-build-order/search/test-helpers.ts`) and `ENGLISH` (`lib/aoe4-build-order/test-helpers.ts`), with no local copies.
- Cases that differ only in input and expected value are tables (finish, throttle, errors). The shared run setup is the `run` helper.
- No helper, constant or tolerance is copied from another `lib/aoe4-build-order/` module (AoE4 checklist).
- The commits contain no ticket ids, factory pointers or PR numbers, and their author email is the Vercel-team one.

## Correctness

- No inverted condition: the throttle `<` posts on a gap of exactly 100 ms, as specified, and the ranking `<` keeps ties in evaluation order.
- An error thrown inside `onCandidate` (an expansion failure, or a throw from `post`) is not a `SearchEnd`, so `searchBuilds` rethrows it (`optimize.ts:197-199`). The handler's catch then posts it as `error`. No error is swallowed.
- Every payload is plain data (`SearchCandidate` and `ScoreBreakdown` hold no functions or class instances). The test's `structuredClone` of every posted message also shows they are cloneable for `postMessage`.
- No resources, timers or subscriptions are created.

## UI inspection

- Did not run: the diff changes no UI that renders in a browser (no component, style or markup; the worker entry is not mounted by any page).

## Review checklist (REPO.md)

- Every diff: I ran `npx next build` in the scratch, and it passed. It does not reference the worker entry, so the ticket's bundling assumption stays unverified, as the ticket says. No page is touched, so there was no page to load.
- AoE4 build order: no copied helper. No engine rule change, so there is no `docs/aoe4-build-order.md` sentence to check. No UI or layout change.

## Non-blocking notes

- `search-worker-handler.ts:17`: `row.candidate.breakdown.score ?? 0` is never needed, since only accepted (non-null) rows enter `best`. It is harmless.
- `search.worker.ts:10`: `request.type !== 'start'` narrows to `never` under the current single-member request type. It is a guard for later request kinds and harmless.
- `cli-format.ts` imports `saved-builds.ts`, which imports `api-route.ts`, so the worker chunk will include them. Their own headers say they are browser-safe, and the ticket names this import. The page ticket's bundling check is where to confirm it.

## Coverage

- Reviewed: `lib/aoe4-build-order/search/worker-protocol.ts`, `components/apps/aoe4-build-order/search-worker-handler.ts`, `components/apps/aoe4-build-order/search.worker.ts`, `components/apps/aoe4-build-order/search-worker-handler.test.ts`, `lib/aoe4-build-order/search/cli-format.ts` (changed lines plus imports), and the relevant parts of `optimize.ts` and `score.ts`.
- Ran: `tsc`, `lint:dup`, `vitest` on the new test file and `cli-format.test.ts` (72 passed), `next build`, `mutation-items.sh check`, and two throwaway probes in the scratch (FEUDAL rejection order, HOUSES score grid), deleted afterwards.
- Not reviewed: the real Worker runtime and the Next bundling of the entry (nothing mounts it yet; the ticket lists both as unverified assumptions).

## Required fixes

- [ ] components/apps/aoe4-build-order/search-worker-handler.test.ts:32 - (text) replace the line with exactly `// Scores 100 for A = 0..2 and 50 more per house after that; B changes nothing, so every score occurs at least twice` (line 33 unchanged)

## Verdict

verdict: REQUEST_CHANGES
tip: 366fb954eaef5e6a95768b2d96b66321604fcc67
text-only: yes
