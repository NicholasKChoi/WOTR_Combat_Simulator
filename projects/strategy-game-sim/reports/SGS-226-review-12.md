# SGS-226 review 12

- Branch `sgs-226-build-set-form`, base `origin/main` (20b753d, also the merge base), tip `cd60ee3311bc6dc8f3f409847c29eaaa6769be4f`. Full review after rework 2 (review-10 REQUEST_CHANGES at f403e9f).
- Scratch: `worktrees/review-sgs-226-build-set-form`, removed after this report.
- Rework delta `f403e9f..cd60ee3` (dec3993, cd60ee3) touches only `acceptance/aoe4-build-sets.spec.ts` and one import line of `pages/apps/aoe4-build-order.tsx`. All five review-10 Required fixes landed (checked below). The implementer also added one assertion (`spec:739`, the edited text survives a rename) so the "keeps the edit" claim has its own failing check.

## Blocking findings

None.

## Review-10 Required fixes, checked

- `:993` held save: both kinds start from `openMineSet` (`:995`). Create holds the POST and calls `fillNewSet(page, 'Left set', builds.slice(0, 1))` (`:998-999`). Edit keeps the PUT hold and the rename (`:1001-1003`). `select`, `new-set`, `edit-set`, `member 1` and `member 2` are asserted disabled for both kinds with no `if` (`:1007-1011`). Precondition holds: `openMineSet` waits for `edit-set`, and the set with two loaded members is open before Save. Landed.
- `:764` unused `responded` deleted. Landed.
- `:818` `const put =` dropped (`await putBuildSet(`). Landed.
- `pages/apps/aoe4-build-order.tsx:39` `type MyBuildEntry` removed from the import. Landed. A `tsc --noUnusedLocals --noUnusedParameters` probe filtered to the changed files now reports only the pre-existing `set-open.test.ts:6` (on `origin/main`).
- Mutation rows for `:520` and `:715` plus the changed items: present in implementer-11 (see Mutation record).

## Acceptance criteria

1. Request rule: pass (`set-form.test.ts:14`, `:18`).
2. Save-enabled table: pass (`set-form.test.ts:24-37`, one row per case).
3. Disabled-option rule: pass (`set-form.test.ts:40`).
4. Member options: pass (`set-form.test.ts:70`, `:77`).
5. `SetForm` static render: pass (`set-form.test.ts:116-153`).
6. Browser New set: pass (spec `:520`: Save needs name and slot 1 `:528`, `:532`; disabled pick `:536-540`; create, close, entry, `?s=`, picker `:543-548`; fresh context `:552-553`; storage `:557`).
7. Discard before any POST: pass (`:560`).
8. Held create; 429 and 400 refusals: pass (`:580`, `:599`).
9. (respec 2) Storage blocked: pass (`:614`).
10. `edit-set` only for a set that is mine; `new-set` in all states: pass (`:670`, `:695`).
11. Rename: pass (`:715`: prefill `:724-727`, bearer and If-Match `:734-735`, no member GET or simulate `:737`, entry `:738`, edited text kept `:739`, storage with response revision `:740`, second rename `:743`, fresh context `:747`).
12. Change members: pass (`:757` table, `:775` discard).
13. Unavailable member kept: pass (`:794`).
14. 412: pass (`:828`: message, form closed, name and member order reloaded, stored revision, next save).
15. 403: pass (`:695` 403 row).
16. Keyboard: pass (`:859`, `:882`, `:895`). "Never submits the run bar" has no failing assertion (no break makes it fail; implementer-7 Gaps, review-8 note); upheld by `onNameKey`'s `preventDefault`.
17. Run bar at 1200 px: pass (`:909`; the inspection below agrees).
18. (respec 2) Held create/edit disables the select and the picker, leaving aborts: pass. Both kinds now assert the select, both buttons and both picker members disabled (`:1007-1011`) and the abort (`:1017`). The storage and console halves are not asserted separately: once the request is aborted no answer arrives, so no break can fail them while `:1017` holds (review-8 note, unchanged).
19. (respec 2) Form closes on an entry choice and on a member switch: pass (`:958`, `:966`).
20. (respec 1) Set forms close each other; name forms stay open: pass (`:932`, `:943`).
21. (respec 1) No named build to offer: pass (`:637`, Save disabled `:642`, `:649`).
22. (respec 1) Created but failing to open: pass (`:652`).
23. (respec 1) Stored revision after a 412; the message clears on four triggers: pass (`:835`, `:842-855`).
24. (respec 2) 401 handled as 403; buttons disabled in flight: pass (`:695` 401 row, `:974`, `:1008-1009`).
25. (respec 1) Open function with a preferred member: pass (`set-open.test.ts:236-256`).
26. Typecheck, `lint:dup`, unit tests: pass (run below).
27. Docs: pass. The Page paragraph, Tab order, save panel notice list, the New set and Edit set section and the two ARCHITECTURE.md rows read true against the code at the tip (`set-cancel`, `Choose a build`, Save enabled through `canSaveSet(name, picks, busy)` with `busy` covering load and set save, the 412/401/403 paths in `saveEditedSet`, `UNSTORED_SET_TEXT`).
28. No INVARIANTS.md regressions: pass.

## Invariants touched

