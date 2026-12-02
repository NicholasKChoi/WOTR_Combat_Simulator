# SGS-226 review 8

- Branch `sgs-226-build-set-form`, base `origin/main`, tip `e9c6a09c9782c75111e37377618d32343d0e00ee`, full review.
- Scratch: `worktrees/review-sgs-226-build-set-form` (removed after this report).

## Blocking findings

1. `acceptance/aoe4-build-sets.spec.ts:628` - test - the test is named "... says there is no build to offer and Save stays disabled" and criterion 102 requires "`set-save` stays disabled even with a name typed", but no assertion checks Save (commit 565c897 deleted both `toBeDisabled` lines). The assertion can fail: with no options and a valid name, only the slot-1 term holds Save disabled. If `(picks[0] ?? NO_PICK) !== NO_PICK &&` is dropped from `set-form.tsx:33`, `members` is `[]`, the duplicate check passes, and Save turns enabled. That break leaves this test passing, so it fails to check what its name claims - direction: after each `await expect(page.getByTestId('set-form-empty')).toBeVisible()` (once for templates only, once after the `?b=` link), add `await expect(setSave(page)).toBeDisabled()`. Precondition: the name field holds `No builds`, a valid name, so the slot-1 rule alone decides. Correct code: disabled. Under the break: enabled.
2. `acceptance/aoe4-build-sets.spec.ts:959` - test - the test is named "new-set and edit-set are disabled while a set load is in flight and enabled after", but it reaches the held load through a template choice. That closes the set, so `edit-set` is not rendered during the load and only `new-set` is checked. Making `build-input.tsx:153` `disabled={busy}` into `disabled={false}` passes the test - direction: seed both sets in My sets as `conflicted` does (`seedMySets(page, [stored(set.id, FIXTURE_SET_NAME, set.editSecret), stored(other.id, 'Second set', other.editSecret)])`). Open `?s=<other>` and assert `edit-set` is enabled. Hold `GET buildSetUrl(set.id)` and choose `set:${set.id}` directly from the select (no template step). Then assert `new-set` and `edit-set` are both disabled. Release the hold and assert both are enabled. Before the choice `edit-set` is enabled. During the held load it is disabled, or enabled under the break.
3. `acceptance/aoe4-build-sets.spec.ts:810` - test - criterion 95 requires that after a 412 "the page shows the changed name and members (reloaded through the open flow)". The test asserts the name and the stored revision but not the members. Suppose the 412 branch (`pages/apps/aoe4-build-order.tsx:541`) refreshed only the entry name and the revision, through a `loadBuildSet` without `showSet`, instead of reopening through `chooseEntry`. That rejected alternative passes - direction: after `await expect(checkedOption(page)).toHaveText('Changed elsewhere')`, add ``await expect(page.getByTestId('set-member')).toHaveText([`1. ${FORM_NAMES[1]}`, `2. ${FORM_NAMES[0]}`])``. Before the save the picker reads `1. Alpha build`, `2. Bravo build` (`openMineSet`). The other client stored `[builds[1].id, builds[0].id]`, so after the reload it reads Bravo then Alpha. Under the name-only refresh it stays Alpha then Bravo.
4. `acceptance/aoe4-build-sets.spec.ts:513` - test - criterion 87 requires that Save "opens it with the picker on every picked member" and that "Opening that link in a fresh context shows the same name and members". Neither is asserted. Changing `set-form.tsx:28` to `members: picks.filter((id) => id !== NO_PICK).slice(0, 1)` creates a one-member set, and this test still passes - direction: after `await expectSetUrl(page, created.id)`, add ``await expect(page.getByTestId('set-member')).toHaveText([`1. ${FORM_NAMES[0]}`, `2. ${FORM_NAMES[1]}`])``. Then open the link in `freshPage(browser, baseURL)` with `openBuildSetLink(fresh.page, created.id)` and assert `checkedOption(fresh.page)` reads `Rush vs boom (shared)` and the picker shows the same two labels. Before Save no picker is shown. After Save it shows two labels, or one under the break.
5. `acceptance/aoe4-build-sets.spec.ts:704` - test - criterion 92 ends "The set opened from the link in a fresh context shows the new name". The test never reads the server's name: the select label and My sets both come from `request.name` on the page. Suppose `updateBuildSet(openSetId, request, ...)` at `pages/apps/aoe4-build-order.tsx:530` sent the old name, as `{ ...request, name: openSetEntry!.name }`, while the entry and storage still used `request.name`. That break passes - direction: after the second rename, open `?s=<set.id>` in `freshPage(browser, baseURL)` and assert `checkedOption(fresh.page)` reads `Renamed twice (shared)`. The server name before is `FIXTURE_SET_NAME`. With correct code it is `Renamed twice`. Under the break it stays `FIXTURE_SET_NAME`.
6. `acceptance/aoe4-build-sets.spec.ts:661` - test - the test name claims "new-set shows in every state", but the no-set state after the template choice (line 676) is not checked for `new-set`. Line 677 (`await select(page).selectOption(`set:${set.id}`)`) is an action with no assertion after it - direction: after line 676, add `await expect(newSetButton(page)).toBeVisible()`. It fails if `build-input.tsx:149` renders `new-set` only while `selected.startsWith('set:')`. Either delete line 677 or follow it with `await expect(editSetButton(page)).toBeVisible()`, which checks that `edit-set` returns when the set that is mine is chosen again. Before line 677 `edit-set` is absent. After it, `edit-set` is visible.
7. `acceptance/aoe4-build-sets.spec.ts:514` - convention - eight tests the diff adds repeat the same setup: `const builds = await savedBuilds(request, client)`, `await seedMyBuilds(page, builds)`, `await openPage(page)` (lines 514, 546, 568, 589, 642, 841, 927, 982). common.md Tests puts setup shared by three or more tests into a helper - direction: add `async function openWithMyBuilds(page, request, client)` beside `openMineSet` (line 496). It should save the builds, seed My builds, open the page and return `builds`. Use it in those eight tests.
8. `acceptance/aoe4-build-sets.spec.ts:879` - convention - unused locals: `const { builds } = await openMineSet(...)` at 879 (`builds` is never read in the Tab test) and `const sent = seen(...)` at 979 (never read since 565c897). The repo removes these (a0c8e2b "Remove unused locals from three AoE4 acceptance specs"), and `tsc` does not flag them - direction: change line 879 to `await openMineSet(page, request, client)` and delete line 979.
9. `docs/aoe4-build-order-ui.md:436` - contract (text) - "never a template, an opened-link entry or a set" is contradicted by the code and the rest of the doc. Shared named builds opened by `?n=` are listed under Opened links (`LIBRARY_GROUPS` `{ kind: ['shared', 'link'], label: 'Opened links' }`, doc line 373), and `memberOptions` offers them. Only `?b=` link entries (kind `link`) are excluded - direction: replace the sentence with "The selects offer named builds only: My builds first, then shared builds, one option per id and labelled as the build select labels them, never a template, a `?b=` link entry or a set." The replacement keeps these facts: named builds only; My builds first, then shared; one option per id; labelled as the build select labels them; templates and sets excluded. The fact that changes: link entries are excluded, not every Opened links entry.
10. `docs/aoe4-build-order-ui.md:432` - contract (text) - "The form closes when the selected entry or the open set changes, including a member switch, and on Cancel or Escape" is untrue while a set save is in flight. `closeSetForm` (`pages/apps/aoe4-build-order.tsx:554`) returns at once while `setSaving`, so Cancel and Escape do nothing then - direction: replace that sentence with "The form closes when the selected entry or the open set changes, including a member switch, and on Cancel or Escape, which do nothing while a set save is in flight; Escape, from the name or any control in the form, returns focus to the button that opened it." The replacement keeps these facts: the form closes on a selected-entry change, an open-set change, a member switch, Cancel and Escape; Escape works from the name or any control; focus returns to the opener.

