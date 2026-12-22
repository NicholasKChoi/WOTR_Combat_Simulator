# SGS-272 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-272-fertile-crescent-stone-cost.md

Summary: "Make Fertile Crescent discount the Abbasid town center's stone cost too". Bug, standalone (Milestone none), component aoe4-build-order, Priority high, Risk standard (no criticalPaths symbol or strongModelTrigger touched; the fix is one data row; A1/A2/A3 listed as adjacent), LOC about 15, Depends on none, On merge none.

Root cause: `data/aoe4-build-order/rules/abbasid.json` `techEffectOverrides["fertile-crescent-2"]` has only a `woodCost` row; the engine already supports `stoneCost`. Tests did not catch it because they pinned wood-only as intended: `engine-common.test.ts` "after Fertile Crescent" (other resources unchanged), `abbasid-data.test.ts` (exact row list), `acceptance/aoe4-abbasid-cost-effects.spec.ts` (`280 + 300` with a comment saying stone is left alone). Only the town center among the selected buildings costs stone, so one row selecting `town-center` covers it.

Scope: add the `stoneCost` multiply 0.7 row on `town-center`; edit those three tests (new expected values, the regression case fails at the base with stone 300); fix `docs/aoe4-build-order.md` and `data/aoe4-build-order/README.md` (the `techEffectOverrides` paragraphs say wood only) and the spec comment. Reference check re-run (builds.test.ts "Abbasid Eco Wing 2TC build"): the SGS-271 stop rule is restated. If the check fails after the fix, the implementer reports `blocked` with the measured Feudal time, villager count and likely cause, tunes nothing and does not edit the tolerance. Measured numbers go in the report, not the docs.

Diagrams: none (single component, no control loop).

Open questions: none. Overlap with other tickets: none (SGS-266..271 are integrated; lint `--graph` raised no sibling-overlap warning).

Self-check: not required (Risk standard). ticket-lint with `--graph` and `--spec` passes after one fix (the Docs line and a Scope line named `rules/abbasid.json` without its `data/aoe4-build-order/` prefix).

Note: the Bug's `Docs:` line names `docs/aoe4-build-order.md` and `data/aoe4-build-order/README.md`, both of which cover the feature, so no `## Proposed docs item`.

Commands not run: no scratch checkout was needed (all files read from the main checkout's working tree, which matches origin/main 7069ba2 for these paths per `git show`), no mutation criterion.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-272-fertile-crescent-stone-cost.md
risk: standard
questions: 0
