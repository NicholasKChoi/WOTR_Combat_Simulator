# SGS-266 spec gate (6)

Base `origin/main` at af59624. ticket-lint: no errors; one warning (review-only, the docs criterion), which is a criterion on doc text, so reviewer confirmation is allowed and it is not a gap.

## Notes

- Re-spec 2 closed the gate-4 gap for `wait-detail.ts`, `simulate.ts` and `model.ts`. I re-read the Scope against the base: the classification, `advanceAge`, research completion, wait detail, catalog, step-kind and test-site sections are unchanged from gate 4 and still hold.
- The ticket's wording-fix coverage in `docs/aoe4-build-order-format.md` (the `age` row, and the sentence at line 657 about the landmark an age entry takes) is complete.
- The partial `EngineState` fakes note is right: those tests build the state through casts.
- Hotspots each still have a failing test: advance order and guard, the last-age throw, the completion-time tie-break, and the `entry.age` guard.

## Spec gaps

- Docs and comments (Scope, OpenAPI 2.13.0) - one stale description is still unlisted. `docs/api/openapi.json` line 7227, the `detail` property of `StepWaitEntry`, says "an age entry takes a landmark a later interval names". With a wing counting as the awaited landmark it is untrue, and it is a different site from the `StepWaitDetail` `age` variant `landmark` description (line 7009) that Scope does list. An implementer would likely edit only the listed sites. Fix: add the `StepWaitEntry.detail` description to the OpenAPI bullet, reworded so an age entry takes a landmark or an age-up tech that a later interval names (state the rule; no dictated wording). Also add it to the reworded list beside the `simulate.ts` comment above `accrueDetail`, which carries the same sentence. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
