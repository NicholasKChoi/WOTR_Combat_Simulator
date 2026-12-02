# SGS-231 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-231-builds-test-run-gold-and-blacksmith-checks.md

Summary: Chore, aoe4-build-order, milestone none, standard risk, about 40 lines, test-only (`lib/aoe4-build-order/builds.test.ts`), no dependencies. Replaces the five name-based `it.runIf` predicates with predicates computed from each build's steps. Adds a guard so a check that matches no build fails loudly. Keeps the second-deposit-stocked assertion for the 1TC builds.

Finding that shaped the scope (scratch run at origin/main, predicates removed, scratch removed):
- Simply removing the predicates is wrong. 7 of 70 cases fail because each check states a fact true of one build:
  - The blacksmith-after-palace test fails on both 1TC builds, which have no `kings-palace`.
  - The several-gold-deposits test fails on ENG 1TC, which has one gold reaction.
  - The first-gold-deposit test fails on Spear/Longbow and Knight/Longbow because it asserts `gold#2` is never depleted. It passes on all four builds once that one assertion is dropped.
  - The sheep test fails on Spear/Longbow, which has no sheep reaction.
  - The sheep test fails on ENG 1TC, which has 8 idle villagers at the sheep run-out.
- The ticket keeps the `gold#2` assertion for the 1TC builds only, and excludes ENG 1TC from the sheep check by name.

Diagrams: none (single-component, no diagram required).
Open questions: none.
Overlap: the `sibling-overlap` warnings (SGS-222/223/225/226/227/228) appeared only while Scope named `data/aoe4-build-order/README.md` and `docs/aoe4-build-order-ui.md`. I removed those paths, since neither doc becomes untrue, and the final lint is clean.
Type: launch Chore, written Chore. Scope changes no behavior, and the one new assertion is a guard in the same test file.

Out-of-scope finding for BACKLOG: in ENG 1TC (`data/aoe4-build-order/builds/english-1tc.json`), the sheep run-out leaves 8 villagers idle at 1800 s (`idleVillagers` on the `node-depleted` warning). Its one reaction moves gold only, and the 1TC build has a `sheep -> farm` reaction. The tuning is not covered by any current check. Needs a Bug or build-tuning item.

Self-check: standard risk, so spec-gate runs the checklist. Lint passes with no output.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-231-builds-test-run-gold-and-blacksmith-checks.md
risk: standard
questions: 0
