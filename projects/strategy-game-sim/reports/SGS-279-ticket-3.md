# SGS-279 ticket report (3): re-spec 1

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-279-search-line-marks.md`

## Summary

SGS-279, "Mark the template-driven lines of a build applied from Search" (Feature, aoe4-build-order, M20, risk standard, ~230 LOC, depends on SGS-275). I re-specced it for the two gaps in `reports/SGS-279-spec-gate-2.md`, reading code at `origin/main` after a fetch. Ten criteria now cover: the `searchLineMarks` table and its agreement with the parser, `lineMap` on worker posts, the run template fields, panel marks taken from the kept run, the page show and clear rules, the new round-trip rule for Add to set, Playwright for Apply and for Add to set on the append path, the annotation column with no marks, and the docs. The flowchart (worker, panel, page, editor) is unchanged. No other diagram is needed.

### Gap 1: Add to set when the best does not round-trip

Every path that loads the saved build later formats the stored order with `formatBuildOrderText`, which drops blank lines and rewrites each step in canonical form:
- the set reopen: `openBuildSet`, then `namedEntry` in `build-library.ts`;
- choosing the entry: `loadNamedEntry`.

`expandSearchTemplate` copies body lines verbatim, so the best text can differ from what loads.

I chose the rule "marks only when the loaded text equals the added text". Two sources settle it:
- the design's show rule: marks show while the key matches and the editor text equals `searchMarks.text` (design M20 Behavior rules "marks");
- the design Defaults, which give up tracking lines.

Re-keying the marks to the loaded text would misalign them whenever the line count changes.

The rule as written in Scope 5: Add to set sets marks only when `formatBuildOrderText(bestBuildOrder(bestText, catalogs).order)` equals `bestText` exactly. Otherwise it leaves `searchMarks` as it was. This also stops dead marks that never show from sitting in state.
- Criterion 7 (new) covers both sides: a best that round-trips gets marks, one that does not gets none.
- Criterion 9 (the append-path Playwright case) first asserts that the reopened member's text equals the added text.
- The UI-doc bullet for the Add to set paragraph now says that marks show only for a best whose saved build loads with the same text.

### Gap 2: the clear rule

Both clear conditions (a text change and a selection change) now arm only once the show rule has held for the current `searchMarks`. Nothing clears marks that have never shown, and a replacement starts unarmed. The page tracks whether the show rule has held beside `searchMarks`, so the design's `searchMarks` shape stays as it is. This matches plan Q14 ("the first edit of that text") and the design row "another entry is selected after the marks were shown". Apply's own write is covered by the same rule.

Criterion 6 now includes the case from the gap: set Add to set marks, edit the unrelated current text, and the marks still show when the new build is selected. The test fails under a clear rule that is armed from the start.

### Other notes

- I recorded the re-spec under `## Re-spec 1 - 2026-12-22`. No branch work exists yet.
- A possible follow-up, not an open question: Add to set marks could survive a best that does not round-trip if the page remapped them through the parsed step lines. That is line tracking, which the design gives up, so I did not specify it.

## Open questions

none

## Overlap

None of these tickets deletes or replaces code this ticket changes.

`ticket-lint.py --graph --spec` printed no errors. It printed these warnings, all left standing:
- **`sibling-overlap` with SGS-273, 274, 276, 277, 278:** these overlap by file name only. Several of the shared files are named here only as unchanged or read-only (ARCHITECTURE.md, `docs/aoe4-build-order-search.md`, CONTEXT.md, and `build-library.ts`, which this re-spec cites as a reference, not an edit). The real edits touch different fields or sub-components: SGS-276 adds `holeScores` to `SearchProgress`, while this ticket adds `lineMap` per `best` row. Any conflict is mechanical, as spec-gate 2 also found.
- **`review-only` on criterion 10:** it is the docs criterion, text no test can run, so the review-checked form is allowed.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-279-search-line-marks.md
risk: standard
questions: 0
