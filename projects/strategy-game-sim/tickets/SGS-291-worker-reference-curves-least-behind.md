# SGS-291: Worker passes the reference text in and posts reference curves, row curves and least-behind rows

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M22
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: `postMessage` structured-clones the progress object including `BuildCurves` (plain arrays and records of numbers), so the page receives the curves the handler posted (the unit tests call the handler's `post` directly and never cross a real worker)
- **LOC estimate**: 120 (`search-worker-handler.ts` reference pass-through, `onReference`, curves on rows, least-behind insert; `worker-protocol.ts` progress fields; `EMPTY_PROGRESS` in `search-run.ts`; business logic only, tests excluded)
- **Depends on**: SGS-288, SGS-289
- **On merge**: none
- **Source**: design/M22.md (Contracts "worker-protocol.ts", Behavior rules "worker", "least-behind outcome"); criterion M22.5

## Context

The page worker parses and searches without a reference, and its progress carries no curves. With SGS-288 the optimizer can measure candidates against a reference, and SGS-289 puts `referenceText` in the request; this ticket makes the worker hand that text to the parser and post the reference curves, each kept row's curves and the least-behind rows, so the Search view (a later ticket) can chart and list them. A search with no reference must post what it posts today plus empty or null new fields.

## Scope

Paths: `lib/aoe4-build-order/search/worker-protocol.ts`, `components/apps/aoe4-build-order/search-worker-handler.ts`, `components/apps/aoe4-build-order/search-run.ts`. Names are the design's Types block; the end state of SGS-288 (`BuildCurves`, `compareBehind`, `SearchOptions.onCandidate(candidate, curves)`, `SearchOptions.onReference`, `ScoreBreakdown.behind`) and SGS-289 (`SearchWorkerRequest.referenceText`) is assumed.

- `worker-protocol.ts`: `SearchProgress.best` rows gain `curves: BuildCurves | null`; `SearchProgress` gains `leastBehind` (same row type as `best`; up to `BEST_ROWS` behind-only candidates, least behind first; `[]` without a reference) and `reference: BuildCurves | null`. Update the doc comments of `best` and the new fields.
- `search-worker-handler.ts`:
  - `run` passes `{ referenceText: request.referenceText }` to `parseSearchTemplate`. A `current` or `build` reference without `referenceText` therefore ends in the existing `issues` message; the civ used to load data is still `textCiv(request.templateText)`.
  - `searchBuilds` gets `onReference`, which stores the curves it delivers; every `snapshot()` carries them (`null` without a reference), so the first progress post already has them.
  - `onCandidate(candidate, curves)` keeps `curves` on the row `insertBest` creates (`null` when the callback gives `null`).
  - Least-behind rows: a candidate is behind-only when its breakdown's `rejection` is of kind `behind`; only those enter `leastBehind`, with the same insert shape as `insertBest` (expanded text and `lineMap` computed only when the row enters, rows dropped past `BEST_ROWS`, a throw with the same kind of message when expansion of a scored candidate fails). Order is `compareBehind(a.behind, b.behind, template.reference)`, least behind first, a new candidate placed after every row it ties with (so ties keep evaluation order). Rows for any other candidate (accepted, `invalid`, `age`, `stall`) never enter it. `leastBehind` is kept whether or not `best` has rows.
  - `snapshot()` copies the `leastBehind` rows as it copies `best`, so a posted progress is not changed by later candidates.
- `search-run.ts`: `EMPTY_PROGRESS` gains `leastBehind: []` and `reference: null`.
- Fixtures that build a `SearchProgress` literal or a best row add the new fields (a missing field is a type error): examples are `search-panel.test.ts`, `search-run.test.ts`, `search-table-model.test.ts` and `search-test-helpers.ts` (`acceptedEntry`: `curves: null`). A test of the changed behavior (`search-run.test.ts` where it pins the empty progress; the handler tests that pin a whole progress) gets the new expected value; any other test keeps its assertions and only gains the fields in its literals. The implementer lists every test it edits.
- Docs and comments this makes untrue: the doc comments in `worker-protocol.ts` and `search-worker-handler.ts` (updated here). `docs/aoe4-build-order-ui.md` (Search section describing results) and `docs/aoe4-build-order-search.md` state nothing false until the view shows these fields; the M22 docs ticket rewrites them.
- Tests in `search-worker-handler.test.ts` (table style, using the file's `run`/`done` helpers and `templateOf`'s new options pass-through where it helps): the cases below.

**Out of scope:** the view, table columns, chart and page controls (view ticket); the optimizer, scoring and the `behind` measure (SGS-288); the request field and page run (SGS-289); CLI output; docs. Using `villagersAlive` or `banked` as a constraint.

## Diagrams

```mermaid
flowchart LR
  Q[request: templateText + referenceText] -->|parseSearchTemplate options| H[handler run]
  H --> S[searchBuilds]
  S -->|onReference curves| H
  S -->|onCandidate candidate + curves| H
  H -->|progress: best rows with curves, leastBehind rows, reference| P[page]
```

## Acceptance criteria

- [ ] With a template that has a `current` reference and a request carrying `referenceText`, every posted `progress` and the `done` progress carry `reference` equal to the curves the optimizer reports for that reference (a test compares against `searchBuilds` on the same parsed template), including the first post. The base carries no such field.
- [ ] A template with no reference posts `reference: null`, `leastBehind: []` and `curves: null` on every best row, on every progress and on `done`; its `best` rows, `evaluated`, `rejected` and `holeScores` equal their base values. A test fails if a `referenceText` in the request changes anything for a template with no reference directive.
- [ ] A template with a `current` (or `build`) reference and no `referenceText` in the request posts one `issues` message with a `reference`-code issue and nothing else.
- [ ] Each best row of a reference run carries the `BuildCurves` the optimizer passed to `onCandidate` for that candidate (a test fails if a row carries another candidate's curves or the reference's).
- [ ] On a small template whose reference is ahead of every point (so no candidate is accepted), `best` is empty and `leastBehind` is non-empty at `done`: at most `BEST_ROWS` rows, ordered so that no row is strictly less behind (`compareBehind` < 0) than the row before it, equal rows in evaluation order, each with its expanded `text`, its own `lineMap` and its curves, and the first row's candidate index equals the optimizer outcome's `leastBehind` index. Every row's rejection kind is `behind`.
- [ ] A candidate rejected for `age` or `stall`, or accepted, never appears in `leastBehind`; when accepted candidates exist, `leastBehind` still holds only behind-only rows. A test fails if `leastBehind` is filled from any rejection kind, or only while `best` is empty.
- [ ] More behind-only candidates than `BEST_ROWS` leave exactly `BEST_ROWS` rows and keep the least-behind ones (a test fails if the cut keeps the first ten evaluated).
- [ ] A posted progress is not changed by later candidates: the snapshot test of the base (posted messages equal their values at post time) also holds for `leastBehind` rows on a reference run.
- [ ] A run that has just started (state `running` before any worker message) has progress with `leastBehind` empty and `reference` null, and the typecheck passes with every progress fixture carrying the new fields.
- [ ] No INVARIANTS.md regressions

## Open questions

none
