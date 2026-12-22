# SGS-271 ticket author (re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md`

## Summary

SGS-271, "Ship the Abbasid Eco Wing 2TC build with its guide reference check and a browser proof of the wing age-up" (aoe4-build-order, Feature, M19, risk standard, about 5 business-logic lines, depends on SGS-266..270). I re-specced it for the single mechanical gap in `reports/SGS-271-spec-gate-2.md`: the ticket did not list the unit tests that loop over every shipped build.

- **Scope** ("Tests that this change inverts") has a new bullet. It covers the unit tests that loop over `listBuilds()` and so will run the new build. The files the search found are listed as examples: `simulate-skip.test.ts`, `simulate-series.test.ts`, `simulate-repeat.test.ts`, `simulate-wait-details.test.ts`, `snapshot-change.test.ts`, `simulate-api.acceptance.test.ts`, `schema.test.ts` and `saved-builds.test.ts`, all under `lib/aoe4-build-order/`.
- `snapshot-change.test.ts` was not in the gate's list. The pattern search found it: its test "moves no prebuilt build result through the fields no reader consumes" loops over every build.
- **Rule for those tests:**
  - Each file is expected to pass unchanged, and the implementer runs each one alone and reports the result.
  - An assertion may get a new expected value only where it pins a per-build count or position.
  - A failure that points at an engine rule or data value goes to the stop rule and is reported `blocked`.
- **Acceptance criteria** has one new `(respec 1)` criterion for that rule.
- `## Re-spec 1 - 2026-12-21` was appended.

Other unit tests that use `listBuilds()` pick a build by name or `[0]`, or filter to English builds, so the new build does not change them. The acceptance specs outside the listed page specs also pick builds by name, by `[0]`, or import English JSON directly.

Diagrams: none (single component, no core loop; unchanged).

Lint: `ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>` exited 0 with no errors and no warnings.

Self-check items: skipped, because the ticket is `standard` (spec-gate runs them). The searches behind items 2, 11 and 17 were run over the unit and acceptance tests, and their results are folded into Scope as above. The docs and rule-statement searches from the original ticket still stand, because this re-spec changes no docs scope.

Open questions: none. Overlap with other tickets: none new.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-271-eco-wing-2tc-reference.md
risk: standard
questions: 0
