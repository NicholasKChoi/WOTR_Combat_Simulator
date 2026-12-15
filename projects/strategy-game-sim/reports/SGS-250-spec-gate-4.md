# SGS-250 spec gate 4

Ticket: tickets/SGS-250-example-search-templates.md (M16, standard, Depends on SGS-246 and SGS-248; SGS-247 comes in through SGS-248). Base: origin/main. All three dependencies are `draft` with no branch, so I read their tickets for the end-state shapes. I made no scratch checkout.

`ticket-lint --graph --spec` reported no errors. Warnings, judged:
- `sibling-overlap` with SGS-249 on `data/aoe4-build-order/README.md`: SGS-249 lists that README only under Out of scope and edits other docs, so the two can run in parallel. Accepted.
- `code-search` on criteria 1, 9, 11 and 12: false positives. They name template paths and test targets, not code searches.
- `review-only` on the data README criterion: the criterion covers a doc, so a review-checked form is allowed.

## Checks that pass

1. Grounded scope: `builds/english-1tc-council-hall.json` has the rally at 7, the camp at 8 and the wood rally at 10, so `F = 7` and the hand body's `at F`, `F+1`, `F+3` match. `builds.test.ts` filters `.json` in `builds/` only, and no other test enumerates `data/aoe4-build-order/`. `.jscpd.json` and `.jscpd.tests.json` cover `lib/aoe4-build-order`, so `examples.test.ts` is in the jscpd scope the ticket names.
2. Every start value and hand-best value is in its hole's grid. I checked all 1TC and 2TC values.
3. The grammar the body needs (`move N <node> to <node>`, a trailing `xN`, `build ... with N from X then Y`) is in `docs/aoe4-build-order-format.md`. `SimulationResult.gatherers`, `floating` and `ages` exist in `model.ts`.
4. The hand-best 2TC Feudal of 4:59 in the findings report is inside the 285 +/- 30 s window and the `age 2 by 5:15` limit.
5. Docs: the data README is the only doc that lists the directory's files. Its "every game number" sentence stays true because the table row says the templates are build tuning, not game data. `lib/aoe4-build-order/README.md` only points at the data README.
6. Risk `standard` is right: no `lib/` change, no `criticalPaths` symbol, 0 business-logic lines. Item 16 does not apply.
7. No rule exception is added, no input crosses a trust boundary, no Diagram trigger fires, and `On merge: none` is right.

## Notes (non-blocking)

- A1 tension: the Invariants line says a template holds no game number, but the body keeps `wood >= 150` (the barracks and range cost) and `farms*37` (the farm cost). These are trigger thresholds copied from the hand templates, as the shipped prebuilt builds also carry. A1 is about simulation code, so I do not block. A one-line README remark that they are tuning thresholds would help a reader.
- If the 2TC search best fails a guide check (TC2 `startedAt` outside 295 +/- 30 s, or stone float above 50), the ticket says only that the test fails. The implementer should report that as a blocker and not loosen a tolerance, since the tolerances are the design's.
- SGS-249's search doc says "a later ticket ships the examples and links this doc". SGS-250 does not add that link. The README entries could link `docs/aoe4-build-order-search.md` once SGS-249 lands.
- Whether the hand-best 2TC point stays valid under the changed stone body is unknown until it runs. Criterion 2 catches it, and the ticket already says so.

## Spec gaps

- Acceptance criteria, Tail length - "the last step of the final tail copy is not `completed`" does not say which step that is. The written-out build ends with `whenever ...` reaction steps after the tail, and `x{farms}` expands to several steps, so "last step" would be a reaction or a farm copy. An implementer would guess, and could pick a step a short tail still satisfies. Fix: state the rule, that the last non-reaction step of the written-out order (highest index among non-reaction steps) has status other than `completed` at the end of the run, at the hand-best point and at each search best. [mechanical]
- Acceptance criteria, Reference check - the check "search best >= hand-best score" is trivial when the start point already scores at or above the hand-best point, or is rejected while hand-best is also accepted. Then the first simulation satisfies it and the mutation "return the start as best" would not fail. Criterion 3 only guards "start equals hand-best". The common.md Tests rule says a test whose meaning depends on data first asserts that condition. Fix: add to the reference-check criterion, as a condition asserted before the comparison, that each template's start point scores strictly below its hand-best point (or is rejected while hand-best is accepted), for both examples. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
