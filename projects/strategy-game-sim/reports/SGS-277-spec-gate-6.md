# SGS-277 spec gate (report 6)

Ticket: `tickets/SGS-277-search-template-storage.md` (re-spec 2), risk standard, base `origin/main`. Code read at `origin/main` after `git fetch`.

Lint: no errors. The sibling-overlap warnings (SGS-273, 274, 275, 276, 278, 279) are textual-only overlaps in docs and the shared panel file, resolved at rebase; no `Depends on` is needed (same finding as reports 2 and 4). The review-only warning is on the docs criterion (criterion 11, prose a reviewer reads), which may stay reviewer-confirmed.

## Notes

- Report 4's gap is closed. Re-read `lib/aoe4-build-order/search/template-form.ts` at `origin/main`: `formLayout` writes a nameless row with values as `#search hole <values>` (`joinWords` drops the empty name), and `readHoleLine` takes the first word as the name. With one value word, `values.length === 0` rejects the line; with several, the row comes back with the shifted name and no body line. A name holding a space splits the same way. Scope's loss list, the docs bullet and criteria 8 and 11 state this correctly.
- Checked against the code: `readSearchTemplate` and `writeSearchTemplate` are new, and `browser-storage.ts`, `search-panel.tsx`, `storage-test-helpers.ts`, `my-sets-storage.test.ts` and the "Enter in a form field" case in `acceptance/aoe4-page-search.spec.ts` all exist. The two doc sentences quoted from `docs/aoe4-build-order-ui.md` (the editor toggle paragraph and "Nothing in the Search view survives a reload") match the base, and so does the first-open seeding sentence.
- Non-blocking: a hole row whose start field holds a space (`= a b`) is also rejected by `readHoleLine` (`after.length !== 1`) and comes back as a body line. The general Q15 rule already in Scope (an unreadable `#search` line stays in the body, with its issue at Run) covers it, so no gap. The implementer may add it to the doc sentence if convenient.
- Everything earlier reports found sound still holds: record shape and key, risk (no criticalPaths symbol touched), size (about 110 LOC), unverified assumptions, no open questions, `On merge: none`, input-validation threshold (3 flat fields).

## Verdict
verdict: READY
