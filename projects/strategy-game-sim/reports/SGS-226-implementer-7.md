# SGS-226 implementer report 7

- Ticket: SGS-226 build set form (New set / Edit set on the AoE4 build-order page)
- Branch: `sgs-226-build-set-form`, base `origin/main`
- Tip: `e9c6a09c9782c75111e37377618d32343d0e00ee`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-226-build-set-form`
- Commits on the branch (this pass): beb9597 feature, 3a3ffa4 simplify the member filter, 565c897 tighten specs, d501f5b restore next-save check, 66d5bcd drop the Enter run-bar half, e9c6a09 drop one unit assertion and one test-name claim.

## Files touched

- `components/apps/aoe4-build-order/set-form.tsx` (new): `SetForm` and its pure rules `setRequest`, `canSaveSet`, `sameMembers`, `disabledOptionIds`, `memberOptions`.
- `components/apps/aoe4-build-order/set-form.test.ts` (new): 24 unit tests.
- `components/apps/aoe4-build-order/set-open.ts` and `set-open.test.ts`: `OpenedSet.record` and the `preferredActiveId` parameter, with tests.
- `components/apps/aoe4-build-order/save-build.tsx`: `setsUnavailable` prop rendering `my-sets-unavailable`.
- `components/apps/aoe4-build-order/build-input.tsx`: `SetControls`, the `set-panel` with `new-set`, `edit-set` and the form.
- `components/apps/aoe4-build-order/workbench.module.css`: `.setPanel`, `.setPanelOpen`, `.setMemberSelect`, `.setFormLine`.
- `pages/apps/aoe4-build-order.tsx`: create and edit flow (`startOpenSet`, `sendSetWrite`, `rememberSet`, `saveNewSet`, `saveEditedSet`, `closeSetForm`, the `sets` object, the 412 / 401 / 403 / other branches, `chooseEntry` clearing the message and aborting a save in flight).
- `acceptance/aoe4-build-sets.spec.ts`: 30 new specs (55 tests in the file with the loops).
- `docs/aoe4-build-order-ui.md`, `ARCHITECTURE.md`: set form behavior and the `set-form.tsx` row.
- `tickets/SGS-226-build-set-form.md` (project dir): Unverified assumptions extended (below).

## Tests run

- Unit: `npx vitest run` set-form.test.ts 24 passed; full `npm test`: 107 files passed, 1 skipped; 3498 tests passed, 9 skipped, 0 failed (final tip).
- Invariants encoded by the unit tests: the trimmed 1 to 100 character name rule; slot 1 required; no id picked twice; Save disabled while a request is in flight; None is left out of `members` and slot order is kept; an option picked in another slot is disabled and never the slot that holds it; options are named builds only, My builds first, one per id, labelled as the select labels them, plus each current member the list lacks (its name when known, else `Unavailable build`); Edit prefill selects each current member in its slot; New starts with no pick; the empty-options notice; `sameMembers` is order-sensitive; `openBuildSet` honours the preferred active member only when it loaded, else the first loaded member, and returns the record it opened.
- Acceptance spec file edited: `acceptance/aoe4-build-sets.spec.ts`. Command (from the task checkout, through run.sh, which loads shellSetup): `npx playwright test acceptance/aoe4-build-sets.spec.ts --reporter=line`. Result at 66d5bcd: 55 passed (1.3m). The spec file is unchanged at the final tip (the one later commit touched only `set-form.test.ts`). The full acceptance suite was not run (acceptance-test's).
- Invariants the specs encode: Save rules in the browser, the discard question before any request, one POST per held create, refusal messages keep the form and input, blocked storage still creates and edits, open set only for a set that is mine, 401/403 and 412 outcomes, PUT carries bearer and If-Match, rename reopens nothing, member changes reopen with the right active member, keyboard (Enter, Escape focus, Tab order), 1200 px layout share, form interplay (one set form at a time, name forms stay open, closes on entry choice and member switch), disabled-while-busy, leaving aborts a held save.

## Pre-existing tests edited

None. `git diff --numstat origin/main` for the spec file shows 577 insertions and 1 deletion; the deletion is the import line gaining `Browser`. `set-open.test.ts` only gains tests.

## Doc claims

All in `docs/aoe4-build-order-ui.md` unless noted; each was reread against the code.

- "`new-set` is always shown." `build-input.tsx` renders the `new-set` button unconditionally.
- "`edit-set` shows only while the open set is one of this browser's My sets and has not been refused": `aoe4-build-order.tsx` `setSecret` (null unless `mySetSecrets[openSetId]` exists and `refusedSets` lacks it) feeds `canEdit`.
- "both are disabled while a load or a set save is in flight": both buttons use `disabled={busy}`; `busy` = `initialLoadInFlight || choosing || setSaving`.
- "opening one set form closes the other, and the Save as copy and Rename forms are not closed by it": `sets.onOpen` replaces `setForm`; `SaveBuild` state is separate (specs 'opening one set form closes the other', 'an open Save as ... form stays open').
- "The form closes when the selected entry or the open set changes, including a member switch, and on Cancel or Escape; Escape ... returns focus to the button that opened it": the `[selected, openSetKey]` effect, `closeSetForm`, `SetForm` Escape handler.
- Field list, test ids and Tab order: `set-form.tsx` DOM order. "name field is focused with its text selected": the mount effect (`focus`, `select`).
- "Slot 1 is required (`Choose a build`); slots 2 and 3 offer `None`": `SetForm` first option text. "A build picked in one slot is disabled in the other two": `disabledOptionIds`.
- "Save is enabled when the trimmed name is 1 to 100 characters, slot 1 is picked, no build is picked twice and no set save is in flight or load running": `canSaveSet(name, picks, busy)`.
- "Enter in the name submits only when Save is enabled, and never submits the run bar": `onNameKey` calls `preventDefault` then `submit()` (`if (enabled)`); the run bar form's own `onSubmit` also calls `preventDefault`. Only the first half has a failing break (see Gaps).
- The member option rules: `memberOptions`.
- Create and edit outcomes: `saveNewSet` and `saveEditedSet` (`discardDeclined`, `rememberSet`, `startOpenSet`, `changed` gating the reopen, `updateBuildSet(..., revision, ...)`).
- 412 / 401 / 403 / other failures: the branches of `saveEditedSet` and `saveNewSet`; the message sits in `set-form-error` through `sets.message`.
- `my-sets-unavailable` text and place: `save-build.tsx` `UNSTORED_SET_TEXT` and the notice after `my-builds-unavailable`.
- `ARCHITECTURE.md`: "the set form is `set-form.tsx`" and the AoE4 set form row: `set-form.tsx` exports.

## Pinned outputs

None; no test pins an engine value for this ticket.

## Gaps

- Ticket Acceptance (keyboard): "Enter ... never submits the run bar (no simulate request, no page load)". The first draft asserted it. No break of the code makes it fail: removing `preventDefault` from the set form's Enter handler, alone and together with the run bar form's `preventDefault`, left the spec passing (the browser raised no run bar submit that sends a request or navigates in that setup), so the assertions (`runs`, `loads`, the duration check) were deleted per the mutation rule. The spec now asserts only that Enter sends no POST while Save is disabled and exactly one POST when enabled. The "never submits the run bar" half is upheld by code (`onNameKey`) and unverified by any test.

## Mutation checks

`mutation-items.sh` at the final tip printed: `at e9c6a09c9782c75111e37377618d32343d0e00ee 2980a95e83b02e62`. The table was built from a run that printed this same hash.

Method: every break ran in the `mutate-226` scratch (never in the task checkout), made with `scripts/checkout.sh scratch <project> mutate-226 origin/main sgs-226-build-set-form` and the task tip fetched in with `git fetch ../sgs-226-build-set-form HEAD && git checkout --detach FETCH_HEAD`. Provisioning was the scratch creation plus run.sh (shellSetup, nvm); acceptance breaks ran `npx playwright test acceptance/aoe4-build-sets.spec.ts --reporter=line --workers=1 --retries=0 -g <test name>` (Playwright starts its own `next dev`), unit breaks ran `npx vitest run` on the two test files. The scratch was reset with `git checkout -- .` after each break. `tree-record.sh` before the breaks: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing); after all breaks: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` (empty status listing); the two match. The acceptance breaks ran at 66d5bcd and the unit breaks at e9c6a09; the commit between changed only `set-form.test.ts`, so the spec rows hold at the tip. The scratch was removed afterwards.

