# SGS-257 ticket report

File: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-257-search-hole-labels.md

Summary: Bug, component aoe4-build-order, Milestone none, Priority high, Risk standard, about 40 lines of business logic, no dependencies, On merge none. The cause is in `HoleRows` in `components/apps/aoe4-build-order/search-panel.tsx`. The group's name is only an `aria-label`, so it is 0 px tall with zero rows. The three row inputs also have only `aria-label`s, and nothing visible mentions `{NAME}`. Scope adds a visible Holes heading, a `{NAME}` hint, an empty-state line, and visible Name, Values and Start labels with a values example. Accessible names, test ids and Tab order stay the same. It also updates `docs/aoe4-build-order-ui.md`, adds unit cases to `search-panel.test.ts`, and extends the Playwright spec `acceptance/aoe4-page-search.spec.ts`. The criteria cover the zero-row state, the after-Add-hole state, the unit markup, unchanged accessible names and Tab order, and the doc. Each test criterion fails at the base.

Diagrams: none. It is a single-component UI change.

Open questions: none.

Overlap: none. No siblings or open PRs.

Checks: `ticket-lint.py` reports no errors. It leaves one warning (review-only) on the doc criterion, which stands because docs are text no test can run. The scope deliberately excludes making Copy build into the template add `{NAME}` markers; the hint covers that. `design/M17.md` is not edited.

Proposed docs item: not needed. The `Docs:` line names the existing docs, and the doc update is folded into scope.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-257-search-hole-labels.md
risk: standard
questions: 0
