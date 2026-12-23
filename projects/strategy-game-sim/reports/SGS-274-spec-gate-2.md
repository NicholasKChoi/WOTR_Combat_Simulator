# SGS-274 spec gate (report 2)

Read at `origin/main` d758cfe. ticket-lint printed no errors. It printed six warnings: five sibling-overlap and one review-only.

## Notes

- Grounding (items 1, 5, 13). Every named file, function and message exists at the base.
  - Files and functions: `list-storage.ts` (`listStorage`, `upsert`, the backup rule), `my-sets-storage.ts`, `build-library.ts` (`setEntry`, `withMySets` with `keepKey`, `entryLabel`), the page's `rememberSet`, `openBuildSet` and `SET_LOAD_ERRORS`/`SET_CHOOSE_ERRORS`, and `SetControls` in `build-input.tsx`.
  - Messages: the two 404 texts in criterion 53 match the page.
  - Fixtures and test literals: `createSetFixture` and `createSetAs` exist, and `build-input.test.ts:57` holds a `sets:` literal.
  - Design: Scope and Contracts match `design/M20.md` (the `OpenedSetEntry` shape, the keys, max 50, newest first, behavior rows 104-110, and the owner's Forget answer).
- Existing tests (item 2). I searched the acceptance and unit tests and found none that the change breaks.
  - `aoe4-build-sets.spec.ts` opens one set per context. The "Build sets" assertions after a link open (lines 122, 136, 304-309) are on sets the test seeds in My sets, or on a fresh context with one set.
  - `aoe4-build-sets-compare.spec.ts:446-448` opens two sets in one page but asserts only chart legends.
  - The 404 link and choice tests (lines 168-180) still pass: the choice case seeds My sets, so nothing is removed, and the link case has no stored id.
  - The `setButtonsOneLine` layout check (line 869) selects only `new-set` and `edit-set`, and its set is the context's own, so Forget is not shown.
  - Scope's rule for existing tests covers the rest, so no gap.
- Docs (item 11). The ticket's stale-doc list is complete. Searching `docs/`, `page-help.tsx` and the READMEs found these sites in `docs/aoe4-build-order-ui.md`:
  - lines 12-13, the set buttons and Tab order;
  - line 21, the select-groups paragraph;
  - lines 428-429, the "joins Build sets" sentence;
  - line 464, the "reads My sets on load" paragraph.
  - Optional: "New set and Edit set" (line 466) opens with the show and disable rules for the set buttons, so it is the natural home for Forget's rules. The implementer should add them there. This is not a gap, because Scope asks for the Forget behavior to be documented.
- Sibling overlap warnings: SGS-275, 276, 277 and 279 also name `docs/aoe4-build-order-ui.md`, and SGS-279 also names the page. The edits are in different sections: the Search view and its docs versus the set controls and Build sets. SGS-278 already depends on SGS-274. Parallel runs are fine and a rebase resolves any textual conflict.
- The review-only warning on criterion 56 is on doc prose, which a reviewer may confirm (item 2).
- Risk `standard` is right: none of the `criticalPaths` simulator symbols are touched, and the change is page and storage only.
- Items 3, 7-10, 12, 14-17 (open questions, diagrams, decisions, On merge, validation, throwaway work, assumptions, hotspots, rule exceptions): no findings. The new storage reuses the zod schema and `listStorage`.

## Verdict

verdict: READY
