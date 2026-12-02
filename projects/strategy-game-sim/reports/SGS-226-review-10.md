# SGS-226 review 10

- Branch `sgs-226-build-set-form`, base `origin/main` (20b753d, also the merge base), tip `f403e9f883b31f32486224851ee3ce0daa2c85c2`. Full review, as the manager asked, after rework 1 (review-8 REQUEST_CHANGES at e9c6a09).
- Scratch: `worktrees/review-sgs-226-build-set-form`, removed after this report.
- Rework delta `e9c6a09..f403e9f` touches only `acceptance/aoe4-build-sets.spec.ts` and `docs/aoe4-build-order-ui.md`. All ten review-8 Required fixes landed. The two `(text)` replacements are verbatim, and the spec changes do what each item asked (checked line by line below).

## Blocking findings

1. `acceptance/aoe4-build-sets.spec.ts:993` - test - the test name is "a held ${kind} disables new-set, edit-set, the select and the picker, and leaving aborts the request". The `create` row starts from `openWithMyBuilds` with no set open, so neither `edit-set` nor the picker is on screen, and lines 1010-1014 check both only `if (kind === 'edit')`. The create row's name claims two checks it never makes. Criterion 99 also requires that "the select and the picker are disabled" with a create request held, and that is unchecked for create. A break the create row passes: `pages/apps/aoe4-build-order.tsx:615` `disabled={busy}` -> `disabled={initialLoadInFlight || choosing || (setSaving && setForm === 'edit')}`. Direction: start both kinds from `const { builds, set } = await openMineSet(page, request, client)`. For `create`, hold the POST and `fillNewSet(page, 'Left set', builds.slice(0, 1))`. For `edit`, keep the PUT hold and the rename. Then, after `setSave(page).click()`, assert `select`, `new-set`, `edit-set`, `member(page, 1)` and `member(page, 2)` disabled for both kinds, with no `if`. Precondition: `openMineSet` waits for `edit-set`, and before Save `edit-set` and `member(page, 2)` are enabled. During the held create, correct code makes them disabled. Under the break above, they stay enabled.
2. `acceptance/aoe4-build-sets.spec.ts:764` - convention - `const responded = page.waitForResponse(...)` in the change-members test is never read or awaited (`tsc --noUnusedLocals` reports TS6133). A waiting promise is left dangling when the test ends. The repo removes unused locals from these specs (a0c8e2b). Direction: delete line 764.
3. `acceptance/aoe4-build-sets.spec.ts:818` - convention - `const put = await putBuildSet(...)` in `conflicted`: `put` is never read (TS6133). Direction: drop the binding (`await putBuildSet(`).
4. `pages/apps/aoe4-build-order.tsx:39` - convention - the diff changed `secretsOf` (`:167`) from `readonly MyBuildEntry[]` to a structural type, which leaves `type MyBuildEntry` in the `my-builds-storage` import unused (TS6133 under `--noUnusedLocals`; nothing else in the page uses it). Direction: remove `type MyBuildEntry, ` from the import on line 39.
5. `acceptance/aoe4-build-sets.spec.ts:520`, `:715` - test - the rework changed these two test items: their signatures gained `browser, baseURL` and new assertions. `mutation-items.sh` prints both, and neither has a row in any implementer record. Implementer-9 records only the new assertions. Implementer-7's test rows (`:513 (test)`, `:704 (test)`) were for these tests before they changed. Direction: in the next implementer report's Mutation checks, record a test row and one claim row per name claim for each. For `:520` the claims are: Save needs a name, needs slot 1, disables a pick in the other slots, creates the set, opens it. For `:715` the claims are: prefills the name and members, PUT with the secret and revision, renames the entry and storage, reopens nothing, keeps the edit, a second rename works. Each claim row cites the failing assertion that checks that claim (for example the second rename -> `:742` or `:746`). The fixes above shift line numbers, so the same applies to every item those edits change.

## Review-8 Required fixes, checked

- `:628` no-build test: `toBeDisabled` after each `set-form-empty` check (`:642`, `:649`). Landed.
- `:959` disabled in flight: both sets seeded, `?s=<other>` opened, `edit-set` enabled (`:980`), the set's GET held, `set:<id>` chosen directly, both buttons disabled (`:983-984`), then both enabled (`:986-987`). Landed.
- `:810` 412 picker order `Bravo, Alpha` (`:834`). Landed.
- `:513` create: picker labels (`:548`), plus the fresh context label `Rush vs boom (shared)` and the same labels (`:549-556`). Landed.
- `:704` rename: fresh context reads `Renamed twice (shared)` (`:743-749`). Landed.
- `:661` `new-set` visible with no set open (`:686`), and `edit-set` visible after choosing the set again (`:688`). Landed.
- `openWithMyBuilds` added (`:506`) and used in all eight places. No `savedBuilds`/`seedMyBuilds`/`openPage` triple remains outside the two helpers. Landed.
- Tab test unused `builds` and held-save `sent` removed. Landed.
- Docs `:436` and `:432` replacement sentences: verbatim. Landed.