## Acceptance criteria

1. Request rule (trim, None dropped, slot order): pass. `set-form.test.ts:14`, `:18`; the breaks are in the record.
2. Save-enabled rule table: pass. `set-form.test.ts:24-37` has one row per case, including the padded 100-character row.
3. Disabled-option rule: pass. `set-form.test.ts:40`.
4. Member options (named only, mine first, one per id, current members by name or `Unavailable build`): pass. `set-form.test.ts:70`, `:77`.
5. `SetForm` static render (ids, Save state, Edit prefill including an option only the current-member rule offers, DOM order): pass. `set-form.test.ts:116-137`.
6. Browser New set create: fail. The picker members and the fresh-context check are not asserted (finding 4).
7. Discard asked before any POST: pass. Spec `:545`.
8. Held create, and 429/400 refusals: pass. Spec `:567`, `:588`.
9. (respec 2) Storage writes blocked: pass. Spec `:605`: notice in the save panel and not in the save row, `edit-set` works.
10. `edit-set` only for a set that is mine; `new-set` in all those states: pass across the spec. `:661` covers fresh context and no set, `:684` covers the 401/403 refusal, and `:516` shows `new-set` with no set open. Finding 6 is about the test name, not the criterion.
11. Edit set rename: fail. The fresh-context new name is not asserted (finding 5). The rest passes: one PUT with bearer and If-Match, no member GET and no simulate, the edited text kept, the second rename.
12. Change members (replace, remove, add; active member kept or first loaded; `?s=`; discard before the PUT): pass. Spec `:738-774`. The reopen loads the set from the server, so the in-page picker stands for the fresh context.
13. Unavailable member kept on rename: pass. Spec `:776`, which reads the set back from the server.
14. 412: fail. The members after the reload are not asserted (finding 3). Message, form closed, name, stored revision and the next save pass.
15. 403: pass. Spec `:684` (403 row).
16. Keyboard: pass for Enter (submits only when enabled), Escape (four cases, focus on the opener) and Tab order. "Never submits the run bar" is not tested, but no code change on the set form can break it: the run bar has no submit button and always holds at least two fields that block implicit submission (`duration-seconds` number, `set-name` text). Browsers then do not submit the form on Enter. The implementer's Gaps section records the same. See notes.
17. Run bar at 1200 px: pass. Spec `:892`, one evaluate under `expect.poll`. The inspection shows the bar at 0.27 of the viewport closed and 0.40 (capped) with the form open.
18. (respec 2) Leaving with a held create or edit: pass. Spec `:977`: select, buttons and picker disabled, request aborted. The storage and console checks were dropped. An aborted request never answers, so the late-answer write cannot happen while the abort assertion holds. See notes.
19. (respec 2) Form closes on entry choice and member switch: pass. Spec `:943`, `:951`.
20. (respec 1) Set forms close each other; name forms stay open: pass. Spec `:915`, `:926`.
21. (respec 1) No named build to offer: fail. Save disabled is not asserted (finding 1).
22. (respec 1) Created but failing to open: pass. Spec `:641`.
23. (respec 1) After a 412, storage holds the loaded name and revision; the message goes away on each of four triggers: pass. Spec `:810`, `:828`.
24. (respec 2) 401 handled as 403; buttons disabled in flight: fail in part. 401 passes (`:684` 401 row), and `new-set`/`edit-set` are disabled during a save (`:977`). `edit-set` during a load is not checked (finding 2).
25. (respec 1) Open function with a preferred member: pass. `set-open.test.ts:236-256`.
26. Typecheck, `lint:dup`, unit tests in `npm test`: pass. I ran `tsc --noEmit` (clean), `lint:dup` (0 clones) and vitest on `set-form.test.ts` and `set-open.test.ts` (51 passed).
27. Docs: fail. Two sentences the code contradicts (findings 9, 10). The Page paragraph, the Tab order and the ARCHITECTURE.md rows are correct.
28. No INVARIANTS.md regressions: pass (below).

