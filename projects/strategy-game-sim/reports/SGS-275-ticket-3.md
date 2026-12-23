# SGS-275 ticket re-spec (report 3)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-275-hole-uses-combinations.md

## Summary

SGS-275, "Show where each hole is used and how many combinations the holes give". It is a Feature in the aoe4-build-order component, milestone M20, risk standard, about 180 LOC, with no dependencies. This re-spec folds in the two `[mechanical]` gaps from spec-gate report 2:

- **Fit statement.** Scope now gives an if-and-only-if rule. The count fits when it is not null, the budget text after trimming is digits only, and the count is at or below that budget. When it fits, the `search-combinations` element carries `data-fits="true"` and its text names the budget's value. When it does not fit, the attribute is absent and the text does not name the budget. The exported text function returns both the shown text and the fit result.
- **Exponent form.** Scope now states its shape for counts above 1e15: `<mantissa>e<exponent>`, with a non-zero leading digit, at least three significant digits, an optional `+` before the exponent, and no thousands separators. `Number()` of the shown text must be within 0.5% of the count. Counts at or below 1e15, 1e15 included, keep separators.

Criteria 5 (the text function's unit table) and 8 (Playwright) are tagged `(respec 1)`. They now assert the attribute and the budget value rather than a sentence. They also name the breaks they must catch: treating equality as not fitting, and reading a non-integer text such as `1e3` as a number.

Non-blocking notes:

- **Labels row:** folded in. Scope says `search-holes-labels` gets an empty grid cell for the count column and no text. The existing labels test uses `toContain` on its text, so it still holds. I added no criterion for column alignment, because the alignment already holds at the base.
- **ARCHITECTURE.md line 34:** not edited. Spec-gate called the edit optional, and the row stays true. Scope item 3 now says so. Editing it would add a file overlap with SGS-273, 276, 277 and 278.

`## Re-spec 1 - 2026-12-22` is appended. No branch work exists yet.

Diagrams: none. It is a single-component change outside the core loop, so the "no diagram required" line stays.

Open questions: none.

## Lint

`ticket-lint.py --graph --spec` printed no errors. These warnings stand:

- **sibling-overlap** with SGS-273, 274, 276, 277 and 278 on shared docs, the README, `search-panel.tsx`, its CSS, its tests and the acceptance spec. These were already there and spec-gate 2 accepted them. The edits add text in different regions, and no ticket removes this code. SGS-276 edits the hole rows too, so the manager should merge in order.
- **review-only / code-search** on criterion 10, the docs criterion. It checks doc wording against the code, so review-checked is the right form.

## Overlap

No throwaway work. SGS-279 depends on SGS-275.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-275-hole-uses-combinations.md
risk: standard
questions: 0
