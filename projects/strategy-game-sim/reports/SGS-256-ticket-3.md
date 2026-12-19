# SGS-256 ticket (report 3, re-spec 1)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-256-page-search.md

## Summary

"Mount Search as the third Build view with Apply and Add to set, and document and test it" (aoe4-build-order, M17, high risk, ~225 business-logic lines, depends on SGS-255). I re-specced it against spec-gate report 2, reading `origin/main` for `pages/apps/aoe4-build-order.tsx` (`busy`, `sendSetWrite`, `saveEditedSet`, `closeSetForm`, `sets.prefill`), `build-input.tsx` (`SetForm key={sets.open}`), `set-form.tsx` (prefill read once by `useState`, the mount effect focuses the name field), `save-build-client.ts` `saveFailureMessage`, and `docs/api/openapi.json` (PUT and PATCH answer 200). SGS-253 to SGS-255 have no branches yet, so their ticket Scope stands in as the dependency end state.

How each gap was fixed:

1. **Busy guard and an already-open New set form.** I added Add to set step 0: the flow does nothing while the page's `busy` is true, the same guard Apply has. Step 5 now mounts a fresh New set form with the prefill on every Add to set that takes that path. The page holds a counter, `SetControls` gets an optional field for it, and the field is added to the `SetForm` key in `build-input.tsx`. This also replaces an open Edit set form. New criteria cover the busy case (a held build load) and a form that is already open.
2. **State that outlives the click.** On the append path the flow now saves the set revision with `rememberSet` and closes any set form, as `saveEditedSet` does. A new criterion checks two things: after a reload a rename of the new build succeeds, which proves its edit key was stored, and after the append path the stored revision matches the PUT's reply and an Edit set save succeeds without a 412.
3. **Apply guard.** It is covered by the new busy criterion.
4. **Worker-chunk claim.** I removed it from the criteria and the Build check. Whether the built worker loads is now left to the owner's preview check (M17.3), as Unverified assumptions already said.
5. **[mechanical] 429 criterion.** It now states the behavior (the save flow's rate-limit message for that reply, which names the wait) instead of naming `saveFailureMessage`. I searched the other criteria for the same pattern. Criterion 1 names `createNamedBuild`, `updateNamedBuild` and `renameNamedBuild`, but only as the calls under test, not as a stand-in for behavior, so I left it.
6. **[mechanical] Panel hooks.** I deleted the rename clause, so the page now just adds the listed hooks.

**Focus (from the gate's notes).** Opening the form from Add to set moves focus to its name field, which `SetForm`'s mount effect already does. Cancel returns focus to the New set button, as `closeSetForm` already does. This is stated in Scope, in the new criterion and in the docs claims.

The docs claims now also cover the busy no-op, the form replacement and the focus move. I updated the diagram, raised the LOC estimate from 215 to 225, and appended `## Re-spec 1 - 2026-12-19`.

## Diagrams

The ticket keeps one Mermaid flowchart of the Add to set flow, which crosses the panel, the page's save and set flows and two routes. It now shows the busy guard and the fresh-form mount.

## Searches

- **Existing tests.** No unit test builds `SetControls`. `prefill` is used only in `build-input.tsx` and the page. The acceptance specs that use the toggle are unchanged from the previous spec.
- **Docs.** The list of docs the change makes untrue is unchanged. The spec-gate found no other sites, and the new behavior is added to the claims of the new UI section.

## Lint

`ticket-lint.py --graph ... --spec` reported no errors. It gave one `code-search` warning on the criterion that says the acceptance spec passes; that criterion runs a test and searches no code. I reworded it to refer to the spec without its path, and the lint now runs clean.

## Open questions

none

## Overlap

None new. SGS-255 has no `data-testid` hooks, so this ticket adds them all.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-256-page-search.md
risk: high
questions: 0