## Invariants touched

- S1 (apps independent): holds. `set-form.tsx` imports only from `lib/aoe4-build-order/` and its own directory.
- S3 (bounded): holds. No new numeric input. Members are capped by `BUILD_SET_MAX_MEMBERS` slots, and the server checks the request.
- A1, A2, A3: hold. No game number, spend or simulation path changes. The diff adds UI, browser writes, and an optional preferred-member parameter in `openBuildSet` that only picks the active position.

## Mutation record

- `mutation-items.sh` on the full range prints `at e9c6a09c9782c75111e37377618d32343d0e00ee 2980a95e83b02e62`, the same hash `SGS-226-implementer-7.md` quotes. No acceptance-test report exists for this ticket.
- 174 items (132 assertions, 39 tests, 3 table rows). Every item has a row with a break and a failing `file:line`. Every assertion row fails on its own line. Test rows fail on an assertion inside the test.
- No pre-existing test was edited. The one deleted line in the spec is the import gaining `Browser`, and `set-open.test.ts` only gains tests.

## UI inspection

The preview (`next dev`) served the task checkout on port 3877, with `BUILDS_LOCAL_DIR` pointed at my scratch dir so the API writes went there. It ran and stopped in the same call (`run-inspect.sh`), and the port was confirmed free afterwards. Two named builds were created through the API and seeded into My builds; one has a 53-character name. At 1200, 1280 and 1800 px (800 high), the inspection loaded these states:

