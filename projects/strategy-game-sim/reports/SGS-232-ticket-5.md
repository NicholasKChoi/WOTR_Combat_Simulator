# SGS-232 ticket report 5 (re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-232-eng-1tc-sheep-run-out-idle-villagers.md`

## Summary

SGS-232, "Move the ENG 1TC sheep gatherers off at the sheep run-out so none idle" (Bug, aoe4-build-order, standalone, Risk standard, ~60 LOC data plus tests, depends on SGS-225/226/227, all integrated). Re-spec 1 folds in the review-4 NEEDS_SPEC gaps and blocking finding 3. Why the ticket was wrong: the shifted-test rule (AC5) allowed only expected values. That rule assumed the reaction only moves pinned numbers. But moving the sheep gatherers to wood changes every later step's timing in the finite run. So the all-infinite comparison in the triggers test and the house-gate 1090 s row could not keep their old form. The ticket also did not require the new test's horizon in its name or a mutation row for it. The branch tip commit `60d3f24` stands. The rework changes three test items only.

Decisions:

1. **`simulate-triggers.test.ts`, the ENG 1TC start-time test**: option (b). The test compares the shipped run with a run where every finite node except `sheep` is infinite and `sheep` keeps its default amount. Every step must start at the same time except the gold reaction, which starts in the shipped run and stays unstarted in the comparison run. The check that both reactions stay unstarted when every node is infinite is kept. This replaces the branch tip's comparison, which covered only the steps before the sheep run-out.
2. **`simulate-house-gate.test.ts`, the ENG 1TC row short of the cap**: delete the 1090 s row (the tip moved it to 1064 s). The ENG 1TC cap-instant row already runs to the last whole second short of the cap and checks the same timeline. A row pinned to a fixed time would also break again the next time the cap moves. The comment above the row is deleted, or restated for the cap-instant rows without a fixed time. The 1060 s row stays.
3. **AC5** now allows three forms besides expected values and the gold-reaction locator: the sheep check's rename, the triggers comparison run, and the removed house-gate row.
4. **`builds.test.ts`, the new test**: its name keeps "through 1800 s" (criterion 1). The mutation record must have a row for the horizon claim: a break that leaves villagers idle at a run-out between 1200 s and 1800 s must make the test fail.
5. **acceptance-test** must run `acceptance/aoe4-build-order-m3-flow.spec.ts`, `acceptance/aoe4-build-order-m4-flow.spec.ts` and `acceptance/smoke-preview.spec.ts`. This is in Scope and has its own criterion.

## Checks run

All checks ran in scratch `ticket-SGS-232`, a checkout of the branch tip `60d3f242`, with a temporary probe test. The scratch has been removed.

- **Option (b)**: the shipped run and the run with `{ ...INFINITE_NODES, sheep: 3000 }`, both 3600 s and 43 steps, differ only at step index 41, the gold reaction (3305.17 s against `null`). This confirms the review's probe.
- **Horizon mutation**: with the ENG 1TC sheep reaction removed and the default sheep amount raised, the sheep run out with `idleVillagers` 8 at these times:
  - 6000: 1178.6 s
  - 7000: 1365.9 s
  - 8000: 1553.2 s
  - 9000: 1740.4 s
  - 10000: no run-out by 1800 s

  So a break exists that the 1800 s test catches and a test stopped at 1200 s would miss. The mutation criterion can fail.

## Lint and searches

- `ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>`: no errors and no warnings.
- Searched docs, README, data, lib and acceptance for `1090`, `1094`, `18:15` and the triggers test name. The only doc hit is `docs/aoe4-build-order-ui.md`'s example label `Population cap 18:15`. It is an example of the format, which review also judged not untrue, so it is left unchanged. The UI doc's "through 1800 s" clause, added at the tip, matches the restored test name.
- Risk is standard, so spec-gate runs the item 1-17 check; no self-check list here.

## Diagrams

None. This is a single-component data and test change, outside the core control loop.

## Open questions

none

## Overlap

SGS-234 (Docs, spec_ready) depends on SGS-232. Nothing in this re-spec changes the docs it touches.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-232-eng-1tc-sheep-run-out-idle-villagers.md
risk: standard
questions: 0
