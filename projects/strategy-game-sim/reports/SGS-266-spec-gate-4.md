# SGS-266 spec gate (4)

Base `origin/main` at af59624. ticket-lint: no errors; one warning (review-only, criterion 15, the docs criterion), which is a doc criterion that may be reviewer-confirmed, so not a gap.

## Notes

- The three gaps from gate 2 are closed. The guard test names an `editGameData` setup. The last-age throw and the landmark order and guard each have a failing-test criterion. SGS-267 now follows this ticket.
- Scope reads true against the base. Checked `classifyTechnology` and `AGE_UP_CLASS`, `researchItem.complete`, `researchEntry`, `nextLandmark`/`ageWait`, `completeConstruction`, `ruleContext`, private `Engine.ages`, the `unmodeled-age-up` sites (the search finds none beyond the ticket's list), and the "already researched" issue.
- Tests that build a partial `EngineState` (`houses.test.ts`, `engine-common.test.ts`, `simulate-busy-buildings.test.ts`) use casts, so the new `ages` field on `EngineState` should not break the typecheck. The implementer should watch for it.
- Hotspots for this high-risk ticket each have a failing test: advance order and guard, last-age throw, completion-time tie-break, the entry.age guard. None rests on reviewer reading.

## Spec gaps

- Docs and comments (Scope, "Comments at the seam") - the comments that describe an age wait as naming only a landmark under construction become untrue and are not listed. Stale sites found: the doc comment above `ageWait` in `lib/aoe4-build-order/wait-detail.ts` ("names the landmark of the current age under construction that completes first"); the comment above `accrueDetail` in `lib/aoe4-build-order/simulate.ts` ("an age entry takes a landmark a later interval names"); the doc comment on `StepWaitDetail` in `lib/aoe4-build-order/model.ts` and the `landmark` member of its `age` variant. An implementer would likely leave them. Fix: add these sites to the "Comments at the seam" bullet, each reworded so a wing in research counts as an awaited landmark (state the rule; no dictated wording). [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
