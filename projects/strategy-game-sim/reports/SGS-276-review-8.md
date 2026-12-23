# SGS-276 review 8

- Branch `sgs-276-hole-best-scores`, tip `887ba3fbcf88d61d83d59569dd5226e81e5e481b`, base `origin/main`. Two commits: b2beaff, which review 6 bounced, and the rework commit 887ba3f.
- This is the rework after my REQUEST_CHANGES in review 6 (at b2beaff). I checked each Required fix, reviewed the rework diff `b2beaff..887ba3f` in full, and re-checked every test file across the whole branch against the Bar.
- No acceptance-test report exists for SGS-276, so every test in the diff is the implementer's.

## Blocking findings

None.

## Required fixes from review 6

1. `search-panel.tsx:269`: landed. Line 270 now matches with `name === tidy(hole.name)`.
   - `tidy` is exported from `lib/aoe4-build-order/search/template-form.ts:55`. That is the one definition, the same one `composeSearchTemplate` applies to the hole name at :66, so it is not a copy.
   - The by-name test (`search-panel.test.ts:241`) adds a `' F '` row and expects 3 lists and F's values twice. With raw `hole.name` the `' F '` row gets no list, so the count is 2 and the assertion at :243 fails. The new criterion holds.
2. `acceptance/aoe4-page-search.spec.ts:269`: landed as dictated. Score items now carry `data-value` (the panel already rendered it at `search-panel.tsx:218`), and `readTable` reads each result row's V, W and Score cells by header. The spec then asserts:
   - first, at least two distinct V values in the table (:308);
   - every table row's V item in hole row 0 and W item in hole row 1 reads `<n>: <number>` (:312);
   - the rank-1 row's V and W items are `data-top` with the text `<value>: <rank-1 Score>` (:317).

   Under the review's break (`best === null || !emphasised ? '—' : shown(best)`), a non-top table value reads `<v>: —`, so :312 fails. The implementer's record shows that break failing at :312 (`table row V=19 W=1`), and the claim row is recorded.
3. `ARCHITECTURE.md:34`: landed verbatim. The row's opening is now exactly the text review 6 gave, and the rest of the row is unchanged (checked in the diff). All the facts it stated survive: every module is still named with its own description, and `random.ts` is again "its random stream" right after `optimize.ts`.

The rework commit touches only `template-form.ts` (one `export`), the panel's match line and its import, the panel by-name test, the spec, and `ARCHITECTURE.md`. Nothing else changed.

## Acceptance criteria

1. pass. `hole-scores.test.ts:23`. The file is unchanged since review 6, and the record's rows are carried from report 5 against byte-identical code.
2. pass. `hole-scores.test.ts:29`, unchanged.
3. pass. `hole-scores.test.ts:39`, unchanged.
4. pass. `search-worker-handler.test.ts:217`, unchanged, and the handler is unchanged.
5. pass. `search-panel.test.ts:223`, :233 and :241. The renamed row and the empty-name row still show nothing: the `?? holeScores[0]` break fails :243.
6. pass. `search-panel.test.ts:246` and :254 are unchanged, and both components still read `keptRun` (`search-panel.tsx:228`).
7. pass. Finding 2 of review 6 is fixed (see above). The `—`, the computed `font-weight` comparison and the clear-then-refill parts are unchanged. Report 7 records the spec run at the tip: 1 passed.
8. pass.
   - The `ARCHITECTURE.md` row is fixed, and the README bullet is unchanged and true.
   - `docs/aoe4-build-order-ui.md` is unchanged and still true. With the tidied match, "a row with no name, or whose name matches no hole of the run ... shows none" holds, because a name that differs only in surrounding whitespace is the run's own hole name.
9. pass.
   - Typecheck and `npm run lint:dup`: clean, 0 clones.
   - Unit: I ran `components/apps/aoe4-build-order` and `lib/aoe4-build-order/search`, 62 files and 1966 tests, all passing. Report 7 records the full suite passing.
   - Pre-existing test edits across the branch are only the added `holeScores: []` in the literals of `search-run.test.ts`, `search-table-model.test.ts` and `search-panel.test.ts` (`EMPTY`). The by-name test is this ticket's own.
10. pass. See Invariants.
11. (new, rework 1) pass. A row whose name differs from a run hole's name only in surrounding whitespace shows that hole's scores: `search-panel.test.ts:241`, the `' F '` row, which fails on raw `hole.name`.

### Mutation record

- I ran `mutation-items.sh check` over `origin/main` with `SGS-276-implementer-5.md` and `SGS-276-implementer-7.md`. It printed nothing: every item has a row and the hash is current.
- By reading, the claim rows of the changed by-name test and the spec match their failing assertions.
- The spec's :293 item row in report 7 cites :295 as its failing line under `slice(0, 1)`, which cannot fail :293. However, the malformed :269 row carries the real break for :293: only hole row 0 lists scores, so `rows` has length 1 and :293 fails. The item does have a failing break of its own (see Non-blocking notes).

## Invariants touched

- A1, A2, A3: hold. The rework changes no simulation, cost, score or randomness. It only changes a name comparison in the view.
- S1: holds. The panel imports from its own app's `lib/`.
- S3: holds. No new input.

## Doc claims checked

- `ARCHITECTURE.md` "AoE4 build search" row: "`hole-scores.ts` the best accepted score per hole value" is true by `hole-scores.ts` `holeScores`, and "`random.ts` its random stream" now follows `optimize.ts` again.
- The rework adds no comment.

## Linter

`npx tsc --noEmit && npm run lint:dup`: no issues. There is no ESLint config (REPO.md Tooling gaps).

## Bot reconciliation

There is no `reviewBot.cli` and no `rulesFile`, so this section was skipped.

## Conventions

- Exporting `tidy` reuses the one helper instead of copying it, which satisfies the AoE4 checklist rule against copied helpers.
- The by-name test keeps the file's style. The spec's `readTable` follows the existing header lookup in the same file (`aoe4-page-search.spec.ts:259`) and reads its values in one `evaluate`.

## UI inspection

Not run this pass. The rework changes no markup, class or style. Its one view change is which row's name matches an entry, and the `' F '` unit render covers that. The review 6 inspection of the same markup (375, 1200, 1280 and 1800 px) found no defect.

## Non-blocking notes

- `search-panel.tsx:11`: `tidy` is inserted between `importSearchDirectives` and `locateTemplateIssue`, which breaks the alphabetical order of that import list. It belongs after `locateTemplateIssue`. No linter enforces the order.
- Report 7's mutation table has a malformed row: `acceptance/aoe4-page-search.spec.ts:269` has 5 cells. The `:293` row cites a break that cannot fail :293. The real :293 break is in the malformed row's extra cells.
- As the implementer notes, a `hole.name.trim()`-only match would still pass the by-name test, because no case has inner repeated whitespace. Hole names are single tokens in the template, so this is not material.

## Coverage

- Rework diff read in full: `template-form.ts`, `search-panel.tsx`, `search-panel.test.ts`, `acceptance/aoe4-page-search.spec.ts` and `ARCHITECTURE.md`.
- Every test file on the branch was re-read for edits to pre-existing tests.
- REPO.md checklist:
  - "Every diff": `npx next build` passes in the scratch. I did not load the page this pass; see UI inspection.
  - AoE4 section: no copied helper, the docs are checked, and the rework has no Bootstrap or module-CSS change.
- I ran no acceptance or browser tests. I judged the spec by reading it and from report 7's run and mutation record.

## Verdict
verdict: APPROVE
tip: 887ba3fbcf88d61d83d59569dd5226e81e5e481b
