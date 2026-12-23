# SGS-275 spec gate (report 4)

Read at origin/main (after `git fetch`). ticket-lint gave no errors. It gave sibling-overlap warnings (SGS-273, 274, 276, 277, 278) and one review-only warning on criterion 9, which is doc text and may stay reviewer-confirmed.

## Notes

- Both gaps from report 2 are closed by Re-spec 1: the fit rule is an if-and-only-if with a `data-fits="true"` hook plus the budget value in the text, and the exponent form has a stated shape (mantissa with at least three significant digits, `e` exponent, no separators, within 0.5%). Criteria 5 and 8 assert those rules, not a sentence.
- Grounding holds at the base. `textParts`, `compileExpr`, `useNames`, `readBlockLine`, `holeValues`, `LIMITS.values` (100) and `readHole` exist in `search/template.ts` as described. `HoleRows`, `TemplateBody`, `gutterIssue`, `.holeRow`, `textField('budget')`, the `view()` helper and the tab-order test exist in the panel and its test file. The Re-spec 1 labels row has an empty fourth span today, so the new empty count cell keeps the columns aligned.
- Existing tests were searched. None breaks, and Scope item 4's rule covers them: the `data-issue` regex, the `data-testid="search-hole"` count (the quoted regex does not match `search-hole-uses`), the labels slice, the tab-order list, and the acceptance `Holes section` and `layout` cases. The `layout` case already fills hole rows with very long names, so it is a real check for the new column.
- Docs: only `docs/aoe4-build-order-ui.md` lines 288 and 299 touch the Holes or gutter behavior. Both stay true, and the ticket names the sentences it extends. `ARCHITECTURE.md` line 34 stays true and is deliberately left alone.
- Design agrees: `holeUses`, `holeValueCount` and the combination count match design/M20.md Contracts, "hole uses" and "combinations". The ticket tightens the design's "a body that does not parse still gets the uses of the lines that scan" to a whole-line drop, which the Scope states and criterion 1 tests.
- Risk `standard` is right: no criticalPaths symbol or invariant path is touched.
- The sibling files overlap with SGS-276 and SGS-277 (`search-panel.tsx`, its CSS and tests, `docs/aoe4-build-order-ui.md`, `lib/aoe4-build-order/README.md`). The edits are additive and in different regions. No open ticket removes this code, so this is not throwaway work. Merge in order to limit textual conflicts.

## Verdict
verdict: READY
