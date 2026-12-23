# SGS-275 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-275-hole-uses-combinations.md`

## Summary

"Show where each hole is used and how many combinations the holes give": Feature, M20, component aoe4-build-order, Risk standard, about 180 lines of business logic, Depends on none. Outline D.

- **`lib/aoe4-build-order/search/template.ts`**
  - `holeUses(body)` and `holeValueCount(valuesText)` use the design's exact names and signatures, so SGS-279 (outline F) can call `holeUses`.
  - `combinationCount(valuesTexts)` is a new pure helper. The design leaves it unnamed, so I chose the name and listed it under On merge for CONTEXT.md Key surfaces.
  - Both helpers reuse the parser's own grammar (`textParts`, `compileExpr`, `holeValues`). A line the grammar rejects drops all of its own uses and no other line's.
- **`search-panel.tsx` and its CSS**
  - The focused hole-row index becomes a `SearchPanelViewProps` field, so a static render can test the marks.
  - The gutter gets a second mark, `data-hole-use`, separate from the issue mark.
  - Each row shows its use count (`search-hole-uses`).
  - The combination count sits beside the budget field (`search-combinations`), with thousands separators, `—` for null, a fit-in-budget statement, and exponent form above 1e15. An exported pure function makes the text unit-testable.
- **Q11:** the ticket applies it as written: empty name shows nothing, an unused name shows 0, a duplicate name shows the same count on both rows.
- **Focus edge case the plan did not name:** pressing Remove on the focused row must clear the focus state. A removed element may not report a blur, so the index would otherwise point at the row that moved up. A criterion covers it.
- **Docs:**
  - `docs/aoe4-build-order-ui.md` "Searching from the page" gets the new rules.
  - The `lib/aoe4-build-order/README.md` row for `search/template.ts` gets the new exports.
  - `docs/aoe4-build-order-search.md` needs no edit (it covers the grammar, not the panel).
  - I found no doc statement the change makes untrue.
- **Existing tests:** Scope lists them by rule. The `view()` helper in `search-panel.test.ts` gains defaults for the new props. The Tab-order, hole-row label and Playwright layout tests keep their assertions, because the new elements are not focusable.

Criteria cover unit tables for `holeUses` (including agreement with the parser), `holeValueCount` (including agreement with the parser's hole values and the 100-value boundary), `combinationCount` and the text function. They also cover a static panel render with a focused index, and Playwright for the highlight (computed `background-color`), the counts, the combination count and fit text, and the layout.

Diagrams: none. The ticket uses the one-line "no diagram required" sentence.

Open questions: none.

Overlap with other tickets: none.
- E, F and G also edit `search-panel.tsx`, in different sub-components. The plan calls these conflicts mechanical, so I added no `Depends on`.
- SGS-279 (F) will depend on this ticket for `holeUses`.

## Lint

`ticket-lint.py --graph --spec` reports no errors. One warning stands, `review-only` on the docs criterion. That criterion is on doc text no test can run, which the review-checked form allows. I fixed two earlier findings: the Invariants field now names the AoE4 Build Order Simulator section, and the criterion no longer names a spec file path.

Checkouts: I made no scratch checkout. I read files with `git show origin/main:<path>` only. The Lint section's self-check (spec-gate items 1 to 15 and 17) applies to `low` tickets only, so I did not run it. I did run the searches for tests, docs and comments the change touches.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-275-hole-uses-combinations.md
risk: standard
questions: 0
