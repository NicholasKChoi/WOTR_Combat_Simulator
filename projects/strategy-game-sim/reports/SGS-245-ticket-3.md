# SGS-245 re-spec report

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-245-council-hall-unit-discount.md

Folded in the two [mechanical] gaps from the spec-gate report, and the pattern search around them:
1. Scope's docs-and-comments list now names the `SET_BUILD_NAMES` comment in `acceptance/aoe4-chart-zoom.spec.ts`, which pins the Council Hall age-ups at "269 and 923 s". The numbers are to be fixed or dropped.
2. Scope now covers the `ENG 1TC Council Hall` row of the "matches the timeline from before the limit lifted up to its cap instant" table in `simulate-house-gate.test.ts`. That row moves to its own test with a title true for it (or the title is reworded for every row), and the other rows keep their values.

Also:
- Added the other tests and acceptance specs that read the Council Hall build, as a rule with examples: the five acceptance specs plus `aoe4-chart-zoom.spec.ts`, and `simulate-house-hold.test.ts`. They are edited only if their expected value depends on a Council Hall unit's cost.
- Criterion 1 is tagged `(respec 1)` and its "at the base" wording is replaced with "before the change the council-hall case spends the entry cost, so that test fails there".
- Appended `## Re-spec 1 - 2026-12-14`.

Lint: no errors. The same `review-only` warning remains, on the docs-and-comments criterion, which no test can run.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-245-council-hall-unit-discount.md
risk: high
questions: 0
