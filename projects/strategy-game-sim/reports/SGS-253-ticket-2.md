# SGS-253 ticket report 2 (re-spec 1, mechanical)

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-253-search-form-model.md`

Changed: the display-text helper is now named `bodyIssueMessage(issue: TemplateIssue, formLines: number): string` in Scope and in its criterion (tagged `(respec 1)`). The "name left to the implementer" wording is removed from the Scope lead-in. A `## Re-spec 1 - 2026-12-18` section was appended. The pattern search found no other site of the old wording.

Lint (`--graph --spec`): no errors. Warnings:
- `code-search` at lines 54 and 55: false positives (the word "search" in paths and test names, no code search).
- `sibling-overlap` with SGS-254 on `ARCHITECTURE.md` and `search/cli-format.ts`: SGS-253 names these only in prose (the doc rows are said to belong to a later ticket; `cli-format.ts` appears in the list of importers of `template.ts` found by search). SGS-253 edits neither, so no Depends on is set.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-253-search-form-model.md
risk: standard
questions: 0
