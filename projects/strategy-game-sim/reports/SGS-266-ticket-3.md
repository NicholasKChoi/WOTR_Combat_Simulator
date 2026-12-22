# SGS-266 ticket re-spec (3)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-266-wing-age-up.md`, rewritten in place. Base `origin/main` at af59624, read with `git show` / `git grep` only. I made no scratch checkout, so there is nothing to remove.

## Summary

SGS-266, "Researching a House of Wisdom wing advances the age, and the `unmodeled-age-up` rejection is removed" (aoe4-build-order, M19, Feature, risk high, LOC estimate 120, Depends on none). I added Re-spec 1, which folds in the three gaps from `reports/SGS-266-spec-gate-2.md`:

1. **Gap 1, the `entry.age === state.age` guard.** I kept the guard because design row 201 asks for it "for safety". Scope (Research completion) now explains why the shipped data never exercises it and points to a setup that can: `editGameData` from `test-helpers.ts` applied to `ABBASID`, so that the wing entry the engine picks has a tier below the age at completion. A new criterion (respec 1) says such a wing advances no age, and a test fails if the guard is dropped. I took the guard case out of the old criterion 4. That criterion gained one case: the wing step is not yet completed when `onAgeAdvance` runs.
2. **Gap 2, untested hotspots.** Two new criteria:
   - `advanceAge` at the last age throws and adds no `ages` or `markers` entry.
   - The landmark path keeps its order (`onBuildingComplete`, then `onAgeAdvance`, then the step is marked completed, which a hook can observe through `state.steps`). It also keeps its guard: a landmark of another age does not advance. The existing "build hooks" and "ages" tests in `simulate-construction.test.ts` keep their assertions.

   The English criterion now reads: the existing English tests pass with no expected value edited. The report-record step is gone.
3. **Gap 3, the SGS-267 overlap.** I decided the two tickets run one after the other, with **SGS-267 following SGS-266**. Reasons:
   - They share almost every file.
   - SGS-268, SGS-269 and SGS-270 already wait on SGS-266, and its priority is high, while SGS-267 is medium.
   - SGS-267's cost path needs nothing from SGS-266.

   SGS-266's `Depends on` stays none, with a pointer to a new Scope paragraph, "Ordering with SGS-267", that records this.

I also fixed one non-blocking spec-gate note. The docs Scope item and the docs criterion now say that a wing researched in the last age "advances no age", and must not claim it gates techs. Gating arrives only with SGS-268.

Criteria covered:
- classification and catalog
- the Dark Age wing advance
- tier pricing, last age and completion order
- the guard on edited data
- the `advanceAge` throw
- landmark order and guard
- two wings and the repeated wing
- the age wait naming a wing
- `stepKind`
- research notes
- English unchanged
- OpenAPI 2.13.0
- the real route
- docs
- invariants

## Action for the manager

- Set `dependsOn` of SGS-267 to `SGS-266` in TASK-GRAPH.md.
- When SGS-267 is re-specced (it is `needs_spec`), have its ticket set `Depends on: SGS-266`. It should read SGS-266's end state for the shared files: `classifyTechnology` without the age-up rejection, the renumbered Technologies classify list in `docs/aoe4-build-order.md`, and `research.ts` `complete` calling `advanceAge`.

## Diagrams

The existing core-control-loop flowchart (read, act and record phases of the age advance) stays as it was.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>` printed no errors. One warning stands: `review-only` on the docs criterion. That criterion is about doc text, and no test can run doc text, so it keeps its review-checked form. The `sibling-overlap` warning did not appear on this run.

Self-check items 1 to 15 and 17 are skipped because the ticket is `high` risk, so spec-gate runs them. The searches behind items 2, 11 and 17 were already reported complete by spec-gate 2 (it found no test or doc sites missing from the ticket's lists). This re-spec adds no new file or changed behavior that needs a new search.

## Open questions

none

## Overlap

There is overlap with SGS-267, handled through the ordering above. SGS-268, SGS-269 and SGS-270 already depend on SGS-266.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-266-wing-age-up.md
risk: high
questions: 0
