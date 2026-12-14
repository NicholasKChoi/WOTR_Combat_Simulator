# SGS-242 spec gate, report 4

Base `origin/main` (fetched). SGS-241 has no branch yet, so its end state was read from the ticket and design/M15.md. `ticket-lint.py` exited 0 with one warning (criterion 62, the docs criterion). That criterion covers text no test can run, so a reviewer may confirm it.

## Notes

- Both gaps from report 2 are closed by Re-spec 1. Scope item 3 and the `OlderPatchNotice` criterion now state the required notice content (current patch, results use it, each included label and recorded patch in input order) and leave the wording to the implementer. Only the `Game data: patch <dataPatch>` line, which the design fixes, is exact. Scope item 4 and the sets criterion separate a 412 set save (`chooseEntry`, then `showSet`, which replaces the patches from the re-read) from 401, 403 and other failures (no patch change). The base code agrees: `saveEditedSet` calls `chooseEntry` on 412 and has separate 401/403 and other-failure branches.
- Grounding holds at the base. These all exist: `linkEntry`, `namedEntry`, `savedMineEntry` (4 args), `setEntry`, `withRenamedEntry`, `isEdited`, `LoadedVersion`, `currentMember` in `set-open.ts`, the page's `OpenSet`, `recordCreated`, `recordUpdated`, `recordRenamed`, `saveEditedSet`, `saved-build-error`, `results-heading`, `ComparePanel` and `WorkbenchColumns`. `aoe4-split-scroll.spec.ts:165` pins `results-heading` as the first child of the panel's first child, and the ticket keeps that true.
- Tests that depend on the change are covered by Scope item 6's rule: the `build-library.test.ts` `linkEntry` and `namedEntry` `toEqual` cases (lines near 117 and 134). The `savedMineEntry` tests pass 4 args, so they stay valid with the optional trailing argument. Other specs that name `panel-results` (`aoe4-split-layout`, `aoe4-min-width`) do not pin the child list.
- Stale docs are all named in Scope. These are `docs/aoe4-build-order-ui.md` line 13 (the area below the run bar), line 214 (Key results panel "under the Results heading"), line 358 (a `?n=` or `?b=` load "selects nothing") and `ARCHITECTURE.md`. Risk `standard` is right because no `criticalPaths` symbol is touched. The Invariants field, Depends-on, On merge `none`, LOC 140, the diagram waiver and Unverified assumptions `none` are consistent. Open questions: none.

## Verdict
verdict: READY
