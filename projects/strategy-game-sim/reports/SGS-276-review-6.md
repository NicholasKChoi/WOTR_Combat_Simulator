# SGS-276 review 6

- Branch `sgs-276-hole-best-scores`, tip `b2beaff70810720e0f101812d324fe401fa00f3e`, base `origin/main` (d758cfe). One commit, 15 files.
- First review of this ticket, so this is a full review, not a delta. No acceptance-test report exists for SGS-276, so every test in the diff is the implementer's.

## Blocking findings

1. `components/apps/aoe4-build-order/search-panel.tsx:269` - correctness - The row is matched with `name === hole.name` against the raw input text. The run's template uses the tidied name: `template-form.ts:66` applies `tidy(row.name)`, which trims and collapses whitespace. So a hole row whose name has a leading or trailing space (for example `F ` typed or pasted) runs as hole `F`, but the row shows no scores. Reproduced with a probe render: with form hole name `'F '`, `composeSearchTemplate` writes `#search hole F 1..2`, and with `holeScores: [{ name: 'F', ... }]` in a done run the markup has 0 `search-hole-score` items. A user who types a trailing space gets a successful run with the scores silently missing. The doc says only a renamed or removed row hides them. The same file's sibling matcher already trims (`template-form.ts:102`, `hole.name.trim() === name`). - direction: match on the name the template uses, e.g. `holeScores.find(({ name }) => name === hole.name.replace(/\s+/g, ' ').trim())`, or export and reuse `tidy` from `template-form.ts`, not a copy. Add a row to the `matches each row to its entry by name` test with form name `'F '`, expecting F's four scores. That row fails on the current line 269 (0 items before the fix, 4 after).
   `criterion: new: A hole row whose name differs from a run hole's name only in surrounding whitespace shows that hole's scores, since the run composes the trimmed name (unit, renderToStaticMarkup).`

2. `acceptance/aoe4-page-search.spec.ts:269` - test - The name claims "a best score per scored value and a dash for the rest" (criterion 7: "a score for each evaluated value in each hole row"). The assertions make a weaker check: each row has at least one numeric item, every item is either numeric or a dash, and some item somewhere is a dash. The claim row for this claim cites the failing line `:284` (`rows` has length 2), which checks "in each hole row" and not "per scored value". Nothing ties a value the run scored to a number. Break `search-panel.tsx:218` to `${best === null || !emphasised ? '—' : shown(best)}`, which shows only the top value's number: lines 284 to 296 all still pass, because the top items are numeric, plain dash items exist, the weights differ and a dash exists. A worker that tallies only the posted `best` rows would also pass. - direction: in the same `evaluate`, also read the results table rows (`search-row`, with the `V` and `W` columns found by header, as `FIRST_ROW_SCRIPT` does) and their Score cell. First assert the data condition: at least two table rows have different `V` values. Then assert:
   - for every table row, the item for its `V` value in hole row 0 and for its `W` value in hole row 1 reads a number, not `—`;
   - the rank-1 row's `V` and `W` items are `data-top="true"`, and their number equals the rank-1 Score cell text.

   It fails on the break above: a non-top table row's `V` item reads `<v>: —` under the break and `<v>: <number>` at the tip. Add a claim row for it to the mutation record.

3. `ARCHITECTURE.md:34` - contract (text) - The diff inserted `hole-scores.ts` between `optimize.ts is the seeded search` and `random.ts its random stream`. "its" now binds to `hole-scores.ts`, so the row says `random.ts` is the hole-scores module's random stream. `hole-scores.ts` uses no randomness; `random.ts` is the seeded search's stream (`optimize.ts`). - direction: replace the module list's opening with exactly "`template.ts` parses and expands search templates, `score.ts` scores one simulation, `optimize.ts` is the seeded search, `random.ts` its random stream, `hole-scores.ts` the best accepted score per hole value, `cli-format.ts` the command's arguments, text and save request,". The rest of the row stays as it is. Facts kept: every module named with its current description; only the position of `hole-scores.ts` changes.

## Acceptance criteria

