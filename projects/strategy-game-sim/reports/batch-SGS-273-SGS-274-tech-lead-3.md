# Tech-lead gate: batch SGS-273-SGS-274

## Decision

No blockers and no untested hotspots. Both branches were pushed and opened as draft PRs. Both tasks are standalone onto `main`, so there is no stack between them.

1. SGS-273: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/281, base `main`, new, head `4b9bb90ae70f9f665f31ea8916a55fc1068d5756`

## Merge risk
**high** - a new unauthenticated read that enumerates every stored set and must keep each set's secret fields out of the body, plus a shared per-store cache with a race guard against concurrent set writes (new concurrency)

## Review focus
- [`lib/aoe4-build-order/build-set-list.ts:89-105`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/281/files#diff-8bd40128dcf5f7c259b1e48e4ea1dfbbae221151b34736113a116d3ba8f07a6fR89-R105) - if a set summary ever starts spreading the stored record, the public list leaks every set's `secretHash` (and any extra stored field) to anyone - check the summary is still built from named fields only - pinned by [`lib/aoe4-build-order/build-set-list.test.ts`: carries no secret hash, edit secret, revision or game patch anywhere in the body](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/281/files#diff-4c64c6f9395369c4ff9515df957385decc1a7538c26e1d2c65b9689be02aa075R96-R103)
- [`lib/aoe4-build-order/build-set-list.ts:115-137`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/281/files#diff-8bd40128dcf5f7c259b1e48e4ea1dfbbae221151b34736113a116d3ba8f07a6fR115-R137) - a list that was reading when a create or PUT cleared the cache could write its stale result back, so a new or renamed set stays hidden for 60 s - check the clear count is read before `listSetIds` and compared before the cache write, including when the clear found no entry - pinned by [`lib/aoe4-build-order/build-sets-routes.test.ts`: does not cache a cold fill held in %s while %s clears the cache](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/281/files#diff-a6660ec1371d424f2b84cecc9e52cfc3d0be83da1f70a5ac1c16e0de0e8a35c0R536-R571)
- [`lib/aoe4-build-order/blob-build-store.ts:146-156`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/281/files#diff-8983ebf0bbbd836e2f0138a9c6ca563aa1f654536775f0d33bd73e759486423dR146-R156) - on the real Blob service, a paging or `uploadedAt` behavior the fake does not model would drop sets from the list or order them wrongly in production - check the loop follows `cursor` until `hasMore` is false and sorts after reading every page - pinned by [`lib/aoe4-build-order/blob-build-store.test.ts`: follows the cursor across pages of this env prefix and orders the ids by uploadedAt, newest first](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/281/files#diff-6375c5c56e9e5cc963070a4329abb7ed759574425ad034b72088afc40a8d3ce4R339-R360)

2. SGS-274: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/282, base `main`, new, head `92f677d5697dae0975baae80ba34dd34e91e2df6`

## Merge risk
**low** - only browser-side code and its own new localStorage key change; a revert undoes it (a leftover key is ignored), no API, schema or `criticalPaths` symbol is touched, and unit and Playwright tests pin the storage, ordering, Forget, 404 and cross-tab rules

## Review focus
No hotspots: a client-only list with no server effect. The shared `list-storage.ts` refactor keeps the My sets and My builds tests passing unchanged, and the opened-sets rules (backup before rewrite, dedupe, cap, order after My sets, Forget, 404 removal, the cross-tab re-read) each have a unit or Playwright test that fails when the rule breaks.

Both PR bodies were set with `pr.py body` ("body #281 rewritten", "body #282 rewritten"). Neither ticket names a GitHub issue, so neither body has an issue line. Only #281 has Preview checks: the ticket's Unverified assumptions about Blob `list` and the Blob JSON parse error. SGS-274 has `Unverified assumptions: none`.

## What I reviewed

- Load: INVARIANTS.md (A1-A3 apply by path, and S1 and S3 were checked too), LESSONS.md, PROJECT.md (Open questions: none), and both tickets. MILESTONES.md M20 has no Safety and contracts section.
- SGS-273: `origin/main` d758cfe...`4b9bb90`, 6 commits and 29 files, +1600/-103 in total, of which +299/-32 is hand-written non-test code: `build-set-list.ts` (new), `build-sets-routes.ts`, `build-sets.ts`, `build-store.ts`, `blob-build-store.ts`, `save-rate-limit.ts`, `saved-builds.ts`, and `pages/api/aoe4-build-order/build-sets/index.ts`. I also read the OpenAPI and docs at the stat level, and the pinning tests in `build-set-list.test.ts`, `build-sets-routes.test.ts` and `blob-build-store.test.ts`.
- SGS-274: `origin/main` d758cfe...`92f677d`, 3 commits and 11 files, +744/-32 in total, of which +193/-25 is non-test code: `pages/apps/aoe4-build-order.tsx`, `list-storage.ts`, `build-library.ts`, `opened-sets-storage.ts` (new), and `build-input.tsx`.
- Stack check: each branch's diff against `origin/main` holds only its own task's commits. There is no base-only branch.
- Checked and not flagged:
  - Listing every set publicly is the owner's M20 decision, so no open question was answered unilaterally.
  - The summary is built from named fields, so no secret field is returned.
  - `buildStoreFromEnv` is a process-wide singleton, so the WeakMap cache and the clear-on-write act on the same store object.
  - The only contract change is additive: GET on the collection used to be 405 and is now 200, and POST is unchanged.
  - Nothing in `criticalPaths` changed, no migration is involved, and no invariant is violated.

## Non-blocking notes

- SGS-273, cost (no bad-input producer, so not a blocker): each list request bumps a counter blob (a `put`), and each cache miss per instance runs Blob `list` plus up to 500 set `get`s and their member `get`s. Under real traffic this spends Vercel Blob operations faster than saves did. The design accepts this with the 60 s cache and the 120 per hour limit, but the owner may want to watch Blob usage after merge.
- SGS-273: the member names in the cache can be up to 60 s stale after a named-build rename, because only set create and PUT clear the cache. This is within the design (clear on create and PUT only).
- SGS-274, `pages/apps/aoe4-build-order.tsx` `rememberSet`: the set is removed from the opened list even when `upsertMySet` did not persist. A set whose My sets write failed then leaves the opened list too, and it is not remembered on this browser until it is opened again. The ticket asks for the removal; this is a narrow edge case on a storage-failure path.

## Verdict
verdict: OPENED
pr: SGS-273 281 4b9bb90ae70f9f665f31ea8916a55fc1068d5756 new
pr: SGS-274 282 92f677d5697dae0975baae80ba34dd34e91e2df6 new
