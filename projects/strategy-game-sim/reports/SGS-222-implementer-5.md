# SGS-222 implementer report 5

- Ticket: SGS-222 (useSetRuns), branch `sgs-222-use-set-runs`, base `origin/main` (648951e)
- Tip: a696d2150395197f4079847d70ebd28dd2e6a1ac (one commit)
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-222-use-set-runs
- First pass (checkout created fresh, so no own-commit check applied).

## Files touched

- `components/apps/aoe4-build-order/use-set-runs.ts` (new): `createSetRunsController` (cache, per-position entries, in-flight aborts), `useSetRuns` hook, and the `SetRunPosition`, `SetMember`, `SetRunEntry`, `SetRuns` types.
- `components/apps/aoe4-build-order/use-set-runs.test.ts` (new): 22 unit tests.
- `components/apps/aoe4-build-order/auto-run.ts`: `export` added to `readOutcome` and the `Outcome` type. No other change.

## Design notes

- The controller takes `AutoRunDeps` (`catalog`, `post`) and an `onChange(runs)` callback. It exposes `setMembers`, `dispose` and `getRuns`.
- Requests are built with `settledFields` (text conversion and `durationError`) and read with `readOutcome`; nothing is copied.
- Cache key is `JSON.stringify([text, durationSeconds])`. A text that does not convert, or a bad duration, is stored as a cached `failed` answer with no request.
- A 400 is cached when the outcome is `rejected` or `failed` with `status === 400`. Any other failure, including a thrown error, is not cached. The next list that still has the member posts again.
- Staleness is by identity of the in-flight `AbortController` entry, so a `post` that ignores its signal is dropped. A list change aborts only the requests no member needs.
- The hook keys its members effect on `JSON.stringify(members)`. A caller that rebuilds the array every render therefore does not re-post an uncached failure in a loop.
- `onChange` runs only when an entry's status or result identity changes.

## Tests run

- `npx vitest run use-set-runs.test.ts auto-run.test.ts`: passed. `auto-run.test.ts` is unchanged.
- Full `npm test`: 97 files passed, 1 skipped, 3190 tests passed, 15 skipped.
- Invariants encoded:
  - Statuses and results by position.
  - Unavailable, unconvertible and out-of-bounds members make no `post` call.
  - 400 is cached for rejection JSON, unparseable and empty-issues bodies. 500 and thrown errors are not cached.
  - Cache key is text plus duration, not position or name.
  - Same build shared in flight.
  - Abort only what no member needs; late replies are dropped.
  - Dispose.
  - `onChange` only on a real change.
  - No controller and no `fetch` during render.
- No acceptance spec file added or edited.
- Pre-existing tests edited: none.

## Doc claims

