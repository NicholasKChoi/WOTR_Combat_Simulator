# SGS-274 implementer report (3)

- Ticket: SGS-274, branch `sgs-274-opened-sets`, base `origin/main` (d758cfe).
- Tip: `d6ff98ed7d5df4ecb3a6df37d90adad427613ea0` (one commit on the base).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-274-opened-sets`

## Files touched

- `components/apps/aoe4-build-order/list-storage.ts`: `timeField` option (default `updatedAt`) in place of the hard-coded `updatedAt`; new `remove(storage, id)` sharing one `replaceList` write step (backup rule, `persisted`) with `upsert`. `ListEntry` now holds only `id`.
- `components/apps/aoe4-build-order/opened-sets-storage.ts` (new): `OpenedSetEntry`, zod schema, `readOpenedSets`, `upsertOpenedSet`, `removeOpenedSet`, the key, backup key, cap 50.
- `components/apps/aoe4-build-order/build-library.ts`: `openedSetEntries`, `shouldRememberOpenedSet`, `withOpenedSets`, `groupEntries` (the My-sets-first order in the select group).
- `components/apps/aoe4-build-order/build-input.tsx`: `SetControls.canForget` and `onForget`; the `forget-set` button; the select group uses `groupEntries`.
- `pages/apps/aoe4-build-order.tsx`: mount read, `storage` event re-read, remember on every successful unowned open (link, choice), 404 removal, `rememberSet` also removing the opened id, Forget handler (removes the stored entry, keeps the set open and listed, drops the entry once another entry is chosen, focuses the select).
- `docs/aoe4-build-order-ui.md`: set button list, Tab order, select-groups paragraph, Build sets text, load/storage-change paragraph, new `### Opened sets` section.
- Tests: `opened-sets-storage.test.ts` (new), `build-library.test.ts` (added describe), `build-input.test.ts` (added cases, `SetControls` literal gets the new fields), `acceptance/aoe4-opened-sets.spec.ts` (new).

## Tests

