# SGS-277 ticket re-spec (report 3)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-277-search-template-storage.md`

## Summary

Re-spec 1 of "SGS-277: Keep the Search template through a reload" (aoe4-build-order, M20, Feature, standard risk, about 110 LOC, no dependencies). It folds in the two `[mechanical]` gaps from `reports/SGS-277-spec-gate-2.md`:

- **Restore losses.** Scope's restore bullet now lists every way the restore through `importSearchDirectives` loses form state:
  - A half-filled hole row comes back as a body line.
  - A cleared scalar field comes back as a bare `#search <word>` body line, and the field shows its `DEFAULT_SEARCH_FORM` value. This and the half-filled row follow the Q15 rule: the issue shows at Run.
  - Two hole rows with the same name come back as one row.
  - An empty row is not written.

  It states that the form code is not changed to avoid these losses. The docs bullet, criterion 8 and criterion 11 cover the same cases.
- **Null cases.** Criterion 2 adds JSON that is not an object (`null`, a number, an array) and a missing or non-string `savedAt`.
- **Debounce timing.** As spec-gate's note suggested, criterion 5 now allows Playwright's `page.clock`. It does not dictate it.
- **Path fix.** The Scope pointer to `template-form.ts` now gives the full path, `lib/aoe4-build-order/search/template-form.ts`.

One gap's proposed fix did not match the code, so the ticket departs from it. The gap said duplicate-name hole rows follow the "stays in the body" rule, but they do not. At `origin/main`, `readHoleLine` accepts the second row and replaces the earlier row of the same name. The result is one row holding the later row's values, with no body line and no issue. The ticket states that actual behavior.

Changed criteria are tagged `(respec 1)`: 2, 5 and 8. Criterion 11 (the docs criterion) also changed but carries no tag. I appended `## Re-spec 1 - 2026-12-22`.

Diagrams: none (single component, not a core loop; the template sentence stays).

Lint (`ticket-lint.py --graph ... --spec`): no errors. The warnings left are the same as at gate 2:
- **sibling-overlap** with SGS-273, 274, 275, 276, 278 and 279. These stand for the reason spec-gate report 2 gives: the overlap is textual (shared doc paragraphs, `search-panel.tsx` in different regions, the shared spec file) and is resolved at rebase. SGS-277 only adds the container's initial state and an effect.
- **review-only** on the docs criterion. This is allowed for prose no test can run.

Open questions: none. Overlap with existing tickets: none beyond the sibling-overlap textual conflicts above. No branch work exists yet, so nothing is invalidated.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-277-search-template-storage.md
risk: standard
questions: 0
