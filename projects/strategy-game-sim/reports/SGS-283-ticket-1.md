# SGS-283 ticket report

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-283-guide-check-command.md`

**Summary.** "Add `npm run guide-check` with its report, exit codes and summary file". Feature, M21, component aoe4-build-order, risk standard. About 250 business-logic lines: new `guides/{cli-run,report,summary}.ts`, `scripts/guide-check.ts` and a `package.json` script. Depends on SGS-280. Covers M21.3 (command and report) and M21.6 (summary numbers, command docs, unit tests). `summary.json` is not committed.

**Diagrams.** None: single component, outside the core control loop.

**Open questions.** None.

**Choices made where the design is silent** (all in the ticket's Scope):
- The report counts `not-reached` as outside, and leaves `banked` out of the within/outside counts.
- A guide line gives separate mean differences for seconds and villagers. The design's one "mean signed difference" per guide would average two units.
- `largestMissSeconds` is 0 when no guide has that age checkpoint, since the design reserves `null` for an unreached one.
- The summary path is relative to the working directory, so a process test can run `--write` without touching the repo's `data/`.

**Overlap.** SGS-280 writes the library README and `ARCHITECTURE.md` rows this ticket extends, hence the dependency. Outlines B and C edit `guides.ts` and guide data, which this ticket does not edit. The `summary.json` commit, data README refresh step and calibration docs stay with outline E.

**Checks.** `ticket-lint.py --graph --spec` against `origin/main` (2c28757) printed nothing on the final ticket. Searches found no test that pins the `package.json` scripts. The "one command-line entry point" sentence in the library README is in Scope. No tests were run. The spec-gate self-check is skipped (standard risk).

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-283-guide-check-command.md
risk: standard
questions: 0
