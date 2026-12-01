# SGS-225 spec-gate report 4

Checked at `origin/main` plus the SGS-221..224 ticket end states. `ticket-lint.py`: no errors, one `review-only` warning on the docs criterion (line 109). That text is a doc, so reviewer confirmation is allowed.

## Notes

- The report 2 gaps are closed. The run-list rule now says what `activePosition` is after a switch and when no `Results` renders, and criterion 95 covers it. Criterion 92 covers an abort after the set loaded. Criteria 93 and 102 cover leaving the page mid-load and a Save copy reply that lands after the input changed. Criterion 103 covers a Save version reply that lands after a member switch.
- Grounding holds. These exist at base: `build-query.ts`, `build-library.ts`, `build-input.tsx`, the page, `LOAD_ERRORS`, `CHOOSE_ERRORS`, `confirmDiscard`, `chooseEntry`, `recordCreated` with `sameInput`, `withRereadMyBuilds`, `myBuildsAvailable`, and the acceptance helpers `uniqueClient`, `gatedTest` and `saveBody`. The run-bar height rule is in `aoe4-my-builds.spec.ts:1284`. `uniqueClient` takes a spec-name argument; the implementer will see that.
- Existing tests: the only pin on `LIBRARY_GROUPS` is `build-library.test.ts:65`, which the ticket names. The `build-query.test.ts` rows have no `s` key. The `aoe4-my-builds*.spec.ts` and `aoe4-rename-build.spec.ts` optgroup reads are unaffected because an empty Build sets group is hidden.
- Docs: the `docs/aoe4-build-order-ui.md` statements at lines 21-24, 37, 332, 352 and 368-377 are covered by the ticket's named list. `page-help.tsx` "Save and links" becomes incomplete, not false.
- Hotspots (discard guard on select and switch, the active member's `editSecret`, URL stays `?s=`, abort and late replies, saves in flight, shown-result run list) each have a failing-test criterion. The active member's `editSecret` is exercised through the Save version spec in criteria 101 and 103.
- LOC 390 sits under 400 with the page at ~150. If the implementer lands above 400, split the picker and docs.

## Verdict
verdict: READY
