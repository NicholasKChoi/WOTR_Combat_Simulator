# SGS-242 implementer report 5

- Ticket: SGS-242 (Show the data patch on results and flag a save from another patch), M15, risk standard.
- Branch: `sgs-242-data-patch-line-and-notice`, base `origin/main` (SGS-241 already on it).
- Tip: `2037df53c9c82e297ff1800066629e2c7d85d16f` (one commit on top of SGS-241's `2f8e8cb`).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-242-data-patch-line-and-notice`
- The checkout did not exist before the call (created fresh), so no pre-call record or own-commit check applied.

## Choices the ticket left to me

- Builder name: `openedSaves(selected, set)` in `patch-notice.ts`. `selected` is the selected `LibraryEntry | undefined`; `set` is `OpenSetPatch | null`, `{ name, dataPatch?, members }`, where `members` are the members as `currentMember` returns them. The page builds it with `useMemo` from `selectedEntry`, `openSet`, `setMembers` and the open set entry's name.
- Notice wording: a paragraph `The results use game data patch <current>. Saved on another patch:` then one list item per included save, `<label>: patch <recorded>`, in input order.
- The patch line is a `<p class="text-muted small mb-2">` reading `Game data: patch <patch>`.

## Files touched

- `components/apps/aoe4-build-order/patch-notice.ts` (new): `PatchedSave`, `OpenSetPatch`, `olderPatchSaves`, `openedSaves`.
- `components/apps/aoe4-build-order/data-patch.tsx` (new): `DataPatchLine`, `OlderPatchNotice` (`alert alert-info` plus module class `patchNotice`, `role="status"`, no control).
- `components/apps/aoe4-build-order/workbench.module.css`: `.patchNotice { overflow-wrap: anywhere }`.
- `components/apps/aoe4-build-order/build-library.ts`: `LoadedVersion.dataPatch?`; `linkEntry`, `namedEntry` copy it; `savedMineEntry` takes a trailing optional patch; private `patchOf` leaves the field absent when the record has none.
- `pages/apps/aoe4-build-order.tsx`: `OpenSet.dataPatch`; `showSet` fills it from the record; `DataPatchLine` after `results-heading`; `OlderPatchNotice` after the `saved-build-error` block and above `WorkbenchColumns`; `recordCreated`, `recordUpdated` and the success branch of `saveEditedSet` stamp `catalog.dataPatch`.
- `components/apps/aoe4-build-order/patch-notice.test.ts`, `data-patch.test.ts` (new), `build-library.test.ts` (added tests only).
- `acceptance/aoe4-data-patch.spec.ts` (new), `acceptance/helpers.ts` (added `setStoredPatch`, `StoredKind`).
- `acceptance/aoe4-record-data-patch.spec.ts`: its local `setStoredPatch` and store path constants removed in favour of the helper above. No assertion changed.
- `docs/aoe4-build-order-ui.md`, `ARCHITECTURE.md`.

## Tests run

- `npm test`: 111 files passed, 1 skipped (the pre-existing live-blob file), 3590 tests passed, 2 skipped (the pre-existing live-blob skips).
- Unit invariants encoded: `olderPatchSaves` is plain inequality, keeps input order, never includes an absent patch, never de-duplicates; `openedSaves` lists the set first, then members in member order, skips an unavailable member, ignores the selected entry once a set is open, and reports a re-saved member's new patch through `currentMember`; `linkEntry`/`namedEntry`/`savedMineEntry` carry the patch and leave the field absent without one; `isEdited` ignores the patch; `withRenamedEntry` keeps it; the notice renders nothing without a differing save, names the current patch and each included label and patch in order, is `role="status"` with no tabindex or control, and escapes names.
- Acceptance spec added: `acceptance/aoe4-data-patch.spec.ts`. Single-file command (through `run.sh`, in the task checkout): `npx playwright test acceptance/aoe4-data-patch.spec.ts acceptance/aoe4-record-data-patch.spec.ts --reporter=line` gave 29 passed (25 in the new file plus 4 in the edited existing file). The first run of the new file was preceded in the same checkout by `link-node-modules.sh . && npm run acceptance:setup`; the final run relied on that earlier setup. Real page, `next dev`; records seeded by creating through the API and rewriting the stored file under `test-results/builds-local/development/` (`builds`, `named-builds`, `build-sets`), and My builds / My sets seeded through `localStorage`.
- I did not run the pre-existing specs `aoe4-split-scroll`, `aoe4-split-tab-order`, `aoe4-min-width`, `aoe4-build-sets` or the compare-table-fit spec; they are acceptance-test's. The new spec reuses the split-scroll fill measurement for its own layout check.
- No pre-existing unit or acceptance assertion was changed.

## Pre-existing tests edited

- `acceptance/aoe4-record-data-patch.spec.ts`: the file-local `setStoredPatch` and `STORE_DIR`/`storedPath` removed, `setStoredPatch` imported from `helpers.ts` (the new helper takes the same arguments plus a `builds` kind). Reason: the new spec needs the same helper and jscpd flags a copy. No assertion changed. The ticket's rule for existing tests names only whole-entry `toEqual` cases; no existing unit test needed an edit because none of their fixture records carries a `dataPatch`.
- `build-library.test.ts`: new tests added; no existing test or row changed.

## Doc claims

- `docs/aoe4-build-order-ui.md`, Page: "Below the bar, a failed load or choice shows its message (`saved-build-error`) and then, when it applies, the older-patch notice ..., each full width and above the columns, so neither scrolls with the Results column." True: both are direct children of the page section before `WorkbenchColumns` (`pages/apps/aoe4-build-order.tsx`); the spec's layout test checks same parent, above, same width, and order after the error.
- Same file: "Data patch line: directly under the 'Results' heading, whenever the Results column shows and with no run needed, the line `Game data: patch <patch>` (`data-patch`) ..." True: `DataPatchLine` is rendered right after `results-heading` unconditionally; spec checks it is `nextElementSibling` and visible with the first run held.
- Same file: "Key results panel: under the data patch line, a 'Key results' title row" (replaces "under the Results heading"). True: `ComparePanel` follows `DataPatchLine`.
- Same file, "Saving a build and opening it by link": the `?n=`/`?b=` sentence now ends "it can show the older-patch notice (below)", and an "Older-patch notice" paragraph plus a lifetime paragraph. Each sentence maps to code: `olderPatchSaves` (plain inequality, absent patch shows nothing), `data-testid="older-patch-notice"` with `role="status"` and no control in `data-patch.tsx`, `openedSaves` (set first, members in order), `currentMember`, `showEntry`/`chooseEntry` recompute, `recordCreated`/`recordUpdated`/`saveEditedSet` stamp `catalog.dataPatch`, `recordRenamed` keeps the patch, `showSet` takes the re-read record's patch (412 and a member-changing save). The spec covers each.
- Same file, "Build sets": one added sentence pointing to the paragraph above.
- `ARCHITECTURE.md`: new row "AoE4 data patch notice" naming `patch-notice.ts` (`olderPatchSaves`, `openedSaves`) and `data-patch.tsx` (`DataPatchLine`, `OlderPatchNotice`) and the page wiring. True: those exports exist.
- Code comments: `LoadedVersion.dataPatch`: "The game patch the record was saved on; absent when the record has none (a template, or one saved before patches were recorded)." True: `patchOf`, `templateEntries`. `OpenSet.dataPatch`: "The patch the set record was saved on; absent for a set saved before patches were recorded." True: `showSet`. `patch-notice.ts` doc comments on `olderPatchSaves` (the design's wording) and `openedSaves`.

## Pinned outputs

None.

## Mutation checks

Quoted item run: `at 2037df53c9c82e297ff1800066629e2c7d85d16f 03a333fa8398c24d` (re-run at the final tip, same hash; the first run at `07b396b` and two intermediate ones changed only spec lines, and every item whose line or text changed after them was re-broken).

All breaks ran in the scratch `mutate-sgs-242`, created with `checkout.sh scratch ... mutate-sgs-242 <branch> <branch>`. Provisioning there: `link-node-modules.sh .` (the repo's lockfile install, hardlinked) through `run.sh`; there is no codegen. `tree-record.sh` of the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, empty status listing (clean tree, all committed); the two match. Each break was reset with `git checkout -- <file>` followed by `git diff --exit-code` (the driver stopped on a failure; one driver crash on an empty replacement left a break applied, which I reset by hand and re-ran). Unit breaks ran the three unit files; spec breaks ran the spec with `-g` limited to the relevant tests. The spec in the scratch was kept equal to the task checkout's by applying each later spec edit to both.

Items, grouped by test file. "L" is the failing assertion line. A break that failed other tests too is listed only with the line of the item it checks.

### `components/apps/aoe4-build-order/patch-notice.test.ts`

| item (file:line) | break | failing line |
|---|---|---|
| :13 test `olderPatchSaves` table | see rows below | :31 |
| :14 row lower patch | `patch-notice.ts` `olderPatchSaves` filter `> current` (ordering alternative) | :31 |
| :15 row higher patch | filter `< current` (ordering alternative) | :31 |
| :16 row equal patch | filter `save.dataPatch !== undefined` only | :31 |
| :17 row absent patch | filter `save.dataPatch !== current` (absent treated as differing) | :31 |
| :18 row empty list | return `[{label:'x',dataPatch:'0'}]` when empty | :31 |
| :19 row mixed list; claim "input order" | `.sort` by label | :31 |
| :19 claim "not de-duplicated" | `.filter` first of each label | :31 |
| :19 claim absent not differing | filter `!== current` | :31 |
| :31 assertion | any row break above | :31 |
| :34 test returns the saves themselves with their patch | `.map(save => ({ label: save.label }))` | :36 |
| :36 assertion | same | :36 |
| :47 test selected entry with its loaded patch | `openedSaves` no-set branch `dataPatch: undefined` | :49 |
| :49 assertion | same | :49 |
| :52 test no-patch rows | see rows below | :57 |
| :53 row template | `templateEntries` loaded gets `dataPatch:'17.0.1'` | :57 |
| :54 row no loaded version | `(selected.loaded ?? {dataPatch:'17.0.1'}).dataPatch` | :57 |
| :55 row no recorded patch | `patchOf` returns `{dataPatch:'17.0.1'}` when the record has none | :57 |
| :57 assertion | any of the three | :57 |
| :60 test lists nothing when nothing selected | `selected === undefined ? [{label:''}]` | :61 |
| :61 assertion | same | :61 |
| :70 test, claim set first | return `[...members, set]` | :72 |
| :70 claim members in member order | `members.reverse()` | :72 |
| :70 claim skipping an unavailable member | unavailable member listed as `{label:'unavailable'}` | :72 |
| :72 assertion | any of the three | :72 |
| :79 test set with no patch when the record has none | set patch `?? 'x'` | :80 |
| :80 assertion | same | :80 |
| :83 test re-saved member reports its new patch | `set-open.ts` `currentMember` returns `member` always | :87 |
| :86 assertion (precondition: loaded-at-open patch is the old one) | `patchOf` returns `{}` | :86 |
| :87 assertion | `currentMember` returns `member` always | :87 |
| :90 test not dependent on selected entry | the selected entry listed before the set when a set is open | :93 |
| :93 assertion | same | :93 |

### `components/apps/aoe4-build-order/data-patch.test.ts`

| item | break | failing line |
|---|---|---|
| :14 test, claim text "Game data: patch" | text `Data patch ...` | :16 |
| :14 claim `data-testid="data-patch"` | testid `patch` | :16 |
| :16 assertion | either | :16 |
| :21 test renders nothing, row :22 empty list | `if (older.length === 0) return null` removed | :26 |
| :23 row current patch | `older = [...saves]` (no filter) | :26 |
| :24 row no patch | `older = [...saves]` | :26 |
| :26 assertion | any row | :26 |
| :36 test, claim names the current patch | text without `${current}` | :38 |
| :36 claim each recorded patch | item text `${save.label}` only | :41 |
| :36 claim input order | `[...older].reverse().map` | :42 |
| :38, :41, :42 assertions | as above, each its own | :38, :41, :42 |
| :45 test, claim current-patch save not named | filter `!== undefined` only | :47 |
| :45 claim no-patch save not named | filter `!== current` | :48 |
| :47 assertion | filter `!== undefined` only (current-patch save named) | :47 |
| :48 assertion | filter `!== current` (no-patch save named) | :48 |
| :51 test, claim testid | testid `notice` | :53 |
| :51 claim role status | `role="alert"` | :54 |
| :51 claim no alert role | `role="status" data-role="alert"` | :55 |
| :51 claim no tabindex | `tabIndex={0}` | :56 |
| :51 claim no control | an `<a>` inside the block | :57 |
| :53-:57 assertions | as above, each its own | :53, :54, :55, :56, :57 |
| :60 test escapes names | `dangerouslySetInnerHTML` | :61 |
| :61 assertion | same | :61 |

### `components/apps/aoe4-build-order/build-library.test.ts`

| item | break | failing line |
|---|---|---|
| :153 test claim carries the patch it is given; row :154 linkEntry | `linkEntry` loaded without `patchOf` | :158 |
| row :155 namedEntry | `namedEntry` loaded without `patchOf` | :158 |
| row :156 savedMineEntry | `savedMineEntry` ignoring its patch argument | :158 |
| :153 claim no field when it has none; row :154 | `linkEntry` writes `dataPatch: saved.dataPatch` | :159 |
| row :155 | `namedEntry` writes `dataPatch: build.dataPatch` | :159 |
| row :156 | `savedMineEntry` writes `dataPatch` | :159 |
| :158, :159 assertions | as above | :158, :159 |
| :162 test isEdited ignores the patch, claim false with a patch | `isEdited` also true when `loaded.dataPatch !== undefined` | :164 |
| :162 claim still true when the text changes | `isEdited` drops the text comparison | :165 |
| :164, :165 assertions | as above | :164, :165 |
| :265 test withRenamedEntry keeps the loaded patch | `withRenamedEntry` rebuilds `loaded` without the patch | :267 |
| :267 assertion | same | :267 |

### `acceptance/aoe4-data-patch.spec.ts`

Production breaks, run in the scratch with `npx playwright test acceptance/aoe4-data-patch.spec.ts -g <pattern>`.

| item | break | failing line |
|---|---|---|
| :119 test (patch line, four sources), claim directly after the heading | `DataPatchLine` moved after `ComparePanel` | :124 |
| :119 claim text from the snapshot | page passes literal `17.0.12182` | :122 |
| :121 assertion (the source opened) | `showEntry` no longer calls `setSelected`; for the set row `selected={selected}` | :121 |
| :122 assertion | page passes a literal patch | :122 |
| :124 assertion | `DataPatchLine` after `ComparePanel` | :124 |
| :128 test shows before any result | `DataPatchLine` only when `result !== null` | :132 |
| :132 assertion | same | :132 |
| :155 test, claim names itself | item text without the label | :159 |
| :155 claim recorded patch | item text `${save.label}` only | :160 |
| :155 claim current patch | text without the current patch | :161 |
| :158 assertion visible | `.patchNotice { display: none }` | :158 |
| :159 assertion | label dropped | :159 |
| :160 assertion | recorded patch dropped | :160 |
| :161 assertion | current patch dropped | :161 |
| :168 test, claim no recorded patch shows none | filter `!== current` (absent differs) | :173 |
| :168 claim current patch shows none | filter `!== undefined` only | :173 |
| :171 assertion | `showEntry` no select; `selected={selected}` for the set | :171 |
| :172 assertion | `DataPatchLine` removed | :172 |
| :173 assertion | as the claim breaks above | :173 |
| :183 assertion (in `openOlderMine`) | `OlderPatchNotice` removed | :183 |
| :187 test, claim editing keeps the notice | page passes `edited ? undefined : selectedEntry` | :193 |
| :187 claim the entry reads (edited) | `isEdited` returns false | :192 |
| :187 claim a template removes it | `templateEntries` gets a patch | :198 |
| :187 claim choosing again brings it back | a second load of a named build drops its patch | :201 |
| :187 claim Rename keeps it with the new name (name) | `withRenamedEntry` drops the new name | :209 |
| :187 claim Rename keeps it (patch) | `withRenamedEntry` drops the loaded patch | :210 |
| :192 assertion | `isEdited` false | :192 |
| :193 assertion | `edited ? undefined : selectedEntry` | :193 |
| :197 assertion | `chooseEntry` template branch no longer shows the template | :197 |
| :198 assertion | template with a patch | :198 |
| :201 assertion | second load drops the patch | :201 |
| :209 assertion | rename drops the name | :209 |
| :210 assertion | rename drops the loaded patch | :210 |
| :211 assertion | item text without the recorded patch | :211 |
| :214 test, claim Save a new version removes it | `recordUpdated` keeps the old patch (`...entry.loaded?.dataPatch`) | :223 |
| :214 claim a reload shows none (server re-stamped) | `named-builds-routes.ts` PUT keeps the stored patch | :227 |
| :218 assertion | `edited ? undefined : selectedEntry` | :218 |
| :223 assertion | `recordUpdated` keeps the old patch | :223 |
| :226 assertion | initial `?n=` load of a named build returns `failed` | :226 |
| :227 assertion | PUT keeps the stored patch | :227 |
| :230 test, claim Save as copy selects a copy | `recordCreated` no longer selects the copy | :238 |
| :230 claim shows no notice | copy entry takes the source's patch (`selectedEntry?.loaded?.dataPatch`) | :239 |
| :234 assertion | `edited ? undefined : selectedEntry` | :234 |
| :238 assertion | `recordCreated` no select | :238 |
| :239 assertion | copy takes the source patch | :239 |
| :267 test, claim set first then older member | `openedSaves` returns `[...members, set]` | :272 |
| :267 claim only the older member | filter `!== undefined` only (current member named) | :273 |
| :267 claim unavailable member not named | unavailable member listed as `unavailable` | :274 |
| :267 claim switching the member leaves it unchanged | members filtered to `position >= active` | :278 |
| :271 assertion | `openedSaves` returns only the members | :271 |
| :272 assertion | `[...members, set]` | :272 |
| :273 assertion | filter `!== undefined` only | :273 |
| :274 assertion | unavailable listed | :274 |
| :277 assertion | `switchMember` returns at once | :277 |
| :278 assertion | members filtered to `position >= active` | :278 |
| :287 test, claim removes the set from the notice | success branch no longer stamps the set | :299 |
| :287 claim the set's old name gone | name update and stamp both removed | :298 |
| :287 claim keeps the member | member patches re-stamped on a set save | :297 |
| :287 claim no re-read | `if (changed)` removed so every save re-reads | :300 |
| :289 assertion | `openedSaves` returns only the members | :289 |
| :296 assertion | `setSetForm(null)` removed from the success branch | :296 |
| :297 assertion | members re-stamped; or members dropped | :297 |
| :298 assertion | set name update and stamp removed | :298 |
| :299 assertion | success branch no longer stamps the set | :299 |
| :300 assertion | every set save re-reads | :300 |
| :303 test, claim leaves the notice as it was | a 401/403 stamps the set with the current patch | :312 |
| :311 assertion | the 401/403 branch no longer sets the message | :311 |
| :312 assertion | the 401/403 stamp | :312 |
| :315 test, claim shows the notice the re-read gives | `showSet` stamps the current patch when the same set is re-read | :333 |
| :330 assertion | the 412 branch no longer sets the message | :330 |
| :331 assertion | the 412 branch no longer calls `chooseEntry` | :331 |
| :332 assertion | `startChoose` never ends `choosing` | :332 |
| :333 assertion | `showSet` stamps the current patch on a re-read | :333 |
| :336 test, claim removes that member | `recordUpdated` keeps the old patch | :344 |
| :336 claim leaves the set's own entry | a member save also stamps the set | :345 |
| :338 assertion | `openedSaves` returns only the set | :338 |
| :344 assertion | `recordUpdated` keeps the old patch | :344 |
| :345 assertion | member save stamps the set | :345 |
| :353 test, claim above the split at its width, same parent | notice wrapped in a `<div>` | :376 |
| :353 claim width equal | notice `max-width: 50%` | :376 |
| :353 claim no overflow with a 100-character name | `overflow-wrap: normal` | :376 |
| :353 claim follows the error in document order | notice placed before the error block | :382 |
| :353 claim split fills the viewport (poll after :382) | `.workbenchSplit` height minus 40px | :394 |
| :353 claim Tab never lands on it | `tabIndex={0}` on the notice | :400 |
| :358 assertion | label dropped | :358 |
| :376 assertion | `max-width`, wrapper div, `overflow-wrap: normal` | :376 |
| :380 assertion | a failed choice no longer sets the error | :380 |
| :381 assertion | notice hidden while an error shows | :381 |
| :382 assertion | notice before the error | :382 |
| :400 assertion | `tabIndex={0}` | :400 |

The other items (:119 test body split across claims, :155 test visible) are covered by the rows above. Layout breaks run at 1200, 1280 and 1800 px; each failed all three on the same line.

Every row's failing line is the item's own: where a break failed an earlier line in the same test (for example a missing notice failing :297 before :298), I re-ordered the assertions so the item's own line comes first (the OLDER_MEMBER check now precedes the two `not.toContainText` checks) and re-ran those breaks.

## Codegen, build, lint

- Codegen: `commands.codegen` is empty; nothing to run.
- Build: `link-node-modules.sh . && npx next build` passed (the page prerendered as SSG). Run once before the final spec-only edits.
- Lint (`npx tsc --noEmit && npm run lint:dup`): zero errors, 0 clones; run again at the final tip.

## Invariant check

- A1: no number is written into simulation code; the patch comes from `catalog.dataPatch` (the snapshot's `source.patch`).
- A2, A3: no simulation input or result changed; the page only shows a label and a notice. The auto-run inputs are untouched.
- No new listener or request; the notice is computed from existing state with `useMemo`.

## Unverified assumptions added to the ticket

None. The spec seeds records by rewriting files under the dev store the way `aoe4-record-data-patch.spec.ts` does (no fake of an external behavior).

## Defects fixed in code this ticket adds or changes

None found beyond the fixes made while writing: a first draft of the spec defaulted a patch parameter to the older patch when `undefined` was passed, so "no recorded patch" fixtures carried a patch; fixed by making the parameter required.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 2037df53c9c82e297ff1800066629e2c7d85d16f
