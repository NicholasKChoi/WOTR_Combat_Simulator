# SGS-274 review (4)

- Branch `sgs-274-opened-sets`, tip `d6ff98ed7d5df4ecb3a6df37d90adad427613ea0`, base `origin/main` (d758cfe). First review of this ticket (full branch, not delta mode).
- Scratch: `review-sgs-274-opened-sets` (removed after this report).
- Implementer report: `SGS-274-implementer-3.md`. No acceptance-test report exists for this ticket.

## Blocking findings

1. `docs/aoe4-build-order-ui.md:23` - contract (text) - The select-groups paragraph says the select lists the remembered opened sets "newest first". The code keeps that order only for the read on load. `withLoadedEntry` (`build-library.ts:155`) appends a set that is not yet listed to the end of the list. `withOpenedSets` (`build-library.ts:123-127`) keeps listed entries where they are and appends new ones. `groupEntries` (`build-library.ts:133-136`) keeps the relative order inside the shared part. Reachable scenario: with A and B remembered (A newer), opening `?s=C` lists A, B, C, so the newest set (C) is last. Choosing B from the select moves B to the front in storage (`upsertOpenedSet`) but leaves it second in the select. A set opened in another tab is also appended. The ticket fixes no in-select order beyond "after My sets", so the sentence is the defect, not the code. Direction: replace `then the sets this browser opened from a link or the select and remembers, newest first, read `<name> (shared)`; see Build sets)` with `then the sets this browser opened from a link or the select and remembers, read `<name> (shared)`, in the order the page read them on load (newest first), with a set first listed later in the visit added after them, and opening a listed set does not move it; see Build sets)`. Facts kept: the My sets entries come first and read by their name; the opened sets are the ones opened from a link or the select and remembered; they read `<name> (shared)`; newest first (now limited to the read on load); the pointer to Build sets.

## Acceptance criteria

1. Storage read tests: pass. `opened-sets-storage.test.ts:37-70` pins the `{ version: 1, sets }` shape and key, the order by parsed instant (the `18:00:00Z` vs `18:00:00.500Z` pair fails a text compare), one entry per duplicate id, invalid elements dropped (bad id, empty name, too-long name, bad datetime, null), and unreadable values read as empty with no write.
2. `upsertOpenedSet` tests: pass (`:73-130`). They cover move to front with the new name and `openedAt`, the 50 cap dropping the oldest, a verbatim backup taken once, an existing backup kept, `persisted: false` on a failed backup or list write, and a storage that throws.
3. `removeOpenedSet` tests: pass (`:132-186`). They cover only the named id removed with order kept, an absent id leaving every entry, no write when nothing is stored, and the same backup and `persisted` cases. `writesOf` equals `[backup, list]` (`:160`), so it fails if remove skips the backup step.
4. Existing `my-sets-storage` and `my-builds-storage` tests: pass. The diff does not touch them. `npm test` passed in the scratch.
5. Library tests: pass (`build-library.test.ts:435-532`). They cover the `(shared)` label, a My sets id listed once as mine, My sets before opened sets in both merge orders (`it.each` over two rows), a re-read that drops a stale entry but keeps the open set, and the remember rule (true, false, refused, not a set).
6. Playwright, link then reload, choose, stored once: pass by reading `acceptance/aoe4-opened-sets.spec.ts:37-50` and the implementer's single-file run (10 passed).
7. Playwright, an owned set is not remembered and a set in both lists is listed once: pass (`:52-67`).
8. Playwright, Forget: pass (`:69-97`). It checks the stored entry removed, the control hidden, and the select, member 2, address and focus unchanged. It then checks the set dropped after a template choice and absent after a reload, and Forget not shown for a template or an owned set.
9. Playwright, 404: pass (`:99-120`). The choice keeps the edited text and removes the id from storage and the select. The link shows the default-build message and removes the id from storage.
10. Playwright, another tab: pass (`:122-151`).
11. Playwright, storage unavailable: pass (`:153-169`).
12. Docs: fail. Every listed element is present: Forget in the button list and Tab order; key, backup, cap 50, newest first and after My sets; Forget behaviour; 404 removal; My sets wins; the cross-tab re-read; unavailable storage; no "forgotten on reload" sentence. But the select-groups sentence says more than the code does (finding 1).
13. `npx tsc --noEmit` and `npm test`: pass. I ran both in the scratch: tsc clean, 142 files passed, 1 skipped, 4711 tests passed, 2 skipped. The only pre-existing test edit is the `SetControls` literal in `build-input.test.ts:57`, which gains the two new fields as the ticket requires. No assertion changed.
14. No INVARIANTS.md regressions: pass (see below).

