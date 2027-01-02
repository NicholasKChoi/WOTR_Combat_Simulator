# SGS-288 spec-gate report 2

Read at origin/main (after `git fetch`). The Depends-on tickets SGS-286 and SGS-287 are not integrated, so their end state is taken from their tickets. `ticket-lint.py` printed nothing: no errors or warnings. Risk `high` is right, because `beats` and the reference simulation sit in the optimizer's decision path. The design's Types and Behavior rules match the ticket. The hotspots all have a failing-test criterion: the `beats` rules, key order, precedence, single reference simulation, budget neutrality, and `onReference` before `onCandidate`.

## Notes

- Spend text `spend -<amount>`: the ticket does not say how `<amount>` is rounded or formatted. Say "same number formatting as the existing spend and score text" in the criterion, or the implementer guesses.
- "A reference text that fails `textToBuildOrder` here throws" has no test criterion. It is an unreachable edge that SGS-287 already rejects, so this is not blocking.
- `rejectionText` is not exported at the base. Criterion 11 should say the `behind` line is tested through `candidateLine` or the new exported helper.
- The markdown docs are deferred to the M22 docs ticket (SGS-293). That is consistent with the design.

## Spec gaps

- Scope "Fixtures" - the fixture list covers `ScoreBreakdown` literals only. `SearchOutcome` gains the required fields `reference`, `leastBehind` and `leastBehindText`, so the literals `cli-format.test.ts:106` (`summaryLines` `outcome` builder) and `cli-format.test.ts:131` (`noBestLines` call) stop compiling. An implementer following the list would hit tsc errors and guess the values. Fix: add those two `SearchOutcome` literals to Scope and have them add `reference: null, leastBehind: null, leastBehindText: null`. [mechanical]
- Acceptance criteria 1 and 12 (existing tests) - "keeps its assertions" and "no existing assertion changes except the added `behind: null, gain: null`" are false. `optimize.test.ts:268` ("returns nothing for a budget of 0") uses `toStrictEqual({ best: null, bestText: null, evaluated: 0, stoppedBy: 'budget', candidates: [] })` on the whole outcome. It fails once the outcome gains `reference`, `leastBehind` and `leastBehindText`. The ticket names only the `score.test.ts` "whole breakdown" cases as pinned literals. Fix: add that `optimize.test.ts` outcome literal to Scope with the three new `null` fields, and reword criterion 12 so the only allowed assertion changes are the added new-field `null` values in whole-object literals (breakdown and outcome), with the new-field rule stated instead of a closed list. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
