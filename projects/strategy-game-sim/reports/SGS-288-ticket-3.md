# SGS-288 ticket report 3 (re-spec)

File: `tickets/SGS-288-reference-behind-gain-steering.md`. Title: measure a candidate against the reference (behind rejection, gain score, optimizer steering). Component aoe4-build-order, about 400 LOC, depends on SGS-286 and SGS-287, high risk. Diagrams unchanged: a flowchart and a state diagram.

Both spec-gate gaps were `[mechanical]`, so I applied their stated fixes and searched the same pattern. I did not re-explore the code.

- **`SearchOutcome` literals:** Scope now has a rule for every test or helper literal typed as `ScoreBreakdown` or `SearchOutcome`. The new fields are `null`: `reference`, `leastBehind` and `leastBehindText` on outcomes, `behind` and `gain` on breakdowns. The named examples are the `cli-format.test.ts` `summaryLines` builder and `noBestLines` call, and the `optimize.test.ts` budget-0 `toStrictEqual`. A grep at `origin/main` found no other whole-outcome literals. `cli-run.test.ts`, `examples.test.ts` and the `search-*` component tests only use the type or read fields.
- **Criteria 1 and 12:** reworded so the only allowed assertion changes are the added `null` new-field values in whole-object literals (criterion 12 also tagged `(respec 1)`).
- **Spec-gate notes:**
  - Scope now says the `spend -<amount>` text uses the number formatting `cli-format.ts` already uses.
  - Criterion 11 now tests the `behind` line through `candidateLine` or another exported printer, since `rejectionText` is not exported.
  - I left the unreachable reference-parse throw without a criterion, as the gate allowed.

`ticket-lint.py --graph --spec` printed no errors or warnings. Open questions: 0. I found no overlap with other tickets.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-288-reference-behind-gain-steering.md
risk: high
questions: 0
