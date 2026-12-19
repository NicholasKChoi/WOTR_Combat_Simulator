# SGS-254: Add the build-search worker: message protocol, throttled handler, worker entry

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M17
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (their Paths match the files below; A3 is the adjacent one: the handler reads a clock only to decide when to post progress, never to decide what the search finds)
- **Unverified assumptions**: `self.postMessage(message)` and `self.onmessage` in the worker entry type-check under the repo's DOM `lib` (`tsconfig.json` has no `webworker` lib) through the `Window` overloads; Next 16.4.6 bundles a `new Worker(new URL('./search.worker.ts', import.meta.url))` entry and its `loadGameData` JSON imports into a separate chunk (nothing references the entry until the page ticket mounts it, so neither this ticket's `tsc` nor its tests exercise the bundling or a real worker)
- **LOC estimate**: 155 (`worker-protocol.ts` types and two constants ~30, `search-worker-handler.ts` ~110, `search.worker.ts` ~15; tests excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: `design/M17.md` (Contracts, Behavior rules "worker" rows, Layouts); criterion M17.1 (worker run, worker side); `plans/M17-20261218.md` outline B, Q6, Q7

## Context

The M17 build-order page runs the M16 search in a Web Worker so the page stays responsive and shows a live best-so-far table. This ticket adds the worker side only: the typed message protocol, a pure handler that parses a composed template, runs `searchBuilds`, and posts throttled progress with the top accepted rows and rejection counts, and the thin worker entry that wires the handler to `self`. Nothing on the page uses it yet.

## Scope

New files, all browser-safe (no `node:*`, `fs`, `process`, React):

- `lib/aoe4-build-order/search/worker-protocol.ts` (new): exactly the design's `SearchWorkerRequest`, `SearchWorkerMessage`, `SearchProgress`, `SEARCH_PROGRESS_INTERVAL` (100, ms) and `BEST_ROWS` (10), with type-only imports of `SearchCandidate`, `CandidateRejection` and `TemplateIssue`. `BEST_ROWS` lives here so the worker never imports the run controller module.
- `components/apps/aoe4-build-order/search-worker-handler.ts` (new): `handleSearchStart(request, { post, data, now })` as in the design. Behavior:
  - Parse `request.templateText` with `parseSearchTemplate(text, data)`. On issues, post one `issues` message and nothing else (no search, no progress, no `done`).
  - Otherwise run `searchBuilds(template, data, { onCandidate })` with no `seed`, `budget` or `shouldStop` override (seed and budget come from the template).
  - Keep every evaluated candidate. Keep `best` as the accepted candidates (non-null score) ranked by score, higher first, ties in evaluation order, at most `BEST_ROWS`; a candidate's text is `expandSearchTemplate(template, candidate.point)` computed when it enters `best`. An accepted candidate whose expansion fails cannot happen (it was scored from that expansion); the handler treats it as a thrown error.
  - `rejected` is `rejectionTally` imported from `lib/aoe4-build-order/search/cli-format.ts` (exists) over the evaluated candidates, never a copy. `rejectionTally` types `kind` as `string` today; narrow it in place to `CandidateRejection['kind']` (type-only, no behavior change) so `SearchProgress.rejected` needs no cast.
  - `progress` carries `evaluated` (candidates evaluated so far), `budget` (the template's) and snapshots of `best` and `rejected`.
  - Throttle: post `progress` from `onCandidate` only when at least `SEARCH_PROGRESS_INTERVAL` ms have passed on `now()` since the previous progress post, the first interval counting from when the handler started. After `searchBuilds` returns, post one last `progress`, then `done` with that same progress and the outcome's `stoppedBy` (the handler never passes `shouldStop`, so `stoppedBy` is `budget` or `exhausted`; the implementer narrows the type).
  - Any throw (parse, search, expansion) posts `error` with the thrown message (`String(value)` for a non-`Error`) and no `done`.
  - Every posted message carries `request.runId`.
- `components/apps/aoe4-build-order/search.worker.ts` (new): on a `start` message, calls `handleSearchStart` with `self.postMessage`, `loadGameData('english')` and `Date.now`; a throw while loading data posts `error` with the request's `runId`. Module side effects only; no exports.
- Tests (Vitest, `*.test.ts`, per `CONTEXT.md` Test layers): `components/apps/aoe4-build-order/search-worker-handler.test.ts` (new) with the real English `GameData`, a recording `post` and a fake `now`, templates built with `lib/aoe4-build-order/search/test-helpers.ts` (exists). Follow `optimize.test.ts` for mocking the simulator to force a throw. The worker entry is not unit-testable (it needs `self`); `tsc` covers it.

Docs: nothing user-visible or documented changes in this ticket; the `ARCHITECTURE.md` row, module map and UI docs for the search view are written by the ticket that mounts it.

**Out of scope:** the form model (`template-form.ts`, `readSearchDirectives`), `search-run.ts`, the panel, the page, any `new Worker(...)` call, `docs/`, `ARCHITECTURE.md`, acceptance specs, `next.config.*`, changes to `searchBuilds`, `parseSearchTemplate` or the CLI.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] A template with issues makes the handler post exactly one message, an `issues` message carrying those issues and the request's `runId`, with no `progress` or `done` and no search run; a test fails if the search runs anyway. (M17.1)
- [ ] A valid run ends with a `progress` message followed by a `done` message whose `progress` is that last progress; `done.stoppedBy` is `budget` when the budget is smaller than the number of distinct points and `exhausted` when the points are fewer than the budget (one test each); every message carries the request's `runId`. (M17.1)
- [ ] Throttle: with a clock that never advances, the only `progress` posted is the final one; with a clock that advances by at least `SEARCH_PROGRESS_INTERVAL` per candidate, one `progress` is posted per candidate plus the final one; a gap of exactly `SEARCH_PROGRESS_INTERVAL` posts and a gap one ms shorter does not. A test fails if every candidate posts, or if none posts mid-run. (M17.1)
- [ ] `best` holds only accepted candidates, best score first, equal scores in evaluation order, and never more than `BEST_ROWS` rows; the test first asserts its template yields more than `BEST_ROWS` accepted candidates and at least one tie, and fails if a rejected candidate appears, if the order is by evaluation instead of score, or if a tie is reordered. Each row's `text` equals `expandSearchTemplate` of its point. (M17.1)
- [ ] `rejected` equals the rejection counts of every evaluated candidate (a template with an age constraint that rejects some candidates), most common first, each `kind` one of the `CandidateRejection` kinds; a test fails if a count is taken from `best` only or the order is not by count. (M17.1)
- [ ] A posted `progress` is a snapshot: after more candidates are evaluated, an earlier recorded message still shows its original `evaluated`, `best` and `rejected`; a test fails if the handler posts and then mutates the same arrays. (M17.1)
- [ ] When the simulator throws mid-search the handler posts an `error` message with that message and the request's `runId`, and no `done`; messages posted before the throw stay. (M17.1)
- [ ] A3: running the same request with two different fake clocks yields the same final `evaluated`, `best` and `rejected` and the same `stoppedBy`; the clock changes only how many mid-run progress messages are posted. (M17.1)
- [ ] `npx tsc --noEmit` passes with the new files, including the worker entry using `self.postMessage` and `self.onmessage`, and the existing `cli-format.test.ts` `rejectionTally` assertions are unchanged and pass.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-12-19 (review, text)

Source: reports/SGS-254-review-4.md; tip 366fb954eaef5e6a95768b2d96b66321604fcc67 bounced (review).

### Findings

- `components/apps/aoe4-build-order/search-worker-handler.test.ts:32` (text): the `HOUSES` comment says every score occurs twice, but score 100 occurs six times (A = 0..2).

### Required fixes

- [ ] components/apps/aoe4-build-order/search-worker-handler.test.ts:32 - (text) replace the line with exactly `// Scores 100 for A = 0..2 and 50 more per house after that; B changes nothing, so every score occurs at least twice` (line 33 unchanged)
