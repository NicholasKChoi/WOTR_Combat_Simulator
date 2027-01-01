# SGS-284: ticket report

Ticket: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-284-fit-gather-and-walk-numbers.md`

**Summary.** "Correct the gather and walk numbers from the calibration guides and hold every guide to its tolerance". Feature, M21, aoe4-build-order, `high` risk (changes what every run computes). About 30 lines of non-test edits (data values, sources, exceptions, possible build retunes) plus about 150 lines of tests, pins and docs. Depends on SGS-281, SGS-282 and SGS-283 (SGS-280 through them). Covers M21.1 (set-level rules), M21.4, M21.5 and M21.6 (`summary.json`, calibration docs).

**Diagrams.** None: no trigger applies.

**Open questions.** None.

**Read at.** `origin/main` 2c28757. The four dependency tickets have no branch yet, so their end state comes from their ticket files. No test or trial fit was run, so which numbers will qualify is unknown.

**Added beyond the plan and design**
- `docs/api/openapi.json` simulate 200 examples are compared with a real run by `acceptance/aoe4-simulate-api-contract.spec.ts`, so a number change means deriving them again.
- `acceptance/aoe4-population-cap-mark.spec.ts` also needs its third set member never to reach the cap, and its zoom windows sit around the members' cap times. `acceptance/aoe4-simulate-api-markers.spec.ts` and `aoe4-simulate-api-triggers.spec.ts` pin timings too.
- A fit trial that gives a calibration guide a circularity problem is rejected. The design's `accept` row does not say this, but M21.2 and the strict test require it, and guide builds are not edited to fit.
- A criterion checks the fit against the `was` values in the source text: the calibration sum is lower and the holdout sum is not higher. It reads "before" for holdouts as the fitted numbers at their old values, so a raw rate corrected from a better citation is not undone by it.

**Later work.** Outline F (the help dialog) reads the `summary.json` this ticket commits. No open ticket deletes or replaces code this one changes.

**Lint.** `ticket-lint.py --graph --spec` exits 0 with no output.

## Verdict
verdict: WRITTEN
ticket: /home/user/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-284-fit-gather-and-walk-numbers.md
risk: high
questions: 0