- closed bar;
- New set form, empty;
- slot 2 options after a slot 1 pick: the slot 1 build is disabled in slot 2, the other is not;
- New set with a stubbed 429: error line in the form;
- set created and opened (picker, `edit-set`);
- Edit set form open;
- Edit set refused with a stubbed 403: message outside the closed form, `edit-set` gone, label `(shared)`.

Results:

- Overflow: only expected clips. The text input scrolls a long value (`set-name` 468 > 241 px). The picker's member name has its CSS ellipsis by design from SGS-225.
- Overlaps: none.
- Text broken mid-word: none.
- Horizontal page scroll: none.
- Save enabled: opacity 1, blue. Disabled: the Bootstrap faded state, seen in the screenshots.
- Screenshots read: `1200-new-empty`, `1200-edit-open`, `1200-refused-message`, `1800-new-error`. The form sits on one line below the New set / Edit set buttons, and the error line wraps on a word boundary. With the form open the bar reaches its 40% cap and scrolls inside itself, so the Build label scrolls out of view; the doc describes this for the capped bar.

No visual defect found.

## Bot reconciliation

`reviewBot.cli` is empty and there is no `rulesFile`; no bot ran.

## Non-blocking notes

- `pages/apps/aoe4-build-order.tsx:558` returns focus with `document.querySelector('[data-testid="${opener}"]')`, so production code depends on a test id. Its siblings use refs (`save-build.tsx:224-225`) or an element id (`aoe4-build-order.tsx:434`).
- `set-form.tsx:109` shows the range message without the `id`/`aria-describedby` wiring that `name-form.tsx:69-74` gives it. Screen readers do not link the message to the field.
- A New set form opens with the empty name already marked invalid and "Enter a name of 1 to 100 characters." shown (screenshot `1200-new-empty`). The name forms never show this, because they open prefilled.
- `saveNewSet` and `saveEditedSet` continue after `await` with the closure from submit time. Text typed into the editor while a create or a member-change PUT is in flight is replaced by the reopen without a discard question; the question was asked, or skipped, at submit. The 412 path's `chooseEntry` also uses the stale `edited`.
- `my-sets-unavailable` shows only while the created set is open (`unstored: openSet.key === unstoredSetKey`). The doc says "the save panel then shows" it, without that limit.
- Criterion 16's "never submits the run bar" and criterion 18's storage and console checks cannot fail under any production change as the run bar stands (see the criteria). If the spec author wants them pinned, the criteria need a setup that can fail.

## Coverage

