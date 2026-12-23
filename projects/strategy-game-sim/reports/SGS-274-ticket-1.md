# SGS-274 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-274-opened-sets.md`

## Summary

"Remember sets opened from a link, list them in Build sets, and add Forget" (Feature, M20, component aoe4-build-order, risk standard, about 220 lines of logic, Depends on none). It covers:

- the opened-sets storage module (key, backup, cap 50, newest first);
- the `listStorage` time-field option and `remove`;
- the library merge, with My sets listed before opened sets and My sets winning on a shared id;
- the page's remember rule (unowned, not in stored My sets), the 404 removal, My sets removing the opened entry, and the cross-tab `storage` re-read;
- the Forget button (`forget-set`), per the owner's Q1 answer: the stored entry goes at once, the open set stays open and listed until another entry is chosen or the page reloads, and the button hides;
- the UI doc statements that become untrue.

Criteria are unit tests for storage and library, a new Playwright spec `acceptance/aoe4-opened-sets.spec.ts` (remember, owned, My sets wins, Forget, 404, another tab, storage unavailable), and a review-checked doc criterion.

No design contract name was invented beyond the new testid `forget-set` and the unnamed pure helpers, which the implementer names.

Diagrams: none (the ticket says no diagram required).

Open questions: none.

## Decisions I made that the design did not state

- Focus moves to the Build select after Forget, because the button that held it is removed.
- Forget is disabled while `busy`, like Edit set.
- A set whose edit key was refused (401 or 403) stays in stored My sets, so it is not remembered.
- `withMySets` puts kept shared entries before mine, and an existing test pins that order. So the "My sets before opened sets" rule is a separate ordering step, not a change to `withMySets`.
- Only `not-found` removes an opened entry. `failed` does not, and `failed` is also what `openBuildSet` returns when every member fails.

## Searches

- Existing unit and acceptance tests that open several unowned sets in one page or assert storage keys after a `?s=` open: none found. The Scope rule for edited tests still covers any.
- `build-input.test.ts` builds a `SetControls` literal and gets the new fields. It is named in Scope as an example.
- Docs made untrue, all in `docs/aoe4-build-order-ui.md`:
  - the set button list near the top;
  - the select-groups paragraph;
  - the Build sets section sentence on a set opened by a link;
  - the paragraph on what the page reads on load and on a storage change.
- `page-help.tsx`, the READMEs and the lib README name no set group, so they need no edit.

## Lint

`ticket-lint.py --graph --spec origin/main` reports no errors. The warnings that stand:

- `sibling-overlap` with SGS-275, SGS-276 and SGS-277 on `docs/aoe4-build-order-ui.md`. Plan outline B lists the doc conflicts as mechanical, each ticket edits a different section, and the ticket stage should not chain on them. I did not add Depends on. I removed the incidental `CONTEXT.md` and `my-sets-storage.ts` names from Scope to clear the other two SGS-277 overlaps.
- `review-only` on the doc criterion. That criterion is on doc text no test can run, which the lint allows in review-checked form.

Scripts: `code-repo.sh` and `checkout.sh scratch` were not needed. I ran `code-repo.py` because the `.sh` is gone. No scratch checkout was made, and nothing is left running.

## Verdict

verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-274-opened-sets.md
risk: standard
questions: 0
