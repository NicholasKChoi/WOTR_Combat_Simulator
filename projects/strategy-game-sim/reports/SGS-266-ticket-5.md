# SGS-266 ticket re-spec (5)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-266-wing-age-up.md`, rewritten in place (Re-spec 2). Base `origin/main` at af59624, read with `git show` / `git grep`. I made no scratch checkout.

## Summary

SGS-266 (Wing age-up, aoe4-build-order, M19, Feature, risk high, LOC 120, Depends on none). I folded in the one mechanical gap from `reports/SGS-266-spec-gate-4.md`.

The Scope bullet "Comments at the seam" (tagged respec 2) now lists three comment sites. Each must state that a wing of the current age in research counts as the awaited landmark, and that the earlier completion wins:
- the doc comment above `ageWait` in `lib/aoe4-build-order/wait-detail.ts`;
- the comment above `accrueDetail` in `lib/aoe4-build-order/simulate.ts`;
- the `StepWaitDetail` doc comment in `lib/aoe4-build-order/model.ts`, and the `landmark` member of its `age` variant. That member has no comment today, so one is added.

The ticket states the rule each comment must carry and leaves the wording to the implementer.

I also added a Scope note for the implementer about adding the new `readonly ages` field to `EngineState`. The tests that build a partial `EngineState` cast it, with `as EngineState` or `as unknown as EngineState`; I confirmed this in `houses.test.ts`, `engine-common.test.ts` and `simulate-busy-buildings.test.ts`. So the new field does not break the typecheck there.

The acceptance criteria are unchanged, because comment text has no test. Diagrams are unchanged (the core-loop flowchart). I appended `## Re-spec 2 - 2026-12-21`.

## Still pending from Re-spec 1 (for the manager)

In TASK-GRAPH.md, set SGS-267's `dependsOn` to `SGS-266`. In SGS-267's re-spec, add `Depends on: SGS-266`.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>` printed no errors. One warning stands: `review-only` on the docs criterion. That criterion is about doc text, and no test can run doc text.

The self-check items are skipped because the ticket is `high` risk, so spec-gate runs them.

## Open questions

none

## Overlap

SGS-267, handled by the ordering set in Re-spec 1.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-266-wing-age-up.md
risk: high
questions: 0
