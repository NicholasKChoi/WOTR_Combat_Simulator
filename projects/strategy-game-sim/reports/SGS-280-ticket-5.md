# SGS-280 ticket report (re-spec 2)

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md`

SGS-280 (guide file format, guide comparison and circularity check, ENG 1TC guide; `aoe4-build-order`, ~290 LOC, `high`, no dependencies, M21.1 to M21.3). The three `[mechanical]` gaps from spec-gate 4 are folded in. Scope, size, risk and dependencies are unchanged.

## Changes

- Kind criterion: an `at` that falls exactly on a sample where the value changes reports the value at `at` (`villagers`, `gatherers`, `banked`).
- Kind criterion: a `building` step that never reaches the event is not counted as an instance (`instance` 1 reports the reached one, `instance` 2 is `not-reached`).
- Causing-step criterion: a rule 3 break on a `building`, `tech` or `unit` cause listed after a repeated step gives a line. The gap named criterion 7; the case sits with the other repeated-step case, the next-to-last behaviour criterion before the docs one.
- Pattern search for the step-lookup gap: the measured `building` and `tech` values use the same lookup, so the kind criterion also names a step listed after a repeated step.

## Checks

- Base `origin/main` 2c28757, the same commit spec-gate 4 checked.
- Searched docs, source and tests for guide modules, guide files, the module map and directory-reading tests: nothing new to add to Scope. Directory tests read `builds/` and `search/` only.
- `ticket-lint.py --graph --spec`: clean.
- No diagrams required.

## Not folded in

Spec-gate 4's Notes are not gaps and add no criterion: a `tech` row per `event` value, a `repeat: 2` `build` step satisfying `instance` 2, and `autoHouses: false` in `english-1tc.json` (Scope requires it; review checks the JSON).

## Open questions

None. No overlap with other tickets found.

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md
risk: high
questions: 0
