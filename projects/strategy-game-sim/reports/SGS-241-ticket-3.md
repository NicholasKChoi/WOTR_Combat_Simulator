# SGS-241 ticket (re-spec 1)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-241-record-data-patch.md

## Summary

"Record the game patch on saved builds, named builds and sets; OpenAPI 2.9.0" (aoe4-build-order, ~80 business LOC, high risk) re-specced against the two gaps in `reports/SGS-241-spec-gate-2.md`. The cause: when writing Scope 9 I searched the acceptance specs only for the version pin and the `required`-equals-all-properties shape, not for whole-body or key-list pins of a GET reply, and I did not check which OpenAPI examples a live spec compares to real responses exactly.

- Gap 1 (mechanical): Scope 9 now states the rule that a live acceptance spec pinning a whole GET body or key list for a saved build, named build or set takes the stamp, with `dataPatch` read from `english.json` `source.patch`. It names `acceptance/aoe4-builds-api.spec.ts` (whole GET body `toEqual`) and `acceptance/aoe4-build-sets-behavior.spec.ts` (GET `Object.keys(body).sort()`) as the sites found. A new `(respec 1)` criterion covers it. I re-searched the pattern across the acceptance specs (`toEqual`/`toStrictEqual` and key lists in the builds, named-builds and build-sets specs, plus literal 11-character ids and `savedBuildId` callers) and found no other site.
- Gap 2: Scope 8 now updates the `POST /builds` `created`/`exists` examples and the `GET /builds/{id}` `saved` example for the stamp. The id is derived with `savedBuildId` and recorded in the report, not hand-computed. The rule that keeps it true across refreshes is a new unit test run by `npm test`. It ties every example `dataPatch` to `english.json` `source.patch`, and the example ids and paths to `savedBuildId` of the `saved` record, so a later refresh fails loudly. A step is added to `data/aoe4-build-order/README.md` "Refreshing the snapshot". `Depends on` is now SGS-240, so the examples are written once for the 17.1 patch, and the edits SGS-239, SGS-240 and SGS-241 make to that README are ordered. With that dependency, SGS-240 needs no change.
- Invariants field now also names `data/aoe4-build-order/README.md` (A1-A3 Paths cover `data/aoe4-build-order/**`).

Diagrams: none (single component, outside the core control loop).

Overlap: SGS-240 is now a dependency of this ticket. The graph order becomes SGS-239 -> SGS-240 -> SGS-241 -> SGS-242 and SGS-243. The earlier sibling-overlap warnings are gone. The manager should record `Depends on` SGS-240 for SGS-241 in TASK-GRAPH.md.

Lint: no errors. Two `review-only` warnings remain, both on doc-only criteria (docs Patch policy/format sections and the data README refresh step). Doc text has no test that can run it, so these criteria are reviewer-checked by design.

Self-check items 1-15/17: n/a (risk high; spec-gate runs them).

Open questions: none.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-241-record-data-patch.md
risk: high
questions: 0
