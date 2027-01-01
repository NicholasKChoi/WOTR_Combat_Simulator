# SGS-280 ticket report

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md`

**Add the guide file format, comparison and circularity check, with the ENG 1TC guide** (aoe4-build-order, M21, Feature). About 290 business-logic lines in three new modules under `lib/aoe4-build-order/guides/`, plus one guide JSON, tests and three doc files. No dependencies. Covers M21.1 (format and first guide), M21.2 and M21.3 (comparison). Read at `origin/main` 2c28757.

- **Risk differs from the plan:** the plan says `standard`; the ticket is `high` because the estimate is over the 250-line `strongModelTriggers` threshold. No `criticalPaths` symbol changes.
- **Diagrams:** none (single component, outside the core control loop).
- **Open questions:** none.
- **Overlap:** none with open tickets. B to E build on these contracts.
- **Lint:** `ticket-lint.py --graph --spec` exits clean.

Choices made where the design is silent (spec-gate may want to check them):

- `CheckpointResult.tolerance` is the limit that applies (the exception's value, else the default).
- A `unit` checkpoint's cause is every `produce` step of that unit.
- An age-up cause is limited to landmark `build` and age-up `research` steps, so another step completing at the same instant is not taken for it.
- Fewer `build` copies than `instance` is a `problems` line.
- `compareGuide` throws on a build or input that fails its check.
- The stored build must come back unchanged from `checkBuildOrder`, because `buildOrderShape` strips unknown step keys.

The live ENG 1TC page was not read while writing this ticket: the checkpoint values come from the design, and the implementer transcribes the steps from `apiUrl`.

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-280-guide-format-and-comparison.md
risk: high
questions: 0
