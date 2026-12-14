# SGS-243 ticket re-spec (report 3)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-243-raise-build-step-limit-to-1000.md

Read at origin/main (3d12676). SGS-239, SGS-241 and SGS-242 are not integrated and none of the files read
here is on SGS-239's branch path; SGS-241's record shape (`dataPatch`) is described as its end state.

## Summary

SGS-243 "Raise the AoE4 build order step limit from 200 to 1000", standalone Chore, component
aoe4-build-order, risk high, about 10 business-logic lines (constants and three `bodyParser` configs),
depends on SGS-239, SGS-241, SGS-242. Re-spec 1 folds in the four gaps of SGS-243-spec-gate-2:

1. Performance build (untagged; re-explored `runInstant`, `offerSteps`, `offerReactions`, `offerStep`,
   `triggerHolds`, `startProduction`, `houseDemand` in `lib/aoe4-build-order/simulate.ts`). Scope 6 now
   defines the worst-case simulate build as rules: 1000 steps after repeats at
   `durationSeconds.max`, reaction steps whose triggers stay unmet (offered every instant), build steps
   with `repeat` (instances accumulate), produce steps (many events), and a held cursor. The implementer
   also measures the same build cut to 200 steps to show scaling. Criterion 6 makes the test assert the
   request and result have those features before asserting the time bound. Scope 6 also notes the
   simulate route uses the framework's default body limit and asks for the worst-case body size.
2. "Longest valid form" (untagged; re-explored `formatBuildOrderText`, `formatAction`, `formatTrigger`,
   `formatStart` in `parse-text.ts` and `roundTripIssues`). New Scope 2 defines the worst-case step and
   build: every optional field of the longest action present, `repeat` omitted, longest catalog ids and
   node refs, in-bound integers with the most digits, canonical `String(n)` and `JSON.stringify` forms
   (saved builds must round-trip, so only integers count), plus the longest `start` line. A test
   helper works it out from the catalog and `SIM_INPUT_BOUNDS`. Scope 4 defines the worst-case
   record (SGS-241's `dataPatch`, `name` at max in the widest UTF-8 characters, `source` absent).
   Criteria 3 and 4 assert that the text and bytes fit within the caps, and that a cap set below the
   worst case makes a test fail.
3. openapi `repeat` descriptions [mechanical]: Scope 7 adds the step-cap sentence of the six `repeat`
   descriptions (only that sentence; `1..200` stays). The pattern search also found the rename 413
   description and the save and named-create operation descriptions that say `128 kb`, and these are
   now named. Criterion 8 adds a contract spec that checks every description stating the step cap
   against `SIM_INPUT_BOUNDS.steps.max`, with a non-empty-match guard. Criterion 9 is now
   review-only for the two `.md` docs only.
4. client-check spec [mechanical]: Scope 9 adds `acceptance/aoe4-build-order-client-check.spec.ts`. The
   pattern search for tests that pin the 20,000/20,001-character cap also found the
   `aoe4-simulate-api.spec.ts` removed-text row ("a text of 20,001 characters ... not out-of-range") and
   the mocked `20_001` text in `saved-builds.test.ts`. Both are added, and limits are derived from the
   constants.

Diagrams: none (single component, no core-loop change; the template's no-diagram sentence stands).

Open questions: none.

Overlap: none new. SGS-241 edits `docs/api/openapi.json` and the version-pinning specs, and this ticket
already depends on it. `ticket-lint --graph` printed no `sibling-overlap` warning.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>`: 0 errors, 1
warning: review-only on criterion 9. It stands because the criterion now covers only prose in
`docs/aoe4-build-order.md` and `docs/aoe4-build-order-format.md`, which no test can run, and the
openapi statements moved to a contract-spec criterion. The ticket is `high` risk, so spec-gate runs
the items 1-17 check; no self-check list here.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-243-raise-build-step-limit-to-1000.md
risk: high
questions: 0