1. pass. `hole-scores.test.ts:23`: value 1 has only rejected candidates, one of them scored 900, and reads null, while value 2 reads 40. The record shows the rejection-check break failing at :25.
2. pass. `hole-scores.test.ts:29` runs both arrival orders, with A's values `3,1,2` (not sorted) and never-evaluated values null. The order breaks fail at :33 and :34.
3. pass. `hole-scores.test.ts:39`: the score 30 is followed by a lower 10 for B=10, and A=1 and A=2 tie at 30. The latest-wins break (`if (true)`) fails at :41.
4. pass. `search-worker-handler.test.ts:217`: two holes (A, T); the expected value is built from an independent `searchBuilds` over the same template; there is a null/number precondition; every progress post has 2 entries. The `candidates.slice(1)` drift break fails at :228.
5. pass. `search-panel.test.ts:223`, :233 and :241 cover the rounded numbers, the `—`, tied emphasis, the all-null hole with no emphasis, the renamed row and the empty-name row. The trailing-space case is finding 1 (a new criterion).
6. pass. `search-panel.test.ts` covers idle, failed with no progress and a new run with empty scores (none shown), plus running, stopped and failed-kept (shown together with `search-results`). Both components read `keptRun` (`search-panel.tsx:228`). The status-only and global-cache breaks fail at :262 and :252.
7. fail. Finding 2: "a score for each evaluated value" is not asserted. The `—`, computed `font-weight` and clear-then-refill parts are asserted, and the implementer's record shows the spec ran and passed at the tip.
8. fail. `docs/aoe4-build-order-ui.md` matches the code (checked sentence by sentence below), and `lib/aoe4-build-order/README.md:127` is true. The `ARCHITECTURE.md` row names the module, but its edited sentence now misattributes `random.ts` (finding 3).
9. pass.
   - Unit: I ran the 14 affected files (554 tests pass); the implementer's record shows the full suite passing.
   - `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
   - Pre-existing test edits: only `holeScores: []` in `search-panel.test.ts` `EMPTY`, `search-run.test.ts` `progressOf` and the start-state literal, and `search-table-model.test.ts` `progress`. The ticket's tests bullet allows exactly this.
10. pass. See Invariants.

Mutation record: `mutation-items.sh check` over `origin/main` with `SGS-276-implementer-5.md` printed nothing (exit 0). There is an item row for every item and the hash is current. I read the claim rows: all match their failing assertion except the spec claim in finding 2.

## Invariants touched

- A1 (no game number literals): holds. `hole-scores.ts` adds no cost, time or rate.
- A2 (resources never negative): holds. No simulation or spend path changed.
- A3 (determinism): holds. `holeScores` is a pure fold over finished candidates; no randomness or clock.
- S1 (apps independent): holds. Imports stay inside the aoe4 app and its `lib/`.
- S3 (bounded work): holds. There is no new input. The per-post recompute is O(candidates x holes), within the template's existing value and budget limits. `Math.max(...values)` is bounded by `LIMITS.values`.

## Doc claims checked

- UI doc "as `<value>: <best score>` ... rounded to 2 decimals like the table's scores": `search-panel.tsx:218` uses `shown`, the same helper as the table's Score cell at :407. True.
- "A value no accepted candidate has, including one not tried yet, reads `<value>: —`": the null branch, and `hole-scores.ts:442` uses `?? null`. True.
- "highest ... in bold, and so is every tied value; when every value reads `—` none is": `emphasised = best !== null && best === top`, `.topScore { font-weight: 700 }`. True (inspection: 700 vs 400).
- "clear and refill exactly when the table does (a new Run clears them, a failed run keeps them with the table)": both read `keptRun`. True.
- "a row with no name, or whose name matches no hole of the run ... shows none": true as written. Finding 1 is a case the code also hides that the doc does not list.
- README bullet `search/hole-scores.ts`: true.
- `worker-protocol.ts:21` doc comment "over every candidate evaluated so far": `snapshot()` passes all `candidates`. True.

## Linter

`npx tsc --noEmit && npm run lint:dup`: no issues. There is no ESLint config (REPO.md Tooling gaps).

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile`; skipped.

## Conventions

