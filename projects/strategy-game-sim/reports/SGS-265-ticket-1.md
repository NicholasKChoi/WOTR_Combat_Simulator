# SGS-265 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-265-readme-production-floors-english-only.md`

Summary: Docs ticket, component aoe4-build-order, Milestone none, Risk low, about 1 line. It fixes one sentence in `lib/aoe4-build-order/README.md` (Test support): `production-floors.ts` holds "the production floor checks for the prebuilt orders". After SGS-262, `PRODUCTION_FLOORS` has rows for the English builds only, and the Abbasid build has none. The sentence is the same at `origin/main` and on the SGS-262 branch, so SGS-262 does not fix it. Depends on SGS-262, because the sentence only becomes untrue once it merges. Three criteria: the README says the checks cover the English builds, no other line or file changes, and no INVARIANTS.md regressions.

Searches: the other README mention (`builds.ts`, "the prebuilt build orders") stays true. The related claims in `docs/aoe4-build-order-ui.md` and `data/aoe4-build-order/README.md` are already in SGS-262's Scope.

Diagrams: none (one-line statement).

Open questions: none. Overlap: none with open tickets. The SGS-262 branch does not edit this file.

Lint: `ticket-lint.py --graph --spec` has no errors. One `review-only` warning stands, because the criterion is a doc claim that no test can run.

Low-ticket self-check, items 1-15 and 17: ok, or n/a for a one-sentence doc change. I fixed the Invariants field, which lint required.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-265-readme-production-floors-english-only.md
risk: low
questions: 0
