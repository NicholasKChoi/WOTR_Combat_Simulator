# SGS-275 spec gate (report 2)

Read at origin/main. ticket-lint gave no errors. It gave sibling-overlap warnings and one review-only warning (criterion 9, doc text).

## Notes

- Sibling overlap (SGS-273, 274, 276, 277, 278): the shared files are docs, README and ARCHITECTURE.md, plus `search-panel.tsx`, its CSS and its tests with SGS-276 and SGS-277. The edits are additive and in different regions. SGS-279 already depends on SGS-275. SGS-276 also edits the hole rows, so a textual merge conflict is likely and the manager should merge in order. This is not throwaway work, because no ticket removes or replaces any of this code.
- Grounding holds. `textParts`, `compileExpr`, `useNames`, `readBlockLine`, `holeValues`, `LIMITS.values` (100) and `readHole` exist at the base as the ticket describes. `HoleRows`, `TemplateBody`, `gutterIssue` and `.holeRow` exist in the panel, and so do the `view()` helper and the tab-order test. `textParts` pushes uses before it throws on a later unclosed `{`. The ticket's "drop the whole line" rule therefore needs a scratch state per line, which the ticket implies.
- The labels row (`search-holes-labels`) shares the `.holeRow` grid. When the grid gains a count column, the labels row needs a matching empty cell so the columns stay aligned. The implementer will see this.
- `ARCHITECTURE.md` line 34 says `template.ts` "parses and expands search templates". It stays true but is now incomplete. Optionally add "and reads hole uses and value counts".
- Existing tests were searched and are covered by Scope item 4's rule: the `data-issue` regex at `search-panel.test.ts` line 62, the hole and labels tests, the tab-order test, and the acceptance `Holes section` and layout cases. None breaks. No other doc states the Holes or gutter behavior beyond `docs/aoe4-build-order-ui.md` lines 284 and 299, which the ticket names.
- Risk `standard` is right: no criticalPaths symbol is touched, and it is not high.

## Spec gaps

- Acceptance criteria 5 and 7 (fit statement) - the Playwright and unit criteria need the fit statement "present" or "gone", but Scope fixes no content or hook for it, so a test cannot tell it from the count text in the same `search-combinations` element. An implementer would guess the wording and a test would pin that guess. Fix: Scope states that the fit statement is present in the element's text if and only if the count is at or below the integer budget, and either names a stable hook (for example a `data-fits` attribute) or requires that its text names the budget; the tests assert that rule, not a sentence. [mechanical]
- Acceptance criterion 5 and Scope item 2 (exponent form) - "exponent form" for a count above 1e15 has no stated shape, so the unit table cannot assert it without a guess. Fix: state the rule, for example the shown text matches a mantissa-and-`e`-exponent pattern and parses back to within rounding of the count, and has no thousands separators. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
