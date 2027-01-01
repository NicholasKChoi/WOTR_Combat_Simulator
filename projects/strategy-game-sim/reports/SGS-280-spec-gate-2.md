# SGS-280 spec-gate report

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md`

The ticket is close to ready. It needs one behavior rule for `building` checkpoints, and four criterion fixes, one of them for a test that cannot fail as written.

Checked at `origin/main` 2c28757:

- `ticket-lint.py --graph --spec` exits clean.
- The files and symbols Scope names exist.
- The live guide (`/api/builds/reinDv5vkVX6KUny571E`, HTTP 200) is Season 13, and its splits plus builders give the ticket's villager totals: 13, 17, 21, 26 and 27. It also shows 2 on gold at 3:50 and Feudal at 4:00.
- A throwaway vitest probe confirmed that `buildOrderShape` strips unknown step keys, so the stripped build then passes `checkBuildOrder` unchanged.

## Notes

- `durationSeconds` cannot reach its lower bound of 60, since the largest `at` + 300 is at least 300. No test can fail on that bound.
- Criterion 7's "`time` trigger on an earlier reaction step" cannot occur in a valid build: `checkBuildOrder` allows a reaction only with a `depleted` trigger. A test has to call `circularityProblems` on an unchecked guide.
- No criterion checks that `CheckpointResult.tolerance` holds the exception's `value`. A row in the status tests would cover it.
- A `unit` checkpoint for `villager` would be reported as "never made", because the default Town Center production has no `produce` step. No listed guide needs one.
- An exception whose `value` is below the default can make a miss both within the default and over `value`. The implementer has to pick an order; the `problems` line fires either way.

## Spec gaps

- Acceptance criterion 2 (listed guides, "so a misspelled step key fails") - the test cannot fail: `listGuides()` parses each file with `guideFileSchema`, whose `build` is `buildOrderShape`, which has already stripped unknown keys, so `checkBuildOrder` returns the stripped build unchanged - an implementer following the criterion writes a test that passes with a misspelled `trigger` or `builders` in the file - fix: the criterion says the test reads `build` from the raw JSON file (before `guideFileSchema`) and requires `checkBuildOrder`'s returned order to equal that raw value. [mechanical]
- Scope `compare.ts` / Acceptance criteria (circularity lines in `problems`) - no criterion fails if `compareGuide` leaves the `circularityProblems` lines out of `GuideComparison.problems`: criterion 6 omits them and criterion 7 calls `circularityProblems` directly - criterion 2 relies on this to keep a circular stored guide out, so dropping the lines would pass every test - fix: add to criterion 6 the case of an inline guide breaking a circularity rule, whose `compareGuide(...).problems` has the line naming the checkpoint id. [mechanical]
- Acceptance criterion 7, rule 3 - the equal-time boundary is not named: a causing step that starts at exactly the `seconds` of an earlier step's `time` trigger - this is the usual way a clock decides the start, and a test with a strictly earlier start passes when `<=` is written as `<` - fix: criterion 7 names that equal-time case as one that gives a line. [mechanical]
- Acceptance criterion 7, `unit` causes - Scope says every `produce` step of the unit is a cause, but no criterion fails if only the first is checked - an implementer can satisfy criterion 7 with a single `produce` step - fix: criterion 7 names the case of a `time` trigger on a second `produce` step of the checkpoint's unit, which gives a line. [mechanical]
- Scope `compare.ts`, circularity (cause of a `building` checkpoint) - Scope fixes the causing step for `age` and `unit` only, and design rule 2 says "the matching `build` step", which is ambiguous when several steps build that building (`instance`) - an implementer may take the first in list order, the `instance`-th in list order (wrong when start order differs) or the `instance`-th by time (undefined when not reached), and rules 2 and 3 then pass a clock-driven step - fix: state the rule in Scope, suggested: as for `unit`, every `build` step of that building counts as a cause, which needs no result for rule 2; add a criterion with `instance` 2 where the `time` trigger sits on the step that does not come first in the list, and it gives a line.

## Verdict
verdict: NEEDS_SPEC
gaps: 5 owner=0 mechanical=4
