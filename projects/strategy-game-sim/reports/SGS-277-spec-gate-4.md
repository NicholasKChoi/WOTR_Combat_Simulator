# SGS-277 spec gate (report 4)

Ticket: `tickets/SGS-277-search-template-storage.md`, risk standard, base `origin/main`. Code read at `origin/main`.

Lint: no errors. The sibling-overlap warnings (SGS-273, 274, 275, 276, 278, 279) are textual-only overlaps resolved at rebase; no `Depends on` is needed (same finding as report 2). The review-only warning is on the docs criterion (criterion 11), which is prose and may stay reviewer-confirmed.

## Notes

- Report 2's two gaps are closed: Scope and criterion 8 now cover the cleared scalar field and duplicate-name rows, and criterion 2 lists the non-object and `savedAt` null cases.
- Re-checked against `lib/aoe4-build-order/search/template-form.ts`: a cleared scalar field is written as a bare `#search <word>` line and its reader rejects it, `readHoleLine` replaces an earlier row of the same name, and a row with neither name nor values is skipped by `formLayout`. All three match the ticket.
- `SearchPanel` initial state is `useState` for form and body, as the ticket describes.
- Everything else report 2 found sound still holds: file existence, doc quotes, key and record shape, risk, size, unverified assumptions.

## Spec gaps

- Scope restore bullet / criterion 8 / docs - one more loss of `importSearchDirectives` is unlisted. A hole row with values but no name is written by `formLayout` as `#search hole <values>` (the empty name is dropped by `joinWords`), and `readHoleLine` then reads the first value as the name, so the row comes back with a shifted name and values. A row whose name holds a space has the same effect, because the name is split into tokens. An implementer would treat this as a bug and change the form code, or write a test that expects the original row. Proposed fix: add the nameless-with-values row (and a multi-word name) to the Scope loss list, to criterion 8 as a case (the row comes back with its first value as the name, as the code does, with no body line and no issue), and to the doc sentence about what does not come back faithfully. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