- Comment in `use-set-runs.ts`, `answerOf`: "A 400 is a verdict on the build itself and is cached; any other failure may pass, so it is retried." Backed by `answerOf`, `cached: outcome.kind === 'rejected' || outcome.status === 400`.
- Comment in `send`: "Staleness is by identity of the in-flight entry, not by AbortError: a post that ignores its signal still resolves." Backed by `isLatest = () => inflight.get(key) === abort`; the test "aborts a request no member needs..." uses a `post` that ignores its signal.
- Comment on `useSetRuns`: "The controller is created in an effect, never during render, so the prerendered HTML and the first client render come from the empty initial state and nothing is posted before hydration." Backed by the creation `useEffect`; the `renderToStaticMarkup` test.
- Comment on `signature`: "Keyed by content so a caller that rebuilds the array each render does not repost a failed request." Backed by the `[signature]` effect dependency.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` line used: `at a696d2150395197f4079847d70ebd28dd2e6a1ac ec5a86fe0f6db91d`. A re-run at the final tip prints the same hash, so no rebuild was needed.

The breaks ran in the `mutate-SGS-222` scratch, with `link-node-modules.sh .` as provisioning. `codegen` is not set. The scratch was removed afterwards, and its `git diff --exit-code` was clean after the last break.

`tree-record.sh` on the task checkout before and after: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (they match).

"Row" means a table row of an `it.each`. Failing lines are in `use-set-runs.test.ts`, and each is the item's own assertion.

| item (test line) | break (use-set-runs.ts) | failing line |
|---|---|---|
| 58 test, 61 | new request returns `FAILED` instead of `RUNNING` (entryFor) | 61 |
| 62 | `send` called twice | 62 |
| 64 | ok entry `result: null` (answerOf) | 64 |
| 67 test, 70 | unavailable member reported `FAILED` | 70 |
| 71 | unavailable branch calls `deps.post` | 71 |
| 74 test, row 75 (unconvertible text) | request built ignoring the conversion result (only `durationError` checked) | 83 |
| row 76 (fractional) | duration `Math.trunc` | 83 |
| row 77 (below bound) | duration `Math.max(d, 60)` | 83 |
| row 78 (above bound) | duration `Math.min(d, 3600)` | 83 |
| row 79 (NaN) | NaN replaced by 1200 | 83 |
| 83 (all rows) | answerOf failed entry is `RUNNING` | 97 and 112 (400 and 500 tests; the 83 assertion is covered by the row breaks above) |
| 84 (all rows) | `request === null` branch also calls `deps.post` | 84 |
| 89 test, row 90 (rejected 400) | cached only when `failed` with status 400 (rejected kind not cached) | 100 |
| rows 91, 92 (unparseable and empty-issues 400) | cache keyed on `outcome.kind === 'rejected'` (the rejected alternative) | 100 |
| 97 | failed entry reported `RUNNING` | 97 |
| 100 | same as row 90 and rows 91/92 breaks | 100 |
| 101 | cached answer still calls `deps.post` | 101 |
| 104 test, row 105 (500) | `outcome.status !== null` cached | 114 |
| row 106 (thrown) | catch outcome `status: 400` | 114 |
| 112 | failed entry reported `RUNNING` | 112 |
| 114 | every failure cached (`cached: true`) | 114 |
| 115 | new request returns `FAILED` | 115 |
| 120 test, 126 | `answers.set` never run | 126 |
| 128 | key by position, and key by name (both) | 128 |
| 129 | cached answer still posts | 129 |
| 132 test, 135 | in-flight sharing removed | 135 |
| 136 | request duration hard-coded `'1200'` | 136 |
| 139 | reply applied to the first position only | 139 |
| 148 test, 152 | no `abort.abort()` on list change | 152 |
| 154 | `isLatest = () => !disposed` and reply applied to every keyed position | 154 |
| 157 test, 162 | dropped request left in `inflight` | 162 |
| 164 | `isLatest = () => inflight.has(key)` (presence, not identity) | 164 |
| 166 | ok result nulled | 166 |
| 169 test, 173 | in-flight sharing removed (re-post) | 173 |
| 174 | needed requests aborted but not deleted | 174 |
| 176 | `isLatest = () => !inflight.has(key)` (reply ignored) | 176 |
| 181 test, 186 | dispose does not abort | 186 |
| 189 | no `disposed` guard in `setMembers` | 189 |
| 190 | `inflight.clear()` removed from dispose | 190 |
| 195 test, 200 | positions above 2 collapse onto 2 | 200 |
| 206 | `commit({ ...runs, ...next })` keeps stale positions | 206 |
| 214 test, 218 | `onChange(next)` called twice | 218 |
| 222 | change suppression (`sameRuns`) removed | 222 |
| 225 test, 228 | `sameRuns` treats an empty previous as same | 228 |
| 230 | `sameRuns` always true (`true \|\| ...`) | 230 |
| 233 | result comparison removed from `sameRuns` (result-only change) | 233 |
| 234 | `onChange` called twice | 234 |
| 243 test, 246 | `useState({ 1: RUNNING })` initial state | 246 |
| 247 | initial state seeded from members during render | 247 |
| 248 | `fetch` called during render | 248 |

Rejected alternatives were run as working implementations: the cache keyed on the `rejected` outcome kind, the cache keyed on position, and the cache keyed on name.

## Codegen, build, lint

- Codegen: not set.
- `npx next build`: succeeded.
- Lint (`npx tsc --noEmit && npm run lint:dup`): zero errors, 0 clones.
- Full unit suite: passed (see above).
- `git diff --stat origin/main` shows only the three files above.

## Invariant check

- A1, A2 and A3 are unaffected. The module reads no game numbers, runs no engine, and has no randomness or clock dependence. Duration bounds come from `durationError` in `auto-run.ts`.
- S1: imports only from the same app and `lib/aoe4-build-order`.

## Unverified assumptions added

None beyond the ticket's. The fakes are the `post` dependency in unit tests and a stubbed `fetch` in the render test.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: a696d2150395197f4079847d70ebd28dd2e6a1ac
