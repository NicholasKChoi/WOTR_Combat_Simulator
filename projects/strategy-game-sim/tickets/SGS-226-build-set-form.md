# SGS-226: Add the New set and Edit set form

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M14
- **Priority**: high
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (Scope paths under `pages/apps/aoe4-build-order.*`, `components/apps/aoe4-build-order/**` and `acceptance/**` match or sit beside their `Paths:`; none is changed: no game number, no resource spend, no simulation output)
- **Unverified assumptions**: SGS-221's routes answer as that ticket specifies (POST 201 with `{id, path, editSecret, revision: 1, updatedAt}`; PUT 200 with `{id, path, revision, updatedAt}`; 401 for a bad bearer, 403 for a well-formed secret that does not match, 412 for a stale `If-Match`, 429 and 503), and SGS-224's `createBuildSet`/`updateBuildSet` return `{ok: false, status, message}` with `status` the HTTP status or `'network'`, while unit tests only fake both, so the first real exchange is this ticket's acceptance spec; a native `<select>` option with `disabled` cannot be chosen by the user or by Playwright's `selectOption`; an Escape pressed while a native select's dropdown is open closes the dropdown and does not reach the form's key handler (so the form stays open); `localStorage.setItem` throws when storage is blocked, which `blockStorageWrites` reproduces in the acceptance spec; a `storage` write in the same tab never fires a `storage` event
- **LOC estimate**: 250 (`set-form.tsx` ~150 with its pure rules, `pages/apps/aoe4-build-order.tsx` ~70, `build-input.tsx` ~20, the open function's preferred-active-member parameter ~10; business logic only, tests, docs and acceptance specs excluded)
- **Depends on**: SGS-225
- **On merge**: none
- **Source**: M14 criteria M14.1 and M14.4; `design/M14.md` Behavior rules "New set form", "Edit set", "set form keyboard" and owner answer O3 (2026-12-01, Edit set offers each current member in its slot); `plans/M14-20261201.md` outline D2 and Q14

Branch: `sgs-226-build-set-form`.

## Context

A build set can be opened by link and from the select (SGS-225), and the browser client and My sets list exist (SGS-224), but no page code creates or changes a set. This ticket adds the form that creates a set from 1 to 3 saved builds and, for a set this browser created, renames it and changes its members, the only way a set record is written from the page.

## Scope

Names are the contract in `design/M14.md` and the end states of the Depends-on tickets: from SGS-224 `createBuildSet`, `updateBuildSet`, `loadBuildSet`, `readMySets`, `upsertMySet`, `MySetEntry`; from SGS-221 `BuildSetRequest`, `BuildSet`, `BUILD_SET_MAX_MEMBERS`; from SGS-225 `setEntry`, `entryKey.set`, the open flow (its open function, the page's open-set state, `confirmDiscard`, the `saved-build-error` message shapes) and `SetMemberPicker`. None is integrated: read each end state from its ticket and import the names, never redeclare them.

`components/apps/aoe4-build-order/set-form.tsx` (new)
- `SetForm`: a `role="group"` container (not a nested `<form>`; the run bar is a form) with test id `set-form`, a name input `set-name`, three selects `set-member-1`, `set-member-2`, `set-member-3`, a Save button `set-save`, a Cancel button, and an error line `set-form-error`. Slot 1 is required; slots 2 and 3 offer "None". It follows `name-form.tsx` (`NameForm`): the same trimmed 1 to `SAVED_NAME_MAX_CHARS` rule through `validBuildName` (import it), the name field focused with its text selected when the form opens, Enter in `set-name` submits only when Save is enabled, `preventDefault` so the run bar form does not submit. Escape (from the name or any control inside the group) closes the form and the page returns focus to the button that opened it. DOM order, hence Tab order: name, member 1 to 3, Save, Cancel.
- Pure rules, exported so the unit layer reaches them (names are the implementer's):
  - the request from the form's name and picks: the trimmed name and the non-None picks in slot order, so a None in slot 2 with slot 3 picked gives two members and no empty id;
  - whether Save is enabled: the trimmed name is valid, slot 1 is picked, no id is picked twice, and no save is in flight;
  - which options a slot disables: an id picked in another slot is disabled there, and the slot's own pick is not;
  - the member options from the page's library entries and the set's current members: named builds only (kind `mine` and `shared` with an id; never templates, `?b=` link entries or set entries), My builds first, one option per id, labelled as the select labels them (`entryLabel`), plus each current member of the set that is not in that list, labelled by its name when the page knows one and `Unavailable build` otherwise (owner answer O3), so Edit set never drops a member the user did not change.
- Edit mode prefills the name and one slot per current member in position order (a member that did not load keeps its slot, its id selected); New mode starts empty. With no named build to offer, New set's form says so (wording is the implementer's) and Save stays disabled.

`components/apps/aoe4-build-order/build-input.tsx`
- Buttons `new-set` and `edit-set` in the run bar after the save panel and before `auto-run-status` (outside the save row, which never wraps), and the form below them, in the way the save panel's name forms sit below the row. `new-set` is always shown; `edit-set` only while the open set is mine (below). Both are disabled while a load or a set save is in flight. Opening one set form closes the other; the Save as copy and Rename forms are separate and are not closed by it.

`pages/apps/aoe4-build-order.tsx` (and the open function SGS-225 adds, for the one parameter below)
- Set secrets: the page keeps the edit secret of each set in My sets the way it keeps `secrets` for builds (read with `readMySets` on mount, merged on the cross-tab re-read, and set on create). The open set is mine when its id has a known secret and no write for it was refused with 401 or 403 in this page's life (Q7 and the rule below). The If-Match revision is the open set's last loaded or saved revision, not the stored list's.
- New set, success: `createBuildSet` with the request; on 201 `upsertMySet` (guarded by `myBuildsAvailable` as My builds is), add the set's entry (`setEntry`, label its plain name), and open it through SGS-225's open flow for the new id, so the URL becomes `?s=<id>` and the form closes. When the active member is edited, `confirmDiscard` runs before the request is sent (cancel keeps the form open and sends nothing). When the browser cannot store the secret the set is still created and opened and stays editable for the page's life, with a notice (`my-sets-unavailable`) that this browser could not store the edit key; the page holds the secret in memory. When the set was created but opening it fails, the page shows the open flow's set failure message and the set stays in My sets.
- Edit set, success: `updateBuildSet(id, request, secret, revision)`; on 200 `upsertMySet` with the new name, revision and `updatedAt` (same secret), the set's entry and picker-side labels take the new name, and the open set's revision is the response's. When the members are unchanged (same ids in the same order) nothing is reopened and the active member's edits and run stay. When the members changed the open flow re-runs for the same set with the new members (Q14): the active member stays active when it is still a member, else the first loaded member is, so the open function takes an optional preferred active member id, used only when that member loaded; the URL stays `?s=<id>`. A changed-members edit with the active member edited asks `confirmDiscard` before the request is sent, as above.
- Edit set, failures: 412 shows `This set changed elsewhere` (SGS-224's message), closes the form and reloads the set the way choosing the set entry from the select would (the same open flow, with its discard confirm), then `upsertMySet` stores the loaded name and revision; 401 and 403 show their message, close the form, and from then on in this page's life the set counts as shared: no `edit-set`, its label reads `<name> (shared)`, My sets storage is not edited. Every other failure (400, 413, 429, 503, 404, network) shows SGS-224's message in `set-form-error`, keeps the form open with the name and picks as typed, and adds nothing to My sets. The 412, 401 and 403 messages show in `set-form-error` outside the form once it is closed (the element exists while either is showing) and go away on the next set form open, member switch, set choice or set close.
- A set save in flight disables Save, the buttons that open the form, and counts as busy for the select and picker; an unmount or a later choice aborts it and drops its answer, as the page does for `chooseEntry`. The form closes when the active entry or the open set changes.

Acceptance (`acceptance/aoe4-build-sets.spec.ts`, created by SGS-225; this ticket appends describes)
- Fixtures: builds saved through the API (`saveBody`), a set made with `createSetFixture` where a set must already exist; writes use `gatedTest` with its `client` header so browser saves have their own rate budget. Sets created by the page are seeded or read through `GET` of the build-sets route.
- Cases: see the criteria. The spec holds every browser case; the pure rules are unit tests.

Docs made untrue (named by statement; the implementer writes the replacement against the code):
- `docs/aoe4-build-order-ui.md`: the Page paragraph's list of what the run bar holds ("the save buttons ... and the run status, which comes last": the set buttons and the set form join it) and its Tab-order sentence (the set buttons sit after the save row and before the run status). Add the set form rules to SGS-225's Build sets section: New set and Edit set, the fields and their test ids, Save's enabled rule, member options (named builds only, current members always offered), the keyboard rules, what Save does on create and on edit (open, reopen on a member change, no reopen on rename), and the 412, 401/403 and other failure outcomes.
- `ARCHITECTURE.md` module row "AoE4 name form": "no other module defines a name form" is untrue once `set-form.tsx` has its own name field. Reword the row, and add a row for `set-form.tsx` (the New set / Edit set form, its pure rules, and that the page owns the writes); do not duplicate the 1 to 100 rule, which `validBuildName` keeps.
- Searched the root README, the lib module README, `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md` and `page-help.tsx` for the save row, `name-form`, `NameForm`, the run bar's contents and set creation: none states what the form changes, and the Build sets help text belongs to the compare ticket, so no edit.

Existing tests (searched `*.test.ts` and `acceptance/` for `BuildInput`, `run-bar`, `save-panel`, `save-row`, `NameForm`, `auto-run-status`, the Tab-order assertions and the run bar's measured heights): no unit test renders `BuildInput`; the layout specs that measure the run bar (`aoe4-split-scroll.spec.ts`, `aoe4-min-width.spec.ts`, `aoe4-my-builds.spec.ts` run-bar rect read) and the Tab-order specs for the name forms keep their assertions, and the two new buttons must not break them. Any other test keeps its expectation.

**Out of scope:** the compare table, `ComparePanel`, the pin control and pin storage; deleting a set; a copy of a shared set (a Save copy of a set); choosing a member's duration or label; `useSetRuns`, `Results` and the chart internals; the set routes, client and My sets storage (SGS-221, SGS-224); the Build sets help text in `page-help.tsx`; a removal function for My sets (a refused set stays in storage and is only treated as shared in this page's life).

## Diagrams

The form's save path on the page is a state machine over the page's async writes.

```mermaid
stateDiagram-v2
    [*] --> Closed
    Closed --> Open: new-set or edit-set (name focused)
    Open --> Closed: Escape or Cancel (focus returns to the opener)
    Open --> Open: invalid input (Save disabled)
    Open --> Saving: Save (discard confirm first when the active member is edited and the set will open or reopen)
    Saving --> Open: 400, 413, 429, 503, 404 or network (message in set-form-error, input kept)
    Saving --> Closed: 401 or 403 (set treated as shared, message)
    Saving --> Closed: 412 (message, set reloaded through the open flow)
    Saving --> Closed: new set created (My sets entry, set opened, ?s=)
    Saving --> Closed: edit saved (My sets entry updated; reopen only when members changed)
    Saving --> Closed: aborted by a later choice or unmount (answer dropped)
```

## Acceptance criteria

- [ ] The request rule gives the trimmed name and the non-None picks in slot order: a name with padding is trimmed, and a None in slot 2 with slot 3 picked gives two members with no empty id (unit test). A test fails if the name is not trimmed or an empty pick reaches `members`.
- [ ] The Save-enabled rule is false for an empty or whitespace-only name, a trimmed name of 101 characters, no pick in slot 1, the same id in two slots, and while a save is in flight, and true for a 100-character name with one member (unit test, one row per case). A test fails if a rule is missing, or if the length rule counts the untrimmed name.
- [ ] The disabled-option rule disables an id for every other slot and never for the slot that holds it (unit test). A test fails if a slot disables its own pick.
- [ ] The member options hold named builds only: `mine` and `shared` entries with an id, My builds first and one option per id, never a template, a `?b=` link entry or a set entry; a current member that is not in the entries is offered with its name when one is known and `Unavailable build` otherwise (unit test with entries of every kind, and a current member in the list, a current member missing from it, and one that failed to load). A test fails if a template is offered or a current member missing from the list is dropped.
- [ ] `SetForm` static render: the group, `set-name`, `set-member-1` to `set-member-3`, `set-save` and `set-form-error` are present; Save is disabled for a new form and enabled for an Edit prefill; Edit prefills the name and each current member's id selected in its slot, including one only the current-member rule offers; the DOM order is name, member 1 to 3, Save, Cancel (unit test). A test fails if an Edit prefill leaves a slot on None or the order differs.
- [ ] In the browser, New set with builds saved in My builds: Save stays disabled while the name is empty or slot 1 is None; picking a build in one slot disables it in the others; Save creates the set, closes the form, shows it under Build sets by its plain name, opens it with the picker on every picked member, leaves the URL at `?s=<id>`, and stores the set with its edit secret under the My sets key. Opening that link in a fresh context shows the same name and members. Fails at the base, which has no `new-set` (`aoe4-build-sets.spec.ts`).
- [ ] With the active member edited, New set asks `Discard your edits to "<label>"?` before any request: cancelling sends no POST and keeps the form open with its input; accepting creates and opens the set (spec counting POSTs to the build-sets route).
- [ ] A held create request shows Save disabled and a second activation sends no second POST; a create refused with an error status (a stubbed 429 and a 400) keeps the form open with the name and picks as typed, shows a message in `set-form-error`, adds nothing under Build sets or to the My sets storage, and leaves Save enabled to retry (spec).
- [ ] With storage writes blocked, creating a set still succeeds and opens it, `my-sets-unavailable` reads that the edit key could not be stored, and `edit-set` is shown and works for the rest of the page's life (spec).
- [ ] `edit-set` is shown only for an open set that is mine: not for a set opened by link in a fresh context, not while no set is open, and not for a set whose write was refused with 401 or 403; `new-set` is shown in all those states (spec).
- [ ] Edit set rename: opening it prefills the name and each member in its slot; changing only the name sends one PUT with a bearer header of the stored secret and an `If-Match` of the open set's revision, closes the form, renames the entry in the select and the stored My sets entry (revision from the response), reopens nothing (no member request and no simulate request is made, and an edited active member keeps its text), and a second rename uses the revision the first returned (spec; fails at the base). The set opened from the link in a fresh context shows the new name.
- [ ] Edit set change members: replacing a member, removing one and adding one each save, reopen the set with the new members in the picker (a spec case per change), keep the active member active when it is still a member and make the first loaded member active when it was removed, and keep the URL at `?s=<id>`; with the active member edited, `confirmDiscard` runs before the PUT and cancelling sends none. A fresh context opens the set with the new members.
- [ ] Edit set offers each current member in its slot even when it is not in My builds or Opened links: a set whose member failed to load (a well-formed id with no record) opens, Edit set shows that member selected in its slot as `Unavailable build`, and saving a rename keeps it in `members` (the GET of the set afterwards still lists it). A test fails if the unavailable member is dropped on save.
- [ ] 412: after another client changes the set through the API, an Edit set save shows `This set changed elsewhere`, closes the form, and the page shows the changed name and members (reloaded through the open flow) with no edit lost to a silent overwrite; the next Edit set save succeeds (spec; the stored revision is the loaded one).
- [ ] 403: a set seeded in My sets storage with a well-formed secret that does not match answers 403 on Edit set Save; the form closes, a message shows, `edit-set` is gone and the set's label reads `<name> (shared)`, and the stored My sets value is unchanged (spec).
- [ ] Keyboard (spec): Enter in `set-name` submits when Save is enabled and does nothing when it is disabled, and never submits the run bar (no simulate request, no page load); Escape in the name or a member select closes the form and focuses the button that opened it (`new-set` or `edit-set`); Tab from the name reaches member 1, 2, 3, Save and Cancel in that order. A spec fails if Escape leaves the form open or returns focus elsewhere.
- [ ] The run bar with the two buttons stays within its viewport share at 1200 px wide and the save row does not wrap (spec, using the run-bar height rule the page already enforces and the save row assertions already in the specs).
- [ ] (respec 1) A set save in flight is aborted and its answer dropped by a later entry choice or an unmount, and the form closes when the active entry or the open set changes: with a held create or edit request, choosing another entry leaves the form closed and the late answer changes no My sets storage, entry or open state (spec). A spec fails if the late answer still writes or reopens.
- [ ] (respec 1) Opening one set form closes the other (`new-set` while Edit set is open leaves only the New set form, and the reverse), while an open Save as copy or Rename form stays open when a set form opens (spec). A spec fails if a set form closes a name form or both set forms show at once.
- [ ] (respec 1) New set with no named build to offer (only templates or a `?b=` link entry in the library) says there is no build to offer, and `set-save` stays disabled even with a name typed (spec; the wording is not pinned).
- [ ] (respec 1) A set created but failing to open (the follow-up GET or a member load stubbed to fail) shows the open flow's set failure message, and the set stays in My sets storage and under Build sets (spec). A spec fails if the set is dropped from My sets or no message shows.
- [ ] (respec 1) After a 412 reload, the stored My sets entry holds the loaded name and revision (read from storage). The 412, 401 and 403 message shows in `set-form-error` outside the closed form, and goes away on each of the next set form open, a member switch, a set choice and a set close (a spec case per trigger). A spec fails if the message survives one of them or the stored entry keeps the stale revision.
- [ ] (respec 1) A 401 answer to Edit set Save is handled as a 403 is (form closed, message shown, `edit-set` gone, label `<name> (shared)`, stored My sets value unchanged), and `new-set` and `edit-set` are disabled while a load or a set save is in flight (spec with a held request). A spec fails if 401 leaves `edit-set` shown or a button stays enabled in flight.
- [ ] (respec 1) The open function with a preferred active member id (unit test): when that member loaded, it is the active member; when it failed to load or is not among the members, the first loaded member is active; with no preferred id the behavior is unchanged. A test fails if the preferred member is ignored, or is chosen while unavailable.
- [ ] Typecheck passes, `lint:dup` passes (no helper copied from `name-form.tsx`, `save-build.tsx` or `build-library.ts`), and every unit test above is in the `npm test` run.
- [ ] `docs/aoe4-build-order-ui.md` documents the set form (fields and test ids, Save enabled rule, member options and the current-member rule, keyboard, create and edit outcomes, the reopen rule, and the 412, 401/403 and other failures) and its Page paragraph names the set buttons in the run bar and the Tab order; no `ARCHITECTURE.md` row says `name-form.tsx` is the only name form, and a row names `set-form.tsx` (review reads the docs against the code).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-01

- Underspecified: six Scope behaviors (abort and close, set forms closing each other, no-build New set, create-then-open failure, 412/401/403 message lifecycle and 401 and in-flight disabling) and the open function's preferred-member parameter had no criterion.
- Changed: added one `(respec 1)` criterion per case; Scope is unchanged.
- Branch work: none exists yet.
