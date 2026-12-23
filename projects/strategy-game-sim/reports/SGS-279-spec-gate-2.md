# SGS-279 spec-gate report (2)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-279-search-line-marks.md`. I read code at `origin/main` after `git fetch`. `holeUses` is not on main yet; I took its shape from the SGS-275 ticket and the M20 design Contracts.

## Notes

- `ticket-lint.py` gave no errors. The `sibling-overlap` warnings (SGS-273, 274, 276, 277, 278) are file-name overlaps only. The shared edits are different fields or sub-components, and a merge conflict there is mechanical. The closest overlap is SGS-276, which adds `holeScores` to the same `SearchProgress`; that does not clash with the per-row `lineMap`. Nothing here rewrites code that another ticket removes, so item 14 holds. The `review-only` warning is on the docs criterion, which is text no test can run, so the review-checked form is fine.
- The code the ticket quotes matches `origin/main`:
  - `insertBest` already expands each entering candidate and drops `lineMap`.
  - `composeSearchTemplate` returns `formLines`, and body line n is template line `formLines + n`.
  - `SearchRunTemplate` has `durationSeconds`, `name` and `form`.
  - `applySearch` and `addSearchBest` have the signatures the ticket describes.
  - `acceptedEntry` is in `search-test-helpers.ts`.
  - `AnnotationPopover` and `.annotations` are in `build-text-editor.tsx`.
- The docs list is complete. `docs/aoe4-build-order-ui.md` line 20 (the column appears "after a result"), the Apply paragraph (line 290) and the Add to set paragraph (line 294, "without changing the editor") are all named. `page-help.tsx` line 82 ("Apply puts the best one in the editor") stays true. `docs/aoe4-build-order-search.md` and `ARCHITECTURE.md` say nothing about Apply or the annotation column.
- Existing tests: the existing annotation specs only query `build-order-annotations` and `build-order-line-annotation` when annotations exist, so a column that renders only when marks exist keeps them passing. The Scope item 8 rule covers the shape changes.
- Item 2: one implementer choice the ticket leaves open is the hover and caret popover for marks. Step annotations key their popover off `activeStep`, a run step, which a mark does not have. The ticket leaves the mechanism to the implementer and names the two inputs, so this is not blocking.
- Risk `standard` is right. No `criticalPaths` symbol is touched. Items 15, 16 and 17 do not apply.

## Spec gaps

- Scope 5 and the Add to set Playwright criterion (append path) - the criterion expects the marks to show on the reopened new member, and the show rule needs "editor text equals `searchMarks.text`" (the added `bestText`). On the append path, `startOpenSet` reopens the set from the server. `namedEntry` (`build-library.ts` line 79) then loads each member as `formatBuildOrderText(build.buildOrder)`, the saved order re-formatted, not `bestText`. For a search best whose text does not round-trip, the loaded text differs from `bestText` (dropped comments or blank lines, different spacing or wording, a changed line count). The marks then silently never show, and showing them would misalign them. The ticket assumes equality and does not say what happens otherwise, so an implementer would guess. The same applies to the new-set path when the new set is saved and opened from the server. Fix: state the rule, either that marks show only when the loaded text equals the added text (a non-round-tripping best shows none), or that the marks' `text` is the text the reopened member loads. Add a unit or Playwright case for a best whose text differs after formatting, and say which behavior it expects.
- Scope 5, clear rule (Q14) - "the page sets `searchMarks` to null on the first change of the editor text away from `searchMarks.text`" is written for marks that have already shown. The ticket only gives the "after it had equalled it" condition for the `selected` half. Add to set marks are set while the editor holds the old build's text, which is not `searchMarks.text`, and a build not yet selected. The first load of the new member then changes the text to `searchMarks.text`, and an edit of the old text before then changes it "away" from nothing. A literal reading clears the marks at once, or on an unrelated edit, before they show. The ticket says only that Add to set marks survive until the new entry is selected and then left. Fix: state that both clear conditions arm only after the show rule (key and text both match) has held once, and that nothing clears marks that have never shown. Add that case to the page-rules criterion (a pure helper test or Playwright): Add to set marks, then an edit of the unrelated current text, still show when the new build is later selected.

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=0
