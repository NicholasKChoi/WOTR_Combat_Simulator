# SGS-276: Show the best score per hole value in the Search panel

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M20
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (the paths match; the change reads finished candidates and changes no simulation, cost or score)
- **Unverified assumptions**: a Web Worker `postMessage` structured-clones the new `holeScores` field as plain data (only the Playwright run on the real worker exercises it; unit tests call the handler directly)
- **LOC estimate**: 150 (new `search/hole-scores.ts` ~45, handler tally and snapshot ~30, panel hole-row list and CSS ~60, protocol and `EMPTY_PROGRESS` ~10; business logic only)
- **Depends on**: none
- **On merge**: none
- **Source**: M20 criterion M20.4 (design `design/M20.md`, Search contract `HoleScores`, `holeScores`, `SearchProgress.holeScores`, and the Behavior rules "hole scores"); plan outline E, Q12

## Context

The Search panel reports only the top 10 builds, so the owner cannot see how each value of a hole fares across the whole run. The worker already keeps every evaluated candidate (`search-worker-handler.ts` `run`), so it can post the best accepted score per hole value, and each hole row can list them.

## Scope

- New `lib/aoe4-build-order/search/hole-scores.ts` (browser-safe, no `node:*`): export `HoleScores = { name: string; values: { value: number; best: number | null }[] }[]` and `holeScores(template: SearchTemplate, candidates: readonly SearchCandidate[]): HoleScores`. It returns one entry per `template.holes` in the template's hole order, each with that hole's `values` in the hole's value order. `best` is the highest `breakdown.score` among candidates whose `point[name]` equals that value and that are not rejected (`breakdown.rejection === null` and `breakdown.score !== null`; the fields live on `candidate.breakdown`, `score.ts` `ScoreBreakdown`, there is no top-level `rejection` on `SearchCandidate`). `best` is null when no such candidate exists.
- `lib/aoe4-build-order/search/worker-protocol.ts`: `SearchProgress` gains `holeScores: HoleScores`.
- `components/apps/aoe4-build-order/search-worker-handler.ts`: `snapshot()` adds `holeScores`, so every `progress` post and the `done` post carry it. Recomputing `holeScores` over all candidates on each 100 ms post is O(candidates x holes) at the 20000 budget cap, so the handler may instead keep running per-hole maxima updated in `onCandidate`, provided the value it posts at `done` equals `holeScores(template, candidates)` for the same run (the unit test below asserts that).
- `components/apps/aoe4-build-order/search-run.ts`: `EMPTY_PROGRESS` gains `holeScores: []`. Any other `SearchProgress` literal in source or test helpers gains the field (rule: a literal the typecheck flags).
- `components/apps/aoe4-build-order/search-panel.tsx`: each hole row (`HoleRows`) lists its values with their best scores, read from `keptRun(run).progress.holeScores` and matched by name against the row's current name. Because `ResultTable` and the hole rows both read `keptRun`, the scores clear and refill exactly when the result table does. A value with `best` null shows `—`. The value or values with the highest `best` in that hole are emphasised (every tied top value; none when every `best` is null). A row whose name is empty or matches no entry in the run's `holeScores` (renamed or removed after the run) shows no scores. Emphasis mechanism: a CSS module class in `search-panel.module.css` setting `font-weight` on the emphasised value element (a plain element whose default weight is normal, no Bootstrap `fw-*` utility on the same element), plus a data attribute marking it. Number display follows the panel's existing `shown` helper (rounded to 2 decimals) so scores match the results table.
- Docs made untrue or incomplete, each to be fixed here: `docs/aoe4-build-order-ui.md` "Searching from the page" (the paragraph that describes the results table filling as the search goes and the hole rows: it must describe the per-value best scores, the `—`, the emphasis, that they clear with the table, and that a renamed or removed row hides them); `docs/aoe4-build-order-search.md` (it describes no worker progress fields today, so add nothing unless a section on the page's run turns out to list them); `lib/aoe4-build-order/README.md` Build search module list (add the `search/hole-scores.ts` bullet; the `worker-protocol.ts` bullet names `SearchProgress` and stays true); `ARCHITECTURE.md` "AoE4 build search" row (it lists each module in `lib/aoe4-build-order/search/` and what it does, so without `hole-scores.ts`, the best accepted score per hole value, it is incomplete); `ARCHITECTURE.md` "AoE4 page search" row names no file this ticket adds under `components/`, so it stays true. These two module lists (the library README and the "AoE4 build search" row) are the only docs that enumerate the `search/` modules.
- Tests (examples of existing ones this touches, marked as examples: `search-panel.test.ts` `EMPTY`/`WITH_ROW`, `search-run.test.ts` `progressOf`, `search-table-model.test.ts` `progress`, `search-worker-handler.test.ts`, `search-test-helpers.ts`): any test whose `SearchProgress` literal lacks the field gets it; every other assertion keeps its expected value. The handler test that compares progress posted at different times stays as it is. New tests are in Acceptance criteria.

**Out of scope:** per-value rejection counts; the hole use highlight and the combination count; line marks; template persistence; changes to `searchBuilds`, scoring or the engine (A1 to A3 untouched); the results table columns; saving scores anywhere.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `holeScores` ignores rejected candidates: for a hole value whose only candidates are rejected, `best` is null while a value with an accepted candidate has a number; a test fails if a rejected candidate's score (or `rejection` read from the wrong place) is counted.
- [ ] `holeScores` returns a hole value that was never evaluated with `best: null`, and keeps the template's hole order and each hole's value order whatever order the candidates arrive in.
- [ ] `holeScores` takes the highest score per value across several accepted candidates (a lower score arriving after a higher one does not replace it), and equal top scores in two values are both reported with their own number.
- [ ] The worker handler posts `holeScores` on a `progress` message and on `done`; at `done` the posted value equals `holeScores(template, candidates)` for that run's candidates (a test builds the expected value from the run's own candidates, so an incremental tally that drifts fails it), for a template with two holes.
- [ ] (respec 1) Rendered with a finished or running run state that has `holeScores`, each hole row lists its values with their best scores, a null `best` reads `—`, and every tied top value is marked emphasised while lower values are not; a hole whose values all have `best` null shows `—` for each and marks none emphasised; a row whose name is not in the run's `holeScores` (renamed or removed) and a row with an empty name list no scores (unit, `renderToStaticMarkup`).
- [ ] With no kept run (idle, or a run that failed with no progress) and after a new Run clears the table, the hole rows show no scores; with a kept run they show exactly when the result table shows. A test fails if the scores read anything other than the state the result table reads.
- [ ] Playwright (`acceptance/aoe4-page-search.spec.ts`, real worker): a two-hole run shows a score for each evaluated value in each hole row, `—` for a value the run did not score, the emphasised value has a larger computed `font-weight` than a non-top value in the same row, and starting a new Run clears the scores and then refills them.
- [ ] (respec 1) `docs/aoe4-build-order-ui.md` states the per-value best scores, the `—`, the emphasis and the clearing rule, and both the Build search module list in the library README and the `ARCHITECTURE.md` "AoE4 build search" row name the module that holds `holeScores` (review reads each against the code).
- [ ] The unit suite, the typecheck and `npm run lint:dup` pass, and the only edits to pre-existing tests are the added progress field in their literals.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-22

