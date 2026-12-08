# SGS-228 review 6

Branch `sgs-228-set-upgrade-dot-specs`, tip 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b, base origin/main. Only file in the diff: `acceptance/aoe4-units-chart-upgrade-dots.spec.ts` (test-only). Full review; no earlier gate passed. Review 4 had one finding (incomplete mutation record); this pass checks that it is fixed.

## Blocking findings

None.

Record check (the finding of review 4): `mutation-items.sh <checkout> origin/main` at the tip prints `at 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b 8aed5cb722017a9d`, equal to the hash quoted in implementer-5's Mutation checks. It prints 71 items; every one has a row in implementer-5 (the report also holds two extra rows, 598 and 613). Each row names a distinct break and a failing line that is an assertion on that item (helper plus call site where the assertion sits in a helper). Every test item (580, 602, 624, 634, 647, 666, 678, 693, 705, 723, 736, 750) has one claim row per claim in its name. I read the spec bodies against the rows: the failing lines are the assertions that check the stated claim (rings on `m2:` line, filled on bare-key line, position-rule rejected by the switch case, ends-before drawn counts, rising reads, legend and unit-tier hide, Buildings and other charts, zoom drop and restore, ring before dot and larger, fainter text, no overlap, undo steps). Stated-choice alternatives are recorded for the position rule, the active-member-only dots, and the ring ordering. No assertion remains that the record shows as unfailable (five were deleted; the unit-tier count ordering race was fixed at 670-671). Review ran no mutation, per the gate rules.

## Acceptance criteria

1. Rings on member 2's `m2:` line (count from simulate reply, on line, white fill, line stroke, member dash, larger than filled dot; active member's filled dots on bare-key line): pass (580-600, rows 588-596, 598).
2. Active-member switch (new active filled, previous rings with `data-run` 1 on bare-key line, solid dash): pass (602-621; rows 607-619).
3. Active member ends before the upgrade, longer member still draws its rings: pass (624-632; derived from the longer member's own simulate reply at 574-577).
4. Rising line on the line for active and non-active member, one evaluate under poll: pass (634-645, `expectRising` preconditions 554-561).
5. Legend hide/show, unit-tier hide, Buildings and other charts: pass (647-691).
6. Zoom window asserted against the upgrade time first, then restore for both members: pass (204-221, 693-703).
7. Same text: ring and filled dot at one point, ring first in the document and larger: pass (705-721).
8. Ring tier texts (name, inside plot, clear of ring, fainter, no overlap at shared point, hide/zoom/Buildings and undo): pass (723-778, helpers 421-445).
9. Layout reads in one evaluate under poll/toPass: pass (`readDots` 107, `expectOnLine` 159, tier helpers).
10. Pre-existing cases keep their assertions; no `pinned`/`PINNED` reference in the file (grep empty): pass.
11. Typecheck passes: `npx tsc --noEmit` exit 0 in the scratch (run by me). Single-file run: implementer's record, 25 passed; not rerun by me (gate rule); `unverified` by me beyond that record.
12. No INVARIANTS.md regressions: A1-A3 hold; no production file differs from main, and the template is read through `listBuilds()` only.

## Invariants

A1, A2, A3 (AoE4 Build Order Simulator): not touched by the diff; hold.

## Linter

`npx tsc --noEmit` exit 0; `npm run lint:dup` exit 0, 0 clones (both run by me in the scratch).

## Bot

`reviewBot` has no CLI or rules file: skipped.

## Conventions and correctness

Helpers reuse `acceptance/helpers.ts` (`createSetFixture`, `openBuildSetLink`, `plotPoint`, `waitForRun`, `uniqueClient`) as the exemplar `aoe4-chart-views.spec.ts` does; layout reads sit in one evaluate under poll. The set cases share setup through `createUpgradeSet`, `expectDrawn` and `expectOnLine` instead of repeating it; the ring-count checks use helpers rather than copied blocks. No inverted condition found: the ring/filled split follows "not active", asserted by both the first and the switch case.

## Non-blocking notes

- Line 530: `const LINE_MARKS =\`...` lacks a space after `=`; cosmetic.
- Implementer-5 notes that the zoom filter in `visibleUpgradeDots` for non-active runs is redundant (recharts drops an out-of-domain `ReferenceDot` itself); a production follow-up outside this ticket, no action here.
- UI inspection not run: the diff changes no UI (spec only).

## Coverage

Reviewed: the ticket, implementer-5 and review-4, the full diff stat, `mutation-items.sh` output against the record, spec lines 1-230 and 420-780 (the spec body added by the diff), tsc and lint:dup, the `pinned` grep. Lines 230-420 are pre-existing dot-case code the diff touches only through the helper selectors; read via the item listing, not line by line. No acceptance run (gate rule).

## Verdict

verdict: APPROVE
tip: 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b
