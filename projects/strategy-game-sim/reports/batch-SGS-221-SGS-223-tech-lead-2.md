# Tech-lead gate: batch SGS-221-SGS-223

## Decision

No blockers and no untested hotspots. Three standalone tasks (each on `main`), pushed and opened as draft PRs.

Opened, bottom to top:

1. SGS-221 - https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/228 - base `main` - new - head 636e34ce621379774616bac6c62fd9252fff079a

   ## Merge risk
   **high** - security-relevant code: new unauthenticated create endpoint writing to production storage, and the edit-secret and revision checks that guard every named-build and build-set write now run through one shared path

   ## Review focus
   - [`lib/aoe4-build-order/builds-routes.ts:217-249`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/228/files#diff-519aeb228be232bb7cbf7b9b2411569dd50dae9650b2485957b238beaffb72b3R217-R249) - `writeNextRevision` now guards both named builds and sets; a slip in the secret compare or revision check lets a caller without the edit secret overwrite any saved build or set - check the 403 comes before the 412 and nothing is written on either - pinned by [`lib/aoe4-build-order/build-sets-routes.test.ts`: answers 403 for a wrong secret before 412 for a stale revision, writing nothing](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/228/files#diff-a6660ec1371d424f2b84cecc9e52cfc3d0be83da1f70a5ac1c16e0de0e8a35c0R295-R301)
   - [`lib/aoe4-build-order/builds-routes.ts:181-203`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/228/files#diff-519aeb228be232bb7cbf7b9b2411569dd50dae9650b2485957b238beaffb72b3R181-R203) - the shared GET strips `secretHash`; returning it would expose the stored hash of every build and set to offline guessing - check the body omits `secretHash` and carries `Cache-Control: no-store` - pinned by [`lib/aoe4-build-order/build-sets-routes.test.ts`: answers 200 with every stored field but secretHash, no-store and the revision ETag](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/228/files#diff-a6660ec1371d424f2b84cecc9e52cfc3d0be83da1f70a5ac1c16e0de0e8a35c0R224-R230)
   - [`lib/aoe4-build-order/build-sets.ts:89-100`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/228/files#diff-8f9f530a8ed19f19d087923c957d257fcbb40884ae9247537727f0e3d79be8e1R89-R100) - the request size bound; an off-by-one or a character count instead of UTF-8 bytes lets oversized records into storage - check the 413 fires one byte over 4,096 and not at it - pinned by [`lib/aoe4-build-order/build-sets.test.ts`: answers 413 one byte over the limit and not at the limit](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/228/files#diff-9d895c274fb639821f2fd8a008583b91607a458ca6bbfc742b9598cf244e7f38R70-R75)

2. SGS-222 - https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/229 - base `main` - new - head a696d2150395197f4079847d70ebd28dd2e6a1ac

   ## Merge risk
   **low** - a revert fully undoes it; it adds an unused hook and two exports, touches no public surface and no critical path, and unit tests pin its behavior

   ## Review focus
   No hotspots: the hook has no caller in this PR, so no production path reaches it; its caching, abort and stale-reply rules are pinned by `use-set-runs.test.ts` and get their production review with the page wiring.

3. SGS-223 - https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/230 - base `main` - new - head 7ab6c2efead7a107ea8c67a3e1ae6768f4813910

   ## Merge risk
   **low** - a revert fully undoes it; it touches no public surface (API, schema, CLI, config) and no critical path, and unit and acceptance tests pin the single-run charts the page draws

   ## Review focus
   No hotspots: the page draws one run, which keeps bare keys, solid lines and the existing marker and dot code paths, and the chart acceptance specs that cover that path pass unchanged; the two- and three-run paths have no caller until the set page lands.

PR bodies were set with `pr.sh body` (all three "rewritten"); titles were set by `pr.sh create`. No ticket names a GitHub issue, so no Fixes/Refs lines. Each body carries a `cf-stack` footer listing only itself (all standalone).

## What I reviewed

- Base `origin/main` 648951e. Each branch diffed against `origin/main` (all independent, no base-only branches). Stack check: each branch's commits are only its own task.
- SGS-221 `origin/main...636e34c` (9 commits): 28 files, +2701/-227 overall; reviewable business logic +505/-181 (`builds-routes.ts`, `named-builds-routes.ts`, `build-sets.ts`, `build-sets-routes.ts`, `build-store.ts`, `blob-build-store.ts`, `editable-store.ts`, two route files, `save-rate-limit.ts` comment). Checked the generic extraction against the removed named-build code: same check order, reply texts, log texts, CAS write and Blob replace error handling; GET strips `secretHash`; DELETE stays disallowed in production via `disallowedMethod`.
- SGS-222 `origin/main...a696d21` (1 commit): 3 files, +421/-2; business logic +171/-2 (`use-set-runs.ts`, two exports in `auto-run.ts`).
- SGS-223 `origin/main...7ab6c2e` (6 commits): 29 files, +968/-949; business logic +348/-236 (`line-chart.tsx`, `chart-rows.ts`, `chart-runs.ts`, `chart-legend.tsx`, `results.tsx`, `result-series.ts`, `upgrade-tier-text.tsx`, `chart-zoom.ts`, `page-help.tsx`, page).
- Invariants: A1-A3 untouched (no game numbers, spend or simulation output). S3: set requests bounded (3 members, 4,096 bytes, 16 kb parser limit, shared 30/h budget). No criticalPaths symbol touched. OpenAPI change is additive (2.7.0 to 2.8.0). No secrets or PII in logs.

## Non-blocking notes

- SGS-223 removes the pinned run from the charts while the pin control and compare table stay until the compare ticket lands; between the two merges production shows a pin that only affects the key results table. This is the planned sequencing (ticket Out of scope, help text and UI doc updated), not an open question answered unilaterally.
- SGS-222's `useSetRuns` captures `catalog` once on mount; fine while the page's catalog is a static prop, worth a look when the page wires it.
- `buildSetReply` answers 404 for a malformed id before the 401/428 credential checks on PUT, matching the named-build route (design's check-order row lists the credential checks first, but the id-form check precedes it in both kinds).

## Verdict
verdict: OPENED
pr: SGS-221 228 636e34ce621379774616bac6c62fd9252fff079a new
pr: SGS-222 229 a696d2150395197f4079847d70ebd28dd2e6a1ac new
pr: SGS-223 230 7ab6c2efead7a107ea8c67a3e1ae6768f4813910 new