## Invariants touched

- A1, A2, A3 (paths match): hold. No engine, data or simulation file changed. `new Date()` at `pages/apps/aoe4-build-order.tsx:449` is stored metadata, never a simulation input.
- S1: holds. All new imports stay inside `components/apps/aoe4-build-order/` and `lib/aoe4-build-order/`.
- spec-checklist: the Contracts, Scope, Naming and A1-A3 items hold. Nothing out of scope is implemented (no Browse sets dialog, no API or OpenAPI change, no `golang/`). No invented constant: the cap of 50 is the ticket's.

## Mutation record

- `mutation-items.sh check <task checkout> origin/main SGS-274-implementer-3.md` printed nothing and exited 0. Every item has a row with a real failing line, and the hash is current. No `--skip-hash` or `--skip-item`, since no acceptance-test report exists.
- I read the claim rows against the test names. Each multi-claim name has a claim row whose failing line asserts that claim. For example, `opened-sets-storage.test.ts:37` "by parsed instant, not by text" fails at `:40` under a text compare, and spec `:69` "keeps the set open" fails at `:78` when Forget unlists the set. I took single-claim names (such as `:68` "returns [] for a throwing storage") as covered by their item rows, which fail on the claim's own assertion. No break was run against code that changed after it was recorded: the branch has one commit, and the hash matches.
- The two `groupEntries` merge-order rows (`build-library.test.ts:500`) can each fail. Row 1 fails with no ordering, and row 2 fails under the rejected "opened first" alternative.

## Lint

- `npx tsc --noEmit`: clean. `npm run lint:dup` (jscpd): 0 clones in 267 files.
- `npx next build` (REPO.md "Every diff"): passed in the scratch.

## Bot reconciliation

- REPO.md has `reviewBot.cli: ""` and no `rulesFile`, so no bot ran and there is nothing to reconcile.

## UI inspection

- I served the task checkout with `BUILDS_LOCAL_DIR=<task checkout>/test-results/builds-local npx next dev -p 3877`. That store holds the implementer's fixture sets, and I only read it (GETs). I loaded `?s=3pFb3Ae7YuW-zoMeyUHaqg` ("Fixture set", owned by no one in this context) at 390, 1200, 1280 and 1800 px.
- States: Forget shown (after load), Forget hovered, and after a Forget click.
- Overflow (clipped content in `set-panel`): none at any width. Overlap between the set buttons: none. Text broken mid-word: none.
- Forget renders as `btn-outline-secondary`, 83x42 px, after New set (Edit set is absent for this unowned set). After the click the button is gone, `Fixture set (shared)` is still the selected option, the member picker is unchanged, and focus is on `build-order-select`, at every width.
- Document overflow appears only at 390 px, which is the documented below-1200 behaviour.
- I read the screenshots `forget-1280.png` and `after-1280.png`: the row reads `New set` `Forget`, then `New set` alone, with nothing clipped. The server was stopped afterwards (`serve.sh stop 3877`: port free).
- The hover computed style read the same as the rest state, likely because Bootstrap's transition had not finished. It is not a visible defect, and the ticket does not distinguish a hover state.

## Non-blocking notes

