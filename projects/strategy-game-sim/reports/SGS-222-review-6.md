# SGS-222 review 6

- Branch `sgs-222-use-set-runs`, tip a696d2150395197f4079847d70ebd28dd2e6a1ac, base `origin/main` (not stacked). Full review.
- Scratch: `worktrees/review-sgs-222-use-set-runs` (removed after this report).
- Diff: `components/apps/aoe4-build-order/use-set-runs.ts` (new, 169 lines), `use-set-runs.test.ts` (new, 250 lines), `auto-run.ts` (`export` added to `Outcome` and `readOutcome`, nothing else).

## Blocking findings

None.

## Acceptance criteria

1. Pass. Controller unit test with a fake `post`: test at `use-set-runs.test.ts:58` covers running with a null result, then ok with the reply's result; `:67` covers unavailable with a null result and no post; the `it.each` at `:74` covers unconvertible text plus four bad durations (fractional, below the bound, above the bound, NaN), each failed with no post. Each row has its own break in the record.
2. Pass. `:89` (three 400 rows: rejection JSON, unparseable body, empty `issues`) asserts failed, then cached (`post` called once after re-adding at another position). `:104` (500, thrown) asserts failed and a new post for a later list. The cache-on-`rejected`-kind alternative was run as a working implementation and fails rows 91/92 at `:100`. `answerOf` (`use-set-runs.ts:60-63`) keys on `outcome.status === 400` or the `rejected` kind.
3. Pass. `:120` covers remove and re-add, and a move to another position under a new name, with no new post. `:132` covers two members sharing one post, with a third at a different duration getting its own. Key-by-position and key-by-name breaks both fail at `:128`.
4. Pass. `:148` asserts the abort and that a late reply from a signal-ignoring `post` changes no output. `:157` asserts a re-added key gets a fresh post and the old reply is dropped, which catches presence-instead-of-identity staleness. `:169` asserts a still-needed request is not aborted or re-posted and its reply is applied.
5. Pass. `:181` covers the abort on dispose, no `onChange` after a late reply, and no post for a list set after dispose.
6. Pass. `:195`: position 1 unavailable with 2 and 3 present gives keys 1, 2 and 3 with their own results; dropping 2 removes only that entry.
7. Pass (see note 1). `:243` renders through `renderToStaticMarkup` with a stubbed `fetch`: `{}` for an empty list, `{}` for a non-empty list, and no `fetch` call.
8. Pass. `:214` asserts zero `onChange` calls for an identical list and for a name-only change. `:225` asserts calls on status changes and on a result-only change (`:233`).
9. Pass. I ran `npx tsc --noEmit` clean and `npm run lint:dup` (exit 0, 0 clones) in the scratch. `auto-run.test.ts` is unchanged in the diff and passes (122 tests across both files).
10. Pass. No invariant regressions (below).

## Invariants touched

- A1 holds. The module has no cost, time or rate literal. Duration bounds come from `durationError` (`SIM_INPUT_BOUNDS`) through `settledFields`.
- A2 holds. Nothing here touches the engine.
- A3 holds. There is no randomness and no clock in the simulation path. The controller has no timers.
- S1 holds. Imports come only from `components/apps/aoe4-build-order/` and `lib/aoe4-build-order/`.
- S3 holds. No new server input. The member duration goes through the existing bounds before any request.

Spec checklist:
- Contracts: `useSetRuns` matches design/M14.md:45, and no Key surfaces name conflicts.
- Scope: no Out-of-scope item is implemented, and nothing under `golang/` is touched.
- Open questions: no open question is answered with an invented constant.
- Naming: the names state intent.
- A1-A3: as above.

## Mutation record check

- `mutation-items.sh <scratch> origin/main` prints `at a696d215... ec5a86fe0f6db91d`, which matches the hash quoted in implementer-5's Mutation checks. There is no acceptance-test report for this ticket.
- Every printed item has a row whose failing line is the item's own, with one exception: the row for assertion `:83` lists `:97`/`:112`. Assertion `:83` is still matched by the five row breaks for `:75`-`:79`, which each fail at `:83`.
- Rejected alternatives (cache on `rejected` kind, key by position, key by name) were run as working implementations.
- No pre-existing test is edited.

## Doc claims

All four comments in implementer-5's list hold against the code:
- `use-set-runs.ts:59`: a 400 is cached and any other failure is retried.
- `:78`: staleness is by entry identity, not by `AbortError`.
- `:145-146`: the controller is created in an effect.
- `:152`: the members effect is keyed by content.

No other comment is added.

## Bot reconciliation

No `reviewBot` CLI or rules file is configured.

## Non-blocking notes

1. Criterion 7 says the test "fails if the controller is created ... during render". `createSetRunsController` posts nothing at construction (`use-set-runs.ts:65-71`), so a render-time creation that never calls `setMembers` in render cannot be observed by `renderToStaticMarkup`. The test does catch the realistic wrong implementations: a post in render (`:248`) and state seeded in render (`:247`). It needs no change.
2. `use-set-runs.ts:156` repeats the `post` adapter from `use-auto-run.ts:23` word for word, `?? 0` default included. A `postSimulateRequest(request, signal)` in `simulate-client.ts` would give one place to change. It is below the jscpd threshold.
3. `use-set-runs.test.ts:18-51` re-declares `reply`, `settle`, `result`, `Call` and the `setup` shape from `auto-run.test.ts:34-70`. These are file-local in both, not a shared helper, so this is not a convention break. A shared test helper could serve both files later. The render test stubs `fetch` with `vi.stubGlobal` rather than `stubFetch` from `fetch-test-helpers.ts`, which is equivalent here.
4. `use-set-runs.ts:150` writes `latest.current = members` during render. `use-auto-run.ts` updates its `previous` ref inside the effect instead. This works, but reading the members from `signature` inside the effect, or updating the ref in the effect, would avoid writing a ref during render.
5. The `answerOf` comment (`:59`) says a non-400 failure "is retried". That is true, but it happens only when a later member list contains the member: the hook keys on content, so it is not automatic. A reader might expect a retry loop.

## Coverage

- Read in full: `use-set-runs.ts`, `use-set-runs.test.ts`, `auto-run.ts`.
- Siblings compared: `use-auto-run.ts`, `simulate-client.ts`, `auto-run.test.ts:1-80`, `fetch-test-helpers.ts`.
- Ran in the scratch: lint (`tsc` plus `lint:dup`), vitest on `use-set-runs.test.ts` and `auto-run.test.ts` (pass), and `npx next build` (exit 0).
- REPO.md Review checklist:
  - Every diff: build run. No page is touched (the hook is not wired yet), so no page was loaded.
  - AoE4 section: no `lib/aoe4-build-order/` helper is copied, no doc sentence changed, and no UI changed.
- UI inspection did not run because the diff changes no rendered UI.
- LSP was not available. I traced callers by reading: `readOutcome` and `Outcome` only gained `export`, so no caller changes.

## Verdict
verdict: APPROVE
tip: a696d2150395197f4079847d70ebd28dd2e6a1ac
