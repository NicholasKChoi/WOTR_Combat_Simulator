# SGS-285 review report 3

- Ticket: SGS-285 (Feature, risk low)
- Branch: sgs-285-help-accuracy-section, tip 4e1ccb414b53f952cdf42390437fca24da8a4c6a
- Base: origin/main. First full review.

## Blocking findings

None.

## Acceptance criteria

1. Pass. `page-help.tsx` adds `help-accuracy` as the last `HelpSection`, with the ticket's heading and "The simulator is not checked against real games." Unit test "ends with the accuracy section ..." asserts all of it on the static markup.
2. Pass. `page-help.test.ts` mocks `summary.json` with distinct values and asserts each of the seven in its own sentence, so a typed or swapped number fails. The component holds no number and imports only the JSON and the `GuideSummary` type.
3. Pass. The two `it.each` rows set Feudal or Castle to `null` on its own and assert "not reached" for it and the other age's number.
4. Pass (by reading and the implementer's single-file run, 16 passed; not re-run here). "scrolling to the last section shows the accuracy text ..." asserts the section is off screen, scrolls, then asserts it is in the viewport and visible, with the committed patch and four counts.
5. Pass. The model doc ("Calibration and cross-check"), the UI doc ("Help dialog") and the data README ("Guides") each say what Scope lists. They quote no count, miss or patch number. I read the sentences against `summary.ts`, `cli-run.ts` and `page-help.tsx`.
6. Pass. See Invariants.

## Invariants

- A1 holds: no game number in code; the page reads the committed summary.
- A2, A3: paths match, but no simulation code changed.

## Contract and scope

- Names match design/M21.md (`GuideSummary` fields, `help-accuracy`, title). `PageHelp` signature is unchanged.
- Nothing listed under Out of scope changed. No control, state or keyboard change.
- Pre-existing test edits (section count 7 to 8, two test names) are all covered by the ticket's rule.

## Checks run

- `npx tsc --noEmit && npm run lint:dup`: passed, 0 clones.
- `npm test`: 156 files passed, 1 skipped; 5220 tests passed, 2 skipped (the accepted Blob live tests).
- `npx next build`: passed.
- `mutation-items.py check` over the implementer report: no output, so every item has a row and the hash is current. The claim rows were read against their test names.
- No review bot is configured.

## UI inspection

Ran `next dev` from the task checkout (server stopped afterwards, checkout left clean). Opened the dialog and scrolled to the accuracy section at 375x800, 1200x800, 1280x720 and 1800x1000.

- Overflow inside the dialog, its content or the section: none at any width.
- Overlapping section children: none. Words broken mid-word: none.
- Heading and paragraph computed styles match the first section's. Eight sections. No page errors.
- The four screenshots show the text complete and readable, with the committed values (17.1.12388, 5, 48, 40, 8, 23 s, 25 s).
- The page itself scrolls sideways at 375 px, which is below the supported minimum and not caused by this diff.
- Screenshots: `/tmp/claude-0/s/195650209559/scratchpad/review-SGS-285/help-<width>.png`.

## Non-blocking notes

- `lib/aoe4-build-order/guides/summary.ts` (`ageMiss`, not touched) gives `largestMissSeconds: 0` when no guide has the age, which the page would show as "0 s". The committed summary has 5 Feudal and 2 Castle guides, so production cannot reach this today.
- `docs/aoe4-build-order-ui.md:317-320`: the edited paragraph is wrapped unevenly (one line over the neighbouring width, one very short). Cosmetic.
- `acceptance/aoe4-help-modal.spec.ts:317`: the implementer's claim row for "scrolling to the last section" points at the last-section assertion (:322). The scroll itself is covered by the item rows for :323 and :325, so no check is missing.

## Coverage

Reviewed all six changed files: `page-help.tsx`, `page-help.test.ts`, `acceptance/aoe4-help-modal.spec.ts`, `docs/aoe4-build-order.md`, `docs/aoe4-build-order-ui.md`, `data/aoe4-build-order/README.md`. Acceptance tests were not run.

## Verdict
verdict: APPROVE
tip: 4e1ccb414b53f952cdf42390437fca24da8a4c6a