How to read a row: the bracket is the break's label, an edit is `file:line` of the production line, the old text and the replacement; `;` joins edits of one break. Parametrized tests fail the same line in every variant that fails. A `(test)` row cites the break of the test's first assertion. For a stated choice the break is the rejected alternative (for example `mine first` for My builds first, `new pick init` for New starting empty, `881-opener` for focusing the opener that matches the form kind, the `key=` remount for name forms staying open).

| Item | Break | Failing assertion |
|---|---|---|
| acceptance/aoe4-build-sets.spec.ts:492 | [492] set-form.tsx:28 `members: picks.filter((id) => id !== NO_PICK) }` -> `members: [] }` | acceptance/aoe4-build-sets.spec.ts:492 |
| acceptance/aoe4-build-sets.spec.ts:513 (test) | [517] build-input.tsx:149 `data-testid="new-set"` -> `data-testid="new-set-x"` | acceptance/aoe4-build-sets.spec.ts:517 |
| acceptance/aoe4-build-sets.spec.ts:517 | [517] build-input.tsx:149 `data-testid="new-set"` -> `data-testid="new-set-x"` | acceptance/aoe4-build-sets.spec.ts:517 |
| acceptance/aoe4-build-sets.spec.ts:519 | [519] set-form.tsx:71 `nameInput.current?.focus()         nameInput.current?.select()` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:519 |
| acceptance/aoe4-build-sets.spec.ts:520 | [520] set-form.tsx:131 `disabled={!enabled}` -> `disabled={false}` | acceptance/aoe4-build-sets.spec.ts:520 |
| acceptance/aoe4-build-sets.spec.ts:523 | [523] set-form.tsx:33 `(picks[0] ?? NO_PICK) !== NO_PICK &&` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:523 |
| acceptance/aoe4-build-sets.spec.ts:525 | [525] set-form.tsx:33 `return !inFlight &&` -> `return false &&` | acceptance/aoe4-build-sets.spec.ts:525 |
| acceptance/aoe4-build-sets.spec.ts:527 | [527] set-form.tsx:33 `validBuildName(name) && (picks` -> `validBuildName(name.trim() + 'x') && (picks` | acceptance/aoe4-build-sets.spec.ts:527 |
| acceptance/aoe4-build-sets.spec.ts:529 | [529] set-form.tsx:33 `validBuildName(name) && (picks` -> `validBuildName(name) && name === name.trim() && (picks` | acceptance/aoe4-build-sets.spec.ts:529 |
| acceptance/aoe4-build-sets.spec.ts:531 | [531] set-form.tsx:124 `disabled={taken.has(option.id)}` -> `disabled={false}` | acceptance/aoe4-build-sets.spec.ts:531 |
| acceptance/aoe4-build-sets.spec.ts:532 | [532] set-form.tsx:124 `disabled={taken.has(option.id)}` -> `disabled={taken.size > 0}` | acceptance/aoe4-build-sets.spec.ts:532 |
| acceptance/aoe4-build-sets.spec.ts:533 | [533] set-form.tsx:41 `picks.filter((id, i) => i !== slot && id !== NO_PICK)` -> `picks.filter((id) => id !== NO_PICK)` | acceptance/aoe4-build-sets.spec.ts:533 |
| acceptance/aoe4-build-sets.spec.ts:535 | [535] set-form.tsx:41 `picks.filter((id, i) => i !== slot && id !== NO_PICK)` -> `picks.filter((id, i) => i < slot && id !== NO_PICK)` | acceptance/aoe4-build-sets.spec.ts:535 |
| acceptance/aoe4-build-sets.spec.ts:538 | [538] aoe4-build-order.tsx:308 `useEffect(() => {         setSetForm(null)     }, [selected, ope` -> `useEffect(() => {}, [selected, openSetKey])`; aoe4-build-order.tsx:519 `setUnstoredSetKey(persisted ? null : entryKey.set(created.id))  ` -> `setUnstoredSetKey(persisted ? null : entryKey.set(created.id))` | acceptance/aoe4-build-sets.spec.ts:538 |
| acceptance/aoe4-build-sets.spec.ts:539 | [539] aoe4-build-order.tsx:518 `setEntries((list) => withLoadedEntry(list, setEntry({ id: create` -> `(removed)`; aoe4-build-order.tsx:390 `setEntries((list) => loaded.reduce(withLoadedEntry, withLoadedEn` -> `setEntries((list) => list)` | acceptance/aoe4-build-sets.spec.ts:539 |
| acceptance/aoe4-build-sets.spec.ts:540 | [540] aoe4-build-order.tsx:610 `selected={openSet?.key ?? selected}` -> `selected={selected}` | acceptance/aoe4-build-sets.spec.ts:540 |
| acceptance/aoe4-build-sets.spec.ts:542 | [542] aoe4-build-order.tsx:516 `const persisted = rememberSet({ id: created.id, name: request.na` -> `const persisted = rememberSet({ id: created.id, name: 'x' + requ` | acceptance/aoe4-build-sets.spec.ts:542 |
| acceptance/aoe4-build-sets.spec.ts:545 (test) | [555] aoe4-build-order.tsx:488 `const discardDeclined = () => selectedEntry !== undefined && edi` -> `const discardDeclined = () => selectedEntry !== undefined && edi` | acceptance/aoe4-build-sets.spec.ts:555 |
| acceptance/aoe4-build-sets.spec.ts:555 | [555] aoe4-build-order.tsx:488 `const discardDeclined = () => selectedEntry !== undefined && edi` -> `const discardDeclined = () => selectedEntry !== undefined && edi` | acceptance/aoe4-build-sets.spec.ts:555 |
| acceptance/aoe4-build-sets.spec.ts:557 | [557] aoe4-build-order.tsx:508 `if (discardDeclined()) return         const sent = await sendSet` -> `discardDeclined()         const sent = await sendSetWrite((signa` | acceptance/aoe4-build-sets.spec.ts:557 |
| acceptance/aoe4-build-sets.spec.ts:558 | [558] aoe4-build-order.tsx:508 `if (discardDeclined()) return         const sent = await sendSet` -> `if (discardDeclined()) {             setSetForm(null)           ` | acceptance/aoe4-build-sets.spec.ts:558 |
| acceptance/aoe4-build-sets.spec.ts:562 | [562] aoe4-build-order.tsx:508 `if (discardDeclined()) return         const sent = await sendSet` -> `if (discardDeclined()) return         void createBuildSet(reques` | acceptance/aoe4-build-sets.spec.ts:562 |
| acceptance/aoe4-build-sets.spec.ts:564 | [564] aoe4-build-order.tsx:308 `useEffect(() => {         setSetForm(null)     }, [selected, ope` -> `useEffect(() => {}, [selected, openSetKey])`; aoe4-build-order.tsx:519 `setUnstoredSetKey(persisted ? null : entryKey.set(created.id))  ` -> `setUnstoredSetKey(persisted ? null : entryKey.set(created.id))` | acceptance/aoe4-build-sets.spec.ts:564 |
| acceptance/aoe4-build-sets.spec.ts:567 (test) | [575] set-form.tsx:76 `if (enabled) onSubmit(setRequest(name, picks))` -> `if (false) onSubmit(setRequest(name, picks))` | acceptance/aoe4-build-sets.spec.ts:575 |
| acceptance/aoe4-build-sets.spec.ts:575 | [575] set-form.tsx:76 `if (enabled) onSubmit(setRequest(name, picks))` -> `if (false) onSubmit(setRequest(name, picks))` | acceptance/aoe4-build-sets.spec.ts:575 |
| acceptance/aoe4-build-sets.spec.ts:576 | [576] aoe4-build-order.tsx:215 `const busy = initialLoadInFlight \|\| choosing \|\| setSaving` -> `const busy = initialLoadInFlight \|\| choosing` | acceptance/aoe4-build-sets.spec.ts:576 |
| acceptance/aoe4-build-sets.spec.ts:580 | [580] set-form.tsx:76 `if (enabled) onSubmit(setRequest(name, picks))` -> `onSubmit(setRequest(name, picks))` | acceptance/aoe4-build-sets.spec.ts:580 |
| acceptance/aoe4-build-sets.spec.ts:583 | [583] set-form.tsx:28 `members: picks.filter((id) => id !== NO_PICK) }` -> `members: [] }` | acceptance/aoe4-build-sets.spec.ts:583 |
| acceptance/aoe4-build-sets.spec.ts:584 | [584] aoe4-build-order.tsx:308 `useEffect(() => {         setSetForm(null)     }, [selected, ope` -> `useEffect(() => {}, [selected, openSetKey])`; aoe4-build-order.tsx:519 `setUnstoredSetKey(persisted ? null : entryKey.set(created.id))  ` -> `setUnstoredSetKey(persisted ? null : entryKey.set(created.id))` | acceptance/aoe4-build-sets.spec.ts:584 |
| acceptance/aoe4-build-sets.spec.ts:588 (test) | [596] aoe4-build-order.tsx:511 `if (!sent.ok) {             setSetMessage(sent.message)         ` -> `if (!sent.ok) {             return` | acceptance/aoe4-build-sets.spec.ts:596 |
| acceptance/aoe4-build-sets.spec.ts:596 | [596] aoe4-build-order.tsx:511 `if (!sent.ok) {             setSetMessage(sent.message)         ` -> `if (!sent.ok) {             return` | acceptance/aoe4-build-sets.spec.ts:596 |
| acceptance/aoe4-build-sets.spec.ts:597 | [597] aoe4-build-order.tsx:511 `if (!sent.ok) {             setSetMessage(sent.message)         ` -> `if (!sent.ok) {             setSetForm(null)             setSetM` | acceptance/aoe4-build-sets.spec.ts:597 |
| acceptance/aoe4-build-sets.spec.ts:598 | [598] build-input.tsx:160 `key={sets.open}` -> `key={sets.open + String(sets.message)}` | acceptance/aoe4-build-sets.spec.ts:598 |
| acceptance/aoe4-build-sets.spec.ts:599 | [599] aoe4-build-order.tsx:497 `setSaveAbort.current = null         setSetSaving(false)         ` -> `setSaveAbort.current = null         if (outcome !== null && (out` | acceptance/aoe4-build-sets.spec.ts:599 |
| acceptance/aoe4-build-sets.spec.ts:600 | [600] aoe4-build-order.tsx:511 `if (!sent.ok) {             setSetMessage(sent.message)         ` -> `if (!sent.ok) {             setEntries((list) => withLoadedEntry` | acceptance/aoe4-build-sets.spec.ts:600 |
| acceptance/aoe4-build-sets.spec.ts:601 | [601] aoe4-build-order.tsx:511 `if (!sent.ok) {             setSetMessage(sent.message)         ` -> `if (!sent.ok) {             rememberSet({ id: 'x'.repeat(22), na` | acceptance/aoe4-build-sets.spec.ts:601 |
| acceptance/aoe4-build-sets.spec.ts:605 (test) | [617] aoe4-build-order.tsx:521 `startOpenSet(created.id, { mine: [created.id] })` -> `startOpenSet(created.id, { mine: [] })` | acceptance/aoe4-build-sets.spec.ts:617 |
| acceptance/aoe4-build-sets.spec.ts:617 | [617] aoe4-build-order.tsx:521 `startOpenSet(created.id, { mine: [created.id] })` -> `startOpenSet(created.id, { mine: [] })` | acceptance/aoe4-build-sets.spec.ts:617 |
| acceptance/aoe4-build-sets.spec.ts:618 | [618] save-build.tsx:351 `{setsUnavailable ? (` -> `{false ? (` | acceptance/aoe4-build-sets.spec.ts:618 |
| acceptance/aoe4-build-sets.spec.ts:619 | [619] save-build.tsx:257 `<div data-testid="save-row" className={styles.saveRow}>` -> `<div data-testid="save-row" className={styles.saveRow}>{setsUnav`; save-build.tsx:351 `{setsUnavailable ? (                 <p` -> `{false ? (                 <p` | acceptance/aoe4-build-sets.spec.ts:619 |
| acceptance/aoe4-build-sets.spec.ts:620 | [620] aoe4-build-order.tsx:564 `canEdit: setSecret !== null,` -> `canEdit: setSecret !== null && unstoredSetKey === null,` | acceptance/aoe4-build-sets.spec.ts:620 |
| acceptance/aoe4-build-sets.spec.ts:624 | [624] aoe4-build-order.tsx:530 `updateBuildSet(openSetId, request, setSecret, revision, signal)` -> `updateBuildSet(openSetId, request, setSecret, revision + 1, sign` | acceptance/aoe4-build-sets.spec.ts:624 |
| acceptance/aoe4-build-sets.spec.ts:625 | [625] aoe4-build-order.tsx:535 `setEntries((list) => list.map((entry) => (entry.key === key ? { ` -> `setEntries((list) => list)` | acceptance/aoe4-build-sets.spec.ts:625 |
| acceptance/aoe4-build-sets.spec.ts:628 (test) | [632] set-form.tsx:137 `options.length === 0 ?` -> `options.length < 0 ?` | acceptance/aoe4-build-sets.spec.ts:632 |
| acceptance/aoe4-build-sets.spec.ts:632 | [632] set-form.tsx:137 `options.length === 0 ?` -> `options.length < 0 ?` | acceptance/aoe4-build-sets.spec.ts:632 |
| acceptance/aoe4-build-sets.spec.ts:638 | [638] set-form.tsx:45 `(['mine', 'shared'] as const)` -> `(['mine', 'shared', 'link'] as const)` | acceptance/aoe4-build-sets.spec.ts:638 |
| acceptance/aoe4-build-sets.spec.ts:641 (test) | [654] aoe4-build-order.tsx:425 `setLoadError(SET_CHOOSE_ERRORS[opened.status])             },   ` -> `setLoadError('x')             },         )     }      function c` | acceptance/aoe4-build-sets.spec.ts:654 |
| acceptance/aoe4-build-sets.spec.ts:654 | [654] aoe4-build-order.tsx:425 `setLoadError(SET_CHOOSE_ERRORS[opened.status])             },   ` -> `setLoadError('x')             },         )     }      function c` | acceptance/aoe4-build-sets.spec.ts:654 |
| acceptance/aoe4-build-sets.spec.ts:655 | [655] aoe4-build-order.tsx:518 `setEntries((list) => withLoadedEntry(list, setEntry({ id: create` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:655 |
| acceptance/aoe4-build-sets.spec.ts:656 | [656] aoe4-build-order.tsx:516 `const persisted = rememberSet({ id: created.id, name: request.na` -> `const persisted = rememberSet({ id: 'a'.repeat(22), name: reques` | acceptance/aoe4-build-sets.spec.ts:656 |
| acceptance/aoe4-build-sets.spec.ts:661 (test) | [663] build-input.tsx:149 `<button type="button" data-testid="new-set" className="btn btn-o` -> `{sets.canEdit ? null : <button type="button" data-testid="new-se` | acceptance/aoe4-build-sets.spec.ts:663 |
| acceptance/aoe4-build-sets.spec.ts:663 | [663] build-input.tsx:149 `<button type="button" data-testid="new-set" className="btn btn-o` -> `{sets.canEdit ? null : <button type="button" data-testid="new-se` | acceptance/aoe4-build-sets.spec.ts:663 |
| acceptance/aoe4-build-sets.spec.ts:669 | [669] aoe4-build-order.tsx:564 `canEdit: setSecret !== null,` -> `canEdit: true,` | acceptance/aoe4-build-sets.spec.ts:669 |
| acceptance/aoe4-build-sets.spec.ts:670 | [670] build-input.tsx:149 `<button type="button" data-testid="new-set" className="btn btn-o` -> `{selected.startsWith('set:') && !sets.canEdit ? null : <button t` | acceptance/aoe4-build-sets.spec.ts:670 |
| acceptance/aoe4-build-sets.spec.ts:676 | [676] aoe4-build-order.tsx:564 `canEdit: setSecret !== null,` -> `canEdit: setSecret !== null \|\| Object.keys(mySetSecrets).lengt` | acceptance/aoe4-build-sets.spec.ts:676 |
| acceptance/aoe4-build-sets.spec.ts:684 (test) | [693] aoe4-build-order.tsx:547 `setEntries((list) => list.map((entry) => (entry.key === key ? { ` -> `setEntries((list) => list.map((entry) => (entry.key === key ? { ` | acceptance/aoe4-build-sets.spec.ts:693 |
| acceptance/aoe4-build-sets.spec.ts:693 | [693] aoe4-build-order.tsx:547 `setEntries((list) => list.map((entry) => (entry.key === key ? { ` -> `setEntries((list) => list.map((entry) => (entry.key === key ? { ` | acceptance/aoe4-build-sets.spec.ts:693 |
| acceptance/aoe4-build-sets.spec.ts:694 | [694] aoe4-build-order.tsx:548 `setSetForm(null)             setSetMessage(sent.message)        ` -> `setSetForm(null)         } else setSetMessage(sent.message)` | acceptance/aoe4-build-sets.spec.ts:694 |
| acceptance/aoe4-build-sets.spec.ts:695 | [695] aoe4-build-order.tsx:546 `setRefusedSets((refused) => new Set(refused).add(openSetId))` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:695 |
| acceptance/aoe4-build-sets.spec.ts:696 | [696] build-input.tsx:149 `<button type="button" data-testid="new-set" className="btn btn-o` -> `{sets.message !== null ? null : <button type="button" data-testi` | acceptance/aoe4-build-sets.spec.ts:696 |
| acceptance/aoe4-build-sets.spec.ts:697 | [697] aoe4-build-order.tsx:547 `setEntries((list) => list.map((entry) => (entry.key === key ? { ` -> `setSetForm(null)` | acceptance/aoe4-build-sets.spec.ts:697 |
| acceptance/aoe4-build-sets.spec.ts:698 | [698] aoe4-build-order.tsx:546 `setRefusedSets((refused) => new Set(refused).add(openSetId))` -> `setRefusedSets((refused) => new Set(refused).add(openSetId))    ` | acceptance/aoe4-build-sets.spec.ts:698 |
| acceptance/aoe4-build-sets.spec.ts:704 (test) | [713] aoe4-build-order.tsx:571 `prefill: editingCurrent ? { name: openSetEntry.name, picks: open` -> `prefill: editingCurrent ? { name: '', picks: openSet.ids } : { n` | acceptance/aoe4-build-sets.spec.ts:713 |
| acceptance/aoe4-build-sets.spec.ts:713 | [713] aoe4-build-order.tsx:571 `prefill: editingCurrent ? { name: openSetEntry.name, picks: open` -> `prefill: editingCurrent ? { name: '', picks: openSet.ids } : { n` | acceptance/aoe4-build-sets.spec.ts:713 |
| acceptance/aoe4-build-sets.spec.ts:714 | [714] aoe4-build-order.tsx:571 `prefill: editingCurrent ? { name: openSetEntry.name, picks: open` -> `prefill: editingCurrent ? { name: openSetEntry.name, picks: [] }` | acceptance/aoe4-build-sets.spec.ts:714 |
| acceptance/aoe4-build-sets.spec.ts:715 | [715] aoe4-build-order.tsx:571 `prefill: editingCurrent ? { name: openSetEntry.name, picks: open` -> `prefill: editingCurrent ? { name: openSetEntry.name, picks: open` | acceptance/aoe4-build-sets.spec.ts:715 |
| acceptance/aoe4-build-sets.spec.ts:716 | [716] aoe4-build-order.tsx:571 `prefill: editingCurrent ? { name: openSetEntry.name, picks: open` -> `prefill: editingCurrent ? { name: openSetEntry.name, picks: [...` | acceptance/aoe4-build-sets.spec.ts:716 |
| acceptance/aoe4-build-sets.spec.ts:721 | [721] aoe4-build-order.tsx:536 `setOpenSet((current) => (current?.key === key ? { ...current, re` -> `setOpenSet((current) => (current?.key === key ? { ...current, re` | acceptance/aoe4-build-sets.spec.ts:721 |
| acceptance/aoe4-build-sets.spec.ts:723 | [723] aoe4-build-order.tsx:530 `updateBuildSet(openSetId, request, setSecret, revision, signal)` -> `updateBuildSet(openSetId, request, 'x'.repeat(43), revision, sig` | acceptance/aoe4-build-sets.spec.ts:723 |
| acceptance/aoe4-build-sets.spec.ts:724 | [724] aoe4-build-order.tsx:530 `updateBuildSet(openSetId, request, setSecret, revision, signal)` -> `updateBuildSet(openSetId, request, setSecret, revision + 1, sign` | acceptance/aoe4-build-sets.spec.ts:724 |
| acceptance/aoe4-build-sets.spec.ts:726 | [726] aoe4-build-order.tsx:538 `if (changed) startOpenSet(openSetId, { preferred: activeId ?? un` -> `startOpenSet(openSetId, { preferred: activeId ?? undefined })` | acceptance/aoe4-build-sets.spec.ts:726 |
| acceptance/aoe4-build-sets.spec.ts:727 | [727] aoe4-build-order.tsx:535 `setEntries((list) => list.map((entry) => (entry.key === key ? { ` -> `setEntries((list) => list)` | acceptance/aoe4-build-sets.spec.ts:727 |
| acceptance/aoe4-build-sets.spec.ts:728 | [728] aoe4-build-order.tsx:534 `rememberSet({ id: openSetId, name: request.name, editSecret: set` -> `rememberSet({ id: openSetId, name: request.name, editSecret: set` | acceptance/aoe4-build-sets.spec.ts:728 |
| acceptance/aoe4-build-sets.spec.ts:731 | [731] aoe4-build-order.tsx:536 `setOpenSet((current) => (current?.key === key ? { ...current, re` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:731 |
| acceptance/aoe4-build-sets.spec.ts:739 (test) | [750] aoe4-build-order.tsx:538 `if (changed) startOpenSet(openSetId, { preferred: activeId ?? un` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:750 |
| acceptance/aoe4-build-sets.spec.ts:750 | [750] aoe4-build-order.tsx:538 `if (changed) startOpenSet(openSetId, { preferred: activeId ?? un` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:750 |
| acceptance/aoe4-build-sets.spec.ts:751 | [751] aoe4-build-order.tsx:538 `startOpenSet(openSetId, { preferred: activeId ?? undefined })` -> `startOpenSet(openSetId, { preferred: undefined })` | acceptance/aoe4-build-sets.spec.ts:751 |
| acceptance/aoe4-build-sets.spec.ts:752 | [752] aoe4-build-order.tsx:308 `useEffect(() => {         setSetForm(null)     }, [selected, ope` -> `useEffect(() => {}, [selected, openSetKey])`; aoe4-build-order.tsx:536 `setOpenSet((current) => (current?.key === key ? { ...current, re` -> `setOpenSet((current) => (current?.key === key ? { ...current, re` | acceptance/aoe4-build-sets.spec.ts:752 |
| acceptance/aoe4-build-sets.spec.ts:757 (test) | [766] aoe4-build-order.tsx:488 `const discardDeclined = () => selectedEntry !== undefined && edi` -> `const discardDeclined = () => selectedEntry !== undefined && edi` | acceptance/aoe4-build-sets.spec.ts:766 |
| acceptance/aoe4-build-sets.spec.ts:766 | [766] aoe4-build-order.tsx:488 `const discardDeclined = () => selectedEntry !== undefined && edi` -> `const discardDeclined = () => selectedEntry !== undefined && edi` | acceptance/aoe4-build-sets.spec.ts:766 |
| acceptance/aoe4-build-sets.spec.ts:768 | [768] aoe4-build-order.tsx:528 `if (changed && discardDeclined()) return` -> `if (changed) discardDeclined()` | acceptance/aoe4-build-sets.spec.ts:768 |
| acceptance/aoe4-build-sets.spec.ts:769 | [769] aoe4-build-order.tsx:528 `if (changed && discardDeclined()) return` -> `if (changed && discardDeclined()) {             setSetForm(null)` | acceptance/aoe4-build-sets.spec.ts:769 |
| acceptance/aoe4-build-sets.spec.ts:773 | [773] aoe4-build-order.tsx:538 `if (changed) startOpenSet(openSetId, { preferred: activeId ?? un` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:773 |
| acceptance/aoe4-build-sets.spec.ts:776 (test) | [782] set-form.tsx:48 `for (const member of current) if (!options.has(member.id)) optio` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:782 |
| acceptance/aoe4-build-sets.spec.ts:782 | [782] set-form.tsx:48 `for (const member of current) if (!options.has(member.id)) optio` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:782 |
| acceptance/aoe4-build-sets.spec.ts:783 | [783] set-form.tsx:48 `member.name ?? UNAVAILABLE_BUILD` -> `member.name ?? 'Missing'` | acceptance/aoe4-build-sets.spec.ts:783 |
| acceptance/aoe4-build-sets.spec.ts:788 | [788] aoe4-build-order.tsx:530 `updateBuildSet(openSetId, request, setSecret, revision, signal)` -> `updateBuildSet(openSetId, request, setSecret, revision + 1, sign` | acceptance/aoe4-build-sets.spec.ts:788 |
| acceptance/aoe4-build-sets.spec.ts:790 | [790] set-form.tsx:28 `members: picks.filter((id) => id !== NO_PICK) }` -> `members: picks.filter((id) => id !== NO_PICK).slice(0, 1) }` | acceptance/aoe4-build-sets.spec.ts:790 |
| acceptance/aoe4-build-sets.spec.ts:810 (test) | [813] aoe4-build-order.tsx:544 `setSetMessage(sent.message)         } else if (sent.status === 4` -> `} else if (sent.status === 401 \|\| sent.status === 403) {` | acceptance/aoe4-build-sets.spec.ts:813 |
| acceptance/aoe4-build-sets.spec.ts:813 | [813] aoe4-build-order.tsx:544 `setSetMessage(sent.message)         } else if (sent.status === 4` -> `} else if (sent.status === 401 \|\| sent.status === 403) {` | acceptance/aoe4-build-sets.spec.ts:813 |
| acceptance/aoe4-build-sets.spec.ts:814 | [814] aoe4-build-order.tsx:308 `useEffect(() => {         setSetForm(null)     }, [selected, ope` -> `useEffect(() => {}, [selected, openSetKey])`; aoe4-build-order.tsx:539 `} else if (sent.status === 412) {             setSetForm(null)` -> `} else if (sent.status === 412) {` | acceptance/aoe4-build-sets.spec.ts:814 |
| acceptance/aoe4-build-sets.spec.ts:815 | [815] aoe4-build-order.tsx:541 `chooseEntry(key, (opened) =>                 rememberSet({ id: o` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:815 |
| acceptance/aoe4-build-sets.spec.ts:816 | [816] aoe4-build-order.tsx:542 `editSecret: setSecret, revision: opened.record.revision, updated` -> `editSecret: setSecret, revision: revision, updatedAt` | acceptance/aoe4-build-sets.spec.ts:816 |
| acceptance/aoe4-build-sets.spec.ts:820 | [820] aoe4-build-order.tsx:391 `revision: opened.record.revision, active: opened.active })` -> `revision: openSet?.revision ?? opened.record.revision, active: o` | acceptance/aoe4-build-sets.spec.ts:820 |
| acceptance/aoe4-build-sets.spec.ts:829 (test) | [831a] aoe4-build-order.tsx:544 `setSetMessage(sent.message)         } else if (sent.status === 4` -> `} else if (sent.status === 401 \|\| sent.status === 403) {` | acceptance/aoe4-build-sets.spec.ts:831 |
| acceptance/aoe4-build-sets.spec.ts:831 | [831a] aoe4-build-order.tsx:544 `setSetMessage(sent.message)         } else if (sent.status === 4` -> `} else if (sent.status === 401 \|\| sent.status === 403) {` | acceptance/aoe4-build-sets.spec.ts:831 |
| acceptance/aoe4-build-sets.spec.ts:834 | [834-open] aoe4-build-order.tsx:572 `onOpen: (kind) => {             setSetMessage(null)` -> `onOpen: (kind) => {` (also `834-switch`) (also `834-choice`) | acceptance/aoe4-build-sets.spec.ts:834 |
| acceptance/aoe4-build-sets.spec.ts:840 (test) | [851] set-form.tsx:33 `(picks[0] ?? NO_PICK) !== NO_PICK &&` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:848 |
| acceptance/aoe4-build-sets.spec.ts:848 | [851] set-form.tsx:33 `(picks[0] ?? NO_PICK) !== NO_PICK &&` -> `(removed)` | acceptance/aoe4-build-sets.spec.ts:848 |
| acceptance/aoe4-build-sets.spec.ts:851 | [854-submit] set-form.tsx:76 `if (enabled) onSubmit(setRequest(name, picks))` -> `onSubmit(setRequest(name, picks))` | acceptance/aoe4-build-sets.spec.ts:851 |
| acceptance/aoe4-build-sets.spec.ts:856 | [861] set-form.tsx:81 `e.preventDefault()         submit()` -> `submit()         submit()` | acceptance/aoe4-build-sets.spec.ts:856 |
| acceptance/aoe4-build-sets.spec.ts:865 (test) | [880] set-form.tsx:93 `e.preventDefault()                 onCancel()` -> `e.preventDefault()` | acceptance/aoe4-build-sets.spec.ts:873 |
| acceptance/aoe4-build-sets.spec.ts:873 | [880] set-form.tsx:93 `e.preventDefault()                 onCancel()` -> `e.preventDefault()` | acceptance/aoe4-build-sets.spec.ts:873 |
| acceptance/aoe4-build-sets.spec.ts:874 | [881-nofocus] aoe4-build-order.tsx:558 `document.querySelector<HTMLElement>(`[data-testid="${opener}"]`)` -> `(removed)` (also `881-opener`) | acceptance/aoe4-build-sets.spec.ts:874 |
| acceptance/aoe4-build-sets.spec.ts:878 (test) | [894] set-form.tsx:116 `data-testid={`set-member-${slot}`}` -> `data-testid={`set-member-${slot}`}                         tabIn` | acceptance/aoe4-build-sets.spec.ts:887 |
| acceptance/aoe4-build-sets.spec.ts:887 | [894] set-form.tsx:116 `data-testid={`set-member-${slot}`}` -> `data-testid={`set-member-${slot}`}                         tabIn` | acceptance/aoe4-build-sets.spec.ts:887 |
| acceptance/aoe4-build-sets.spec.ts:892 (test) | [916-wrap] build-input.tsx:147 `<div data-testid="set-panel" className={cn(styles.setPanel, (set` -> `<div data-testid="set-panel" className={cn(styles.setPanel, (set` | acceptance/aoe4-build-sets.spec.ts:909 |
| acceptance/aoe4-build-sets.spec.ts:909 | [916-wrap] build-input.tsx:147 `<div data-testid="set-panel" className={cn(styles.setPanel, (set` -> `<div data-testid="set-panel" className={cn(styles.setPanel, (set` (also `916-share`) | acceptance/aoe4-build-sets.spec.ts:909 |
| acceptance/aoe4-build-sets.spec.ts:912 | [919] workbench.module.css:6 `max-height: 40dvh;     overflow-y: auto;` -> `overflow-y: auto;` | acceptance/aoe4-build-sets.spec.ts:912 |
| acceptance/aoe4-build-sets.spec.ts:915 (test) | [925] set-form.tsx:15 `new: 'New set'` -> `new: 'Set'` | acceptance/aoe4-build-sets.spec.ts:918 |
| acceptance/aoe4-build-sets.spec.ts:918 | [925] set-form.tsx:15 `new: 'New set'` -> `new: 'Set'` | acceptance/aoe4-build-sets.spec.ts:918 |
| acceptance/aoe4-build-sets.spec.ts:920 | [927] set-form.tsx:15 `edit: 'Edit set'` -> `edit: 'Set'` | acceptance/aoe4-build-sets.spec.ts:920 |
| acceptance/aoe4-build-sets.spec.ts:922 | [929] aoe4-build-order.tsx:574 `setSetForm(kind)` -> `setSetForm((current) => (kind === 'new' && current === 'edit' ? ` | acceptance/aoe4-build-sets.spec.ts:922 |
| acceptance/aoe4-build-sets.spec.ts:926 (test) | [946] build-input.tsx:134 `<SaveBuild` -> `<SaveBuild                 key={sets.open ?? 'none'}` | acceptance/aoe4-build-sets.spec.ts:939 |
| acceptance/aoe4-build-sets.spec.ts:939 | [946] build-input.tsx:134 `<SaveBuild` -> `<SaveBuild                 key={sets.open ?? 'none'}` | acceptance/aoe4-build-sets.spec.ts:939 |
| acceptance/aoe4-build-sets.spec.ts:943 (test) | [955] aoe4-build-order.tsx:308 `useEffect(() => {         setSetForm(null)     }, [selected, ope` -> `useEffect(() => {}, [selected, openSetKey])` | acceptance/aoe4-build-sets.spec.ts:948 |
| acceptance/aoe4-build-sets.spec.ts:948 | [955] aoe4-build-order.tsx:308 `useEffect(() => {         setSetForm(null)     }, [selected, ope` -> `useEffect(() => {}, [selected, openSetKey])` | acceptance/aoe4-build-sets.spec.ts:948 |
| acceptance/aoe4-build-sets.spec.ts:951 (test) | [963] aoe4-build-order.tsx:310 `}, [selected, openSetKey])      useEffect(() => {         if (op` -> `}, [openSetKey])      useEffect(() => {         if (openSetKey =` | acceptance/aoe4-build-sets.spec.ts:956 |
| acceptance/aoe4-build-sets.spec.ts:956 | [963] aoe4-build-order.tsx:310 `}, [selected, openSetKey])      useEffect(() => {         if (op` -> `}, [openSetKey])      useEffect(() => {         if (openSetKey =` | acceptance/aoe4-build-sets.spec.ts:956 |
| acceptance/aoe4-build-sets.spec.ts:959 (test) | [975] build-input.tsx:149 `data-testid="new-set" className="btn btn-outline-primary" disabl` -> `data-testid="new-set" className="btn btn-outline-primary" disabl` | acceptance/aoe4-build-sets.spec.ts:968 |
| acceptance/aoe4-build-sets.spec.ts:968 | [975] build-input.tsx:149 `data-testid="new-set" className="btn btn-outline-primary" disabl` -> `data-testid="new-set" className="btn btn-outline-primary" disabl` | acceptance/aoe4-build-sets.spec.ts:968 |
| acceptance/aoe4-build-sets.spec.ts:970 | [977] aoe4-build-order.tsx:412 `chooseAbort.current = null             setChoosing(false)       ` -> `chooseAbort.current = null             finish(loaded)` | acceptance/aoe4-build-sets.spec.ts:970 |
| acceptance/aoe4-build-sets.spec.ts:971 | [978] build-input.tsx:153 `data-testid="edit-set" className="btn btn-outline-primary" disab` -> `data-testid="edit-set" className="btn btn-outline-primary" disab` | acceptance/aoe4-build-sets.spec.ts:971 |
| acceptance/aoe4-build-sets.spec.ts:977 (test) | [1002] aoe4-build-order.tsx:215 `const busy = initialLoadInFlight \|\| choosing \|\| setSaving` -> `const busy = initialLoadInFlight \|\| choosing` | acceptance/aoe4-build-sets.spec.ts:995 |
| acceptance/aoe4-build-sets.spec.ts:995 | [1002] aoe4-build-order.tsx:215 `const busy = initialLoadInFlight \|\| choosing \|\| setSaving` -> `const busy = initialLoadInFlight \|\| choosing` | acceptance/aoe4-build-sets.spec.ts:995 |
| acceptance/aoe4-build-sets.spec.ts:996 | [1003] build-input.tsx:149 `data-testid="new-set" className="btn btn-outline-primary" disabl` -> `data-testid="new-set" className="btn btn-outline-primary" disabl` | acceptance/aoe4-build-sets.spec.ts:996 |
| acceptance/aoe4-build-sets.spec.ts:998 | [1005] build-input.tsx:153 `data-testid="edit-set" className="btn btn-outline-primary" disab` -> `data-testid="edit-set" className="btn btn-outline-primary" disab` | acceptance/aoe4-build-sets.spec.ts:998 |
| acceptance/aoe4-build-sets.spec.ts:999 | [1006] aoe4-build-order.tsx:615 `disabled={busy}                             onSwitch={switchMemb` -> `disabled={false}                             onSwitch={switchMem` | acceptance/aoe4-build-sets.spec.ts:999 |
| acceptance/aoe4-build-sets.spec.ts:1000 | [1007] set-member-picker.tsx:41 `disabled={disabled \|\| name === null}` -> `disabled={(disabled && position === 1) \|\| name === null}` | acceptance/aoe4-build-sets.spec.ts:1000 |
| acceptance/aoe4-build-sets.spec.ts:1007 | [1014] aoe4-build-order.tsx:331 `chooseAbort.current?.abort()             setSaveAbort.current?.a` -> `chooseAbort.current?.abort()` | acceptance/aoe4-build-sets.spec.ts:1007 |
| components/apps/aoe4-build-order/set-form.test.ts:14 | [trim] set-form.tsx:28 `name: name.trim()` -> `name: name` | set-form.test.ts:15 |
| components/apps/aoe4-build-order/set-form.test.ts:15 | [trim] set-form.tsx:28 `name: name.trim()` -> `name: name` | set-form.test.ts:15 |
| components/apps/aoe4-build-order/set-form.test.ts:18 | [nopick filter] set-form.tsx:28 `picks.filter((id) => id !== NO_PICK)` -> `[...picks]` | set-form.test.ts:19 |
| components/apps/aoe4-build-order/set-form.test.ts:19 | [nopick filter] set-form.tsx:28 `picks.filter((id) => id !== NO_PICK)` -> `[...picks]` | set-form.test.ts:19 |
| components/apps/aoe4-build-order/set-form.test.ts:35 | [validname] set-form.tsx:33 `validBuildName(name) && (picks` -> `true && (picks` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:40 | [disabled self] set-form.tsx:41 `i !== slot && id !== NO_PICK` -> `id !== NO_PICK` | set-form.test.ts:42 |
| components/apps/aoe4-build-order/set-form.test.ts:42 | [disabled self] set-form.tsx:41 `i !== slot && id !== NO_PICK` -> `id !== NO_PICK` | set-form.test.ts:42 |
| components/apps/aoe4-build-order/set-form.test.ts:43 | [slot1 disabled] set-form.tsx:41 `i !== slot && id !== NO_PICK` -> `i !== slot && id !== NO_PICK && !(slot === 1 && i === 0)` | set-form.test.ts:43 |
| components/apps/aoe4-build-order/set-form.test.ts:44 | [slot2 disabled] set-form.tsx:41 `i !== slot && id !== NO_PICK` -> `i !== slot && id !== NO_PICK && !(slot === 2 && i === 1)` | set-form.test.ts:44 |
| components/apps/aoe4-build-order/set-form.test.ts:55 | [samelen] set-form.tsx:37 `a.length === b.length &&` -> `(removed)` | set-form.test.ts:55 |
| components/apps/aoe4-build-order/set-form.test.ts:70 | [named] set-form.tsx:45 `entry.kind === kind && entry.id !== null` -> `entry.id !== null && (entry.kind === kind \|\| entry.kind ==` | set-form.test.ts:71 |
| components/apps/aoe4-build-order/set-form.test.ts:71 | [named] set-form.tsx:45 `entry.kind === kind && entry.id !== null` -> `entry.id !== null && (entry.kind === kind \|\| entry.kind ==` | set-form.test.ts:71 |
| components/apps/aoe4-build-order/set-form.test.ts:77 | [current missing] set-form.tsx:48 `for (const member of current) if (!options.has(member.id)) o` -> `for (const member of []) if (!options.has(member.id)) option` | set-form.test.ts:83 |
| components/apps/aoe4-build-order/set-form.test.ts:83 | [current missing] set-form.tsx:48 `for (const member of current) if (!options.has(member.id)) o` -> `for (const member of []) if (!options.has(member.id)) option` | set-form.test.ts:83 |
| components/apps/aoe4-build-order/set-form.test.ts:84 | [current id] set-form.tsx:48 `options.set(member.id, { id: member.id,` -> `options.set(member.id, { id: `x${member.id}`,` | set-form.test.ts:84 |
| components/apps/aoe4-build-order/set-form.test.ts:116 | [role] set-form.tsx:87 `role="group"` -> `role="region"` | set-form.test.ts:118 |
| components/apps/aoe4-build-order/set-form.test.ts:118 | [role] set-form.tsx:87 `role="group"` -> `role="region"` | set-form.test.ts:118 |
| components/apps/aoe4-build-order/set-form.test.ts:121 | [order swap] set-form.tsx:131 `data-testid="set-save"` -> `data-testid="XX"`; set-form.tsx:134 `data-testid="set-cancel"` -> `data-testid="set-save"`; set-form.tsx:149 `data-testid="XX"` -> `data-testid="set-cancel"` | set-form.test.ts:121 |
| components/apps/aoe4-build-order/set-form.test.ts:122 | [error text] set-form.tsx:144 `{error}` -> `{"x"}` | set-form.test.ts:122 |
| components/apps/aoe4-build-order/set-form.test.ts:123 | [error shown always] set-form.tsx:142 `{error !== null ? (` -> `{error !== null \|\| true ? (` | set-form.test.ts:123 |
| components/apps/aoe4-build-order/set-form.test.ts:126 | [save always enabled] set-form.tsx:131 `disabled={!enabled}` -> `disabled={false}` | set-form.test.ts:128 |
| components/apps/aoe4-build-order/set-form.test.ts:128 | [save always enabled] set-form.tsx:131 `disabled={!enabled}` -> `disabled={false}` | set-form.test.ts:128 |
| components/apps/aoe4-build-order/set-form.test.ts:129 | [new pick init] set-form.tsx:65 `initialPicks[i] ?? NO_PICK` -> `initialPicks[i] ?? options[0]?.id ?? NO_PICK` | set-form.test.ts:129 |
| components/apps/aoe4-build-order/set-form.test.ts:130 | [slot placeholder] set-form.tsx:122 `{i === 0 ? 'Choose a build' : 'None'}` -> `{'None'}` | set-form.test.ts:130 |
| components/apps/aoe4-build-order/set-form.test.ts:133 | [name init] set-form.tsx:64 `useState(initialName)` -> `useState('')` | set-form.test.ts:135 |
| components/apps/aoe4-build-order/set-form.test.ts:135 | [name init] set-form.tsx:64 `useState(initialName)` -> `useState('')` | set-form.test.ts:135 |
| components/apps/aoe4-build-order/set-form.test.ts:136 | [picks init] set-form.tsx:65 `initialPicks[i] ?? NO_PICK` -> `NO_PICK` | set-form.test.ts:136 |
| components/apps/aoe4-build-order/set-form.test.ts:137 | [edit save] set-form.tsx:68 `const enabled = canSaveSet(name, picks, busy)` -> `const enabled = canSaveSet(name, picks, busy) && kind !== "e` | set-form.test.ts:137 |
| components/apps/aoe4-build-order/set-form.test.ts:140 | [disabled opts] set-form.tsx:124 `disabled={taken.has(option.id)}` -> `(removed)` | set-form.test.ts:144 |
| components/apps/aoe4-build-order/set-form.test.ts:144 | [disabled opts] set-form.tsx:124 `disabled={taken.has(option.id)}` -> `(removed)` | set-form.test.ts:144 |
| components/apps/aoe4-build-order/set-form.test.ts:147 | [inflight] set-form.tsx:33 `!inFlight &&` -> `(removed)` | set-form.test.ts:148 |
| components/apps/aoe4-build-order/set-form.test.ts:148 | [inflight] set-form.tsx:33 `!inFlight &&` -> `(removed)` | set-form.test.ts:148 |
| components/apps/aoe4-build-order/set-form.test.ts:151 | [empty text] set-form.tsx:137 `{options.length === 0 ? (` -> `{false ? (` | set-form.test.ts:152 |
| components/apps/aoe4-build-order/set-form.test.ts:152 | [empty text] set-form.tsx:137 `{options.length === 0 ? (` -> `{false ? (` | set-form.test.ts:152 |
| components/apps/aoe4-build-order/set-form.test.ts:153 | [empty text always] set-form.tsx:137 `{options.length === 0 ? (` -> `{true ? (` | set-form.test.ts:153 |
| components/apps/aoe4-build-order/set-open.test.ts:236 | [pref ignored] set-open.ts:50 `(preferred ?? first).position` -> `first.position` | set-open.test.ts:237 |
| components/apps/aoe4-build-order/set-open.test.ts:237 | [pref ignored] set-open.ts:50 `(preferred ?? first).position` -> `first.position` | set-open.test.ts:237 |
| components/apps/aoe4-build-order/set-open.test.ts:240 | [open failed pref] set-open.ts:50 `active: (preferred ?? first).position` -> `active: preferredActiveId !== undefined && set.members.inclu` | set-open.test.ts:245 |
| components/apps/aoe4-build-order/set-open.test.ts:241 | [open failed pref] set-open.ts:50 `active: (preferred ?? first).position` -> `active: preferredActiveId !== undefined && set.members.inclu` | set-open.test.ts:245 |
| components/apps/aoe4-build-order/set-open.test.ts:242 | [open unknown pref] set-open.ts:46 `const preferred = members.find` -> `if (preferredActiveId !== undefined && !loaded.set.members.i` | set-open.test.ts:245 |
| components/apps/aoe4-build-order/set-open.test.ts:243 | [open no pref] set-open.ts:50 `active: (preferred ?? first).position` -> `active: preferredActiveId === undefined ? 1 : (preferred ?? ` | set-open.test.ts:245 |
| components/apps/aoe4-build-order/set-open.test.ts:245 | [open failed pref] set-open.ts:50 `active: (preferred ?? first).position` -> `active: preferredActiveId !== undefined && set.members.inclu` | set-open.test.ts:245 |
| components/apps/aoe4-build-order/set-open.test.ts:248 | [record] set-open.ts:50 `record: set,` -> `record: { ...set, revision: 0 },` | set-open.test.ts:256 |
| components/apps/aoe4-build-order/set-open.test.ts:256 | [record] set-open.ts:50 `record: set,` -> `record: { ...set, revision: 0 },` | set-open.test.ts:256 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row empty name | [validname] set-form.tsx:33 `validBuildName(name) && (picks` -> `true && (picks` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row whitespace-only name | [validname] set-form.tsx:33 `validBuildName(name) && (picks` -> `true && (picks` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row 101 characters | [validname] set-form.tsx:33 `validBuildName(name) && (picks` -> `true && (picks` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row no pick in slot 1 | [slot1] set-form.tsx:33 `(picks[0] ?? NO_PICK) !== NO_PICK` -> `true` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row same id in two slots | [dup] set-form.tsx:33 `&& new Set(members).size === members.length` -> `(removed)` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row save in flight | [inflight] set-form.tsx:33 `!inFlight &&` -> `(removed)` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row 100-character name | [valid<100] set-form.tsx:33 `validBuildName(name) && (picks` -> `validBuildName(name) && name.length < 100 && (picks` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row padded 100-character name | [padded] set-form.tsx:33 `validBuildName(name) && (picks` -> `validBuildName(name) && name === name.trim() && (picks` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:35 row three distinct members | [three] set-form.tsx:33 `new Set(members).size === members.length` -> `members.length < 3` | set-form.test.ts:35 |
| components/apps/aoe4-build-order/set-form.test.ts:55 row same ids same order | [same false] set-form.tsx:37 `a.length === b.length && a.every((id, i) => id === b[i])` -> `false` | set-form.test.ts:55 |
| components/apps/aoe4-build-order/set-form.test.ts:55 row another order | [sameorder] set-form.tsx:37 `a.every((id, i) => id === b[i])` -> `a.every((id) => b.includes(id))` | set-form.test.ts:55 |
| components/apps/aoe4-build-order/set-form.test.ts:55 row removed member | [same removed] set-form.tsx:37 `a.length === b.length && a.every((id, i) => id === b[i])` -> `b.every((id, i) => id === a[i])` | set-form.test.ts:55 |
| components/apps/aoe4-build-order/set-form.test.ts:55 row added member | [samelen] set-form.tsx:37 `a.length === b.length &&` -> `(removed)` | set-form.test.ts:55 |
| components/apps/aoe4-build-order/set-form.test.ts:70 claim named builds only | [named] set-form.tsx:45 `entry.kind === kind && entry.id !== null` -> `entry.id !== null && (entry.kind === kind \|\| entry.kind ==` | set-form.test.ts:71 |
| components/apps/aoe4-build-order/set-form.test.ts:70 claim My builds first | [mine first] set-form.tsx:45 `(['mine', 'shared'] as const)` -> `(['shared', 'mine'] as const)` | set-form.test.ts:71 |
| components/apps/aoe4-build-order/set-form.test.ts:70 claim one option per id | [dedupe] set-form.tsx:47 `if (!options.has(entry.id)) options.set(entry.id, { id: entr` -> `options.set(entry.id, { id: entry.id, label: entryLabel(entr` | set-form.test.ts:71 |
| components/apps/aoe4-build-order/set-form.test.ts:70 claim labelled as the select labels | [label] set-form.tsx:47 `entryLabel(entry, false)` -> `entry.name` | set-form.test.ts:71 |
| components/apps/aoe4-build-order/set-form.test.ts:77 claim by its name when known | [current name] set-form.tsx:48 `member.name ?? UNAVAILABLE_BUILD` -> `UNAVAILABLE_BUILD` | set-form.test.ts:83 |
| components/apps/aoe4-build-order/set-form.test.ts:77 claim unavailable build otherwise | [current unavail] set-form.tsx:48 `member.name ?? UNAVAILABLE_BUILD` -> `member.name ?? member.id` | set-form.test.ts:83 |
| components/apps/aoe4-build-order/set-form.test.ts:77 claim none already listed | [current dup] set-form.tsx:48 `for (const member of current) if (!options.has(member.id)) o` -> `for (const member of current) options.set` | set-form.test.ts:83 |
| components/apps/aoe4-build-order/set-form.test.ts:116 claim Save then Cancel last | [order swap] set-form.tsx:131 `data-testid="set-save"` -> `data-testid="XX"`; set-form.tsx:134 `data-testid="set-cancel"` -> `data-testid="set-save"`; set-form.tsx:149 `data-testid="XX"` -> `data-testid="set-cancel"` | set-form.test.ts:121 |
| components/apps/aoe4-build-order/set-form.test.ts:18 claim slot 3 follows empty slot 2 without empty id | [nopick filter] set-form.tsx:28 `picks.filter((id) => id !== NO_PICK)` -> `[...picks]` | set-form.test.ts:19 |
| components/apps/aoe4-build-order/set-open.test.ts:236 claim preferred member active when it loaded | [pref ignored] set-open.ts:50 `(preferred ?? first).position` -> `first.position` | set-open.test.ts:237 |

