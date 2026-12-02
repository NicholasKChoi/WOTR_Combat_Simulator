# SGS-231 ticket re-spec (report 3)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-231-builds-test-run-gold-and-blacksmith-checks.md

## Summary

"Run the prebuilt-build gold, blacksmith and sheep checks on every build they apply to" is a standalone Chore in aoe4-build-order. It changes only `lib/aoe4-build-order/builds.test.ts`, about 50 test lines, and has no dependencies. The re-spec covers the spec-gate-2 gap and both of its notes. I read every build's reaction steps at origin/main.

- **Second-deposit check.** It is now its own test with a step rule, not a name rule. The rule selects builds that have a `move all` reaction from `gold` to `gold#2` and no reaction off `gold#2`. At the base that is exactly `ENG 1TC` and `ENG 1TC Council Hall`.
- **Root cause of the gap.** The original spec never checked which builds have a sheep reaction. `ENG 1TC` has none, so the step rule for the sheep check already skips it. That makes the explicit name exclusion unnecessary, and I removed it. Its dangling "backlog item below" reference went with it. Now no predicate reads the build name, and criterion 1 has no exception.
- **Shared predicates and guard.** Each predicate is defined once and read by both its `it.runIf` and a guard test. The guard fails when a check's predicate selects no build, and its failure message names that check. Criterion 3 says the guard reads the same predicate object as the gate. It requires the guard to fail when the palace predicate or the second-deposit predicate is mutated to match nothing.
- **Criterion 2.** Spear/Longbow now skips only the sheep and second-deposit checks, and the implementer records a per-build run/skip table.
- **Criterion 4.** It names a rejected-alternative mutation: selecting every build with a gold-to-gold#2 reaction must fail the test on a build that runs `gold#2` dry before 3600 s.

Pattern search: the only other name selections are `simulate-triggers.test.ts` (out of scope, already noted) and `PRODUCTION_FLOORS[build.name]`, which is a lookup, not a gate. `ticket-lint.py --graph --spec` printed no errors or warnings.

Diagrams: none (single component, not a control loop).

Open questions: none.

Overlap: none. No open ticket touches `builds.test.ts`, and there are no sibling-overlap warnings.

Possible follow-up for BACKLOG (not written; the manager decides): `ENG 1TC` has no sheep reaction, and its base run leaves villagers idle at the sheep run-out (8 at the base). This is build tuning in `data/aoe4-build-order/builds/english-1tc.json` and outside this ticket.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-231-builds-test-run-gold-and-blacksmith-checks.md
risk: standard
questions: 0