- `pages/apps/aoe4-build-order.tsx:187`: `idSet` repeats the local `ids` helper in `setOpenDeps` (`:151`) in the same file. Hoisting `ids` and using it in both places would avoid the second copy.
- `pages/apps/aoe4-build-order.tsx:321-325`, cross-tab edge (traced, not run). Tab A forgets the open set X, so `forgottenKey` is X. Tab B then opens X again, which stores it, and tab A's re-read lists it and shows Forget again. When tab A then chooses another entry, the `forgottenKey` effect still drops X from the select even though storage holds it, until a reload. The ticket's Forget rule ("until another entry is chosen") and its re-read rule pull against each other here. Clearing `forgottenKey` in the opened-sets re-read when the re-read list holds the key would settle it.
- `pages/apps/aoe4-build-order.tsx:460-466` and `:453-458`: `forgetOpenSet` and `dropMissingSet` ignore `persisted`. If the backup or list write fails, the button hides and the remembered ids drop the set, but storage still holds it, so the set comes back on reload. No ticket rule covers a failed Forget write.
- `pages/apps/aoe4-build-order.tsx:556-561`: `rememberSet` removes the opened id even when the My sets write failed (`persisted` false). In practice an opened (shared) set never reaches `rememberSet`, since every caller needs the set's edit key.
- `build-library.ts:133-136`: `groupEntries` places a set whose edit key was refused (in My sets, but reading `(shared)`) after the opened sets. The comment's "My sets come before" can be read either way for that in-page state.
- `list-storage.ts:44`: the `'updatedAt' as keyof T & string` default turns off the type check that `ListEntry.updatedAt` used to give. A future list without `updatedAt` that omits `timeField` would compile and sort by NaN.
- `acceptance/aoe4-opened-sets.spec.ts:64` writes its init script inline instead of calling the file's own `seedStorage` (`:25`).
- `acceptance/aoe4-opened-sets.spec.ts:136`: both fixtures use `FIXTURE_SET_NAME`, so `toHaveText([SHARED_LABEL])` cannot tell the second set from the first. Asserting the option value `set:${second.setId}` would pin "a newly opened set". The `:133` count-0 check before it already rules out the first set staying listed.
- `docs/aoe4-build-order-ui.md:430`: "a set opened by a link or from the select that is not listed joins Build sets". A set chosen from the select is already in Build sets, so "joins" is odd for that case, though the sentence is not false.

## Coverage

- Files reviewed (all 10 in the diff): `list-storage.ts`, `opened-sets-storage.ts`, `opened-sets-storage.test.ts`, `build-library.ts`, `build-library.test.ts`, `build-input.tsx`, `build-input.test.ts`, `pages/apps/aoe4-build-order.tsx`, `acceptance/aoe4-opened-sets.spec.ts`, `docs/aoe4-build-order-ui.md`.
- Siblings compared:
  - `my-sets-storage.ts` (the storage module shape matches line for line).
  - `my-sets-storage.test.ts:1-30` (the table of unreadable values, the `setId`, `storedSets` and `readFrom` helpers, and the `storage-test-helpers` imports match).
  - The My sets `storage` effect at `pages/apps/aoe4-build-order.tsx:295-307` (the new opened-sets effect follows its key filter, availability check and keep-open-set shape).
  - The Edit set button at `build-input.tsx:173`.
- Exemplars: the two acceptance exemplars. The spec uses shared helpers from `acceptance/helpers.ts` (`createSetFixture`, `openBuildSetLink`, `memberPicker`, `switchToMember`, `waitForRun`) and reads no layout values, so the LESSONS.md layout entry does not apply.
- REPO.md review checklist:
  - "Every diff": `next build` ran and the page was loaded.
  - AoE4 build order: no copied lib helper or tolerance.
  - Doc against code: finding 1.
  - UI at 1200, 1280 and 1800 px: done.
  - No mix of Bootstrap utilities and module CSS on one element: the Forget button uses plain `btn` classes.
- No `REVIEW.md` at the repo root. LSP not used (not available).
- Not run, per the role: the acceptance spec and the acceptance suite. I judged them by reading and by the implementer's run record.

## Required fixes

- [ ] docs/aoe4-build-order-ui.md:23 - (text) Replace `then the sets this browser opened from a link or the select and remembers, newest first, read `<name> (shared)`; see Build sets)` with `then the sets this browser opened from a link or the select and remembers, read `<name> (shared)`, in the order the page read them on load (newest first), with a set first listed later in the visit added after them, and opening a listed set does not move it; see Build sets)`. Keep the surrounding words of the paragraph as they are (the line wrap may change).

## Verdict

verdict: REQUEST_CHANGES
tip: d6ff98ed7d5df4ecb3a6df37d90adad427613ea0
text-only: yes
