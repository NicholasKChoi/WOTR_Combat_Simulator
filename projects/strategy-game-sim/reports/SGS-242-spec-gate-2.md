# SGS-242 spec gate, report 2

Base `origin/main` (fetched; the `code-factory-state` ref could not update locally, which does not affect the code). The dependency SGS-241 has no branch yet, so its end state was read from the ticket and design/M15.md. `ticket-lint.py` exited 0 with one warning (criterion 62, the docs criterion), which is acceptable because it covers text no test can run.

## Notes

- Grounding holds. `build-library.ts` (`linkEntry`, `namedEntry`, `savedMineEntry`, `setEntry`, `withRenamedEntry`, `isEdited`), `set-open.ts` `currentMember`, the page's `OpenSet`, `recordCreated`, `recordUpdated`, `recordRenamed` and `saveEditedSet`, `saved-build-error`, `results-heading` and `WorkbenchColumns` all exist at the base. `currentMember` is exported from `set-open.ts`, and the ticket does not name that file, so tell the implementer where it lives.
- The pre-existing specs named in the criteria exist (`aoe4-split-scroll`, `aoe4-split-tab-order`, `aoe4-min-width`, `aoe4-build-sets`, `aoe4-compare-table-fit`, plus `aoe4-build-sets-behavior` and `aoe4-my-builds` for seeding). `aoe4-split-scroll.spec.ts:165` pins `results-heading` as the first child of the first child of `panel-results`, and the ticket keeps that true.
- Risk `standard` is right: no `criticalPaths` symbol is touched. The Invariants field (A1 to A3), Depends-on, On merge `none`, LOC (140) and the diagram waiver are all consistent. There are no open questions. `docs/aoe4-build-order-ui.md` (lines 11, 214 and 358) and `ARCHITECTURE.md` are the stale docs, and all are named in Scope.
- A test that may be affected: `build-library.test.ts` `linkEntry` and `namedEntry` `toEqual` cases (covered by the rule in item 6).

## Spec gaps

- Acceptance criteria 4 and Scope item 3 - the notice sentence `Results use the current game patch (<current>). Saved on another patch: <label>, patch <recorded>; ...` is quoted exactly, but the design fixes only the `Game data: patch <dataPatch>` line. Its only requirement for the notice is that it lists each save's label and recorded patch and says the results use the current patch. The ticket calls the sentence its own choice, so the implementer must follow a guess, and the criterion would fail a correct alternative wording. Fix: state the required content, not text. The notice names the current patch, says results use the current patch, and names each included save's label and recorded patch in input order, with no excluded save named. Keep the `role`, `testid` and no-control assertions. Keep the exact `DataPatchLine` text, which the design fixes. [mechanical]
- Scope item 4 and the sets criterion - "a failed save (412, 401, 403 or any other failure) changes no patch" contradicts the 412 path at the base. `saveEditedSet` on 412 calls `chooseEntry(key, ...)`, which re-reads the set and goes through `showSet`, which Scope also says fills `OpenSet.dataPatch` from the freshly read record. The set's patch (and the members' patches) therefore come from the re-read, not "as it was". The spec author would pick a stale-revision setup, and the expected notice is undecided between "unchanged" and "re-read value". Fix: say that on 412 the page's re-read replaces the patches with the re-read record's and members', and require that the criterion's stale-revision case seed so the re-read record still differs (the notice is unchanged). 401, 403 and other failures change no patch.

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
