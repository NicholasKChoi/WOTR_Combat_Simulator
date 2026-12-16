# SGS-248 spec gate, re-spec 4 (report 12)

Ran `git fetch`, `code-repo.sh`, and `ticket-lint.py` (no errors or warnings printed). I read the ticket, design M16 (Contracts, Behavior rules), `search/template.ts` `readFloat` at `origin/main` (the dependency SGS-247 is integrated), and `model.ts`.

## Checks

- Grounded scope: `readFloat` exists and accepts any `from < to`, as the ticket says. `StepTiming.waitingOn` is `StepWait | null` and `armedAt` is `number | null`. All the files the ticket names as new are new.
- Re-spec 4 change, empty float window: the `invalid` rejection, with zero averages and penalty, no NaN, and the other terms read from the result. The ticket, the design row and the contract bullet now agree. The rule is testable. One criterion has a fail-case for a mean over no samples. A second covers a one-sample window and the `searchBuilds` end state (`best: null`). The rejection-order criterion puts `invalid` before `age`.
- Testable criteria, open questions, invariants (A1, A3), contracts and the SGS-247 dependency all hold. Open questions are none. The 360 LOC estimate fits the size rule.
- High-risk hotspots: best selection, `improved`, cache hits in acceptance, round control flow, restart draws, budget-before-`shouldStop` precedence, and the stall rule. Each has a criterion naming a test that fails when the logic breaks.
- Docs: no existing doc or README names the new modules. The ticket records the search it ran. The design is already corrected.
- Rule exceptions: none added.

## Notes

- `optimize.test.ts` `parsed()` copies `template.test.ts` `template()`. Extracting it would touch existing files, which the Scope rules out. It is a BACKLOG item (review 10 already noted it).
- `searchBuilds` does not validate `options.budget`. SGS-249, the CLI ticket, should validate it against the parser's 20000 bound.

## Verdict
verdict: READY
