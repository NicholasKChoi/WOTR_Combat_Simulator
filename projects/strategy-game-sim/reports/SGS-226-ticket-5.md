# SGS-226 ticket (5) - Re-spec 2

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-226-build-set-form.md

## Summary

SGS-226, "Add the New set and Edit set form" (aoe4-build-order, M14, Feature, standard, LOC 250, depends on SGS-225). Re-specced against spec-gate 4's one gap (criterion 95) and both of its Notes.

- Cause: criterion 95 assumed an entry choice could happen while a set save was held. Scope makes the save count toward the page's `busy`, which disables the select and the picker, so that trigger cannot happen. The criterion also gave no reachable event for the form closing. I copied the abort wording from `chooseEntry` without checking it against the busy rule. SGS-225 had already worked out the same thing: leaving the page is the abort a user can actually trigger.
- Scope changes (page bullet):
  - The abort a user can trigger is an unmount: leaving by the page's client-side link to `/`. `aoe4-my-builds.spec.ts` "leaving during the load" already uses that link.
  - The abort at the start of a later choice is now stated as defensive, mirroring `chooseEntry`, with no criterion of its own.
  - With no save in flight, the select and the picker stay usable, and the form closes when an entry is chosen or a member is switched.
  - The "busy" sentence still holds and is now tested.
- Criteria:
  - Old criterion 95 is replaced by two `(respec 2)` criteria.
    - The first holds a create request, and in a second case an edit request. It checks that the select and the picker are disabled, then leaves by the client-side link. It checks the request fails as aborted, and after the reply is released it checks that the My sets storage is unchanged and no console or page error was logged.
    - The second has one case per trigger: with no save in flight, choosing an entry while New set is open closes the form, and switching the member while Edit set is open closes it.
  - The 401 criterion (now `(respec 2)`) says to stub the PUT at the route. `readMySets` drops entries whose secret fails the pattern, so a bad bearer cannot be seeded through storage.
- `my-sets-unavailable` placement (from the Notes):
  - A new Scope entry for `save-build.tsx`: `SaveBuild` renders the notice in the save panel, outside the save row, right after `my-builds-unavailable` and before `save-build-error`.
  - The storage-blocked criterion (`(respec 2)`) asserts the notice shows in the save panel outside the save row.
  - Existing-test rule: `aoe4-save-status.spec.ts` (it pins the previous sibling of each panel notice), `aoe4-split-scroll.spec.ts` (capped bar with `my-builds-unavailable`) and `save-build.test.ts` keep their assertions. None of them shows the set notice.
  - The LOC estimate stays 250: about 5 lines move from the page to `save-build.tsx`, where the page had already counted the notice.
- Other updates:
  - Unverified assumptions now include that a client-side link unmounts the page while its script keeps running, and that an aborted intercepted request shows up as `requestfailed`.
  - The state diagram now has an Open to Closed transition for an active-entry or open-set change. The abort transition now reads "unmount".
  - The docs bullet now also asks for the set notice to be documented. No existing statement becomes untrue: the `my-builds-unavailable` paragraph covers builds only.
- `## Re-spec 2 - 2026-12-01` is appended to the ticket.

Diagrams: the existing state diagram, updated. Open questions: none.

## Lint

ticket-lint with `--graph` and `--spec origin/main`: no errors. One warning stands: `review-only` on the docs criterion. It is a doc-text criterion a reviewer checks, the case the rule exempts, and spec-gate 4 accepted it. No `sibling-overlap` warning. Risk is standard, so spec-gate runs the item self-check.

## Overlap

None new. `save-build.tsx` is also changed by SGS-225, and SGS-226 already depends on SGS-225.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-226-build-set-form.md
risk: standard
questions: 0
