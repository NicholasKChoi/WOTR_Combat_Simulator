# SGS-280 ticket report (re-spec 1)

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md`

**Add the guide file format, comparison and circularity check, with the ENG 1TC guide** (aoe4-build-order, M21, Feature, risk `high`). Size is still about 290 business-logic lines, with no dependencies. It covers M21.1 (format and first guide), M21.2 and M21.3 (comparison). Code was read at `origin/main` 2c28757.

## Findings folded in

| spec-gate gap | change |
|---|---|
| A misspelled step key could not fail the test | The per-guide criterion checks the `build` value from the raw JSON file and compares the returned order with it. Scope's Tests line says why. |
| Circularity lines missing from `compareGuide` problems | The `problems` criterion names a guide whose only fault is a broken circularity rule. |
| Rule 3 equal-time boundary | A start at exactly the earlier trigger's `seconds` gives a line. |
| Second `produce` step of a unit | A new criterion names it. |
| Cause of a `building` checkpoint | Scope: every `build` step of that building is a cause, whatever the `instance`. The same rule is stated for `tech` and `unit`. The new criterion covers `instance` 2 with the trigger on a step that is not first in the list, and rule 3 broken only by the later-listed of two matching steps. |

Why the ticket was wrong: some criteria were written without checking that a wrong implementation would fail them, and the cause was fixed for only two of the four checkpoint kinds.

## Changes from the spec-gate notes

- The "`time` trigger on an earlier reaction step" case is gone. `checkBuildOrder` rejects such a step (`crossFieldProblems` in `schema.ts`), so the case could only be tested on an invalid build. In its place, a `time` trigger on a step listed after the cause gives no line.
- The criterion no longer mentions the 60 s lower bound, which cannot be reached.
- The status criterion now checks the reported `tolerance`.
- The default limit is checked before an exception, so a miss within it is `within-default` even when the exception's `value` is smaller.

## For the next spec-gate run

- **Stricter than the design's wording:** counting every matching step as a cause means a `time` trigger on a later copy of a building is flagged even when the checkpoint is about an earlier copy. SGS-281 and SGS-282 follow the same circularity rules; neither ticket calls for such a trigger.
- **Left as is:** a `unit` checkpoint for `villager` is reported as never made when the build has no `produce` step for it. No guide in the design has one.

- **Diagrams:** none (single component, outside the core control loop).
- **Open questions:** none.
- **Overlap:** SGS-281 to SGS-285 build on these contracts, directly or through each other. No contract name or type changed, so they need no edit.
- **Lint:** `ticket-lint.py --graph --spec` exits clean.

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md
risk: high
questions: 0
