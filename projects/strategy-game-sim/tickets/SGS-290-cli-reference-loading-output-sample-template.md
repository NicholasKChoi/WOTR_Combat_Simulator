# SGS-290: CLI: load a `build` reference, print gain and behind, report the least-behind build, ship the sample template

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M22
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator (A1, A2, A3)
- **Unverified assumptions**: the deployed site answers `GET /api/aoe4-build-order/named-builds/<id>` and `GET /api/aoe4-build-order/builds/<id>` with status 200 and a JSON body whose `buildOrder` is the stored build order (the page's `loadNamedBuild` and `loadSavedBuild` read these two routes with the same body schemas); the unit tests use a fake `fetch`, so the real routes are not exercised here
- **LOC estimate**: 180 (`search/cli-format.ts` loader, candidate, summary and no-best lines ~110; `search/cli-run.ts` loading and wiring ~50; the `FetchLike` widening ~10; business logic only, tests and the template data file excluded)
- **Depends on**: SGS-288, SGS-289, SGS-291
- **On merge**: none
- **Source**: design/M22.md (Contracts "cli-format.ts", Behavior rules "CLI `build` reference", "CLI output", Layouts "Sample template"); criteria M22.1, M22.2

## Context

After SGS-287 and SGS-288 a template can carry a reference and `searchBuilds` measures against it, but the command line cannot load a saved build as the reference, prints nothing about gain or behind, and reports a search that found no feasible build only by rejection counts. This ticket makes `npm run build-search` load a `reference build <id>` before parsing, print gain and behind on candidate and summary lines, print the least-behind candidate when nothing passed, and ships the sample template `english-reference-dominance.search.txt`.

## Scope

Paths are under `lib/aoe4-build-order/search/` unless given in full. Names and shapes are the design's Types block; the end state of SGS-287 (`referenceBuildId`, `ParseOptions`, `SearchTemplate.reference`, `TemplateIssue.code` `reference`) and SGS-288 (`SearchOutcome.reference`/`.leastBehind`/`.leastBehindText`, `ScoreBreakdown.behind`/`.gain`, the `behind` rejection, and the exported behind-text helper in `cli-format.ts` that turns a `BehindMeasure` into `spend -<amount> at <m:ss>`, `age <k> +<s>s`, `age <k> not reached` or `ahead`) is assumed.

- `cli-format.ts`
  - `loadReferenceBuild(fetchImpl, site, id)`: a 22-character id GETs `<site>/api/aoe4-build-order/named-builds/<id>`, an 11-character id GETs `<site>/api/aoe4-build-order/builds/<id>`; one request, never retried. On status 200 with a body that passes a zod schema for the stored build (the response body crosses a trust boundary and has a nested `buildOrder`; reuse `savedBuildSchema` from `lib/aoe4-build-order/saved-builds.ts`, which the named-build body extends), the text is `formatBuildOrderText(body.buildOrder)`. Any other status, a body that fails the schema, or a thrown fetch error is `{ ok: false, message }` whose message carries the status or the error text. An id of neither length makes no request (the parser reports it).
  - `FetchLike` widens so a GET call needs no body (`body` optional); the existing save call and its test fakes compile unchanged.
  - `candidateLine`: with a reference, a candidate whose `gain` is non-null appends its gain, and one whose `behind` is non-null appends its behind text (the behind-text helper). A candidate rejected for `behind` already shows that text in its rejection and does not repeat it. A `gain` score has no spend terms, so its line has no spend-term text. Without a reference every line equals its base text.
  - `summaryLines`: with a reference, after the score, spend-term and float-penalty lines, add `reference: <current | build <id> | inline>` (`lines` source is `inline`), `gain: <n>` and `behind: <text>`. For a `gain` score there are no `<category> at <time>` lines. Without a reference the lines equal their base text.
  - `noBestLines(outcome, template)`: the template is new (used for the point text and the tolerances). When `outcome.leastBehind` is non-null it adds `least behind (#<index>): <point>`, `behind: <text>`, `least behind build:` and `outcome.leastBehindText`, after the rejection counts; otherwise the lines equal their base text. The one caller is `cli-run.ts`.
- `cli-run.ts`
  - Before `parseSearchTemplate`, when `referenceBuildId(file.text)` is non-null and the id has 22 or 11 characters, call `loadReferenceBuild(io.fetch, options.site, id)`. On success pass the text as `{ referenceText }` to the parser. On failure write `line <n>: reference build <id> could not be loaded (<status or error>)` (n is the file line of the first `#search reference build` directive) and return exit 1; nothing is parsed or searched and no save is made.
  - A `reference current` line cannot be served by the command line: the command exits 1 with a line for that directive saying it works only on the page (the parser alone reports "the current build was not supplied", so the command sets the wording).
  - Other parse issues print as today, so an id of the wrong length gets the parser's `reference` issue and no fetch.
  - `noBestLines(outcome, template)`: pass the template. Exit 3 is unchanged and a `--save` run still saves nothing.
  - `options.site` now also serves loading, so the `--site` description and the doc comments of `runBuildSearch` and `parseCliArguments` that say the site is used only for saving are updated here; the markdown docs (`docs/aoe4-build-order-search.md` "The runner" and "Output", `data/aoe4-build-order/README.md`, `ARCHITECTURE.md`) are rewritten by the M22 docs ticket, which owns every statement that `--site` is unused without `--save`.
- `data/aoe4-build-order/search/english-reference-dominance.search.txt` (new): the design's sample shape (`civ: english`, `#search reference line` lines holding a complete English build's paste text, `#search grid 10s`, `#search tolerance 50 resources 10s`, `#search protect from 4:00 to 12:00`, `#search score gain`, holes and a body with `{F}`-style holes, duration 20:00, a feudal age constraint, the float penalty and a budget as the existing templates). The reference text is a real build that parses on the English data and the body is a search over it that the search can satisfy; the implementer picks them (for example the reference from the guide build behind `english-1tc-council-hall.search.txt` at its start values) so the run below has a best.
- Tests (table style, `it.each`, as in the neighbouring tests)
  - `cli-run.test.ts`: a fake fetch for 200 on each route, 404, a network error, a 200 with a body that is not a build, and an id of neither length (no fetch). The existing `run` helper keeps its 201 save reply; the fake distinguishes GET from POST.
  - `cli-format.test.ts`: candidate, summary and no-best lines with and without a reference; fixtures that build a `SearchOutcome` or `ScoreBreakdown` literal keep their values (SGS-288 added `behind`/`gain`). A test of the existing `noBestLines(outcome)` call adds the template argument and keeps its expected lines.
  - `examples.test.ts`: a describe of its own for the sample template (it has no `handBest` or `feudalDeadline`, so it is not a row of `EXAMPLES`): it loads the file with `templateOf`, and asserts what the file states (reference source `lines`, grid 10, tolerance, protect window, score category `gain`). It then runs `searchBuilds` with a fixed seed and the file's budget and asserts properties of the best, never recorded output values (the neighbouring example tests do the same): a best exists and has no rejection; its `behind` is feasible; `breakdown.gain` is non-null; its score equals `gain` minus the float penalty (design, Behavior rules "gain"); its score is at least the score of a budget-1 search at the template's start point (the file's `scoreAt` helper form); Feudal is reached by the age constraint's deadline. (respec 1)
- Tests that pin what the change alters (found by search): `cli-run.test.ts` "accepts --site without --save and uses it for nothing" keeps its assertion (its template has no reference); "makes no fetch call with --save" under "no best" keeps its assertion that no save request is made, with a template that has no reference build. `acceptance/aoe4-build-search-cli.spec.ts` asserts output of templates without a reference and keeps its assertions. Any other test that pins whole command output keeps it, because a run without a reference prints what it printed at the base.

**Out of scope:** `reference.ts`, the optimizer and score changes (SGS-288); parser changes (SGS-287); the worker, form, page and the page's loader (`loadReferenceText`); the markdown docs above; using `--save` to save a least-behind build; retrying a failed load; validating the reference's age or spend beyond what the parser already checks.

## Diagrams

```mermaid
flowchart LR
  F[template file] --> R[cli-run]
  R -->|referenceBuildId| R
  R -->|GET named-builds/id or builds/id| S[site]
  S -->|build order body| L[loadReferenceBuild]
  L -->|referenceText| P[parseSearchTemplate]
  R --> P --> O[searchBuilds]
  O -->|candidates, reference, leastBehind| FM[cli-format: candidateLine, summaryLines, noBestLines]
  FM --> W[io.write]
```

## Acceptance criteria

- [ ] `loadReferenceBuild`: a 22-character id requests the named-builds route and an 11-character id the builds route, each once, on the given site; a 200 with a valid body gives the text `formatBuildOrderText` makes of its `buildOrder`; a 404, any other non-200 status, a 200 whose body fails the schema, and a thrown fetch error each give `{ ok: false }` with a message naming the status or error. A test fails if the wrong route is used for an id length, if a second request is made after a failure, or if a malformed 200 is accepted.
- [ ] `runBuildSearch` with `#search reference build <id>`: the loaded text reaches the parser (a run on a 200 fake searches against that reference and exits 0 or 3 by its result, and its summary reads `reference: build <id>`); a non-200 or network failure writes `line <n>: reference build <id> could not be loaded (...)` with n the directive's file line, exits 1, and runs no search (`searches` 0) and makes no save request with `--save`; an id of neither length makes no fetch and exits 1 with the parser's `reference` issue. A test fails if the failed load lets the search run or is retried.
- [ ] A `reference current` line exits 1 with a line saying it works only on the page, with no fetch and no search.
- [ ] A template with no reference, or `reference none`, prints every candidate line, summary and no-best line exactly as at the base and makes no reference fetch, with and without `--quiet` and `--save`.
- [ ] With a reference, each candidate line with a non-null gain shows that gain and with a non-null behind shows the behind text, in the design's "CLI output" row format (` | gain <n>`, ` behind <text>`) and the helper's forms (`ahead`, `spend -<amount> at <m:ss>`, `age <k> +<s>s`, `age <k> not reached`); a candidate rejected for `behind` shows its behind text once; a candidate rejected for `invalid` shows neither. A `gain`-score line has no spend-term text.
- [ ] With a reference and a best, the summary has `reference:` (`inline` for `reference line` text, `build <id>` for a saved build), `gain:` and `behind:` after the score lines, and no `<category> at <time>` lines for a `gain` score; without a reference the summary equals its base text.
- [ ] With a reference and no best but a least-behind candidate, `noBestLines` adds `least behind (#<index>): <point>`, `behind: <text>` and `least behind build:` followed by the candidate's text, after the counts, and the command exits 3 with no save request. With a reference and no least-behind candidate, or without a reference, the lines equal the base lines. A test fails if the lines are printed when a best exists, or if the text is not the outcome's `leastBehindText`.
- [ ] The sample template parses with `templateOf`, carries the inline reference and the `gain` score, and a seeded search at its budget on the English data returns a best that is accepted (`behind` feasible, no rejection) with a non-null `gain`, a score equal to `gain` minus the float penalty, a score at least that of a budget-1 search at the start point, and Feudal reached by the constraint's deadline; the test first asserts that the best exists and records no output values. (respec 1)
- [ ] `npx tsc --noEmit` and the unit suite pass; no existing assertion changes except the added template argument to `noBestLines` calls.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2027-01-02

- Underspecified: the sample-template test pinned recorded search output (gain and score), which goes stale when the optimizer changes.
- Changed: Scope `examples.test.ts` and criterion 8 now assert properties of the best (accepted, feasible behind, non-null gain, score = gain minus float penalty, at least the start-point score, Feudal by the deadline); criterion 5 names the design's "CLI output" row for the line format.
- Still stands: all other Scope and criteria; SGS-289 and SGS-291 stay as dependencies (harmless, left as is).
