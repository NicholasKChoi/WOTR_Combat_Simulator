# SGS-257 spec gate (report 2)

Base read at origin/main after `git fetch`. Lint returned one warning (criterion 5, review-only), which is acceptable under item 2: the criterion is about doc text, which no test can run.

## Notes

- Grounded: `HoleRows` in `components/apps/aoe4-build-order/search-panel.tsx` renders the group as an empty `div` with `role="group"` and `aria-label="Holes"` at zero rows. All named testids, `.holeRow` in the CSS module, `search-panel.test.ts` and `acceptance/aoe4-page-search.spec.ts` exist.
- Existing tests checked against the change. The unit tab-order test filters testids, so new non-testid label elements do not affect it. The hole-marking test reads `aria-label` prefixes on `aria-invalid="true"` tags, so it stays valid if the labels carry no `aria-invalid`. No acceptance test finds hole text by `getByText`, `getByLabel` or `getByRole`.
- The new label "Name" duplicates the visible "Name" label of the `search-name` field. The new Playwright test should scope its text locators to `search-holes` or the row, so strict mode does not fail.
- A placeholder is allowed for the values example, but Playwright `toBeVisible` cannot see placeholder text. The implementer should pick the visible-label route, or assert the `placeholder` attribute.
- Docs: only `docs/aoe4-build-order-ui.md` lines 273 and 288 mention hole rows. Both are covered by the Scope doc edit. Line 273 ("no hole rows") stays true but needs the empty-state wording. No other doc is stale.
- The claim that Copy build leaves the form alone matches the docs at line 273.

## Verdict
verdict: READY
