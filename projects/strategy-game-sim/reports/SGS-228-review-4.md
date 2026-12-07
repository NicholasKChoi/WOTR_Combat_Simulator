# SGS-228 review 4

Branch `sgs-228-set-upgrade-dot-specs`, tip a4b366d49d8277122bd75ef67c8ebb897e5a8885, base origin/main. Only file in the diff: `acceptance/aoe4-units-chart-upgrade-dots.spec.ts`. Earlier reports of this id: implementer-2, implementer-3, ticket-1; no earlier review or acceptance-test report exists, so there were no earlier review findings to check.

## Blocking findings

- acceptance/aoe4-units-chart-upgrade-dots.spec.ts (about 70 added or changed items, e.g. lines 171, 444, 550-560, 570, 580-601, 626-634, 654-678, 689, 704-723, 735-739, 742-756, 761-780) - test - The mutation record does not cover the checked unit. `mutation-items.sh` at the tip (`at a4b366d49d8277122bd75ef67c8ebb897e5a8885 f15c09b7ba7e3003`, equal to the hash in implementer-3) prints about 70 items. Implementer-3 holds rows for only about 14 of them (the switch test at 609-621 and the rising-case step 647-649). Implementer-2 states "I did NOT break each item individually" and holds 11 behaviour-level rows with failing lines for only some items (e.g. 589-596, 625, 711, 725), and lists the rest as "not claimed as checked": the precondition assertions, the legend aria-pressed and line-count assertions, the unit-tier line hide, the `data-run` and `at` equality checks, the `m2:` and `data-run="1"` absence checks, the ring text name and inside-plot checks, and the tier removal and undo steps. Implementer-3 also says it "did not complete a per-item table". It leaves the switch-case filled-fill (616) and `expectDrawn` (623) rows without a failing line. Items with no row are a blocking `test` finding, and claim rows are also missing for the names' claims (for example "hiding the unit-tier markers ... leaves every dot and ring drawn", "undoing each brings them back", "does not overlap"). The rows that exist rely on `-g` selections of whole behaviours, so I cannot tell which assertions can fail. Direction: run the per-item mutation (common.md Tests, steps 1-5) in a `mutate-sgs-228` scratch for every item `mutation-items.sh` prints, plus one claim row per claim in each test name, each with the item `file:line`, the claim's words, and a failing `file:line` that is an assertion checking that claim; delete any assertion no break can fail; record the table in a new implementer report at the same `at` hash.

## Acceptance criteria

Verified by reading only (no acceptance run, per gate rules); implementer reports 25 of 25 cases passing at the tip.

1. Rings on member 2's `m2:` line (dash, fill, stroke, radius, count from simulate reply): pass by reading (580-601); mutation record incomplete (finding above).
2. Active-member switch: pass by reading (604-621); the earlier production defect is fixed on main (32dd602), and the switch case is restored; record partly incomplete.
3. Ends-before-upgrade case: pass by reading (626-634); no row for 634 or the precondition 628-629.
4. Rising line, both members: pass by reading (637-648); rows exist only for 645-649.
5. Legend hide, unit-tier hide, Buildings and other charts: pass by reading; no rows.
6. Zoom with the window asserted against the upgrade time first: pass by reading (773); rows only for the `expectNoDots` count.
7. Same point, ring before the filled dot and larger: pass by reading (709-723); rows exist only for the order and radius breaks.
8. Tier texts: pass by reading (727-780); rows exist only for fainter text and overlap.
9. Layout reads in one evaluate under poll/toPass: pass (`readDots` and the tier helpers keep one evaluate).
10. Pre-existing cases keep their assertions; no `pinned`/`PINNED` reference in the file (grep, empty): pass.
11. Typecheck: `npx tsc --noEmit` passes in the scratch (run by me). The single-file run is the implementer's record, 25 passed; not rerun by me.
12. No INVARIANTS.md regressions: A1-A3 hold; no production file differs from main, and the diff is a test file only.

## Invariants

A1, A2, A3 touched by neither the diff nor the template read: hold.

## Linter

`commands.lint` first part (`npx tsc --noEmit`) exits 0 in the scratch. `npm run lint:dup` I did not run; the implementer records exit 0.

## Bot

`reviewBot` has no CLI or rules file: skipped.

## Non-blocking notes

- Implementer-3 deletes two assertions (zero filled dots on member 1's series and zero rings on member 2's series in the switch case) as unfailable alone; fine.
- UI inspection not run: the diff changes no UI (spec only).

## Coverage

Reviewed the ticket, implementer reports 2 and 3, the `mutation-items.sh` output over the full range, tsc, and the `pinned` grep. I did not read the spec body line by line beyond the item listing, since the record finding blocks regardless. Conventions and correctness of the spec's helper reuse versus `aoe4-chart-views.spec.ts` are left for the next pass.

## Required fixes

- [ ] acceptance/aoe4-units-chart-upgrade-dots.spec.ts:171-780 - Complete the per-item mutation record: for every item `mutation-items.sh <checkout> origin/main` prints, and one claim row per claim of each added test's name, give a row (item `file:line`, claim words, a failing `file:line` that is an assertion checking that item or claim). Make each break in a `mutate-sgs-228` scratch, reset between breaks, and delete any assertion that no break can fail. Put the table in the new implementer report with the `at` hash of the tip.

## Verdict

verdict: REQUEST_CHANGES
tip: a4b366d49d8277122bd75ef67c8ebb897e5a8885
text-only: no
