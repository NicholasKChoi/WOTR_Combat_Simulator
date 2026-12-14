# SGS-243 spec gate (report 2)

Read at origin/main. The Depends-on tickets SGS-239, SGS-241 and SGS-242 are `needs_spec` with no branch, so
nothing was read at a dependency tip. ticket-lint reported 0 errors and 1 warning (criterion 8, review-only).
I judged the warning: criterion 8 is about doc prose, which a reviewer may confirm, but see the openapi gap below.

## Notes

- Item 13: the Chore type is covered by the PROJECT.md Decision "(standalone chore) stays a Chore" (owner
  2026-11-18, Q138). Not a gap.
- Item 17 (rule exceptions), 12 (input validation), 14 (throwaway work), 7 (diagrams) and 9 (On merge: `none`)
  are clean. Item 16: the S3 cap decision is covered by criteria 1, 2 and 4, and the time bound by criterion 5;
  the remaining hotspot gap is in the first gap below.
- The dependency on SGS-241 is for the 2.9.0 version bump and the `dataPatch` field. The byte measurement in
  Scope 3 should include the record as SGS-241 leaves it (with `dataPatch`).
- `source` is an unbounded string in the order schema (`text().optional()`), so the byte cap is the only bound on
  it. Criterion 4's "source pushing the bytes over" is therefore a valid way to reach the 413.
- Item 1 spot-checks passed: `SIM_INPUT_BOUNDS` in `lib/aoe4-build-order/schema.ts` (steps 0..200, textChars
  0..20000, the doc comment "the 200 caps"), `SAVED_BUILD_MAX_BYTES = 65_536` and `roundTripIssues` in
  `saved-builds.ts`, the three `128kb` bodyParser configs and the two `16kb` build-set configs. The cap message
  texts quoted in the ticket match the code. `CROSS_STEP_RANK` uses `steps.max`, so it follows the constant.

## Spec gaps

- Scope 5 / Acceptance criterion 6 (route performance) - the ticket says "a 1000-step build" but not which one. `offerSteps` and the reaction scan (`offerReactions`) do work per event, so a cheap build (1000 rally steps) hides the S3 risk and a held-cursor build with reactions and repeated builds exposes it; an implementer would pick whatever is easy and set the time bound from it - define the worst-case build the measurement and the acceptance test use (1000 steps after repeats that include a step the cursor waits on, build steps with `repeat`, and reaction or trigger steps, at the `durationSeconds` max), and require the test to assert that build is the one run.
- Scope 2, Scope 3 / Acceptance criteria 3 and 4 ("each step in its longest valid form") - "longest valid form" is not a bounded set: a `walkSeconds` or other real number can be written with arbitrarily many digits, and the ticket does not say whether it means raw pasted text or the canonical output, so two implementers get two caps - state the rule: the worst-case step is every optional field present, the longest catalog id and node ref, and the longest canonical number as `formatBuildOrderText` and `JSON.stringify` emit it; the test builds 1000 such steps and asserts the formatted text length is within `textChars.max` and the record bytes within `SAVED_BUILD_MAX_BYTES`, with the 1000-step build one character or byte over caught by the over-cap cases.
- Scope 6 (openapi.json) - the six step schemas' `repeat` descriptions (about lines 4857, 4918, 4967, 5007, 5060, 5100) say "and the 200-step cap counts the steps after repeats", which this change makes untrue; Scope 6 says the `1..200` descriptions of `repeat` "stay", so the implementer would leave this sentence stale - add these six descriptions to Scope 6 as edits to the step-cap sentence only (the `1..200` range stays), and add a contract-spec criterion that every openapi description naming the step cap names `SIM_INPUT_BOUNDS.steps.max` (the same spec criterion 7 already extends), so criterion 8 is not review-only for `openapi.json`. [mechanical]
- Scope 8 (existing tests) - `acceptance/aoe4-build-order-client-check.spec.ts` line 65 (`'an issue without a line has no data-line attribute'`) fills the textarea with `'x'.repeat(20001)` to hit the paste-text cap; with the cap raised it is no longer over the cap and the test fails or checks something else, and the ticket's example list omits it - add this spec to Scope 8's list, to be changed to a length one over the new `textChars` max (derived from `SIM_INPUT_BOUNDS.textChars.max`, not a literal). [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 4 owner=0 mechanical=2