- S1: holds. `set-form.tsx` imports only `lib/aoe4-build-order/` and its own directory.
- S2: not affected (no new page).
- S3: holds. No new numeric input; members capped by the three slots; the server validates the request.
- A1, A2, A3: hold. No game number, spend or simulation path changes; `openBuildSet`'s optional `preferredActiveId` only picks the active position.

## Mutation record

- `mutation-items.sh <scratch> origin/main` prints `at cd60ee3311bc6dc8f3f409847c29eaaa6769be4f eafe236c6bb69d7e`, equal to the hash implementer-11 quotes. No acceptance-test report exists for this ticket. 186 items.
- Delta range `f403e9f..HEAD` prints one item, `spec:739`; implementer-11 has its row (`setText('')` after a successful save, fails `:739`).
- Held-save test `:993`: test row (create-skips-picker break, the rejected alternative) and one row each for select, `new-set`, `edit-set`, member 1, member 2 and the abort, each failing on its own assertion. Name claims (disables new-set, edit-set, the select, the picker; leaving aborts) each map to a row.
- `:520`: test row plus claim rows for "needs a name" (`:532`), "and slot 1" (`:528`), "disables a pick in the other slots" (`:536`), "creates the set" (`:557`), "opens it" (`:545`). Each failing line is an assertion that checks that claim.
- `:715`: test row plus claim rows for prefill name (`:724`) and members (`:726`), secret (`:734`), revision (`:735`), entry rename (`:738`), storage rename (`:740`), reopens nothing (`:737`), keeps the edit (`:739`), second rename (`:743`); `:747` from implementer-9 (as `:746`). `:725` and `:727` keep implementer-7's rows (`:714`, `:716` at e9c6a09), as review-10 accepted for unchanged assertions.
- All other items keep the rows review-10 matched; no test file changed between f403e9f and the tip except the lines above. No pre-existing test assertion was edited.

## UI inspection

Production UI code is unchanged since f403e9f (only an unused type import removed), but this is a full review, so I ran the inspection again. I served the task checkout (`cd60ee3`, clean) with `serve.sh` on port 3883, `BUILDS_LOCAL_DIR` in my scratch dir, with review-10's inspection script copied to `review-SGS-226-12/inspect.cjs`; the server started and stopped in one call, log ends `stopped: port 3883 free`. At 1200, 1280 and 1800 px wide (800 high), states: closed bar, New set empty, slot 2 options after a slot 1 pick, Save enabled style, New set with a stubbed 429, set created and open, Edit set open, Edit set refused with a stubbed 403.

- Overflow: only the expected clips (the `set-name` input scrolling a long value, 468 > 241-286 px; the picker member name ellipsis by design).
- Overlaps: none. Text broken mid-word: none. Horizontal page scroll: none.
- Slot 2 disables the slot 1 pick (`Alpha build:true`) and leaves the others enabled. Save enabled: opacity 1, `rgb(13, 110, 253)`, pointer.
- Bar share: 0.269 closed, 0.385 with a set open, 0.40 (the cap) with a form or message showing.
- Screenshots read: `1200-edit-open` (form on one line below New set / Edit set, name text selected, prefilled members), `1280-refused-message` (message outside the closed form, `edit-set` gone, label `(shared)`).

No visual defect.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so no bot ran and there is nothing to reconcile.

## Non-blocking notes

- Implementer-11's held-save rows cite dec3993 line numbers (`spec:992` test, `:1006-1010` assertions, `:1016` abort) although the report says they are tip lines; at the tip they are `:993`, `:1007-1011` and `:1017`. Each row names its assertion, the test did not change between dec3993 and the tip, and no production code changed after the breaks ran, so I matched them by label.
- `components/apps/aoe4-build-order/set-open.test.ts:6` imports `formatBuildOrderText` without using it. It is on `origin/main`, outside the diff; BACKLOG candidate.
- Review-8 and review-10 notes still stand: focus return by test id (`pages/apps/aoe4-build-order.tsx` `closeSetForm`), the range message without `aria-describedby` (`set-form.tsx`), the New set form opening with the empty-name message shown, save closures captured at submit time, and `my-sets-unavailable` showing only while the created set is open.

## Coverage

- Read the full delta and the whole branch diff of production files (`set-form.tsx`, `set-open.ts`, `build-input.tsx`, `save-build.tsx`, `pages/apps/aoe4-build-order.tsx`), the docs and ARCHITECTURE.md changes, and the changed spec tests (`:520`, `:715`, `:993`) and their helpers.
- Ran in the scratch: `npx tsc --noEmit` (clean), `npm run lint:dup` (0 clones), `npm test` (107 files passed, 1 skipped; 3498 passed, 9 skipped), `npx next build` (success), and the `--noUnusedLocals` probe. No acceptance spec run (acceptance-test's job; the implementer's single-file run reports 55 passed).
- REPO.md review checklist: "Every diff" (build, page loaded via the inspection) and "AoE4 build order" (no copied helper, docs against code, screenshots at 1200/1280/1800, bar within its 40% cap, `cn` used, no Bootstrap utility mixed with module CSS on one element). No other section's paths are touched.
- LSP tool not available; callers of `openBuildSet`, `SaveBuild` and `BuildInput` are unchanged since review-8's grep.

## Verdict

verdict: APPROVE
tip: cd60ee3311bc6dc8f3f409847c29eaaa6769be4f
