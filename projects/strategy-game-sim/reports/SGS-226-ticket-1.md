# SGS-226 ticket report 1

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-226-build-set-form.md`

## Summary

"Add the New set and Edit set form" (Feature, M14, aoe4-build-order, standard risk, about 250 business-logic lines). It depends on SGS-225. The ticket adds `set-form.tsx` with its pure rules, the `new-set` and `edit-set` buttons in `build-input.tsx`, and the page wiring for create, edit, 412 and 401/403. It also adds a one-parameter extension to SGS-225's open function (a preferred active member id, for plan Q14), set secrets in page state, and an `aoe4-build-sets.spec.ts` describe set. It covers M14.1 (save, rename, change members) and M14.4 (UI doc, ARCHITECTURE row, unit and Playwright tests). Plan Q14 and owner answer O3 are folded in as rules, not questions.

Decisions made inside the design's silence (all stated in Scope, none an owner question):
- Members are the non-None picks in slot order. A None in slot 2 with slot 3 picked compacts to two members.
- The discard confirm runs before the request is sent when creating, or when an edit changes members, with the active member edited. A rename-only edit never reopens, so it keeps edits.
- 412 reloads through the same open flow a select choice uses, with its discard confirm.
- 401/403 closes the form and treats the set as shared for the page's life only. SGS-224 has no My sets removal function, so the stored entry is left alone.
- When storage is blocked, the set is still created and held in memory, with notice `my-sets-unavailable`.
- The 412, 401 and 403 messages show in `set-form-error` after the form closes, since the design says the form stays closed.
- `Unavailable build` is the plan's O3 label for a current member the page has no name for.

Diagram: a state diagram of the form's save path (closed, open, saving, and every outcome).

## Checks run
- `ticket-lint.py --graph --spec` (final run): no errors. One warning stands, `review-only` on the docs criterion. It covers text no test can run (the UI doc and the ARCHITECTURE row), so the review-checked form is allowed.
- Sibling-overlap: the first run warned of an overlap with SGS-228 on the lib module README. I only searched that file and edit nothing in it, so I reworded the line to "the lib module README" and the warning cleared.
- Tests searched for `BuildInput`, `run-bar`, `save-panel`, `save-row`, `NameForm`, `auto-run-status` and Tab-order assertions. No unit test renders `BuildInput`. The layout specs `aoe4-split-scroll`, `aoe4-min-width` and `aoe4-my-builds` keep their assertions, and the ticket says the two new buttons must not break them.
- Docs made untrue: the UI doc Page paragraph (run bar contents and Tab order) and the `ARCHITECTURE.md` "AoE4 name form" row ("no other module defines a name form"). Both are in Scope.
- Criterion "case already holds at the base": every browser case needs `new-set`/`edit-set`, which do not exist at the base.
- No scratch checkout was made, and the main working tree was not read; code was read at `origin/main`. SGS-221 to SGS-225 were read as tickets.

## Overlap and sibling notes
- SGS-227 (P) was not on disk when I wrote this, so I could not read it. It edits the same page file, `docs/aoe4-build-order-ui.md`, and possibly `build-input.tsx`, and it is later in numbering, so its author should set `Depends on: SGS-226`. I added no dependency from SGS-226 on SGS-227, to avoid a cycle.
- SGS-228, 229 and 230 are test-only and share no Scope file with this ticket except through the lib module README mention that I reworded.
- Both SGS-226 and SGS-227 edit `docs/aoe4-build-order-ui.md` and the page, so the manager should order them (a rebase conflict is expected, mechanical).
- `page-help.tsx` is left to the compare ticket (its Build sets help section), so there is no overlap there.
- The ticket edits SGS-225's end-state open function (a preferred active member). If SGS-225 lands with a different shape, the implementer adapts to the merged code.

## Open questions
None.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-226-build-set-form.md
risk: standard
questions: 0
