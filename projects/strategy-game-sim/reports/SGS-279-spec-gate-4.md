# SGS-279 spec-gate report (4)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-279-search-line-marks.md` (after Re-spec 1). I read code at `origin/main` after `git fetch`. `holeUses` is not on main yet, so I took its shape from the SGS-275 ticket and the M20 design Contracts. They agree with this ticket's use.

## Notes

- `ticket-lint.py` gave no errors. Its `sibling-overlap` warnings (SGS-273, 274, 276, 277, 278) are file overlaps only. The edits touch different fields or sub-components, so a merge conflict would be mechanical, and nothing here rewrites code that another ticket removes. The `review-only` warning is on the docs criterion, which is text no test can run, so the review-checked form is fine.
- Both gaps from spec-gate 2 are closed.
  - Add to set sets marks only when `formatBuildOrderText` of `bestBuildOrder(bestText, catalogs)` equals the added text, and criterion 7 tests both sides of that rule.
  - Both clear conditions arm only after the show rule has held once, and criterion 6 includes the not-yet-shown case.
- The code the ticket quotes matches `origin/main`.
  - `addSearchBest`, `applySearch`, `appendToSet` and `startOpenSet(..., { preferred: newId })` exist as described.
  - `bestBuildOrder` is in `search-add-to-set.ts`.
  - `namedEntry` in `build-library.ts` loads with `formatBuildOrderText`.
  - `entryKey.named` exists.
- On the new-set path, `setEntries(withCreatedEntry(...))` gives the new entry `bestText` unformatted until the set is saved and reopened from the server. The round-trip rule makes the two texts equal, so the show rule holds either way.
- Criterion 6 allows "a pure helper or Playwright". The not-yet-shown case ("edit, then later select the new build") is easiest to test with a pure arming helper. The ticket leaves that choice to the implementer, so it is not blocking.
- Risk `standard` is right. No `criticalPaths` symbol is touched, so items 15 to 17 do not apply.
- Docs: the list names every stale statement I found (`docs/aoe4-build-order-ui.md` line 20, the Apply paragraph and the Add to set paragraph, and the library README).

## Verdict
verdict: READY
