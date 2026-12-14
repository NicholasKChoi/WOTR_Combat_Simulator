# SGS-243 ticket report 1

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-243-raise-build-step-limit-to-1000.md

## Summary

"Raise the AoE4 build order step limit from 200 to 1000", component aoe4-build-order, Type Chore (as launched), Milestone none, Risk high, about 10 lines of business logic, 0 open questions. Diagram: none (single-component).

Findings that shaped Scope:
- `SIM_INPUT_BOUNDS.steps` (schema.ts) is one constant for both the written cap and the after-repeats cap, so one edit raises both. Other `200` bounds (repeat, count, builders, instance, triggerCount, startVillagers) are different limits and stay.
- Raising only `steps` is not enough. Saving round-trips the build through paste text (`roundTripIssues` in saved-builds.ts), and `textChars` is 20,000. A 1000-step build exceeds that, so a 1000-step build could not be saved. `textChars` rises too.
- `SAVED_BUILD_MAX_BYTES` is 65,536. The route `bodyParser.sizeLimit` is 128kb on builds/index, named-builds/index and named-builds/[id]. The byte cap and body limit rise together, and the body limit stays above the cap. Build sets (16kb) are unchanged.
- The ticket gives rules, not constants. The implementer measures the longest formatted line and the largest valid record, then records the measurement and chosen caps.
- OpenAPI: `BuildOrder.steps.maxItems`, the step-count descriptions, the `65536` and `128 kb` texts, and the `90345 bytes, more than 65536` examples change. `info.version` goes one minor above SGS-241's 2.9.0, because a relaxed request bound is a contract change.
- Docs: the step-cap sentences in `docs/aoe4-build-order.md` and `docs/aoe4-build-order-format.md`, and the 20,000-char comments in two acceptance specs.
- Existing tests that pin the limits are listed as examples with a rule: a test of the changed limit gets the new value, and every other assertion stays.
- Simulate route performance is a criterion: a 1000-step build at the maximum `durationSeconds` is measured with a time bound. If the run is superlinear, the implementer stops and reports a spec gap instead of changing simulation logic. I did not measure it myself.

## Type and Risk

- Launch Type: Chore. Written Type: Chore, unchanged.
- The visible change is only the number inside limit messages and docs, which comes from the constants. The owner's `(standalone chore)` decision in PROJECT.md Decisions keeps it a Chore.
- Risk is high through the strongModelTriggers item "changes a bound or cap that enforces S3". No criticalPaths symbol changes.
- Invariants field: AoE4 Build Order Simulator (A1, A2, A3), S3.

## Overlap

- Depends on SGS-239, SGS-241 and SGS-242. SGS-241 edits `schema.ts`, `saved-builds.ts`, the named-builds routes, `openapi.json` and both docs. SGS-242 and SGS-239 edit `docs/aoe4-build-order.md`. Same-file overlap counts as same section, so the ticket waits behind them. This is a long chain (239, 241, 242, then 243).
- Lint after the fix has one warning, `review-only`, on the docs criterion. It stands because docs are text no test can run.

## Checks

- `ticket-lint.py --graph --spec` exits with only that warning. The Invariants and path errors it first reported were fixed.
- I did not run the criteria that name commands, and I made no scratch checkout.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-243-raise-build-step-limit-to-1000.md
risk: high
questions: 0