## Acceptance criteria

1. Request rule: pass (`set-form.test.ts:14`, `:18`).
2. Save-enabled table: pass (`set-form.test.ts:24-37`, one row per case).
3. Disabled-option rule: pass (`set-form.test.ts:40`).
4. Member options: pass (`set-form.test.ts:70`, `:77`).
5. `SetForm` static render: pass (`set-form.test.ts:116-153`).
6. Browser New set: pass (spec `:520`: Save rules, disabled pick, create, picker on both members, `?s=`, storage, fresh context name and members).
7. Discard before any POST: pass (`:560`).
8. Held create; 429 and 400 refusals: pass (`:580`, `:599`).
9. (respec 2) Storage blocked: pass (`:614`).
10. `edit-set` only for a set that is mine; `new-set` in all those states: pass (`:670`, `:695`).
11. Rename: pass (`:715`: one PUT with bearer and If-Match, no member GET or simulate, edit kept, storage, second rename, fresh context name).
12. Change members: pass (`:757` table, `:775` discard).
13. Unavailable member kept: pass (`:794`).
14. 412: pass (`:828`: message, form closed, name and members reloaded, stored revision, next save).
15. 403: pass (`:695` 403 row).
16. Keyboard: pass (`:859`, `:882`, `:895`). "Never submits the run bar" is untestable as the run bar stands (review-8 note; the implementer's Gaps record it).
17. Run bar at 1200 px: pass (`:909`). The inspection below agrees.
18. (respec 2) Held create/edit, then leaving: fail in part. For edit it passes. For create, the picker being disabled is not checked (finding 1). The storage and console halves cannot fail while the abort assertion holds (review-8 note).
19. (respec 2) Form closes on an entry choice and on a member switch: pass (`:958`, `:966`).
20. (respec 1) Set forms close each other; name forms stay open: pass (`:932`, `:943`).
21. (respec 1) No named build to offer: pass (`:637`, Save disabled at `:642` and `:649`).
22. (respec 1) Created but failing to open: pass (`:652`).
23. (respec 1) Stored revision after a 412; the message clears on four triggers: pass (`:835`, `:842-855`).
24. (respec 2) 401 handled as 403; buttons disabled in flight: pass (`:695` 401 row, `:974`, `:1009-1011`).
25. (respec 1) Open function with a preferred member: pass (`set-open.test.ts:236-256`).
26. Typecheck, `lint:dup`, unit tests: pass (run below).
27. Docs: pass. The Page paragraph, the Tab order, the save panel notice list, the New set and Edit set section, and the ARCHITECTURE.md rows all read true against the code at the tip.
28. No INVARIANTS.md regressions: pass.

## Invariants touched

- S1: holds. `set-form.tsx` imports only `lib/aoe4-build-order/` and its own directory.
- S3: holds. There is no new numeric input, the members are capped by the `BUILD_SET_MAX_MEMBERS` slots, and the server checks the request.
- A1, A2, A3: hold. No game number, spend or simulation path changes. `openBuildSet`'s optional `preferredActiveId` only picks the active position.

## Mutation record

- `mutation-items.sh <scratch> origin/main` prints `at f403e9f883b31f32486224851ee3ce0daa2c85c2 3d56f8163f08a3ce`, which equals the hash `SGS-226-implementer-9.md` quotes. No acceptance-test report exists for this ticket.
- 185 items. I mapped the spec lines `e9c6a09 -> f403e9f` from the delta diff and matched each item to a row in implementer-9 (tip lines) or implementer-7 (earlier lines, for items the delta left unchanged). 181 items have a row whose failing line is the item's own. Two of those are `:641` and `:648`, the `set-form-empty` checks, which implementer-7's `:632` and `:638` rows cover. Implementer-9's rows cover the new `:642` and `:649`.
- Without a row: the two test items `:520` and `:715` (finding 5). `:642` and `:649` have rows in implementer-9 (`spec:641-642`, `spec:648-649`, each failing on its own line).
- The `openWithMyBuilds` refactor changed the setup lines of eight tests without changing what they run, and the assertions those tests' rows cite are unchanged. I accept their earlier rows.
- No pre-existing test assertion was edited.

## UI inspection

Production code and CSS are unchanged since e9c6a09, but this was a full review, so I ran the inspection again. I served the task checkout (`f403e9f`, clean) with `serve.sh` on port 3879, `BUILDS_LOCAL_DIR` in my scratch dir, using review-8's inspection script copied to `review-SGS-226-10/inspect.cjs`. The server started and stopped in one call, and the log ends `stopped: port 3879 free`. At 1200, 1280 and 1800 px wide (800 high) I loaded these states: closed bar, New set empty, slot 2 options after a slot 1 pick, Save enabled style, New set with a stubbed 429, set created and open, Edit set open, Edit set refused with a stubbed 403.

- Overflow: only the expected clips. The `set-name` text input scrolls a long value (468 > 241 px at 1200). The picker's member name ellipsis is by design.
- Overlaps: none. Text broken mid-word: none. Horizontal page scroll: none.
- Slot 2 disables the slot 1 pick (`Alpha build:true`) and leaves the other build enabled. Save enabled is opacity 1 on blue. The disabled state is the Bootstrap faded one.
- Bar share: 0.27 closed, 0.385 with a set open, 0.40 (the cap) with a form open.
- Screenshots read: `1200-edit-open`, `1280-refused-message`. The form sits on one line below New set / Edit set. The refused message shows outside the closed form, `edit-set` is gone and the label reads `(shared)`.

No visual defect.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so no bot ran and there is nothing to reconcile.

## Non-blocking notes

- `components/apps/aoe4-build-order/set-open.test.ts:6` imports `formatBuildOrderText` without using it. It predates this branch (it is in `origin/main`), so it is outside the diff and belongs in BACKLOG.
- Implementer-7 recorded one test row per spec test rather than one claim row per name claim. Each claim of each test I read has an assertion row whose break fails an assertion checking it. I list in finding 5 only the two tests whose items changed without rows.
- Review-8's notes still stand: focus return by test id (`pages/apps/aoe4-build-order.tsx:558`), the range message without `aria-describedby` (`set-form.tsx:109`), the New set form opening with the empty-name message shown, the save closures from submit time, and `my-sets-unavailable` showing only while the created set is open.

## Coverage

- Reviewed every changed file in full: `set-form.tsx`, `set-form.test.ts`, `set-open.ts`, `set-open.test.ts`, `build-input.tsx`, `save-build.tsx`, `workbench.module.css`, `pages/apps/aoe4-build-order.tsx`, `acceptance/aoe4-build-sets.spec.ts` (the added describes, `:447-1023`), `docs/aoe4-build-order-ui.md`, `ARCHITECTURE.md`. Also read `build-set-client.ts` (statuses, messages, abort path) and `set-member-picker.tsx` (`disabled`).
- Ran in the scratch: `npx tsc --noEmit` (clean), `npm run lint:dup` (0 clones, both configs), vitest on `set-form.test.ts` and `set-open.test.ts` (51 passed), `npx next build` (success), and a `tsc --noUnusedLocals --noUnusedParameters` probe filtered to the changed files (findings 2-4 and the pre-existing note). I ran no acceptance spec; that is acceptance-test's job.
- REPO.md review checklist: did "Every diff" (build, page loaded via the inspection) and "AoE4 build order" (no copied helper, docs read against the code, screenshots at 1200/1280/1800, bar within its 40% cap, `cn` used, no Bootstrap utility mixed with module CSS on one element). No other section's paths are touched.
- The LSP tool was not available. I found callers of `openBuildSet`, `SaveBuild` and `BuildInput` by grep in review-8, and they are unchanged since.

## Required fixes

- [ ] acceptance/aoe4-build-sets.spec.ts:993 - Start both kinds from `const { builds, set } = await openMineSet(page, request, client)`. For `create`, hold the POST and call `fillNewSet(page, 'Left set', builds.slice(0, 1))`. For `edit`, keep the PUT hold and the rename. After `setSave(page).click()`, assert `select(page)`, `newSetButton(page)`, `editSetButton(page)`, `member(page, 1)` and `member(page, 2)` disabled for both kinds, without the `if (kind === 'edit')`. The create row then fails if `pages/apps/aoe4-build-order.tsx:615` becomes `disabled={initialLoadInFlight || choosing || (setSaving && setForm === 'edit')}`.
- [ ] acceptance/aoe4-build-sets.spec.ts:764 - Delete the unused `const responded = page.waitForResponse((r) => isSetPut(r.request()))`.
- [ ] acceptance/aoe4-build-sets.spec.ts:818 - Replace `const put = await putBuildSet(` with `await putBuildSet(`.
- [ ] pages/apps/aoe4-build-order.tsx:39 - Remove the unused `type MyBuildEntry, ` from the `my-builds-storage` import.
- [ ] acceptance/aoe4-build-sets.spec.ts:520 - In the implementer report's Mutation checks, add a test row and one claim row per name claim for the tests at `:520` and `:715` (each claim citing the failing assertion that checks it), plus rows for every item the fixes above change.

## Verdict

verdict: REQUEST_CHANGES
tip: f403e9f883b31f32486224851ee3ce0daa2c85c2
text-only: no
