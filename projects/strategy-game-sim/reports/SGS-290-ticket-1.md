# SGS-290 ticket report

File: `projects/strategy-game-sim/tickets/SGS-290-cli-reference-loading-output-sample-template.md`

Summary: "CLI: load a `build` reference, print gain and behind, report the least-behind build, ship the sample template". Feature, M22, component aoe4-build-order, risk standard, about 180 lines of logic. It depends on SGS-288 (SGS-287 follows from it). The ticket covers:
- `loadReferenceBuild` (zod-checked body, two routes by id length, no retry).
- The `cli-run.ts` load step and its exit 1 on failure or on `reference current`.
- Gain and behind text on candidate and summary lines.
- `noBestLines(outcome, template)` with the least-behind build.
- The sample template and its `examples.test.ts` describe.

Criteria cover M22.1 and M22.2. The Type stays Feature as launched.

Diagrams: one flowchart, for the CLI and site crossing. The change is not in the optimizer loop.

Open questions: none.

Overlap: `ticket-lint` warns `sibling-overlap` with SGS-291. Here `docs/aoe4-build-order-search.md` appears in Scope only as a doc the docs ticket owns, and this ticket does not edit it. The warning stands, and the two can run in parallel.

Gaps and choices that will show up at spec-gate:
- The design says the CLI reports "reference current works only on the page". SGS-287's parser only says "the current build was not supplied". The ticket has the CLI set that wording and leaves the mechanism to the implementer.
- The directive's file line for the `could not be loaded` message is not returned by `referenceBuildId`. The ticket states the rule and the implementer finds the line.
- The exact separator on candidate lines and the helper name from SGS-288 are not fixed. The ticket states behavior only.

Check-list: the self-check does not apply (standard risk). Searches for docs and tests this change makes untrue are listed in Scope. The `--site` wording in the markdown docs is left to the docs ticket.

## Out-of-scope findings

None.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-290-cli-reference-loading-output-sample-template.md
risk: standard
questions: 0