- Reviewed every changed file: `set-form.tsx`, `set-form.test.ts`, `set-open.ts`, `set-open.test.ts`, `build-input.tsx`, `save-build.tsx`, `workbench.module.css`, `pages/apps/aoe4-build-order.tsx`, `acceptance/aoe4-build-sets.spec.ts` (new describes, lines 451-1020), `docs/aoe4-build-order-ui.md`, `ARCHITECTURE.md`.
- Compared against `name-form.tsx` (sibling form), `save-build.tsx` (focus return, notices), `build-set-client.ts` (failure statuses and messages), `build-library.ts` (`LIBRARY_GROUPS`), the existing spec helpers, and `acceptance/helpers.ts`.
- Ran `npx tsc --noEmit` (clean), `npm run lint:dup` (0 clones), `npx next build` (exit 0), vitest on the two unit files (51 passed), `mutation-items.sh`, and the UI inspection above. No acceptance spec was run (acceptance-test's).
- REPO.md review checklist: did "Every diff" (build, page loaded) and "AoE4 build order" (no copied helper, docs read against code, screenshots at 1200/1280/1800, sticky bar within 40%, `cn` used, no Bootstrap utility mixed with module CSS on one element). No other section's paths are touched.
- No LSP tool was available; I found callers of `openBuildSet`, `SaveBuild` and `BuildInput` by grep. `openBuildSet`'s new parameter is optional, and `setsUnavailable` defaults to false.

## Required fixes

- [ ] acceptance/aoe4-build-sets.spec.ts:628 - In the no-build test, after each `await expect(page.getByTestId('set-form-empty')).toBeVisible()` add `await expect(setSave(page)).toBeDisabled()`. With the name `No builds` typed, it fails if `(picks[0] ?? NO_PICK) !== NO_PICK &&` is dropped from `set-form.tsx:33`.
- [ ] acceptance/aoe4-build-sets.spec.ts:959 - Seed both sets in My sets (`stored(set.id, FIXTURE_SET_NAME, set.editSecret)`, `stored(other.id, 'Second set', other.editSecret)`) and open `?s=<other>`, then assert `edit-set` enabled. Hold `GET buildSetUrl(set.id)` and choose `set:${set.id}` directly from the select (no template step). Assert `new-set` and `edit-set` disabled, release, and assert both enabled. It fails if `build-input.tsx:153` uses `disabled={false}`.
- [ ] acceptance/aoe4-build-sets.spec.ts:810 - After the 412, add ``await expect(page.getByTestId('set-member')).toHaveText([`1. ${FORM_NAMES[1]}`, `2. ${FORM_NAMES[0]}`])``. The picker goes from Alpha, Bravo to Bravo, Alpha, and a name-only refresh fails it.
- [ ] acceptance/aoe4-build-sets.spec.ts:513 - After `expectSetUrl`, assert ``page.getByTestId('set-member')`` reads ``[`1. ${FORM_NAMES[0]}`, `2. ${FORM_NAMES[1]}`]``. Then open the link in `freshPage(browser, baseURL)` with `openBuildSetLink` and assert `checkedOption` reads `Rush vs boom (shared)` with the same picker labels. It fails under `set-form.tsx:28` `.slice(0, 1)`.
- [ ] acceptance/aoe4-build-sets.spec.ts:704 - After the second rename, open `?s=<set.id>` in `freshPage(browser, baseURL)` and assert `checkedOption(fresh.page)` reads `Renamed twice (shared)`. It fails if `updateBuildSet` at `pages/apps/aoe4-build-order.tsx:530` sends the old name.
- [ ] acceptance/aoe4-build-sets.spec.ts:661 - After line 676, add `await expect(newSetButton(page)).toBeVisible()`. Either delete the trailing `selectOption` at line 677 or follow it with `await expect(editSetButton(page)).toBeVisible()`.
- [ ] acceptance/aoe4-build-sets.spec.ts:514 - Add `openWithMyBuilds(page, request, client)` beside `openMineSet`: it saves the builds, seeds My builds, opens the page and returns `builds`. Use it in place of the repeated three-line setup at 514, 546, 568, 589, 642, 841, 927 and 982.
- [ ] acceptance/aoe4-build-sets.spec.ts:879 - Change line 879 to `await openMineSet(page, request, client)` and delete the unused `const sent = ...` at line 979.
- [ ] docs/aoe4-build-order-ui.md:436 - (text) Replace the first sentence with: "The selects offer named builds only: My builds first, then shared builds, one option per id and labelled as the build select labels them, never a template, a `?b=` link entry or a set."
- [ ] docs/aoe4-build-order-ui.md:432 - (text) Replace the sentence beginning "The form closes when" with: "The form closes when the selected entry or the open set changes, including a member switch, and on Cancel or Escape, which do nothing while a set save is in flight; Escape, from the name or any control in the form, returns focus to the button that opened it."

## Verdict

verdict: REQUEST_CHANGES
tip: e9c6a09c9782c75111e37377618d32343d0e00ee
text-only: no
