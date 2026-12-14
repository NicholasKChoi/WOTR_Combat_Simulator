# SGS-242 ticket, report 3 (re-spec 1)

Ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-242-data-patch-line-and-notice.md

## Summary

"Show the data patch on results and flag a save from another patch" (aoe4-build-order, Feature, M15, Risk standard, ~140 LOC, depends on SGS-241). I folded in both spec gaps from `reports/SGS-242-spec-gate-2.md`:

- Notice wording (gap tagged [mechanical]). Scope item 3 no longer dictates a sentence. It states the content the design fixes: the notice names the current patch, says the results use it, and names each included save's label and recorded patch in input order. It names no save that `olderPatchSaves` excludes. The wording is the implementer's, recorded in their report. The `OlderPatchNotice` criterion (respec 1) checks that content and order. It keeps the `role="status"`, the testid, the no-alert, no-tabindex and no-control assertions, and the exact `Game data: patch <dataPatch>` text that the design fixes.
- 412 set save. I checked this at `origin/main`. On a 412, `saveEditedSet` in `pages/apps/aoe4-build-order.tsx` calls `chooseEntry(key, ...)`, which leads to `startOpenSet` and then `showSet`. Scope item 4 now says:
  - On a 412 set save, the set's and members' patches are replaced by the ones in the re-read record.
  - A set save that fails with 401, 403 or another status changes no patch.
  - A failed named-build save changes no patch whatever the status. `named-build-client.ts` maps 412 to a message, and the page does not re-read.
  - A successful set save whose members changed is re-read through `startOpenSet`.

  The sets criterion (respec 1) splits the cases. A refused edit secret leaves the notice as it was. For the stale-revision case, the stored record must be seeded so that the re-read set still has the older patch. The notice is then unchanged, and the test fails if a 412 stamps the current patch on the set.
- Spec-gate note. Scope item 1 now says `currentMember` is exported from `components/apps/aoe4-build-order/set-open.ts`.

Diagrams: none. This is a single-component change, and the ticket keeps its "no diagram required" line.

Open questions: none.

Overlap: none new. The ticket still depends on SGS-241, which has no branch yet, so I read its end state from its ticket.

## Lint

`ticket-lint.py --graph ... --spec /home/choin/git/WOTR_Combat_Simulator origin/main <ticket>` exited 0 with one warning: criterion 62 is review-only. That warning stands because the criterion covers doc text (`docs/aoe4-build-order-ui.md`, `ARCHITECTURE.md`) that no test can run. I skipped the spec-gate self-check because the ticket's risk is standard, so spec-gate runs it.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-242-data-patch-line-and-notice.md
risk: standard
questions: 0
