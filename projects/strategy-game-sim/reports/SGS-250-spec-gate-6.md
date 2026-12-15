# SGS-250 spec gate 6

Ticket: tickets/SGS-250-example-search-templates.md (M16, standard, Depends on SGS-246 and SGS-248). Base: origin/main. SGS-246 is `needs_review`. SGS-247 and SGS-248 are `needs_spec` with no branch, so I read their tickets for end-state shapes. I made no scratch checkout.

`ticket-lint --graph --spec` reported no errors. Warnings, judged:
- `sibling-overlap` with SGS-249 on `data/aoe4-build-order/README.md`: SGS-249 leaves that README to this ticket (its Out of scope), so the two run in parallel. Accepted.
- `code-search` on criteria 1, 7, 10, 12 and 13: false positives. They name template paths and test targets, not code searches.
- `review-only` on the data README criterion: the criterion is about a doc, so the review-checked form is allowed.

## Prior gaps (spec-gate-4)

Both are closed. The tail-length criterion now names the last non-reaction step of the written-out order. The reference check now asserts, before the comparison, that the start point scores strictly below hand-best (or is rejected while hand-best is accepted).

## Checks that pass

1. Grounded scope: `builds/english-1tc-council-hall.json` is in origin/main with the rally at 7. `data/aoe4-build-order/` has no `search/` directory yet, and the ticket says the files are new. design/M16.md carries the "Example tolerances" and "Start values and guide comparison" decisions the ticket cites (the stone float of 50 or less from 30 s after TC2 placement is verbatim).
2. Testable criteria: each criterion is a test over the parsed template or the search result. Tolerances come from the design. Hand-best values and the guide mapping come from the owner-approved research report. The test-impact search finds no existing test that enumerates the directory.
3. Open questions: none, in the ticket or the design.
4. Invariants: A1, A2 and A3 are listed correctly.
5. Contracts: the names are the design's and its dependency tickets'.
6. Size: 0 business-logic lines.
7. No diagram trigger. `On merge: none` is right. Risk `standard` is right: no `lib/` change and no `criticalPaths` symbol, so item 16 does not apply.
8. Docs: the data README is in Scope and is the only doc listing the directory's files. No rule exception is added, and no input crosses a trust boundary.

## Notes (non-blocking)

- The body keeps trigger thresholds (`wood >= 150`, `farms*37`). They are tuning, not simulation game numbers. A one-line README remark saying so would help a reader.
- If the 2TC hand-best point or a guide check fails at the guide start values, the ticket already says to report a blocker and not loosen a tolerance.
- The README entries could link `docs/aoe4-build-order-search.md` once SGS-249 lands.

## Verdict
verdict: READY
