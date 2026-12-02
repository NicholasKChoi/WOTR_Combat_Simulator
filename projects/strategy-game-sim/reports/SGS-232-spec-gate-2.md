# SGS-232 spec gate, report 2

Read at origin/main after `git fetch`. `ticket-lint.py` printed no errors or warnings.

## Notes

- Grounding checked: `english-1tc.json` ends with a single gold reaction (gold to gold#2) and has no sheep reaction. The sheep check in `lib/aoe4-build-order/builds.test.ts` (it.runIf on `sheep gatherers move off at run-out`) holds the idle assertion that Scope says to move. The README `english-1tc` entry and the `docs/aoe4-build-order-ui.md` prebuilt-builds paragraph exist as described.
- The README general bar paragraph (lines 50-66) and the UI doc bar (lines 262-270) state no idle-at-run-out rule. Scope names the UI paragraph for that statement, so the criterion "no doc paragraph named in Scope contradicts the build file" holds. Consider adding the README general bar to the docs list for the same sentence so the two statements of the bar stay aligned (non-blocking).
- Depends-on SGS-225/226/227 are M14 UI tickets with no link to the build data. They only delay this ticket. Confirm the dependency is intended (non-blocking).
- The Scope rule for shifted tests is rule-based, with examples marked as found by a run. That is acceptable. The acceptance specs importing `english-1tc.json` also include `aoe4-build-order-m3-flow`, `m4-flow`, `markers`, `waits`, `research`, `house-rule`, `population-limit`, `deer-pack`, `prebuilt-plans` and `smoke-preview`. The "search the other specs" rule covers them.
- No exception clauses are added, no new contract, input or external-service behavior, and no overlap with an open ticket on `english-1tc.json`. Risk standard fits: data-only change, no criticalPaths symbol.

## Verdict
verdict: READY
