# SGS-278 spec gate (round 2)

Read at `origin/main`. The two Depends-on tickets (SGS-273, SGS-274) are drafts, so I read their tickets and the M20 design Contracts instead of branch tips. No scratch checkout was needed.

## Lint

`ticket-lint.py` printed no errors. It printed these warnings:

- `review-only` on the docs criterion (line 71). That criterion is on doc text no test can run, so reviewer confirmation is allowed.
- `sibling-overlap` with SGS-275, 276, 277 and 279 on `ARCHITECTURE.md`, `docs/aoe4-build-order-ui.md`, `acceptance/aoe4-page-search.spec.ts` and `pages/apps/aoe4-build-order.tsx`. The tickets can run in parallel because each edits a different row or section of the shared docs and `ARCHITECTURE.md`. This ticket's `aoe4-page-search.spec.ts` entry is only a read (that spec touches `edit-set` and `new-set`, not Browse sets). The page file is the one real overlap, with SGS-279, which edits search apply and add-to-set handlers. This ticket edits the open handler. The conflict is a textual rebase at merge, not a logic dependency.

## Checks

1. **Grounded scope.** Passes. These exist at the base: `build-fetch.ts` with `JsonReply`, `sendJson`, `fetchJson` and `loadJson`; `build-set-client.ts` with its `JsonReply`-based `failureOf`; `page-help.tsx` with `wrapTab` and `FOCUSABLE = 'button, [tabindex]:not([tabindex="-1"])'` (buttons and tabindex elements only, as the ticket says); the page's `startOpenSet`, `chooseEntry`, `confirmDiscard` and `SetControls`; `build-input.test.ts`; `createSetAs`; and the "AoE4 set form" row in `ARCHITECTURE.md`. The new files are marked new.
2. **Testable criteria.** Passes.
   - Every criterion on runnable code names a unit or Playwright test. The decision logic is pulled into exported pure functions, because the unit layer has no DOM.
   - I searched for tests the change could break. `aoe4-build-sets.spec.ts:869` selects `new-set` and `edit-set` only, so it holds unless the new button breaks the layout. The ticket's rule for that case is to fix the layout, not the test. The help-modal spec (`aoe4-help-modal.spec.ts:208`) pins Page help's wrap. The ticket requires that behavior to stay unchanged and has a criterion for it.
   - No search criterion over code, no stale counts, and no quoted function names in criteria.
3. **Open questions.** `none`. PROJECT.md decides nothing on this path. Q9 and Q10 are settled in the ticket body.
4. **Invariants.** A1, A2 and A3 are named, with the reason none is affected.
5. **Contracts.** `listBuildSets(query, signal)` matches the design Contracts and SGS-273 exactly. `BuildSetListResponse` and `BuildSetSummary` come from SGS-273's `lib/aoe4-build-order/build-set-list.ts`. The `q` limit of 100 matches the route schema. `data-testid` values and the Forget placement match SGS-274.
6. **Dependencies and size.** `Depends on` is SGS-273 and SGS-274, and the graph row agrees. About 300 LOC, under the ~400 limit.
7. **Diagrams.** Present.
8. **Decisions.** The body agrees with the M20.2 browser rows (open, query, Enter, rows, More, empty/loading/errors, Open).
9. **On merge.** `none`, in the correct form.
10. **Risk.** `standard` is right. The page file is not a `criticalPaths` entry, and no `strongModelTriggers` item applies: the change is page, client and docs only.
11. **Docs.** Covered. Scope lists the run bar paragraph, the Tab order sentence, a new Browse sets subsection and the `ARCHITECTURE.md` module row. My search found no other statement that a set opens only from a link. The only candidates are the `ui.md` line 13 Tab order sentence and the run bar paragraph, and both are in Scope.
12. **Input validation.** The nested list response is validated with zod, as `schemaLibrary` requires.
13. **Correct as written.** Passes.
   - The `JsonReply` shape and the `status: null` on network failure match `sendJson`.
   - `fetchJson` collapses non-200 statuses to a status code and cannot read the `{ error }` body. That is why the ticket asks for a new GET helper, which is correct.
   - `chooseEntry` really does the select-focus move on a declined discard, which the open handler must not copy, as the ticket says.
   - The type is Feature, correct for a milestone ticket.
14. **No throwaway work.** No open ticket removes or replaces this code.
15. **Unverified assumptions.** `none` is justified. The dialog, Enter and focus behavior are all exercised in Chromium by the spec, and the list route is exercised for real over the file store.
16. Not applicable (`standard`).
17. No rule exceptions are added.

## Notes

- Criterion 1 says "a set whose `members` entry lacks `civ`". The design's `civ` is `CivId | null` (present but null is valid). Read it as "the key absent or not a CivId", and the implementer should write the schema as nullable. Optional tightening, not blocking.
- Criterion 4 says typing quickly sends "one list request carrying the final text". The open itself fetches once with an empty name first. Count the requests after the typing starts. Optional tightening.
- The page's open handler reports opened, not found or failed. An open aborted by a later choose is a fourth outcome (`startOpenSet` already treats `aborted` separately). The dialog can only be closed by the user while an open is in flight, and a result arriving after it closes is a no-op, so this is an edge. The implementer should make the handler ignore `aborted` rather than show an error.

## Verdict
verdict: READY
