# SGS-274: Remember sets opened from a link, list them in Build sets, and add Forget

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M20
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator: A1, A2, A3 (their `Paths:` match the files this touches; the change is page and storage only, so none is affected)
- **Unverified assumptions**: none
- **LOC estimate**: 220 (`opened-sets-storage.ts` new about 40, `list-storage.ts` time field and `remove` about 35, `build-library.ts` merge and ordering about 35, `pages/apps/aoe4-build-order.tsx` remember, forget, 404 removal and storage event about 80, `build-input.tsx` Forget control about 15; business logic only)
- **Depends on**: none
- **On merge**: none
- **Source**: design/M20.md M20.2 (opened sets rows of Behavior rules) and M20.6; plan M20-20261222 outline B; owner answer 2026-12-22 on Forget while the set is open

## Context

A set opened from a `?s=` link is forgotten on reload today, because only My sets (sets this browser created) is stored. M20 remembers unowned sets this browser opened in a new localStorage list, shows them in the **Build sets** group after My sets, and adds a **Forget** control; a set that now 404s is dropped, and My sets always wins over an opened entry for the same id.

## Scope

Component: `aoe4-build-order`. Code read at `origin/main` d758cfe.

- **`components/apps/aoe4-build-order/list-storage.ts`** (`listStorage`): gains an optional name for the time field (default `updatedAt`, so the My sets and My builds lists behave exactly as today) so an entry can keep `openedAt`, and a `remove(storage, id)` that returns `{ entries, persisted }` with the same backup and `persisted` rules as `upsert` (an unreadable stored value is copied verbatim to the backup key before it is rewritten, unless the backup key already holds a copy; `persisted` is false when that copy cannot be written or the write throws; nothing throws).
- **`components/apps/aoe4-build-order/opened-sets-storage.ts`** (new, same shape as the My sets storage module): `OpenedSetEntry = { id; name; openedAt }` with a zod schema (id matches `BUILD_SET_ID_PATTERN`, name 1 to `SAVED_NAME_MAX_CHARS` characters, `openedAt` an ISO datetime), `readOpenedSets`, `upsertOpenedSet`, `removeOpenedSet`, the key `aoe4-build-order.opened-sets`, its backup `aoe4-build-order.opened-sets.backup`, list field `sets`, max 50, newest first. An entry has no secret.
- **`components/apps/aoe4-build-order/build-library.ts`**: a function that turns stored opened sets into Build sets entries (`setEntry(set, false)`, so they read `<name> (shared)`), leaving out any id that My sets holds; a merge for the select list that replaces the remembered shared set entries with a fresh read and keeps the open set (as `withMySets` keeps it with `keepKey`); and a rule that in the Build sets group My sets are listed before remembered and opened sets whatever order the merges ran in. `withMySets` keeps its current assertions in `build-library.test.ts`, so the ordering rule is a separate step (examples: a stable ordering where the select groups its entries, or a step the page applies after both merges). The decision "remember this opened set" is a pure exported function a unit test calls: an opened set is remembered when its entry is `shared` and its id is not in the stored My sets (a set whose edit key was refused stays in My sets storage, so it is not remembered).
- **`pages/apps/aoe4-build-order.tsx`**:
  - Mount effect (beside the one that reads My builds and My sets, same availability check): reads opened sets and adds them to the select list; the page also holds the remembered ids so the Forget control knows when to show.
  - A successful set open that passes the remember rule calls `upsertOpenedSet` with the set's current name and the current time, on every successful unowned open: the initial `?s=` load, choosing a set in the select, and a reload of a remembered set. The entry moves to the front. Nothing is written when the browser cannot store, and the set still opens.
  - `openBuildSet` returning `not-found` (the set record 404s; not `failed`, which is also returned when every member fails) for a set that is not in My sets removes that id from the stored list and from the select list, on the initial `?s=` load and on a choice. Messages stay as today (`SET_LOAD_ERRORS`, `SET_CHOOSE_ERRORS`).
  - `rememberSet` (the My sets write after a create, edit, 412 reload or append) also removes the same id from the opened list, so a set that becomes mine is listed once, as mine.
  - A `storage` event on the opened-sets key (or with a null key) re-reads the list like the My sets event does: the select list takes the re-read entries, the open set stays listed, and the remembered ids are refreshed.
  - Forget handler: removes the stored entry at once and hides the control; the open set stays open, selected and listed, and the address, member picker and runs do not change. It stays listed until another entry is chosen or the page reloads, then the select no longer lists it. Focus moves to the Build select, since the control that held it is removed.
- **`components/apps/aoe4-build-order/build-input.tsx`** (`SetControls`, the `set-panel` button row): `SetControls` gains a flag for whether Forget shows and its handler. A **Forget** button (`type="button"`, `data-testid="forget-set"`) follows Edit set and shows only while the open set is a remembered unowned set; it is disabled while `busy`, like Edit set. Every test that builds a `SetControls` literal gets the new fields (example: `build-input.test.ts`).
- **Docs** (`docs/aoe4-build-order-ui.md`): the statements that become untrue or incomplete are the set button list in the run bar paragraph near the top (names New set and Edit set only), the select-groups paragraph (Build sets lists My sets plus a set opened by a link, with no mention that it is remembered), the Build sets section sentence on a set opened by a link that joins Build sets as `<name> (shared)`, and the Build sets paragraph on what the page reads on load and on a storage change (My sets only). The implementer writes the replacement against the code it builds: the key and its backup, the 50 cap, newest first, order after My sets, which opens remember, Forget and what it leaves open, the 404 removal, My sets winning, the cross-tab re-read, and that nothing is remembered when storage is unavailable. The Tab order of the set buttons also gains Forget. The factory Test layers note that a reload does not keep editor text stays true; `page-help.tsx` and the READMEs name no set group, so they need no edit.
- **Existing tests** (search found none that depend on this): no unit or acceptance test asserts a Build sets list after opening more than one unowned set in one page, or the storage keys present after a `?s=` open. A test of the changed behavior gets the new expected value; any other test keeps its expected value. The implementer lists every test it edits.