- `npx tsc --noEmit`: clean. `npm run lint:dup` (jscpd): clean.
- `npm test`: 142 files passed, 1 skipped (the live blob store file, pre-existing); 4711 passed, 2 skipped.
- Acceptance spec `acceptance/aoe4-opened-sets.spec.ts`, single-file command, run in the task checkout through `run.sh` with the setup first: `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-opened-sets.spec.ts --reporter=line`. Result: 10 passed. The whole acceptance suite was not run (acceptance-test's).
- Invariants the tests encode: stored shape and order by parsed instant; duplicate-id and invalid-element handling; the 50 cap; the backup-before-rewrite rule with `persisted`, for `upsert` and for `remove`; My sets win over an opened entry; My sets before opened in the group; the remember rule; Forget keeps the set open and drops it from the select only after another entry is chosen; 404 removal; cross-tab re-read; storage unavailable.
- Existing `my-sets-storage` and `my-builds-storage` tests pass unchanged.

## Pre-existing tests edited

- None changed an assertion. `build-input.test.ts` `BuildInput civ select` `props`: the `sets` literal gained `canForget: false, onForget: () => {}` (the ticket says every `SetControls` literal gets the new fields).

## Doc claims

All in `docs/aoe4-build-order-ui.md`:

- "the set buttons New set, Edit set and Forget (`new-set`, `edit-set`, `forget-set`; see Build sets)": `build-input.tsx` renders the three buttons in that order.
- "the set buttons (New set, Edit set, Forget, as shown) come after the save row and before the run status": same row, `set-panel` follows `SaveBuild` and precedes `auto-run-status`.
- Select groups: "Build sets (the sets in this browser's My sets list, read by their name, then the sets this browser opened from a link or the select and remembers, newest first, read `<name> (shared)`)": `groupEntries` puts non-shared set entries first; `openedSetEntries` builds `setEntry(set, false)`; the read is newest first by `openedAt` (`list-storage.ts` `newestFirst`). The select list itself keeps merge order for the opened ones; "newest first" is the stored order that the mount read and the `storage` re-read apply.
- Build sets: "a set opened by a link or from the select that is not listed joins Build sets as `<name> (shared)` and is remembered (see Opened sets)": `rememberOpenedSet` is called from the `?s=` load and `startOpenSet`.
- "reads My sets and the remembered opened sets on load, while the browser can store them ... a change to either list in another tab ... re-reads": mount effect and the two `storage` effects, all behind `myBuildsAvailable`.
- `### Opened sets`: key `aoe4-build-order.opened-sets` with `{ version: 1, sets }` and the backup key (`opened-sets-storage.ts`), at most 50 (`OPENED_SETS_MAX`), newest first, the backup copy (`list-storage.ts` `backUpUnreadable`), after every My sets entry (`groupEntries`), every successful open of a set not in My sets remembers it and moves it to the front (`rememberOpenedSet` at the `?s=` load and in `startOpenSet`, which runs for a select choice and a reload), a refused edit key not remembered (`shouldRememberOpenedSet`), listed once when in both lists (`openedSetEntries`, `withOpenedSets`), removed from the opened list when it becomes mine (`rememberSet` calls `removeOpenedSet`), nothing remembered when the browser cannot store (spec test 10), 404 removal from the list and the select with a set in My sets never removed (`dropMissingSet`), `forget-set` shown only while the open set is a remembered set not in My sets (`canForget`), disabled while busy (`build-input.tsx`), Forget behaviour (`forgetOpenSet`, the `forgottenKey` effect), focus moves to the Build select (`forgetOpenSet`), the cross-tab re-read (the opened-sets `storage` effect).
- The sentence "disabled while a load or a set save is in flight" is true of `busy` (it also covers an Add to set save in flight).

## Mutation checks

Listing line used: `at d6ff98ed7d5df4ecb3a6df37d90adad427613ea0 cc79794a47f9010d`.

The breaks ran in the `mutate-SGS-274` scratch (`checkout.sh scratch`, `<ref>` the task branch), one break at a time, each reset with `git checkout -- <file>` and `git diff --exit-code` before the next. The scratch was recreated three times as test files changed during the work (the committed tip was copied in and committed in the scratch each time); the break runs for the rows below were made against the test text as it stands at the final tip (the last edits were test renames and one data tweak in the acceptance file's last test, each re-run for the rows it touches). Provisioning in the scratch: `bash .../bin/link-node-modules.sh .` and `npm run acceptance:setup` through `run.sh`; every Playwright break ran as `<link-node-modules && acceptance:setup> && npx playwright test acceptance/aoe4-opened-sets.spec.ts --retries=0 --reporter=line`. `tree-record.py` on the task checkout before the first scratch: status empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after the last scratch was removed: status empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match.

Abbreviations: ST = `components/apps/aoe4-build-order/opened-sets-storage.test.ts`, LB = `.../build-library.test.ts`, BI = `.../build-input.test.ts`, SP = `acceptance/aoe4-opened-sets.spec.ts`; LS = `.../list-storage.ts`, BL = `.../build-library.ts`, BIX = `.../build-input.tsx`, PG = `pages/apps/aoe4-build-order.tsx`.

| item | break | rejected alternative | failing line |
|---|---|---|---|
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:37 | LS:26 sort removed | order by the time field's text | ST:40 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:40 | LS:26 compare the time fields as text | text order instead of parsed instant | ST:40 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:37 reads valid elements | LS read returns an empty list | | ST:40 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:37 newest first | LS:26 sort removed | | ST:40 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:37 by parsed instant, not by text | LS:26 text compare of the time field | text compare | ST:40 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:43 | LS:35 dedupe returns every entry | | ST:46 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:46 | LS:33 keep the last stored element for a duplicate id | | ST:46 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:47 | LS:33 keep the first stored element for a duplicate id | | ST:47 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:43 one entry for a duplicate id | LS:35 dedupe returns every entry | | ST:46 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:43 the later openedAt | LS:33 keep the first stored element | | ST:47 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:43 in either stored order | LS:33 keep the first stored element | | ST:47 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:50 | LS valid list wiped when any element is invalid | | ST:59 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:59 | OS:12 drop the id pattern (also OS:13 min, OS:13 max, OS:14 datetime, one run each) | | ST:59 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:50 drops the invalid elements | LS safeParse failure keeps the raw element | | ST:59 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:50 only the invalid | LS valid list wiped when any element is invalid | | ST:59 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:62 | LS read backs up an unreadable value (rows: non-JSON text, version 2, a missing sets list, each failed) | | ST:65 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:64 | LS:41 drop the version check (row version 2) | | ST:64 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:65 | LS read backs up an unreadable value | | ST:65 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:62 returns [] | LS:41 drop the version check | | ST:64 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:62 writes nothing | LS read backs up an unreadable value | | ST:65 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:68 | LS read catch rethrows | | ST:69 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:69 | LS read catch rethrows | | ST:69 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:74 | LS:103 do not drop the stored entry of the same id | | ST:78 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:78 | LS:103 do not drop the stored entry of the same id | | ST:78 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:79 | LS:87 write the bare array instead of `{ version, sets }` | | ST:79 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:74 moves an existing id to the front | LS:104 append the new entry last, no sort | | ST:78 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:74 with the new name and openedAt | LS:103-104 keep the stored entry's values | keep the stored values | ST:78 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:74 persists version and sets | LS:87 write the bare array | | ST:79 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:82 | LS:104 no slice to `max` | | ST:90 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:86 | OS:8 `OPENED_SETS_MAX = 49` | | ST:86 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:90 | LS:104 no slice to `max` | | ST:90 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:91 | LS:104 new entry appended last then sliced (drops the new entry) | | ST:91 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:92 | LS:104 drop the newest stored entry instead of the oldest | drop the newest | ST:92 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:93 | LS:87 persist one entry fewer than returned | | ST:93 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:82 keeps the newest OPENED_SETS_MAX | LS:104 no slice to `max` | | ST:90 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:82 drops the oldest | LS:104 drop the newest instead | drop the newest | ST:92 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:82 when a 51st id arrives | OS:8 `OPENED_SETS_MAX = 49` | | ST:86 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:96 | LS:70 backup holds the raw value minus its first character (all 4 rows failed) | | ST:99 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:98 | LS:84 report persisted false after a successful backup | | ST:98 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:99 | LS:70 backup holds the raw value minus its first character | | ST:99 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:100 | LS:84-87 write the list before the backup | | ST:100 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:102 | LS:70,84 back up and overwrite on every write | | ST:102 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:96 backs up verbatim | LS:70 backup holds the raw value minus its first character | | ST:99 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:96 once | LS:70,84 back up and overwrite on every write | | ST:102 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:96 then writes the list | LS:84-87 write the list before the backup | | ST:100 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:105 | LS:70 overwrite an existing backup | | ST:108 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:107 | LS:70 report false when a backup exists | | ST:107 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:108 | LS:70 overwrite an existing backup | | ST:108 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:105 keeps an existing backup | LS:70 overwrite an existing backup | | ST:108 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:105 persisted true | LS:70 report false when a backup exists | | ST:107 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:111 | LS:71 a failed backup is treated as done | | ST:115 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:115 | LS:71 a failed backup is treated as done | | ST:115 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:116 | LS:84-87 write the list before the backup | | ST:116 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:117 | LS:84 write the stored raw value back after a failed backup | | ST:117 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:111 overwrites nothing | LS:84 write the stored raw value back | | ST:117 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:111 reports persisted false | LS:71 a failed backup is treated as done | | ST:115 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:120 | LS:88 list write failure reports true | | ST:123 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:123 | LS:88 list write failure reports true | | ST:123 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:126 | LS:77 the read catch in upsert removed | | ST:128 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:128 | LS:77 the read catch in upsert removed | | ST:128 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:135 | LS:115 keep only the named id | | ST:139 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:138 | LS:115 report persisted false | | ST:138 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:139 | LS:115 keep only the named id | | ST:139 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:140 | LS:115 return the filtered list without writing it | | ST:140 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:135 removes only the named id | LS:115 keep only the named id | | ST:139 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:135 keeps the others in order | LS:115 reverse the result | | ST:139 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:135 persists the rest | LS:115 no write | | ST:140 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:143 | LS:114 report persisted false for an absent id | | ST:146 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:146 | LS:114 report persisted false for an absent id | | ST:146 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:147 | LS:114 return an empty list for an absent id | | ST:147 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:148 | LS:114 write an empty list for an absent id | | ST:148 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:143 leaves every stored entry in place | LS:114 write an empty list for an absent id | | ST:148 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:143 for an id that is not stored | LS:114 return an empty list for an absent id | | ST:147 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:151 | LS:114 report persisted false when nothing is stored | | ST:153 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:153 | LS:114 report persisted false when nothing is stored | | ST:153 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:154 | LS:114 write an empty list when nothing is stored | | ST:154 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:151 writes nothing | LS:114 write an empty list when nothing is stored | | ST:154 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:151 when no list is stored | LS:114 report persisted false when nothing is stored | | ST:153 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:157 | LS:115 write the list without the backup step (all 4 rows failed) | | ST:160 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:159 | LS:115 report false after an unreadable value | | ST:159 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:160 | LS:115 write the list without the backup step | | ST:160 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:161 | LS:84-87 write the list before the backup | | ST:161 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:157 backs up verbatim | LS:115 write the list without the backup step | | ST:160 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:157 then writes the list | LS:84-87 write the list before the backup | | ST:161 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:164 | LS:70 overwrite an existing backup | | ST:167 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:166 | LS:70 report false when a backup exists | | ST:166 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:167 | LS:70 overwrite an existing backup | | ST:167 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:164 keeps an existing backup | LS:70 overwrite an existing backup | | ST:167 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:164 when an unreadable value is replaced | LS:70 report false when a backup exists | | ST:166 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:170 | LS:71 a failed backup is treated as done | | ST:173 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:173 | LS:71 a failed backup is treated as done | | ST:173 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:174 | LS:84-87 write the list before the backup | | ST:174 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:175 | LS:84 write the stored raw value back after a failed backup | | ST:175 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:170 overwrites nothing | LS:84 write the stored raw value back | | ST:175 |
| claim components/apps/aoe4-build-order/opened-sets-storage.test.ts:170 reports persisted false | LS:71 a failed backup is treated as done | | ST:173 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:178 | LS:88 list write failure reports true | | ST:180 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:180 | LS:88 list write failure reports true | | ST:180 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:183 | LS:110 the read catch in remove rethrows | | ST:184 |
| components/apps/aoe4-build-order/opened-sets-storage.test.ts:184 | LS:110 the read catch in remove returns persisted true | | ST:184 |
| components/apps/aoe4-build-order/build-library.test.ts:444 | BL:94 opened entries built as mine | | LB:446 |
| components/apps/aoe4-build-order/build-library.test.ts:446 | BL:94 opened entries built as mine | | LB:446 |
| components/apps/aoe4-build-order/build-library.test.ts:447 | BL:168 `entryLabel` no suffix for a shared set | | LB:447 |
| claim components/apps/aoe4-build-order/build-library.test.ts:444 reads each opened set as shared | BL:94 opened entries built as mine | | LB:446 |
| claim components/apps/aoe4-build-order/build-library.test.ts:444 with the `<name> (shared)` label | BL:168 no suffix for a shared set | | LB:447 |
| components/apps/aoe4-build-order/build-library.test.ts:450 | BL:94 no My sets filter | | LB:455 |
| components/apps/aoe4-build-order/build-library.test.ts:455 | BL:94 no My sets filter | | LB:455 |
| claim components/apps/aoe4-build-order/build-library.test.ts:450 leaves out an id that My sets holds | BL:94 no My sets filter | | LB:455 |
| components/apps/aoe4-build-order/build-library.test.ts:463 | BL:125 keep every listed entry | | LB:464 |
| components/apps/aoe4-build-order/build-library.test.ts:464 | BL:127 add no new entry | | LB:464 |
| claim components/apps/aoe4-build-order/build-library.test.ts:463 drops a remembered entry the new list lacks | BL:125 keep every listed entry | | LB:464 |
| claim components/apps/aoe4-build-order/build-library.test.ts:463 adds the new one | BL:127 add no new entry | | LB:464 |
| components/apps/aoe4-build-order/build-library.test.ts:467 | BL:125 do not keep the open set | | LB:468 |
| components/apps/aoe4-build-order/build-library.test.ts:468 | BL:125 do not keep the open set | | LB:468 |
| claim components/apps/aoe4-build-order/build-library.test.ts:467 keeps the open set | BL:125 do not keep the open set | | LB:468 |
| components/apps/aoe4-build-order/build-library.test.ts:471 | BL:127 no key dedupe | | LB:472 |
| components/apps/aoe4-build-order/build-library.test.ts:472 | BL:126-127 the fresh entry replaces the listed one | the fresh entry wins | LB:472 |
| claim components/apps/aoe4-build-order/build-library.test.ts:471 lists an opened set once | BL:127 no key dedupe | | LB:472 |
| claim components/apps/aoe4-build-order/build-library.test.ts:471 the list already holds | BL:126-127 the fresh entry replaces the listed one | | LB:472 |
| components/apps/aoe4-build-order/build-library.test.ts:475 | BL:125 drop the clause that keeps a My sets id | | LB:477 |
| components/apps/aoe4-build-order/build-library.test.ts:477 | BL:125 drop the clause that keeps a My sets id | | LB:477 |
| claim components/apps/aoe4-build-order/build-library.test.ts:475 keeps a shared-reading entry that My sets holds | BL:125 drop the clause that keeps a My sets id | | LB:477 |
| components/apps/aoe4-build-order/build-library.test.ts:480 | BL:127 no key dedupe | | LB:482 |
| components/apps/aoe4-build-order/build-library.test.ts:482 | BL:127 no key dedupe | | LB:482 |
| claim components/apps/aoe4-build-order/build-library.test.ts:480 not listed as shared when the list holds it as mine | BL:127 no key dedupe | | LB:482 |
| components/apps/aoe4-build-order/build-library.test.ts:485 | BL:125 drop the `kind !== 'set'` guard | | LB:487 |
| components/apps/aoe4-build-order/build-library.test.ts:487 | BL:125 drop the `kind !== 'set'` guard | | LB:487 |
| claim components/apps/aoe4-build-order/build-library.test.ts:485 leaves entries of other kinds alone | BL:125 drop the `kind !== 'set'` guard | | LB:487 |
| components/apps/aoe4-build-order/build-library.test.ts:500 | BL:135 no ordering (row: the My sets merge ran last); BL:135 opened sets first (row: the opened merge ran last, fails with the other row too) | opened sets first | LB:501 |
| components/apps/aoe4-build-order/build-library.test.ts:501 | BL:135 return the group in merge order (row the My sets merge ran last); BL:135 opened sets first (row the opened merge ran last) | opened sets first | LB:501 |
| claim components/apps/aoe4-build-order/build-library.test.ts:500 every My sets entry before every opened one | BL:135 opened sets first | | LB:501 |
| claim components/apps/aoe4-build-order/build-library.test.ts:500 whichever merge ran last | BL:135 no ordering | | LB:501 |
| components/apps/aoe4-build-order/build-library.test.ts:504 | BL:135 reverse the My sets part | | LB:506 |
| components/apps/aoe4-build-order/build-library.test.ts:506 | BL:135 reverse the My sets part | | LB:506 |
| claim components/apps/aoe4-build-order/build-library.test.ts:504 keeps the relative order inside each part | BL:135 reverse the My sets part | | LB:506 |
| components/apps/aoe4-build-order/build-library.test.ts:509 | BL:135 sort every group by key | | LB:511 |
| components/apps/aoe4-build-order/build-library.test.ts:511 | BL:135 sort every group by key | | LB:511 |
| claim components/apps/aoe4-build-order/build-library.test.ts:509 leaves other groups in list order | BL:135 sort every group by key | | LB:511 |
| components/apps/aoe4-build-order/build-library.test.ts:516 | BL:100 never remember | | LB:517 |
| components/apps/aoe4-build-order/build-library.test.ts:517 | BL:100 never remember | | LB:517 |
| components/apps/aoe4-build-order/build-library.test.ts:520 | BL:100 remember every set entry | | LB:521 |
| components/apps/aoe4-build-order/build-library.test.ts:521 | BL:100 remember every set entry | | LB:521 |
| components/apps/aoe4-build-order/build-library.test.ts:524 | BL:100 remember by the shared flag alone | the shared flag alone | LB:525 |
| components/apps/aoe4-build-order/build-library.test.ts:525 | BL:100 remember by the shared flag alone | the shared flag alone | LB:525 |
| claim components/apps/aoe4-build-order/build-library.test.ts:524 false for a refused edit key | BL:100 remember by the shared flag alone | | LB:525 |
| claim components/apps/aoe4-build-order/build-library.test.ts:516 true for a shared set not in stored My sets | BL:100 never remember | | LB:517 |
| claim components/apps/aoe4-build-order/build-library.test.ts:520 false for a set in stored My sets | BL:100 remember every set entry | | LB:521 |
| components/apps/aoe4-build-order/build-library.test.ts:528 | BL:100 drop the `kind === 'set'` check | | LB:529 |
| components/apps/aoe4-build-order/build-library.test.ts:529 | BL:100 drop the `kind === 'set'` check | | LB:529 |
| claim components/apps/aoe4-build-order/build-library.test.ts:528 false for an entry that is not a set | BL:100 drop the `kind === 'set'` check | | LB:529 |
| components/apps/aoe4-build-order/build-input.test.ts:87 | BIX:178 show Forget always | | BI:88 |
| components/apps/aoe4-build-order/build-input.test.ts:88 | BIX:178 show Forget always | | BI:88 |
| components/apps/aoe4-build-order/build-input.test.ts:90 | BIX:179 no `type="button"` | | BI:90 |
| components/apps/aoe4-build-order/build-input.test.ts:91 | BIX:171-181 Forget before Edit set | | BI:91 |
| components/apps/aoe4-build-order/build-input.test.ts:92 | BIX:180 button text `Forget set` | | BI:92 |
| claim components/apps/aoe4-build-order/build-input.test.ts:87 only when canForget is set | BIX:178 show Forget always | | BI:88 |
| claim components/apps/aoe4-build-order/build-input.test.ts:87 type=button | BIX:179 no `type="button"` | | BI:90 |
| claim components/apps/aoe4-build-order/build-input.test.ts:87 after Edit set | BIX:171-181 Forget before Edit set | | BI:91 |
| components/apps/aoe4-build-order/build-input.test.ts:95 | BIX:179 never disabled | | BI:97 |
| components/apps/aoe4-build-order/build-input.test.ts:97 | BIX:179 never disabled | | BI:97 |
| components/apps/aoe4-build-order/build-input.test.ts:98 | BIX:179 always disabled | | BI:98 |
| claim components/apps/aoe4-build-order/build-input.test.ts:95 disabled while busy | BIX:179 never disabled | | BI:97 |
| claim components/apps/aoe4-build-order/build-input.test.ts:95 enabled otherwise | BIX:179 always disabled | | BI:98 |
| components/apps/aoe4-build-order/build-input.test.ts:102 | BIX:104 the group lists entries in list order | | BI:106 |
| components/apps/aoe4-build-order/build-input.test.ts:105 | BL:168 a My sets entry reads `<name> (mine)` | | BI:105 |
| components/apps/aoe4-build-order/build-input.test.ts:106 | BIX:104 the group lists entries in list order | | BI:106 |
| claim components/apps/aoe4-build-order/build-input.test.ts:102 My sets before an opened set | BIX:104 the group lists entries in list order | | BI:106 |
| acceptance/aoe4-opened-sets.spec.ts:37 | PG:282 mount adds no remembered entries | | SP:43 |
| acceptance/aoe4-opened-sets.spec.ts:40 | PG:450 stored name is the id | | SP:40 |
| acceptance/aoe4-opened-sets.spec.ts:43 | PG:282 mount adds no remembered entries | | SP:43 |
| acceptance/aoe4-opened-sets.spec.ts:44 | PG:285 mount selects the first remembered set | auto-open the last set | SP:44 |
| acceptance/aoe4-opened-sets.spec.ts:46 | PG:504 choosing a set entry does nothing | | SP:46 |
| acceptance/aoe4-opened-sets.spec.ts:47 | BIX:107 the selected option's label gets the edited suffix | | SP:47 |
| acceptance/aoe4-opened-sets.spec.ts:48 | PG:420 no `replaceBuildQuery` in `showSet` | | SP:48 |
| acceptance/aoe4-opened-sets.spec.ts:49 | LS:103 and LS:35 no dedupe of an id stored twice | | SP:49 |
| claim acceptance/aoe4-opened-sets.spec.ts:37 listed after a reload without the link | PG:282 mount adds no remembered entries | | SP:43 |
| claim acceptance/aoe4-opened-sets.spec.ts:37 opens from the select | PG:504 choosing a set entry does nothing | | SP:46 |
| claim acceptance/aoe4-opened-sets.spec.ts:37 is stored once | LS:103 and LS:35 no dedupe | | SP:49 |
| claim acceptance/aoe4-opened-sets.spec.ts:37 with its name | PG:450 stored name is the id | | SP:40 |
| acceptance/aoe4-opened-sets.spec.ts:52 | BL:100 remember every set entry | | SP:57 |
| acceptance/aoe4-opened-sets.spec.ts:56 | PG:152 `mySetIds` ignores the stored My sets | | SP:56 |
| acceptance/aoe4-opened-sets.spec.ts:57 | BL:100 remember every set entry | | SP:57 |
| acceptance/aoe4-opened-sets.spec.ts:58 | PG:685 `canForget` is true for any open set | | SP:58 |
| claim acceptance/aoe4-opened-sets.spec.ts:52 not remembered when opened by link | BL:100 remember every set entry | | SP:57 |
| acceptance/aoe4-opened-sets.spec.ts:61 | BL:94 and BL:127 no My sets dedupe | | SP:66 |
| acceptance/aoe4-opened-sets.spec.ts:66 | BL:94 and BL:127 no My sets dedupe | | SP:66 |
| claim acceptance/aoe4-opened-sets.spec.ts:61 listed once, without (shared) | BL:94 and BL:127 no My sets dedupe | | SP:66 |
| acceptance/aoe4-opened-sets.spec.ts:69 | PG:685 `canForget` always false | | SP:72 |
| acceptance/aoe4-opened-sets.spec.ts:72 | PG:685 `canForget` always false | | SP:72 |
| acceptance/aoe4-opened-sets.spec.ts:76 | PG:463 Forget leaves the stored entry | | SP:76 |
| acceptance/aoe4-opened-sets.spec.ts:77 | PG:463 Forget does not refresh the remembered ids | | SP:77 |
| acceptance/aoe4-opened-sets.spec.ts:78 | PG:464 Forget unlists the set at once | Forget closes the set | SP:78 |
| acceptance/aoe4-opened-sets.spec.ts:79 | PG:464 Forget resets the active member to 1 | | SP:79 |
| acceptance/aoe4-opened-sets.spec.ts:80 | PG:465 no focus move | | SP:80 |
| acceptance/aoe4-opened-sets.spec.ts:81 | PG:464 Forget clears the address | | SP:81 |
| acceptance/aoe4-opened-sets.spec.ts:84 | PG:325 never drop the forgotten entry | | SP:84 |
| acceptance/aoe4-opened-sets.spec.ts:86 | PG:325 dropping the entry writes it back to storage | | SP:86 |
| claim acceptance/aoe4-opened-sets.spec.ts:69 removes the stored entry at once | PG:463 Forget leaves the stored entry | | SP:76 |
| claim acceptance/aoe4-opened-sets.spec.ts:69 hides the control | PG:463 Forget does not refresh the remembered ids | | SP:77 |
| claim acceptance/aoe4-opened-sets.spec.ts:69 keeps the set open | PG:464 Forget unlists the set at once | | SP:78 |
| claim acceptance/aoe4-opened-sets.spec.ts:69 drops it from the select once another entry is chosen | PG:325 never drop the forgotten entry | | SP:84 |
| acceptance/aoe4-opened-sets.spec.ts:89 | PG:685 `canForget` true with no set open | | SP:93 |
| acceptance/aoe4-opened-sets.spec.ts:93 | PG:685 `canForget` true with no set open | | SP:93 |
| acceptance/aoe4-opened-sets.spec.ts:95 | PG:504 choosing a set entry does nothing | | SP:95 |
| acceptance/aoe4-opened-sets.spec.ts:96 | PG:685 `canForget` is true for any open set | | SP:96 |
| claim acceptance/aoe4-opened-sets.spec.ts:89 not shown for a template | PG:685 `canForget` true with no set open | | SP:93 |
| claim acceptance/aoe4-opened-sets.spec.ts:89 not shown for a set this browser owns | PG:685 `canForget` is true for any open set | | SP:96 |
| acceptance/aoe4-opened-sets.spec.ts:99 | PG:478 no message on a choice that 404s | | SP:107 |
| acceptance/aoe4-opened-sets.spec.ts:102 | PG:282 mount adds no remembered entries | | SP:102 |
| acceptance/aoe4-opened-sets.spec.ts:107 | PG:478 no message on a choice that 404s | | SP:107 |
| acceptance/aoe4-opened-sets.spec.ts:108 | PG:477 a choice that 404s resets to the first template | | SP:108 |
| acceptance/aoe4-opened-sets.spec.ts:109 | PG:455 the 404 leaves the entry in the select list | | SP:109 |
| acceptance/aoe4-opened-sets.spec.ts:110 | PG:456 the 404 leaves the stored entry | | SP:110 |
| claim acceptance/aoe4-opened-sets.spec.ts:99 shows the not-found message | PG:478 no message | | SP:107 |
| claim acceptance/aoe4-opened-sets.spec.ts:99 keeps the build | PG:477 resets to the first template | | SP:108 |
| claim acceptance/aoe4-opened-sets.spec.ts:99 removes it from storage | PG:456 the 404 leaves the stored entry | | SP:110 |
| claim acceptance/aoe4-opened-sets.spec.ts:99 and the select | PG:455 the 404 leaves the entry in the select list | | SP:109 |
| acceptance/aoe4-opened-sets.spec.ts:113 | PG:378 the link message is the choice message | | SP:116 |
| acceptance/aoe4-opened-sets.spec.ts:116 | PG:378 the link message is the choice message | | SP:116 |
| acceptance/aoe4-opened-sets.spec.ts:117 | PG:380 the load never ends | | SP:117 |
| acceptance/aoe4-opened-sets.spec.ts:118 | PG:456 the 404 leaves the stored entry | | SP:118 |
| acceptance/aoe4-opened-sets.spec.ts:119 | PG:455 the 404 leaves the entry in the select list | | SP:119 |
| claim acceptance/aoe4-opened-sets.spec.ts:113 shows the not-found message | PG:378 the link message is the choice message | | SP:116 |
| claim acceptance/aoe4-opened-sets.spec.ts:113 removes it from storage | PG:456 the 404 leaves the stored entry | | SP:118 |
| acceptance/aoe4-opened-sets.spec.ts:122 | PG:311 the opened-sets `storage` event is ignored | | SP:133 |
| acceptance/aoe4-opened-sets.spec.ts:126 | PG:373 no remember on the link load | | SP:126 |
| acceptance/aoe4-opened-sets.spec.ts:128 | PG:282 mount adds no remembered entries | | SP:128 |
| acceptance/aoe4-opened-sets.spec.ts:133 | PG:311 the opened-sets `storage` event is ignored | | SP:133 |
| acceptance/aoe4-opened-sets.spec.ts:136 | PG:316 the event re-read adds no new entries | | SP:136 |
| claim acceptance/aoe4-opened-sets.spec.ts:122 sees a Forget in its select without a reload | PG:311 the event is ignored | | SP:133 |
| claim acceptance/aoe4-opened-sets.spec.ts:122 a newly opened set | PG:316 the event re-read adds no new entries | | SP:136 |
| acceptance/aoe4-opened-sets.spec.ts:140 | PG:373 no remember on the link load | | SP:143 |
| acceptance/aoe4-opened-sets.spec.ts:143 | PG:373 no remember on the link load | | SP:143 |
| acceptance/aoe4-opened-sets.spec.ts:148 | PG:317 the event leaves the remembered ids | | SP:148 |
| acceptance/aoe4-opened-sets.spec.ts:149 | PG:316 the event re-read drops the open set | | SP:149 |
| claim acceptance/aoe4-opened-sets.spec.ts:140 stays listed in the tab that has it open | PG:316 the event re-read drops the open set | | SP:149 |
| claim acceptance/aoe4-opened-sets.spec.ts:140 without Forget | PG:317 the event leaves the remembered ids | | SP:148 |
| acceptance/aoe4-opened-sets.spec.ts:153 | PG:447 the remember step reads `window.localStorage` unguarded | | SP:165 |
| acceptance/aoe4-opened-sets.spec.ts:165 | PG:447 the remember step reads `window.localStorage` unguarded | | SP:165 |
| acceptance/aoe4-opened-sets.spec.ts:166 | PG:380 the load never ends | | SP:166 |
| acceptance/aoe4-opened-sets.spec.ts:167 | PG:685 `canForget` ignores the remembered ids | | SP:167 |
| acceptance/aoe4-opened-sets.spec.ts:168 | PG:380 a late `window.localStorage` read after the load ends | | SP:168 |
| claim acceptance/aoe4-opened-sets.spec.ts:153 still opens the set when localStorage throws | PG:447 unguarded `window.localStorage` | | SP:165 |
| claim acceptance/aoe4-opened-sets.spec.ts:153 with no Forget | PG:685 `canForget` ignores the remembered ids | | SP:167 |
| claim acceptance/aoe4-opened-sets.spec.ts:153 no page error | PG:380 a late `window.localStorage` read after the load ends | | SP:168 |

Rows for claims no break can fail: none left. Not tested by any test (a page function with no unit seam and no ticket criterion naming an acceptance case): the removal of the opened id by `rememberSet` after a create, edit, 412 reload or append (`pages/apps/aoe4-build-order.tsx` `rememberSet`).

## Build, codegen, lint

- `codegen`: not set. `build` (`npx next build`, after `link-node-modules.sh`): passed. `lint` (`npx tsc --noEmit` and `npm run lint:dup`): clean, zero issues. `unit`: see Tests.
- `git diff --stat origin/main`: only the ten files listed; no tool-made or lockfile changes.

## Invariant check

- A1 (game numbers only from data files), A2 (resources never negative), A3 (same input, same timings): no engine, data or simulation file changed; the change is page and storage only. The time written by `rememberOpenedSet` is wall-clock `new Date()` and is stored metadata, not an input to a run.

## Unverified assumptions added

- None. The tests that fake storage (`throwingStorage`, `recorded`) use the existing helpers; the acceptance spec runs against the real file-backed store.

## Defects fixed in code this ticket adds or changes

- None found after the first complete pass. One shape correction in my own code: `remove` on a missing stored list writes nothing, so a `rememberSet` call does not create the opened-sets key (`opened-sets-storage.test.ts` "writes nothing when no list is stored").

## Out-of-scope findings

- `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/mutate-run.sh` (a loose file under the worktree root, not a checkout) existed before this run; I overwrote it by mistake with a one-line stub while setting up a scratch script. Its original contents are lost. The file is ignored by the state repo (not under a tracked path I could see); whoever owns it should restore it from its source.
- None in code the diff does not touch.

## Verdict

verdict: needs_review
tip: d6ff98ed7d5df4ecb3a6df37d90adad427613ea0
