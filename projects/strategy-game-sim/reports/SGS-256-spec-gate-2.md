# SGS-256 spec gate (report 2)

Read at origin/main. SGS-253 to SGS-255 are draft with no branches, so their ticket Scope stands in as the dependency end state. Lint ran: no errors; one warning (line 105, "code-search"), judged a false positive: that criterion runs a Playwright spec, it does not search code.

Checked and fine: named files and functions exist (`failureOf`, `NamedSaveFailure`, `discardDeclined`, `sendSetWrite`, `startOpenSet`, `savedMineEntry`, `withCreatedEntry`, `memberOptions`, `textToBuildOrder`, `SetControls.prefill`, `SAVED_NAME_MAX_CHARS` = 100, `BUILD_SET_MAX_MEMBERS` = 3, `showView` in helpers). The three whole-failure assertions in `named-build-client.test.ts` (lines 77, 104, 125) are the only ones the `status` field breaks. The stale docs the ticket lists match what I found (`docs/aoe4-build-order-ui.md` lines 13 and 17, `page-help.tsx` line 74 "The two editor views"); I found no others. With a set open, `selected` is the active member, so the `<active member's name> search best` name in the append criterion agrees with `bestBuildName`. The diagram is present. Open questions: none. On merge, Risk and Unverified assumptions are well formed.

## Notes

- `SGS-255` names no `data-testid` hooks, so "rename one it carries" in Panel hooks has nothing to refer to yet. See the wording gap below.
- `SetForm` takes `initialName` and `initialPicks` only at mount (`useState`, `key={sets.open}`). The pending prefill therefore works only when the form is closed or of another kind at click time (see the first gap).
- The set form focuses its name field when it opens. Opening it from the Search view moves focus off the Add to set button. Say whether that is wanted (the keyboard order is documented).
- The `savedMineEntry` input takes `duration` as a string; Add to set holds seconds as a number. The implementer converts. No gap.

## Spec gaps

- Scope Add to set, steps 1 and 5 - the ticket does not say what Add to set does when the page is `busy` (initial load, a build choice or a set save in flight), nor when the New set form is already open as `new` (a manual open, possibly with picks typed). Apply is guarded against `busy`, Add to set is not. The panel only disables the button on its own `adding` flag. The form's picks are read at mount only and `setForm` would not change, so the new build would not be chosen. An implementer would guess. Fix: state the guard (Add to set does nothing while `busy`, or its button is disabled by it) and what happens with an open New set form (remount it with the prefill, or close and reopen), each with a criterion.
- Acceptance criteria, Add to set (high-risk hotspot: state that outlives the click) - nothing tests the new build's edit secret being stored, nor the append path recording the set's new revision. A broken `remember` or revision write passes every listed criterion (the select lists the build, the set lists the member) but loses the edit key for good, or makes the next set edit fail with 412. Fix: add criteria that after Add to set and a reload the new build is still in My builds with its edit key (a rename of it succeeds), and that after the append path an Edit set save of the same set succeeds (its PUT carries the new revision, no 412).
- Acceptance criteria, Apply (high-risk hotspot: Apply guard) - Scope says Apply does nothing while `busy`, but no criterion fails if it applies then (it would overwrite an editor that a build choice is about to replace). Fix: add a criterion with a held build load (a held named-build route) where Apply changes neither text nor duration nor the view, and works after the load ends.
- Acceptance criteria, build check (criterion 16, `next build`) - "its output holds a worker chunk separate from the page's" is met only by a reviewer reading build output recorded in the report. It is not a test, and the Unverified assumptions section already admits the built worker is never run. Fix: make it a command that fails, such as a small script or test that, after `next build`, finds a chunk in `.next` that holds the worker handler and is not the page's chunk, or drop the chunk claim from the criteria and leave it to the owner's preview check (M17.3).
- Acceptance criteria, Add to set failures (criterion 14) - it names the current function `saveFailureMessage` instead of the behavior. Fix: replace the function name with the behavior, "the save flow's rate-limit message for a 429 with its `Retry-After`" (names the wait), and keep the exact fixed texts that Scope fixes. [mechanical]
- Scope, Panel hooks - "rename one it carries under another name" names no hook, and SGS-255 Scope fixes none, so there is nothing to rename. Fix: delete the rename clause, or name the old and new testid. Keep the sentence that the page adds the listed hooks and fixes any unit assertion that reads the old name. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 6 owner=0 mechanical=2