**Out of scope:** the Browse sets dialog and the list route (other tickets); a set's name refreshing without an open; remembering named builds or `?n=` and `?b=` opens; forgetting a set from the select without opening it; any server, API or OpenAPI change.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Storage unit tests (`opened-sets-storage.test.ts`) pin: the stored shape is `{ version: 1, sets: [...] }` under `aoe4-build-order.opened-sets`; reads return entries newest first by parsed `openedAt` instant, not by text; a duplicate id keeps one entry; invalid elements (bad id, empty name, bad datetime) are dropped and valid ones kept; a stored value that is not valid JSON, has another version or lacks `sets` reads as empty and is not rewritten by the read.
- [ ] `upsertOpenedSet` unit tests: an existing id moves to the front with the new name and `openedAt`; with 50 stored, a 51st id keeps 50 and drops the oldest; an unreadable stored value is copied verbatim to the backup key before the list replaces it, an existing backup is kept, and `persisted` is false when the backup or the list cannot be written; storage that throws on every call returns without throwing.
- [ ] `removeOpenedSet` unit tests: removes only the named id and keeps the others in order; an id that is not stored leaves every stored entry in place; the same backup and `persisted: false` cases as `upsertOpenedSet`; storage that throws does not throw. A test fails if remove writes the list without the backup step for an unreadable value.
- [ ] The existing `my-sets-storage` and `my-builds-storage` tests pass with their assertions unchanged, so entries keyed by `updatedAt` read and write as before.
- [ ] Library unit tests: opened entries read `<name> (shared)` via `entryLabel`; an opened id that My sets also holds is listed once, as the mine entry; in the Build sets group every My sets entry comes before every remembered or opened entry whichever of the My sets merge and the opened merge ran last; re-reading the opened list drops a remembered entry the new list lacks but keeps the open set's entry; the remember rule is true for a shared set not in stored My sets, false for a set in stored My sets, and false for a set whose edit key was refused (still in stored My sets).
- [ ] Playwright (new spec `acceptance/aoe4-opened-sets.spec.ts`, set created with `createSetFixture` or `createSetAs` under a unique client so this context does not own it): opening `?s=<id>`, then loading the page without `?s=`, lists the set under Build sets as `<name> (shared)`; choosing it loads it with the member picker and sets the address to `?s=<id>`; the stored list holds that id once with the set's name.
- [ ] Playwright: a set the context owns (seeded in My sets with its edit key) and opened by link is not added to the opened list; a set listed in both the opened list and My sets (both seeded) shows once under Build sets, without `(shared)`.
- [ ] Playwright, Forget: with a remembered set open, `forget-set` is visible; pressing it removes the id from the stored list at once, hides `forget-set`, leaves the set open (the select still shows it as the selected option, the member picker and address unchanged); choosing a template then leaves the select without that set; reloading without `?s=` does not list it. With no remembered set open (a template, a set the context owns), `forget-set` is not shown. A test that fails if Forget closes the set or leaves the entry in storage.
- [ ] Playwright, 404: a remembered set whose record has been removed (a stored id no server record holds) is listed after reload; choosing it shows `That build set was not found. The current build is unchanged.`, keeps the current build, and the id is gone from the stored list and from the select. A `?s=` link to a set that 404s that was remembered shows `That build set was not found. Showing the default build.` and removes the id from the stored list.
- [ ] Playwright, another tab: with a remembered set not open in tab A, Forget in tab B (same context) removes it from tab A's select without a reload, and opening a new set in tab B adds it to tab A's select; tab A's open set, if forgotten elsewhere, stays listed.
- [ ] Playwright, storage unavailable: with `localStorage` throwing on access, a `?s=<id>` link still opens the set with its member picker and runs, with no uncaught page error, and `forget-set` is not shown.
- [ ] Review reads `docs/aoe4-build-order-ui.md` against the code: the set button list names Forget, the select-groups paragraph and the Build sets section say opened sets are remembered (key, cap 50, newest first, after My sets), state what Forget does and leaves open, the 404 removal, that My sets wins, the cross-tab re-read and the unavailable-storage case, and no sentence says a set opened by a link is forgotten on reload.
- [ ] `npx tsc --noEmit` and `npm test` pass; no existing test's assertion is edited except one the change makes untrue, listed in the report.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-12-22 (review)
Source: reports/SGS-274-review-4.md; passed tips: none; bounced tip: d6ff98ed7d5df4ecb3a6df37d90adad427613ea0

### Required fixes
- [x] docs/aoe4-build-order-ui.md:23 - (text) Replace `then the sets this browser opened from a link or the select and remembers, newest first, read `<name> (shared)`; see Build sets)` with `then the sets this browser opened from a link or the select and remembers, read `<name> (shared)`, in the order the page read them on load (newest first), with a set first listed later in the visit added after them, and opening a listed set does not move it; see Build sets)`. Keep the surrounding words of the paragraph as they are (the line wrap may change).
