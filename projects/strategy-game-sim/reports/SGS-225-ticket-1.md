# SGS-225 ticket report 1

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-225-open-build-set.md`

## Summary

"Open a build set by link or from the select, switch members, and draw every member's run" (Feature, M14, aoe4-build-order, risk high, ~370 business-logic lines). Depends on SGS-221, SGS-224, SGS-222 and SGS-223, read from their ticket files. The base is main at 648951e. Branch `sgs-225-open-build-set`.

It covers criteria M14.1, M14.2 and M14.4. The pieces are:
- `?s=` query handling (`s` > `n` > `b`, and `nextBuildQuery` clears `s`).
- The `set` library kind, the Build sets group and the shared-member entries.
- A new pure open-flow module with injected loaders. It loads the set, then the members in parallel, picks the first loaded member as active, and builds the `useSetRuns` input and the `Results` run list.
- `SetMemberPicker` and the page wiring: member switch with discard confirm, save rules, closing the set, and a My sets re-read on `storage` events.
- `createSetFixture` and two new acceptance specs, `aoe4-build-sets.spec.ts` and `aoe4-build-sets-compare.spec.ts`.
- UI doc edits (`docs/aoe4-build-order-ui.md`).

Owner answers are folded in:
- O2: Save copy selects the copy (`?n=`) and closes the set.
- O3: loaded members not in My builds join Opened links as shared entries. Edit set's half belongs to SGS-226.
- Q6, Q7 and Q8 are applied.

## Diagrams

A Mermaid state diagram of the set open path (NoSet, LoadingSet, SetOpen) with every transition, because the ticket changes async page state.

## Decisions to review

- **Shown result vs active member.** SGS-223 requires `activePosition` to name one of `runs`. After a member switch the auto-run's shown result still belongs to the previous entry until the new run lands. The ticket therefore fixes only two rules: the stale result is never drawn under the new member's position or name, and no member is drawn twice. A unit test on the run-list function covers it. What is drawn in that interval is left to the implementer.
- **Save copy of a mine member.** The design and owner answer say "not mine". The ticket applies the closing rule to every active member, because selecting any non-set entry closes the set. It is not an open question; flag it if the owner meant otherwise.
- **`createSetFixture` signature.** The design Layouts say `(request, builds[])` and the plan says `(request, builds, client)`. The ticket uses `(request, builds, client?)`, where `client` defaults to a fresh `uniqueClient`. It returns `{setId, memberIds, editSecret}`.
- **Discard confirm label.** The ticket fixes only the existing pattern `Discard your edits to "<label>"?`. The label choice is left to the implementer.

## Checks run

- Explored `origin/main`: the page, `build-query.ts`, `build-library.ts`, `build-input.tsx`, `build-fetch.ts`, `named-build-client.ts`, `use-auto-run.ts`, `save-build.tsx` and `acceptance/helpers.ts`.
- Existing tests searched for `LIBRARY_GROUPS`, `nextBuildQuery`, `initialBuildQuery` and `optgroup`:
  - `build-library.test.ts` pins `LIBRARY_GROUPS` and gets the new list.
  - `build-query.test.ts` rows are unaffected.
  - The My builds acceptance specs are unaffected because an empty Build sets group is hidden.
- No `ARCHITECTURE.md` or README row names the select, library or query modules, so no edit is listed there. The plan expected "ARCHITECTURE.md component rows", but none exist at the base.
- `components/apps/aoe4-build-order/page-help.tsx` does not exist at the base. SGS-223 names it, so that is SGS-223's concern, not this ticket's.
- `ticket-lint.py --graph --spec`: no errors. One `review-only` warning stands on the docs criterion, which is allowed for doc text.

## Open questions

none

## Overlap

- The page file `pages/apps/aoe4-build-order.tsx`, `docs/aoe4-build-order-ui.md` and `acceptance/helpers.ts` are also edited by SGS-221, SGS-223 and later tickets (D2, P). All are declared dependencies or later dependents, so no `sibling-overlap`.
- SGS-226 (D2) will need set secrets and the open path. This ticket keeps set secrets out of page state and exposes the open function for it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-225-open-build-set.md
risk: high
questions: 0
