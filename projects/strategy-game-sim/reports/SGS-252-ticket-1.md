# SGS-252 ticket report

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-252-share-search-test-helper.md

Summary: "Share the search-template parse helper across the search tests", component aoe4-build-order, Chore (launch Type Chore, written Type Chore; Scope is test-only and changes no assertion), Risk low, about 25 lines, no dependencies, no open questions. Besides the two files named in the item, the same parse-and-throw helper is copied in `score.test.ts` (`template`), `cli-format.test.ts` (`template`), `cli-run.test.ts` (`templateOf`) and `examples.test.ts` (`load`). Scope folds all six into a new `lib/aoe4-build-order/search/test-helpers.ts`, which matches the jscpd test pattern `**/*test-helpers.ts`. It also adds a small test of the helper. Criteria cover unchanged assertions, the helper test, `npm test` and tsc, and `npm run lint:dup`.

Diagrams: none (single-component, one-line sentence used).
Overlap with other tickets: none (no siblings).
Lint: ticket-lint --graph --spec exits 0, no warnings.

Low-ticket self-check: items 1-15 and 17 ok or n/a. Searches for tests, docs, and comments affected found no doc or comment naming these helpers and no test asserting the old error wording (item 2, 11, 17 ok). Criteria on runnable code are proven by tests, tsc, and lint:dup (no search criteria).

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-252-share-search-test-helper.md
risk: low
questions: 0
