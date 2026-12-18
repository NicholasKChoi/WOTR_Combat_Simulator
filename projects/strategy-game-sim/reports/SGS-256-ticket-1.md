# SGS-256 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-256-page-search.md`

## Summary

"Mount Search as the third Build view with Apply and Add to set, and document and test it". Feature, component aoe4-build-order, milestone M17, Risk high, depends on SGS-255 (which depends on SGS-253 and SGS-254). LOC estimate 215 (page wiring and flows, toggle, `NamedSaveFailure.status`, a new pure-decision module). Criteria cover M17.1 (third view, Apply, Add to set, `next build`) and M17.2 (docs, Playwright). Read at origin/main 53133db; SGS-253 to SGS-255 read as tickets only (no branches exist).

Risk high is confirmed: no `criticalPaths` file is touched, but two `strongModelTriggers` apply (the exported `EditorView` and `NamedSaveFailure` contracts change for current callers, and Add to set orders a save before a set write).

Diagram: one Mermaid flowchart (Add to set path through the named-build POST and set PUT or New set form).

## Decisions I made where the design is silent (check these)

- Design says the page creates the worker as `new URL('./search.worker.ts', import.meta.url)`. That path is relative to the worker's own directory; a bundler resolves it against the file that contains the call, and the page is in `pages/apps/`. Scope gives the path relative to the page (`../../components/apps/aoe4-build-order/search.worker.ts`).
- Discard confirm (plan Q9): asked on the append path only; the New set path asks nothing because saving that set already asks (`saveNewSet`). The design table row is not restricted to a path, so this is a reading.
- Apply does nothing while the page's `busy` is true (the text editor is disabled then). The Add to set flag also counts into `busy` so no build can be chosen between the POST and the set PUT.
- The issue list and run-error block stay shown in every view.
- Add to set shows no unstored-edit-key notice; listed as out of scope.
- Any set-PUT failure (412, 401, 403, network) shows the design's one message; no refusal marking.
- SGS-255 fixes no `data-testid` hooks, so Scope lists the hooks the spec needs and has this ticket add or rename them on the panel, and fix the table's own-box scroll if the 1200/1280/1800 check fails.
- Decisions as pure functions so a unit test reaches them (page code is out of reach of unit tests): `bestBuildName`, `addToSetPlan`, `addToSetFailureMessage` in a new `search-add-to-set.ts`. These names are not in the design; they are internal to this ticket, so I put them in On merge (CONTEXT.md Key surfaces) rather than a designer question.

## Searches run

- Tests pinning changed behavior: `named-build-client.test.ts` (three whole-failure `toStrictEqual` assertions gain `status`); no test pins `EditorView`, the toggle button count or the help section title; `page-help.test.ts` pins seven sections (kept); tab-order spec uses an ordered subset (unaffected); `showView` helper type widened.
- Docs made untrue: `docs/aoe4-build-order-ui.md` (Text and Table buttons sentence, the "one editor view" paragraph), `page-help.tsx` section title, `lib/aoe4-build-order/README.md`, `ARCHITECTURE.md` build-search row. Checked and left: `README.md`, `docs/aoe4-build-order.md`, format doc, openapi.json, data README.
- `ticket-lint.py --graph --spec` on the ticket: no errors. One warning, `code-search` on the docs criterion, stands: it is doc wording (no statement in the named docs still describes two views), which the rule allows.
- No `sibling-overlap` warning. No scratch checkout was made.

## Open questions

none

## Overlap

None with open tickets: SGS-253, SGS-254 and SGS-255 own disjoint files; this ticket edits `search-panel.tsx` (hooks, CSS) only after SGS-255, which it depends on.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-256-page-search.md
risk: high
questions: 0
