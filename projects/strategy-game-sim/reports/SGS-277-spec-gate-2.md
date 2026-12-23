# SGS-277 spec gate (report 2)

Ticket: `tickets/SGS-277-search-template-storage.md`, risk standard, base `origin/main`. Code read at `origin/main`.

Lint: no errors. The sibling-overlap warnings name SGS-273, 274, 275, 276, 278 and 279. The review-only warning is on the docs criterion (criterion 11), which is allowed (see Notes).

## Notes

- Checked and found sound:
  - `chart-layout.ts` (`readChartLayout`/`writeChartLayout`), `browser-storage.ts` (`browserStorage()`), `storage-test-helpers.ts` (`fakeStorage`, `throwingStorage`, `recorded`) and `my-sets-storage.test.ts` all exist.
  - `composeSearchTemplate`, `importSearchDirectives` and `DEFAULT_SEARCH_FORM` exist in `template-form.ts`, and `SearchPanel` is the container the ticket describes (`useState` for form and body, `copyBuild`).
  - The two doc sentences (`docs/aoe4-build-order-ui.md` line 20 and the end of line 282) match the ticket's quotes.
  - The storage key, record shape and 500 ms wait match the design Contracts and Behavior rules. Q15 settles the half-filled hole rule.
  - No other doc, comment or test states that the Search form or template is lost on reload. `acceptance/aoe4-page-search.spec.ts` uses fresh contexts, and its one mid-test `goto` (line 516) follows no template edit.
  - The 3-field record needs no schema library.
  - Unverified assumptions are listed.
  - Standard risk is right, with no `criticalPaths` symbol touched.
  - Size is fine at about 110 LOC.
- Sibling overlap: SGS-277 can run in parallel with SGS-273, 274, 275, 276, 278 and 279. It edits the `SearchPanel` container's initial state and adds an effect. SGS-275, 276 and 279 edit the view, the hole rows and the run and apply handlers, so the conflicts are textual only (the same files, the same doc paragraphs and the shared spec file). The docs and spec overlap is resolved at rebase. SGS-279 runs after SGS-275, not after SGS-277. No `Depends on` is needed.
- The docs criterion (11) is on prose, so the review-only form is allowed. It must also cover the cleared-field case from gap 1.
- The debounce acceptance case (criterion 5) is timing-based. Consider Playwright's `page.clock` so the 500 ms cannot flake. The ticket does not need to dictate this.

## Spec gaps

- Scope / criterion 8 / docs - the restore goes through `importSearchDirectives`, which loses more than the half-filled hole rows the ticket names, and the ticket does not say so. A scalar form field that is cleared (budget, seed, duration, stall, score times, float fields) is written by `composeSearchTemplate` as a bare `#search budget` line. `oneToken` and the other readers reject it, so it comes back as a line in the body and the field falls back to the default. Two hole rows with the same name collapse into one on restore (`readHoleLine` replaces by name). An implementer will either miss this or "fix" it in the form code. Proposed fix: add the cleared scalar field and the duplicate-name hole rows to criterion 8's cases and to the doc sentence about what does not come back as a row. State that they follow the same stays-in-the-body, issue-at-Run rule as Q15. [mechanical]
- Acceptance criterion 2 - Scope's `readSearchTemplate` rule also returns null for a value that is not an object (for example `null`, a number or an array) and for a missing or non-string `savedAt`. The criterion lists no such rows, so a test table could leave those branches unexercised. Proposed fix: add "JSON that is not an object" and "`savedAt` missing or not a string" to the null cases in criterion 2. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
