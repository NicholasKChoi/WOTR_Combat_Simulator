# SGS-253 ticket, report 4 (re-spec 2)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-253-search-form-model.md

## Summary

The ticket is "Search form model: write `#search` lines from a form, compose with the body, import body directives, locate issues". Component aoe4-build-order, milestone M17, Feature, risk standard. About 240 business-logic lines in `search/template.ts` and the new `search/template-form.ts`. Depends on: none. I folded in both gaps from spec-gate report 3, reading the parser at origin/main (`readFloat`, `seconds`, `Args`, `fitIssues`, `pasteIssues`, `writeNodes`, `partText` in `lib/aoe4-build-order/search/template.ts`).

- **Gap 1 (float-line location).** Scope now gives an ordered rule for a float-line issue, using the first rule that applies:
  1. The first empty field among `floatWeight`, `floatFrom`, `floatTo`.
  2. A window-end issue (the window must end after it starts, or the end is past the duration) goes to `floatTo`.
  3. A weight issue goes to `floatWeight`.
  4. A quoted token goes to `floatFrom` if that field holds it, else to `floatTo` if that field holds it.
  5. Otherwise `floatWeight`.

  I checked each rule against the parser's float messages at base: `expected a time as m:ss, got "x"`, `expected 'to', got "x"`, `unexpected "x"`, `float window must end after it starts`, the `fitIssues` past-the-duration message, and the weight messages. The float part of criterion 7 is now a new criterion, `(respec 2)`, with one case per rule.
- **Gap 2 (line rewrite).** I took the proposal that matches design "issue mapping" (a `paste` message has its template line numbers rewritten to body lines). `bodyIssueMessage` now rewrites `line <k>` with `k > formLines` in every issue's message, whatever its location, and leaves `k <= formLines` alone. The criterion for it, now `(respec 2)`, adds the start-point expansion-failure case: a `paste` issue located at `holes` whose message names a body line. It also says a duplicate hole name keeps its form line. The Out of scope sentence no longer excludes form-located messages.
- I appended `## Re-spec 2 - 2026-12-19`. There is no branch work.

## Diagrams

None. The change stays in one component and outside the core control loop, so the ticket keeps its "no diagram required" line.

## Open questions

none

## Lint

`ticket-lint.py --spec` reports no errors and the same four warnings spec-gate report 3 judged:

- **sibling-overlap with SGS-254 on `ARCHITECTURE.md` and `search/cli-format.ts`.** This ticket names them only in Out of scope and in its search notes, and edits neither, so the two tickets can run in parallel.
- **code-search on criteria 2 and 3.** These say "tests pass" and list the `data/.../search/` directory inside a test. Neither is a search over code.

## Overlap

No overlap with other tickets. SGS-255 reads `bodyIssueMessage` for body-located issues. Its criterion stays true, and it now also gets body line numbers in form-located `paste` messages.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-253-search-form-model.md
risk: standard
questions: 0
