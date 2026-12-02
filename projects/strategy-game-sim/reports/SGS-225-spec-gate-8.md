# SGS-225 spec-gate report 8

Checked at `origin/main` (SGS-221..224 are integrated now). `ticket-lint.py`: no errors, one `review-only` warning on the docs criterion (line 112). That text is a doc, so reviewer confirmation is allowed.

## Notes

- Re-spec 2 closes the long-label gap. Scope states the rule from `design/M14.md` Behavior rules "member picker / long label" and agrees with it word for word. Criterion 98 is a static render (`title` and `aria-label` hold the full label at `SAVED_NAME_MAX_CHARS` = 100, which exists in `lib/aoe4-build-order/saved-builds.ts:36`). Criterion 99 is a browser check with measurable outcomes: `scrollWidth` vs `clientWidth`, computed `text-overflow`, button width against a third of the picker, a 2-character name uncut, and a name that fits shown in full at 1800 px. The run-bar 40% rule exists at `acceptance/aoe4-my-builds.spec.ts:1280-1284`.
- The docs sentence "For either key, an unknown or malformed id shows ..." is at `docs/aoe4-build-order-ui.md:370`, and it is now in Scope and criterion 112. The other docs statements (lines 21, 365-370, Save as copy and Save a new version) are still covered by the named list.
- Grounding at base: `loadBuildSet` (`build-set-client.ts:68`), `MY_SETS_STORAGE_KEY`, `useSetRuns` with `SetMember`, `SetRuns` and `SetRunStatus`, `ChartRun`, `RunPosition`, `RUN_STROKE_DASH` (`chart-rows.ts`), `BUILD_SET_ID_PATTERN`, `namedEntry`, `loadNamedBuild`. All exist.
- Stale wording to fix when convenient, not blocking: Scope says "None is integrated" and Unverified assumptions treats SGS-221..224 as pending. TASK-GRAPH shows all four integrated, so the implementer reads the merged code, which the sentence already allows. The names match the merged code.
- Existing tests: `build-library.test.ts` pins `LIBRARY_GROUPS` and the ticket names it. `build-query.test.ts` rows have no `s` key. The `aoe4-my-builds*.spec.ts` optgroup reads are unaffected because an empty Build sets group is hidden. No test pins the run bar's contents beyond the height rule, which criterion 99 and 110 reuse.
- Hotspots (discard guard on select and switch, the active member's `editSecret`, `?s=` stays across switch and save, abort and late replies, saves in flight, the shown-result run list) each have a failing-test criterion (90-96, 101-106). No rule exception clauses are added, so item 17 does not apply.
- LOC 395 is under 400.
- Report numbering: ticket-7 was the highest existing report of this id, so this is 8.

## Verdict
verdict: READY
