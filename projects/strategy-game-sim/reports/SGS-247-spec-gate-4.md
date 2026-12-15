# SGS-247 spec gate (round 4)

Ticket: tickets/SGS-247-search-template.md, after re-spec 1. Read at origin/main (Depends on: none).

## Lint

- `sibling-overlap` with SGS-246 on `model.ts`, `parse-text.ts` and `schema.ts`: judged not a gap. SGS-247 creates new files only and imports from them. SGS-246 edits them, adding a skip field, suffix and result status. It does not change the `line N` label forms the rewrite rule depends on. The two can run in parallel.
- `loc` 500: the estimate says why it is one unit (the block tree and evaluator are shared by parse and expand). Accepted.

## Checks

All 17 items pass.

Round 2 gaps, both closed:
- The cross-step `by line M` reference. Scope now rewrites every `line N` a paste message names. At origin/main, `schema.ts` `toOrderIssue` (line 639) appends `stepLabel(params.earlier).label`, and `located` writes `line N`. A new criterion tests it with a directive line shifting the numbering.
- The design-table rows. Criterion 3 now has rows for the float window, float weight (0 and 2.5 accepted), `age` values, and hole-name syntax, each with an expected template line.

Other checks:
- Every imported symbol exists at origin/main: `textToBuildOrder`, `buildOrderCatalog`, `SIM_INPUT_BOUNDS` (`textChars` 100000, `durationSeconds` 60..3600), `SpendCategory`, `formatMinSec` (gives `m:ss`), `ENGLISH` in `test-helpers.ts`, and the `lint:dup` script.
- The boundaries in criterion 3 (duration 60/3600) match `SIM_INPUT_BOUNDS`.
- Hole-name case sensitivity is now stated and tested.
- The `ScoreSpec` and `SearchConstraints` names match the M16 Score section.
- The high-risk hotspots each have a test that fails when the logic breaks:
  - operator precedence;
  - the work bound, including bodies that write nothing;
  - `lineMap` not being the identity;
  - both `paste` line-number rewrites;
  - no `paste` check while another issue exists.
- Searched tests and docs for the search module and found nothing that goes stale. The ticket adds no exception against a rule stated elsewhere.

## Notes

- `#end` with trailing tokens is unspecified. It can stay so.

## Verdict
verdict: READY
