# Tech-lead gate: batch SGS-243-SGS-243

## Decision

There are no blockers and no untested hotspots, so I opened a draft PR.

- SGS-243: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/251 (#251)
  - Base: `main`. Status: `new`. Pushed head: `d2696815d1a20c946597c51a68769a7d6c38d86b`.
  - `pr.sh create` set the title. `pr.sh body` reported "body #251 rewritten".

## Merge risk
**high** - a revert does not undo it: once this ships, saved and named builds over the old 200-step, 65,536-byte caps sit in Blob storage, and the old caps would reject them. It also loosens request bounds that keep simulate work bounded.

## Review focus
- [`lib/aoe4-build-order/schema.ts:36-37`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/251/files#diff-d6dc7551ac06a7b81b7fba568c068b4b268bcf8ca3e62296c5031c1e4791558eR36-R37) - each simulate request may now carry 5 times as many steps. If simulate cost grew faster than linearly in step count, a 1000-step request at 3600 s could run past the deployed function's duration. Check that the costly test build really exercises the per-instant step walk (unmet reactions, repeated builds, produce steps, a held cursor). Measured: 427 ms on the route, and 0.96 times the 200-step cut on the unit test. - pinned by [`lib/aoe4-build-order/simulate-step-cap.test.ts`: takes at most the step ratio times as long as the cut](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/251/files#diff-a882e015fa29b00863e579381e5f0df4afcbfb67f1a906af869a008d885c2b8fR41-R44) and [`acceptance/aoe4-simulate-step-cap.spec.ts`: the costly build at the step cap and the longest duration answers 200 with every step within the ceiling](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/251/files#diff-8aed9e9d389d2e1834d3824fc0ba3b770e0f4f7c30455caeee1a067c5e28a66eR18-R36)
- [`lib/aoe4-build-order/saved-builds.ts:44`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/251/files#diff-50a49070e32cf266a0cf7ea96a8356cf9eaeb26b93cbf07d38ff6e5355010de5R44-R44) - if any of the three routes' `sizeLimit` fell below `SAVED_BUILD_MAX_BYTES`, a valid large save would get a plain-text 413 instead of 201 or the JSON 413 the client reads. Check that each route's limit is above the cap. - pinned by [`acceptance/aoe4-step-cap-saves.spec.ts`: answers a record over the byte cap with a JSON 413 and a body over its limit with a plain-text 413](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/251/files#diff-688df1e385ce30d6155cda477ce8cde61b9ef127d031ae722b35e3fececa77a2R51-R64)

## What I reviewed

- **Commit range**: `d1d700b..d2696815` (merge-base with `origin/main`), 5 commits.
- **Size**: 34 files, +640/-127 in total. The production change is +6/-6:
  - `schema.ts`: `steps` max 1000, `textChars` max 100,000.
  - `saved-builds.ts`: `SAVED_BUILD_MAX_BYTES` is 262,144.
  - Three save routes: `bodyParser.sizeLimit` is 512 kb.
  - The rest is OpenAPI, the two design docs, the README module map, and the tests and test helpers.
- **Hotspot tests**: I read the assertions of each test that pins a Review focus entry.
  - The ratio test is the one that catches a step walk growing faster than linearly. The implementer made it quadratic as a mutation, the ratio reached 7.19, and the test failed.
  - The route ceiling test asserts that the request really is the costly build before it times it.
  - The saves spec asserts that each route's body limit is above `SAVED_BUILD_MAX_BYTES`, and it hits both kinds of 413.
- **Invariants checked**:
  - **S3**: every bound is still enforced before any work starts (`schema.ts:476`, `:581`; `text-to-build.ts:20`; `saved-builds.ts:148`).
  - **A1, A2, A3**: no engine change. The new unit test checks that the cap build runs deterministically and never goes negative.
  - `CROSS_STEP_RANK` is derived from `SIM_INPUT_BOUNDS.steps.max`, so issue ordering scales with the new cap.
  - Build sets are capped at 3 members, so the larger records stay bounded when a set is read.
- **Open questions**: PROJECT.md has none. Nothing was decided on its own.
- **Stack check**: a single standalone member based on `main`, and its diff holds only this task.

## Non-blocking notes

- At 3600 s the measured ratio is 0.96, because the shared head and the events dominate the cost, not the step walk. The test still tells linear from quadratic (7.19 under the mutation). It cannot detect a mildly superlinear regression below 5x, though.
- I could not check the deployed function's real duration, memory, or Vercel default `maxDuration` from here. These are the ticket's unverified assumptions, and they are listed as Preview checks on the PR.
- A 1000-step build on the page (table, charts) is out of scope by the ticket. The client parses up to 100,000 characters per auto-run. Parse-time tests cover that length.

## Verdict
verdict: OPENED
pr: SGS-243 251 d2696815d1a20c946597c51a68769a7d6c38d86b new
