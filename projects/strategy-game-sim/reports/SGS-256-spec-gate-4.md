# SGS-256 spec gate (report 4)

Read at origin/main after `git fetch`. SGS-253 and SGS-255 are needs_spec and SGS-254 is in progress with no pushed branch, so their ticket Scope stands in as the dependency end state. `ticket-lint.py` printed no errors and no warnings.

Checked against the code at origin/main:

- **Named code exists and matches.**
  - `busy`, `discardDeclined`, `sendSetWrite`, `rememberSet`, `saveEditedSet`, `closeSetForm`, `startOpenSet` and `sets.prefill` in the page match the ticket's description.
  - `BuildInput` keys `SetForm` by `sets.open` alone, and `SetForm` reads `initialName` and `initialPicks` only at mount, so the generation counter in the `SetForm` key is needed and enough.
  - `remember` in `save-build.tsx` is not exported today, and the ticket says to export it.
  - `view === 'text' ? ... : table` is the current shape, so the separate `'search'` branch is needed.
- **Failure assertions.** The only whole-failure assertions the `status` field touches are the three in `named-build-client.test.ts`, as the ticket says.
- **Existing tests.** Acceptance specs read only `editor-view-text` and `editor-view-table`, and the tab-order spec checks an ordered subset, so a third button after Table breaks none of them. `page-help.test.ts` pins seven sections and does not read the section title.
- **Stale docs.** `docs/aoe4-build-order-ui.md` lines 13 and 17 and `page-help.tsx` line 74 ("The two editor views") are the only statements that name two views. Lines 86-87 and 94 stay true. `README.md`, `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md` name no view count.
- **Contracts.** `SearchPanel` props, the `createWorker` form and the `search.worker.ts` path agree with design M17 and the SGS-254 and SGS-255 tickets. The one deviation, `../../components/...` instead of `./search.worker.ts`, is explained correctly: the page is in `pages/apps/`.
- **Message texts.** `Search (running)`, `Adding…`, `<label> search best`, `The best build could not be saved.` and `The best build was saved to My builds but not added to the set.` all have a source in design M17 Behavior rules.
- **Commands.** `lint:dup`, `test` and the build command exist.
- **Other items.** Open questions are none. Risk `high` is right. The diagram is present. Invariants, On merge and Unverified assumptions are well formed. No overlap with another open ticket.
- **Test coverage.** The prior gate's gaps are all closed: the busy guard for Apply and Add to set, the fresh New set form, the stored edit key and set revision, the worker-chunk claim moved to M17.3, and the 429 wording.

## Notes

- The "budget-20 search lasts more than one progress interval" assumption is flaky if the dev worker is much faster than measured. The ticket has the spec assert it before relying on it. The implementer should pick a budget or template that guarantees an in-flight reading, not weaken the "strictly between 0 and budget" check.
- The set form lives in the run-bar form, outside the view branches, so it is visible and focusable while the Search view shows.

## Spec gaps

- Acceptance criteria, Add to set with an open owned set (high-risk hotspot: the set PUT is a write to shared state a revert does not undo) - the criterion reads the set back and checks the new id is last and the old ids keep their order, but not that the set's name is unchanged. A page that sent the wrong name in `updateBuildSet` (an empty name or the build's name) would rename the set and pass every listed criterion. Fix: add to that criterion that the set read back from the route keeps its name. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