Unit and spec rows for claims a test name states are listed at the end of the unit part above (rows with `row` or `claim` in the item cell).

## Codegen, build, lint

- Codegen: none set. Build: `npx next build` exits 0. Lint: `npx tsc --noEmit` exits 0 and `npm run lint:dup` finds 0 clones (this repo has no eslint config). Unit: `npm test` 3498 passed, 9 skipped. All at the final tip. `git status` is clean and `git diff --stat origin/main` lists only the files named above.

## Invariant check

- The run bar stays capped at `max-height: 40dvh`: the 1200 px spec holds the capped bar with the form open and the save row on one line with both set buttons on one line.
- `SaveBuild` without the new prop renders unchanged (`setsUnavailable` defaults to false); the existing save, split-scroll and min-width specs were not edited.
- SGS-225's set open and member switch are unchanged apart from the preferred-member parameter and the returned record; the full unit suite passes.
- Created or edited sets never write My builds; `rememberSet` writes My sets only and reports whether it persisted.
- A save in flight is aborted when the user chooses another entry or leaves the page, and its late reply is dropped (`sendSetWrite` checks the controller).

## Unverified assumptions added to the ticket

- A 400 from `POST /api/aoe4/build-sets` (invalid body), a 401 from the set `PUT` and a 500 from the set `GET` reach the page as the `{ok: false, status, message}` and `failed` results the real routes' replies would produce. Fake: `page.route` stubs in the 429/400 create spec, the stubbed-401 write spec and the 'created but failing to open' spec.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: e9c6a09c9782c75111e37377618d32343d0e00ee