- `hole-scores.ts` follows the `search/` module style: 2-space indent, semicolons, a one-line header comment and a doc comment on the export. Compared with `lib/aoe4-build-order/search/cli-format.ts` (`rejectionTally`, the sibling fold over candidates). The test uses the shared `templateOf` from `search/test-helpers`.
- The panel uses module CSS only on the score items (no Bootstrap utility on the same element) and `cn` for the conditional class, as the REPO.md AoE4 checklist requires. The tests use `it.each` tables like the file's other describes.

## UI inspection

- I served the task checkout with `npx next dev` on port 3871, ran `inspect.cjs` (repo Playwright), then stopped the server.
- Flow: Search view; holes V `6..25` and W `1..5`; duration 25:00; budget 20; Run.
- Checks: while running at 1280 px, and after done at 375, 1200, 1280 and 1800 px.
  - Overflow (clipped): none.
  - Overlap between score items and hole rows: none.
  - Mid-word wraps in score items: none.
  - Computed weight: top 700 vs plain 400 in both rows. V had 5 tied tops mid-run and 1 at done; W had 1.
  - Document horizontal overflow only at 375 px: the page as a whole, below the supported minimum. The score lists use `flex-wrap`.
- Renaming W to X after the run left 1 score list.
- I read the screenshots `holes-1280.png`, `holes-375.png` and `running-1280.png`. The lists wrap cleanly under each row, the bold top value is clearly distinct, and the dashes read as `2: —`. No visible defect.

## Non-blocking notes

- `search-panel.tsx:217` sets `data-top={invalid(emphasised)}`. The helper is named for validity; it gives the right `'true' | undefined`, and `data-issue` at :293 already reuses it the same way, but a neutral name would read better.
- Two rows with the same name (possible by renaming after a run) both show that hole's scores. That follows "matched by name" in the spec.

## Coverage

- Read every changed file in full diff: `hole-scores.ts`/`.test.ts`, `worker-protocol.ts`, `search-worker-handler.ts`/`.test.ts`, `search-panel.tsx`/`.module.css`/`.test.ts`, `search-run.ts`/`.test.ts`, `search-table-model.test.ts`, `acceptance/aoe4-page-search.spec.ts`, the UI doc, the library README and `ARCHITECTURE.md`.
- REPO.md checklist, "Every diff": I ran `npx next build` (passes) and loaded the page through the Search flow.
- REPO.md checklist, AoE4 section: no copied helper (it reuses `shown`, `keptRun`, `invalid`); the doc is checked; screenshots at 1200, 1280 and 1800, plus 375; no Bootstrap and module-CSS mix.
- I ran no acceptance or browser tests; the spec was judged from the implementer's record and by reading it.

## Required fixes

- [ ] components/apps/aoe4-build-order/search-panel.tsx:269 - Match on the name the template uses: compare against the tidied row name (reuse `tidy` from `template-form.ts` by exporting it, or trim and collapse whitespace the same way), not raw `hole.name`. Add a `'F '` row to the by-name test expecting F's four scores; it fails on the current line (0 items before, 4 after).
  criterion: new: A hole row whose name differs from a run hole's name only in surrounding whitespace shows that hole's scores, since the run composes the trimmed name (unit, renderToStaticMarkup).
- [ ] acceptance/aoe4-page-search.spec.ts:269 - In the same evaluate, read the results table rows' `V`, `W` and Score cells. Assert first that at least two table rows have different `V` values. Then assert that every table row's `V` item (hole row 0) and `W` item (hole row 1) reads a number, not `—`, and that the rank-1 row's `V` and `W` items are `data-top="true"` with a number equal to the rank-1 Score text. The new assertion must fail on the break `search-panel.tsx:218` to `${best === null || !emphasised ? '—' : shown(best)}` (a non-top table row's value reads `<v>: —` under the break and `<v>: <number>` at the tip). Record the claim row.
- [ ] ARCHITECTURE.md:34 - (text) Replace the module list's opening with exactly: "`template.ts` parses and expands search templates, `score.ts` scores one simulation, `optimize.ts` is the seeded search, `random.ts` its random stream, `hole-scores.ts` the best accepted score per hole value, `cli-format.ts` the command's arguments, text and save request," and leave the rest of the row unchanged.

## Verdict
verdict: REQUEST_CHANGES
tip: b2beaff70810720e0f101812d324fe401fa00f3e
text-only: no
