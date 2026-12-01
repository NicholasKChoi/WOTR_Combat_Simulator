# SGS-226 ticket report 3 (re-spec 1)

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-226-build-set-form.md

Folded in both [mechanical] gaps from SGS-226-spec-gate-2. Scope is unchanged.

- Gap 1: seven `(respec 1)` criteria were added, one per behavior (a) to (f), with (f) split from the 401 and in-flight disabling cases. Each is a spec case, and each names the break it must catch.
- Gap 2: one `(respec 1)` unit criterion on the open function's preferred-active-member parameter. The preferred member is active when it loaded. Otherwise the first loaded member is active. A test fails if the preferred member is ignored or chosen while unavailable.
- Added a `## Re-spec 1 - 2026-12-01` history section.
- Lint: no errors. One standing warning, `review-only` on the docs criterion. The docs criterion is doc text with no runnable form.
- Pattern search: the findings name no single site, so there was nothing else to fold in.
- Not done: the gate's note about naming where `my-sets-unavailable` sits. It is optional, and I did not read `save-build.tsx` to ground the placement.
- Diagrams: the existing state diagram stays. Open questions: none. Overlaps: none new.


## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-226-build-set-form.md
risk: standard
questions: 0