- Underspecified: Scope checked only the `ARCHITECTURE.md` "AoE4 page search" row and missed the "AoE4 build search" row, which lists every `search/` module; and the all-null hole (no emphasis) was in Scope but in no criterion.
- Changed: Scope adds the "AoE4 build search" row to the docs to fix and notes the two module lists are the only ones; the docs criterion names that row; the unit-render criterion adds the all-`best`-null hole case.
- Branch work: no implementation exists yet for this spec change; any work on `sgs-276-hole-best-scores` stands, plus the `ARCHITECTURE.md` row edit and the new render case.

## Rework 1 - 2026-12-23 (review)
Source: reports/SGS-276-review-6.md; passed tips: none; bounced tip: b2beaff70810720e0f101812d324fe401fa00f3e

### Required fixes
- [ ] components/apps/aoe4-build-order/search-panel.tsx:269 - Match on the name the template uses: compare against the tidied row name (reuse `tidy` from `template-form.ts` by exporting it, or trim and collapse whitespace the same way), not raw `hole.name`. Add a `'F '` row to the by-name test expecting F's four scores; it fails on the current line (0 items before, 4 after).
  criterion: new: A hole row whose name differs from a run hole's name only in surrounding whitespace shows that hole's scores, since the run composes the trimmed name (unit, renderToStaticMarkup).
- [ ] acceptance/aoe4-page-search.spec.ts:269 - In the same evaluate, read the results table rows' `V`, `W` and Score cells. Assert first that at least two table rows have different `V` values. Then assert that every table row's `V` item (hole row 0) and `W` item (hole row 1) reads a number, not `—`, and that the rank-1 row's `V` and `W` items are `data-top="true"` with a number equal to the rank-1 Score text. The new assertion must fail on the break `search-panel.tsx:218` to `${best === null || !emphasised ? '—' : shown(best)}` (a non-top table row's value reads `<v>: —` under the break and `<v>: <number>` at the tip). Record the claim row.
- [ ] ARCHITECTURE.md:34 - (text) Replace the module list's opening with exactly: "`template.ts` parses and expands search templates, `score.ts` scores one simulation, `optimize.ts` is the seeded search, `random.ts` its random stream, `hole-scores.ts` the best accepted score per hole value, `cli-format.ts` the command's arguments, text and save request," and leave the rest of the row unchanged.
