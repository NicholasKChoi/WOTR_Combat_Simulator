# SGS-287 ticket report

File: `projects/strategy-game-sim/tickets/SGS-287-template-reference-directives.md` (Feature, aoe4-build-order, M22, risk standard, no dependencies, ~170 lines of logic).

Summary: `parseSearchTemplate(text, data, options?)` reads `#search reference none|current|build|line`, `grid`, `tolerance`, `protect` and `score gain`. It adds `ScoreCategory`, `SearchReference`, `ParseOptions`, the `reference` issue code, `referenceBuildId` and `gridTimes`. The reference text is checked with `textToBuildOrder` only when no other issue exists, beside the start-point paste check. A narrow guard in `score.ts` gives `gain` no spend terms. `templateOf` and `templateIssues` pass `options` through. Criteria cover M22.1, M22.3 (tolerance and protect parsing) and M22.4 (`score gain` parsing). No diagram: single-component change outside the core loop.

Decisions and notes:
- Range checks for grid, protect and the directives' dependence on the duration are done after the whole text is read, so the order of lines in the file does not matter.
- The design leaves the civ-mismatch case unreachable: the English catalog would reject another civ's `civ:` line in the paste check. The ticket makes the civ comparison first, and reports only the civ issue on mismatch. Raise this with the designer if the design meant otherwise.
- `SearchForm.category` stays `SpendCategory` in this ticket. The form ticket widens it.
- Docs (`docs/aoe4-build-order-search.md`, `data/aoe4-build-order/README.md`) go stale and are left to the docs ticket.

Overlap: `ticket-lint` first warned `sibling-overlap` with SGS-286 (outline A) on `score.test.ts`. The ticket now puts the guard test in a new test file and does not name the existing score test file, so the warning is gone and the lint prints nothing. Outlines A and B run in parallel as planned.

Open questions: none. Lint: rc 0. The two checks I ran for self-check item coverage (tests pinning the whole parsed template, callers of `ScoreSpec.category`) are written into Scope as rules.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-287-template-reference-directives.md
risk: standard
questions: 0
