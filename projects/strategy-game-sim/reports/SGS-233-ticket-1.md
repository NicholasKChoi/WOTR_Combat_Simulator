# SGS-233 ticket report 1

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-233-set-switch-loses-active-upgrade-dots.md

Summary: Bug (Milestone none, priority high, risk standard, component aoe4-build-order), about 30 LOC. Fix the new active set member's filled upgrade dots and tier texts vanishing after a member switch in `SeriesChart` (`components/apps/aoe4-build-order/line-chart.tsx`, possibly `upgradeDotsInDrawOrder` in `result-series.ts`). The cause could not be pinned by reading the code and recharts 3.10.1 (`ZIndexLayer` / `zIndexSlice`), so Scope item 1 is a browser-confirmed cause step that returns blocked if none holds; Context lists the candidate causes and what was ruled out. The regression test is a new acceptance spec, `acceptance/aoe4-set-active-member-upgrade-dots.spec.ts`. It must be acceptance, because the unit tests use `renderToString`, where recharts' z-index portals draw nothing. It fails at the base (0 filled dots after the first switch). Docs line: `docs/aoe4-build-order-ui.md` "Upgrade dots", which already matches the intended behavior.

Depends on: none. SGS-228 depends on this ticket and is not listed.

Diagrams: none (single-component).

Open questions: none.

Overlap and lint warnings left standing:
- The first lint run raised `sibling-overlap` warnings for SGS-226/227/228/230/232. They came from files my Scope text merely named (shared helpers, an exemplar spec, README/ARCHITECTURE as searched docs). I reworded those mentions. The final lint run printed nothing, so no warning stands.
- SGS-228 rewrites the existing `acceptance/aoe4-units-chart-upgrade-dots.spec.ts`. To avoid a conflict, this ticket puts its test in a new file and says SGS-228 restores its own switch case on top of the fix.
- No open ticket (SGS-226/227/229/230/232) names `line-chart.tsx` or `result-series.ts`, so no dependency is needed.

Spec check (low-ticket self-check) is not required: risk is standard. Lint: `ticket-lint.py --graph ... --spec` exited with no output after the fixes (field order, Invariants name).

No scratch checkout was made, so none to remove. The failure was not reproduced by me; the cause and symptom come from the SGS-228 implementer report.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-233-set-switch-loses-active-upgrade-dots.md
risk: standard
questions: 0
