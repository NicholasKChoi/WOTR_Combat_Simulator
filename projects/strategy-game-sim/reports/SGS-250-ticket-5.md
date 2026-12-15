# SGS-250 ticket 5 (re-spec 2)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-250-example-search-templates.md

## Summary

"Ship the two example search templates and check them against the hand search and the guides" (aoe4-build-order, M16, Feature, standard). It adds no business logic: two data templates, `examples.test.ts` and the data README entry. Depends on SGS-246 and SGS-248. The criteria cover M16.4, M16.5 and M16.6. This pass applies the two `[mechanical]` gaps from `reports/SGS-250-spec-gate-4.md`:

- **Tail length (respec 2)**: "the last step of the final tail copy" is now "the last non-reaction step of the written-out order". That is the highest `result.steps` index whose source step is not a `whenever` reaction. It must have a status other than `completed` at the end of the run, at the hand-best point and at each search best. I checked the names against `origin/main` `model.ts` (`StepTiming.source`, and the `status` union `completed | in-progress | waiting | not-reached`) and `parse-text.ts` (`reaction: true` on `whenever` steps).
- **Reference check (respec 2)**: before the comparison, the test first asserts that each template's start point is worse than its hand-best point. The start is scored through the same budget-1 path, reading the start-phase candidate's breakdown because `best` is null when the start is rejected. It must either score strictly below the hand-best point or be rejected while the hand-best point is accepted. With this precondition, the "return the start as best" mutation can fail.
- Scope 3 gained one sentence, taken from the gate's non-blocking notes. If the start-below-hand-best precondition or a guide check fails at the guide start values and the design tolerances, the implementer reports a blocker. It does not change a start value or loosen a tolerance.

Pattern search: I looked for other criteria that use an ambiguous "the step" or a data-dependent check that could already hold at the base. The 2TC sheep-to-stone move and the `town-center` build step each match exactly one body line. The 1TC Feudal check runs against the template's own `age 2 by` constraint, so it is a guard and not the reference comparison. Nothing else needed a change. Re-spec 2 history is appended.

Diagrams: none (single component, outside the core control loop; unchanged).

Open questions: none.

Overlap: `ticket-lint --graph --spec` shows no errors. Its warnings are the same ones spec-gate 4 judged and accepted:
- `sibling-overlap` with SGS-249 on `data/aoe4-build-order/README.md`: SGS-249 lists that README only under Out of scope, so the two can run in parallel.
- `code-search` on criteria that name template paths and test targets: false positives.
- `review-only` on the data README criterion: it is a doc criterion, so the review-checked form is allowed.

The self-check of items 1 to 15 and 17 is skipped because the ticket is `standard`; spec-gate runs it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-250-example-search-templates.md
risk: standard
questions: 0
