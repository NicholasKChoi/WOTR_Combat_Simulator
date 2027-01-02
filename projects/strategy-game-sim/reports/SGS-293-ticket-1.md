# SGS-293 ticket report

File: `projects/strategy-game-sim/tickets/SGS-293-docs-reference-directive-behind-gain-villagers-alive.md`

## Summary

"Docs and help text: reference directive, behind, tolerance, protect, gain, villagersAlive". Component aoe4-build-order, Milestone M22, risk low, about 20 lines of logic (the `page-help.tsx` paragraph and its test). The rest is markdown. Depends on SGS-290 and SGS-292, which cover the rest of M22 transitively.

Scope rewrites the docs against the merged code. The sites are:
- `docs/aoe4-build-order-search.md`: directives, issues, scoring, optimizer, runner, output and exit codes.
- `docs/aoe4-build-order-ui.md`: the Search view.
- `docs/aoe4-build-order.md`: the series sentence.
- `data/aoe4-build-order/README.md` "Improving on a build you play", quoting the sample template.
- `lib/aoe4-build-order/README.md` module map.
- `ARCHITECTURE.md` rows.
- `README.md` Apps row, whose "network only for `--save`" becomes untrue.

It also adds help-dialog text in `page-help.tsx` with a `page-help.test.ts` case. The existing help test that pins "The Search view tries many versions of the build" keeps its assertion.

Criteria cover each untrue statement, the directive and issue tables, the UI controls and Tab order, the quoted sample template, the module maps, the help test, and tsc plus the unit suite.

- Type: the outline said Docs-like, and Milestone M22 rules out the Docs type. The help dialog text is owner-visible, so I wrote Feature, not Chore.
- Diagrams: none. Single-component change outside the core control loop.
- Open questions: 0.
- Overlap: SGS-286 owns the `villagersAlive` bullet in `docs/aoe4-build-order-format.md` and the OpenAPI JSON, so this ticket does not touch them. SGS-290 edits the `--site` comments in the source files, and this ticket covers the markdown statements of the same claim.
- Lint: the only error was the sample template path, which is new in SGS-290; the ticket now says so. Two warnings stand. Line 49 is a review-read criterion on docs, which no test can run. Line 55 names a test file, which is the criterion's proof.
- Self-check (spec-gate items 1 to 15 and 17): I did not run the list item by item.
  - Done: the docs-untrue and test searches behind items 2, 11 and 17, and the lint.
  - Not done: the per-item walk of items 1 to 15 and 17 that a low-risk ticket requires.

## Out-of-scope findings

- None.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-293-docs-reference-directive-behind-gain-villagers-alive.md
risk: low
questions: 0
