# SGS-277 implementer report 7

- Ticket: SGS-277 (Keep the Search template through a reload), risk standard
- Branch: `sgs-277-search-template-storage`, created from `origin/main` (d758cfe); one commit
- Tip SHA: `99d3312336092ec39b02fdaca8e95934ec00946e`
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-277-search-template-storage`
- No prior checkout existed, so no pre-call record or own-commit check applied.

## Files touched

- `components/apps/aoe4-build-order/search-template-storage.ts` (new): `SEARCH_TEMPLATE_STORAGE_KEY`, `readSearchTemplate`, `writeSearchTemplate`. Hand-checked: the shape has 3 flat fields.
- `components/apps/aoe4-build-order/search-template-storage.test.ts` (new): unit tests for both functions with `fakeStorage` / `throwingStorage`.
- `components/apps/aoe4-build-order/search-panel.tsx`: exported `initialTemplate(stored, text, durationSeconds)` (restore or editor seed); `SearchPanel` restores from `readSearchTemplate(browserStorage())` and writes `composeSearchTemplate(form, body).text` 500 ms after the last change to form or body, clearing a pending timer on change and unmount; `moveIssues` is not set from a restore.
- `components/apps/aoe4-build-order/search-panel.test.ts`: new `initialTemplate` describe (seed, restore, each lossy case, cleared scalar fields).
- `acceptance/aoe4-page-search.spec.ts`: new `the saved template` describe (9 cases).
- `docs/aoe4-build-order-ui.md`: the editor toggle sentence and the "Searching from the page" paragraph (reload sentence, seeding rule, key, 500 ms wait, composed text, losses, one slot / last write wins).

## Tests run

- `npx vitest run` on the two touched unit files: 46 passed after the last edit. Full `npm test`: 4690 passed, 2 skipped (the pre-existing live blob skips), 142 files passed, 1 skipped.
- Acceptance spec file added to: `acceptance/aoe4-page-search.spec.ts`. Single-file command, in the task checkout under `timeout`, after `link-node-modules.sh . && npm run acceptance:setup`: `npx playwright test acceptance/aoe4-page-search.spec.ts`. Result: 36 passed (the 27 existing cases and 9 new). The new group alone with `-g 'saved template'`: 9 passed.
- Invariants the tests encode: round trip and stored shape; null for each unreadable stored value; no throw on a failing or null storage; the editor seeds only when nothing usable is stored; the stored template wins over the page duration; each `importSearchDirectives` loss lands as the ticket states; nothing is written for the mount state; a second change restarts the wait; the copied build is stored even when it equals the seeded text; a throwing `localStorage` leaves Search working.

## Pre-existing tests edited

None. `search-panel.test.ts` only had a new describe and an import line added.

## Doc claims

All in `docs/aoe4-build-order-ui.md`.

- "the Search view's own form, template and run survive switching views, and its form and template (not the run or its results) also survive a reload (see Searching from the page)." True: `search-panel.tsx:SearchPanel` restores form and body from storage; the run state is `useState(initialSearchRunState)`.
- "a stored template wins (see below); only when none is stored or the stored value is not a valid template record does the template body start as the current editor text and the form's duration as the page duration in m:ss (20:00 when the page duration is invalid) ...": `search-panel.tsx:initialTemplate`; `search-template-storage.ts:readSearchTemplate` returns null for an invalid record.
- "kept in `localStorage` under `aoe4-build-order.search-template`, written 500 ms after the last change to the form or body (a new change restarts the wait); what is stored is the composed template text, the form's `#search` lines followed by the body": `SEARCH_TEMPLATE_STORAGE_KEY`; `search-panel.tsx` effect with `TEMPLATE_WRITE_DELAY_MS = 500` and `composeSearchTemplate(form, body).text`; acceptance case "a second change inside the wait restarts it".
- "A panel that only seeded from the editor writes nothing, so the next load seeds from the then-current editor text": the `seen` guard; acceptance cases "opening Search and changing nothing stores nothing" and the reload with another build.
- "A page load restores the stored text by moving its `#search` lines back into the form, so a reload keeps what the form can read and loses the rest as `Move #search lines to the form` does": `initialTemplate` and `moveLines` both call `importSearchDirectives`.
- The loss list (name with no values and cleared scalar field as `#search` body lines with the issue at Run and the cleared field at its default; two rows with one name as one row with the later values and start; a row with neither name nor values not kept; a row with values but no name or a name holding a space split at the first word, or a body line when no value word is left): each is a table row in `search-panel.test.ts:initialTemplate` and an acceptance case.
- "The run and its results do not survive a reload": the run state is React state only.
- "The store is one slot per browser, so with two tabs open the last write wins": one key, `setItem` overwrites.
- Code comment in `search-template-storage.ts`: "A missing entry or storage parses as undefined, which throws and reads as null below." True: `JSON.parse(undefined)` throws and the `catch` returns null.
- Test comments in the spec: "Selects another build and returns its editor text once the editor shows it." (`selectOtherBuild`), "An exception thrown by the page's timer callback is rethrown by runFor." (confirmed by the A8 break, where `clock.runFor` threw `blocked`).

## Pinned outputs

None pinned from an engine. The stored record is pinned by the ticket's stated shape: `{ version: 1, text, savedAt: nowIso }` under `aoe4-build-order.search-template` (test "round trips ...").

## Mutation checks

`mutation-items.sh` line the table was built from: `at 99d3312336092ec39b02fdaca8e95934ec00946e 7e52efaec18580b2`

The checks ran in the scratch checkout `mutate-277` (recreated from the branch after each test edit; each break reset with a restore of the file and `git status` clean after every batch). Provisioning in the scratch: `link-node-modules.sh .`, then `npm run acceptance:setup` (Chromium) for the acceptance breaks. Driver: a script that applies one string replace, runs the single command under `run-command.py <scratch>`, prints the failing lines, restores the file. Unit command: `npx vitest run` on the two unit files. Acceptance command: `npx playwright test acceptance/aoe4-page-search.spec.ts -g 'saved template'`.

`tree-record.py` on the task checkout before creating the scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After the scratch was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. They match (everything was committed, so the hash is that of an empty untracked set).

Rejected alternatives written as working implementations: "a different version reads as null" is checked by accepting any version (S1); "the wait restarts on a new change" by a timer never cleared, so the first change's timer still fires (A2); "restore onto the default form, not the editor-seeded form" by importing onto the seeded form (P5); "write after any change, even one back to the seeded text" by the first guard I wrote, comparing with the initial state (A7, the bug found while writing the Copy build case).

Break key (file:line of the change). Storage = `components/apps/aoe4-build-order/search-template-storage.ts`; Panel = `.../search-panel.tsx`; Form = `lib/aoe4-build-order/search/template-form.ts`.

- S1 Storage:8 drop `version === 1 &&`. S2 Storage:8 drop `typeof text === 'string' &&`. S3 Storage:8 `typeof savedAt === 'string'` to `true`. S4 Storage:10 `return null` to `return ''`. S4b Storage:9 catch rethrows. S5 Storage:16 `version: 2`. S6 Storage:16 key `'x'` on write. S7 Storage:16 `savedAt: ''`. S8 Storage:16 `text: ''`. S9 Storage:17 catch rethrows. S10 Storage:15-17 no try, `storage!.setItem`. S12 Storage:8 `text || null`. S14 Storage:6 key `'x'` on read.
- P1 Panel:28 `stored === null`. P2 Panel:32 duration always `DEFAULT_DURATION_TEXT`. P3 Panel:32 flip `=== null` to `!== null`. P4 Panel:32 `body: ''`. P5 Panel:29 import onto the editor-seeded form. P6 Panel:30 `body: text`. P7 Panel:30 durationText from the page. P8 Panel:32 null duration gives `''`.
- T1 Form:104 keep the earlier duplicate row. T2 Form:67 never skip an empty row. T3 Form:100 drop `values.length === 0 ||`. T4 Form:101 `values.slice(-1)`. T5 Form:138 `tokens.length > 1`. T6 Form:174 move every line out of the body.
- A1 Panel:25 delay 2000. A2 Panel:452 no `clearTimeout`. A3 Panel:451 `savedAt` `''`. A4 Panel:449 remove the guard. A5 Storage:16 `version: 2`. A6 Panel:430 restore reads `null`. A7 Panel:449 guard compares with `initial`. A8 Panel:451 write through `window.localStorage`. A9 Storage:10 catch returns `''`. A10 Panel:451 compose with an empty body. A12 Panel:451 compose with `budget: '1500'`. A13 Panel:30 `holes: []`. A14 Panel:30 `budget` default. A15 Panel:30 `durationText` default. A16 Panel:30 `body: text`. A17 Panel:450 write the previous body plus the new one. A18 Panel:32 `body: ''`. A19 Panel:32 duration `''` for a page duration. A20 Panel:435 `moveIssues` starts with one issue. A21 Panel:484 Run sends `'\n' + body`. A22 Panel:484 Run drops the `#search budget` line. A23 Panel:463 copy sets `'x'`. A24 Panel:479 `onBodyChange` does nothing. A26 Panel:30 `budget: ''`.

| Item | Break | Failing line |
|------|-------|--------------|
| components/apps/aoe4-build-order/search-template-storage.test.ts:10 | S5 Storage:16 version 2 | components/apps/aoe4-build-order/search-template-storage.test.ts:15 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:10 round trips the text | S14 Storage:6 read a different key | components/apps/aoe4-build-order/search-template-storage.test.ts:16 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:10 stores version 1 | S5 | components/apps/aoe4-build-order/search-template-storage.test.ts:15 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:10 stores the text | S8 Storage:16 text '' | components/apps/aoe4-build-order/search-template-storage.test.ts:15 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:10 stores the given time | S7 Storage:16 savedAt '' | components/apps/aoe4-build-order/search-template-storage.test.ts:15 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:10 under the key | S6 Storage:16 key 'x' | components/apps/aoe4-build-order/search-template-storage.test.ts:14 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:14 | S6 | components/apps/aoe4-build-order/search-template-storage.test.ts:14 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:15 | S5 (also S7, S8) | components/apps/aoe4-build-order/search-template-storage.test.ts:15 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:16 | S14 Storage:6 | components/apps/aoe4-build-order/search-template-storage.test.ts:16 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:19 | S12 Storage:8 `text \|\| null` | components/apps/aoe4-build-order/search-template-storage.test.ts:22 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:19 keeps an empty text | S12 | components/apps/aoe4-build-order/search-template-storage.test.ts:22 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:22 | S12 | components/apps/aoe4-build-order/search-template-storage.test.ts:22 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:25 | S9 Storage:17 catch rethrows | components/apps/aoe4-build-order/search-template-storage.test.ts:26 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:25 does not throw when setItem throws | S9 | components/apps/aoe4-build-order/search-template-storage.test.ts:26 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:26 | S9 | components/apps/aoe4-build-order/search-template-storage.test.ts:26 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:29 | S10 Storage:15-17 no guard, `storage!.setItem` | components/apps/aoe4-build-order/search-template-storage.test.ts:30 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:29 does not throw with a null storage | S10 | components/apps/aoe4-build-order/search-template-storage.test.ts:30 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:30 | S10 | components/apps/aoe4-build-order/search-template-storage.test.ts:30 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:35 | S14 Storage:6 | components/apps/aoe4-build-order/search-template-storage.test.ts:36 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:35 reads the text of a valid record | S14 | components/apps/aoe4-build-order/search-template-storage.test.ts:36 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:36 | S14 | components/apps/aoe4-build-order/search-template-storage.test.ts:36 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:39 | S4b Storage:9 catch rethrows | components/apps/aoe4-build-order/search-template-storage.test.ts:44 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:39 returns null for each of: no entry, a null storage, a storage whose getItem throws | S4b (row names listed failing) | components/apps/aoe4-build-order/search-template-storage.test.ts:44 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:40 | S4b Storage:9 catch rethrows (row `no entry` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:44 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:41 | S4b (row `a null storage` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:44 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:42 | S4b (row `a storage whose getItem throws` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:44 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:44 | S4b | components/apps/aoe4-build-order/search-template-storage.test.ts:44 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:47 | S1 Storage:8 accept any version (rejected alternative: a different version's text is returned) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:47 a value that is not JSON | S4b Storage:9 (row `a value that is not JSON` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:47 another version | S1 | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| claim components/apps/aoe4-build-order/search-template-storage.test.ts:47 a record without a string savedAt | S3 Storage:8 savedAt check true | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:48 | S4b (row `a value that is not JSON` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:49 | S4b (row `JSON null` fails: `JSON.parse('null')` destructure throws) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:50 | S1 (row `another version` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:51 | S1 (row `a missing version` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:52 | S2 Storage:8 text check dropped (row `a text that is not a string` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:53 | S2 (row `a missing text` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:54 | S3 (row `a missing savedAt` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:55 | S3 (row `a savedAt that is not a string` fails) | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-template-storage.test.ts:57 | S1 / S2 / S3 | components/apps/aoe4-build-order/search-template-storage.test.ts:57 |
| components/apps/aoe4-build-order/search-panel.test.ts:249 | P4 Panel:32 body '' | components/apps/aoe4-build-order/search-panel.test.ts:250 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:249 seeds the body from the editor | P4 | components/apps/aoe4-build-order/search-panel.test.ts:250 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:249 seeds the duration from the page | P2 Panel:32 duration always default | components/apps/aoe4-build-order/search-panel.test.ts:250 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:249 uses the default duration when the page duration is invalid | P8 Panel:32 null gives '' | components/apps/aoe4-build-order/search-panel.test.ts:251 |
| components/apps/aoe4-build-order/search-panel.test.ts:250 | P2 / P4 | components/apps/aoe4-build-order/search-panel.test.ts:250 |
| components/apps/aoe4-build-order/search-panel.test.ts:251 | P8 | components/apps/aoe4-build-order/search-panel.test.ts:251 |
| components/apps/aoe4-build-order/search-panel.test.ts:254 | P1 Panel:28 `stored === null` | components/apps/aoe4-build-order/search-panel.test.ts:257 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:254 restores the stored template over the editor text | P6 Panel:30 body from editor | components/apps/aoe4-build-order/search-panel.test.ts:257 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:254 restores over the page duration | P7 Panel:30 durationText from the page | components/apps/aoe4-build-order/search-panel.test.ts:257 |
| components/apps/aoe4-build-order/search-panel.test.ts:257 | P1 / P6 / P7 | components/apps/aoe4-build-order/search-panel.test.ts:257 |
| components/apps/aoe4-build-order/search-panel.test.ts:260 | T6 Form:174 move every line out of the body | components/apps/aoe4-build-order/search-panel.test.ts:264 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:260 the line stays in the body | T6 | components/apps/aoe4-build-order/search-panel.test.ts:264 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:260 the form cannot read it (hole row not made) | T3 Form:100 accept a name with no values | components/apps/aoe4-build-order/search-panel.test.ts:262 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:260 the form keeps the default for a bare scalar line | T5 Form:138 accept a bare token list | components/apps/aoe4-build-order/search-panel.test.ts:263 |
| components/apps/aoe4-build-order/search-panel.test.ts:262 | T3 | components/apps/aoe4-build-order/search-panel.test.ts:262 |
| components/apps/aoe4-build-order/search-panel.test.ts:263 | T5 | components/apps/aoe4-build-order/search-panel.test.ts:263 |
| components/apps/aoe4-build-order/search-panel.test.ts:264 | T6 | components/apps/aoe4-build-order/search-panel.test.ts:264 |
| components/apps/aoe4-build-order/search-panel.test.ts:273 | T1 Form:104 keep the earlier duplicate row | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:273 two rows with one name become one row with the later values | T1 | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:273 a row with neither name nor values is not kept | T2 Form:67 never skip an empty row | components/apps/aoe4-build-order/search-panel.test.ts:283 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:273 a name with no values comes back as a body line | T3 Form:100 | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:273 values with one word and no name come back as a body line | T3 | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:273 several words and no name: named by the first word | T4 Form:101 `values.slice(-1)` | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:273 a name holding a space is split into name and values | T4 | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:274 | T1 (row `two rows with one name ...` fails) | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:275 | T2 (row `a row with neither name nor values ...` fails) | components/apps/aoe4-build-order/search-panel.test.ts:283 |
| components/apps/aoe4-build-order/search-panel.test.ts:276 | T3 (row `a name with no values ...` fails) | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:277 | T3 (row `values with one word and no name ...` fails) | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:278 | T4 (row `values with several words ...` fails) | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:279 | T4 (row `a name holding a space ...` fails) | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:282 | T1 / T4 | components/apps/aoe4-build-order/search-panel.test.ts:282 |
| components/apps/aoe4-build-order/search-panel.test.ts:283 | T2 | components/apps/aoe4-build-order/search-panel.test.ts:283 |
| components/apps/aoe4-build-order/search-panel.test.ts:286 | T5 Form:138 | components/apps/aoe4-build-order/search-panel.test.ts:289 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:286 cleared scalar fields restore as their defaults (budget) | T5 | components/apps/aoe4-build-order/search-panel.test.ts:289 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:286 the default is not the page duration | P5 Panel:29 import onto the editor-seeded form | components/apps/aoe4-build-order/search-panel.test.ts:290 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:286 the bare lines are in the body | T6 Form:174 | components/apps/aoe4-build-order/search-panel.test.ts:291 |
| components/apps/aoe4-build-order/search-panel.test.ts:289 | T5 | components/apps/aoe4-build-order/search-panel.test.ts:289 |
| components/apps/aoe4-build-order/search-panel.test.ts:290 | P5 | components/apps/aoe4-build-order/search-panel.test.ts:290 |
| components/apps/aoe4-build-order/search-panel.test.ts:291 | T6 | components/apps/aoe4-build-order/search-panel.test.ts:291 |
| acceptance/aoe4-page-search.spec.ts:700 | A10 Panel:451 compose with an empty body | acceptance/aoe4-page-search.spec.ts:700 |
| acceptance/aoe4-page-search.spec.ts:716 | A13 Panel:30 `holes: []` | acceptance/aoe4-page-search.spec.ts:727 |
| claim acceptance/aoe4-page-search.spec.ts:716 two hole rows with a start come back (name, values, start) | A13 | acceptance/aoe4-page-search.spec.ts:727 |
| claim acceptance/aoe4-page-search.spec.ts:716 the template body comes back | A16 Panel:30 `body: text` | acceptance/aoe4-page-search.spec.ts:731 |
| claim acceptance/aoe4-page-search.spec.ts:716 a changed budget comes back | A14 Panel:30 budget default | acceptance/aoe4-page-search.spec.ts:732 |
| claim acceptance/aoe4-page-search.spec.ts:716 the duration comes back | A15 Panel:30 duration default | acceptance/aoe4-page-search.spec.ts:733 |
| claim acceptance/aoe4-page-search.spec.ts:716 after a reload (restore reads storage) | A6 Panel:430 restore reads null | acceptance/aoe4-page-search.spec.ts:727 |
| acceptance/aoe4-page-search.spec.ts:722 | A10 Panel:451 | acceptance/aoe4-page-search.spec.ts:722 |
| acceptance/aoe4-page-search.spec.ts:727 | A13 | acceptance/aoe4-page-search.spec.ts:727 |
| acceptance/aoe4-page-search.spec.ts:731 | A16 | acceptance/aoe4-page-search.spec.ts:731 |
| acceptance/aoe4-page-search.spec.ts:732 | A14 | acceptance/aoe4-page-search.spec.ts:732 |
| acceptance/aoe4-page-search.spec.ts:733 | A15 | acceptance/aoe4-page-search.spec.ts:733 |
| acceptance/aoe4-page-search.spec.ts:736 | A2 Panel:452 no `clearTimeout` (rejected alternative: a write that does not restart on a new change) | acceptance/aoe4-page-search.spec.ts:742 |
| claim acceptance/aoe4-page-search.spec.ts:736 a second change inside the wait restarts it | A2 | acceptance/aoe4-page-search.spec.ts:742 |
| claim acceptance/aoe4-page-search.spec.ts:736 the stored text holds the last body | A1 Panel:25 delay 2000 | acceptance/aoe4-page-search.spec.ts:745 |
| claim acceptance/aoe4-page-search.spec.ts:736 the first body is not stored | A17 Panel:450 write previous body plus new | acceptance/aoe4-page-search.spec.ts:746 |
| acceptance/aoe4-page-search.spec.ts:742 | A2 | acceptance/aoe4-page-search.spec.ts:742 |
| acceptance/aoe4-page-search.spec.ts:745 | A1 | acceptance/aoe4-page-search.spec.ts:745 |
| acceptance/aoe4-page-search.spec.ts:746 | A17 | acceptance/aoe4-page-search.spec.ts:746 |
| acceptance/aoe4-page-search.spec.ts:748 | A5 Storage:16 version 2 | acceptance/aoe4-page-search.spec.ts:748 |
| acceptance/aoe4-page-search.spec.ts:749 | A3 Panel:451 `savedAt` '' | acceptance/aoe4-page-search.spec.ts:749 |
| acceptance/aoe4-page-search.spec.ts:752 | A4 Panel:449 remove the guard | acceptance/aoe4-page-search.spec.ts:757 |
| claim acceptance/aoe4-page-search.spec.ts:752 opening Search and changing nothing stores nothing | A4 | acceptance/aoe4-page-search.spec.ts:757 |
| acceptance/aoe4-page-search.spec.ts:754 | A18 Panel:32 `body: ''` | acceptance/aoe4-page-search.spec.ts:754 |
| acceptance/aoe4-page-search.spec.ts:755 | A19 Panel:32 duration '' for a page duration | acceptance/aoe4-page-search.spec.ts:755 |
| acceptance/aoe4-page-search.spec.ts:757 | A4 | acceptance/aoe4-page-search.spec.ts:757 |
| acceptance/aoe4-page-search.spec.ts:760 | A4 Panel:449 remove the guard | acceptance/aoe4-page-search.spec.ts:768 |
| claim acceptance/aoe4-page-search.spec.ts:760 after opening Search with no edits, a reload with another build selected seeds from that build | A4 | acceptance/aoe4-page-search.spec.ts:768 |
| acceptance/aoe4-page-search.spec.ts:768 | A4 | acceptance/aoe4-page-search.spec.ts:768 |
| acceptance/aoe4-page-search.spec.ts:771 | A9 Storage:10 catch returns '' | acceptance/aoe4-page-search.spec.ts:775 |
| claim acceptance/aoe4-page-search.spec.ts:771 the panel is seeded from the editor | A9 | acceptance/aoe4-page-search.spec.ts:775 |
| claim acceptance/aoe4-page-search.spec.ts:771 no error is shown | A20 Panel:435 `moveIssues` starts with an issue | acceptance/aoe4-page-search.spec.ts:776 |
| acceptance/aoe4-page-search.spec.ts:775 | A9 | acceptance/aoe4-page-search.spec.ts:775 |
| acceptance/aoe4-page-search.spec.ts:776 | A20 | acceptance/aoe4-page-search.spec.ts:776 |
| acceptance/aoe4-page-search.spec.ts:779 | A26 Panel:30 `budget: ''` | acceptance/aoe4-page-search.spec.ts:787 |
| claim acceptance/aoe4-page-search.spec.ts:779 a half-filled row comes back as a #search line in the body | T6 Form:174 | acceptance/aoe4-page-search.spec.ts:786 |
| claim acceptance/aoe4-page-search.spec.ts:779 a cleared budget comes back as a body line and its default | A26 | acceptance/aoe4-page-search.spec.ts:787 |
| claim acceptance/aoe4-page-search.spec.ts:779 no issue until Run | A20 | acceptance/aoe4-page-search.spec.ts:788 |
| claim acceptance/aoe4-page-search.spec.ts:779 Run shows the issue at each body line | A21 Panel:484 Run sends `'\n' + body` | acceptance/aoe4-page-search.spec.ts:791 |
| claim acceptance/aoe4-page-search.spec.ts:779 two rows with one name come back as one row | T1 Form:104 | acceptance/aoe4-page-search.spec.ts:785 |
| claim acceptance/aoe4-page-search.spec.ts:779 a row with neither name nor values is absent | T2 Form:67 | acceptance/aoe4-page-search.spec.ts:786 |
| acceptance/aoe4-page-search.spec.ts:782 | A12 Panel:451 compose with `budget: '1500'` | acceptance/aoe4-page-search.spec.ts:782 |
| acceptance/aoe4-page-search.spec.ts:785 | T1 | acceptance/aoe4-page-search.spec.ts:785 |
| acceptance/aoe4-page-search.spec.ts:786 | T2 | acceptance/aoe4-page-search.spec.ts:786 |
| acceptance/aoe4-page-search.spec.ts:787 | A26 | acceptance/aoe4-page-search.spec.ts:787 |
| acceptance/aoe4-page-search.spec.ts:788 | A20 | acceptance/aoe4-page-search.spec.ts:788 |
| acceptance/aoe4-page-search.spec.ts:791 | A21 | acceptance/aoe4-page-search.spec.ts:791 |
| acceptance/aoe4-page-search.spec.ts:792 | A22 Panel:484 Run drops the `#search budget` line | acceptance/aoe4-page-search.spec.ts:792 |
| acceptance/aoe4-page-search.spec.ts:795 | T4 Form:101 `values.slice(-1)` | acceptance/aoe4-page-search.spec.ts:799 |
| claim acceptance/aoe4-page-search.spec.ts:795 a row with values but no name comes back split at the first word | T4 | acceptance/aoe4-page-search.spec.ts:799 |
| claim acceptance/aoe4-page-search.spec.ts:795 a name holding a space comes back split | T4 | acceptance/aoe4-page-search.spec.ts:799 |
| claim acceptance/aoe4-page-search.spec.ts:795 one value word comes back as a body line | T6 Form:174 | acceptance/aoe4-page-search.spec.ts:803 |
| acceptance/aoe4-page-search.spec.ts:799 | T4 | acceptance/aoe4-page-search.spec.ts:799 |
| acceptance/aoe4-page-search.spec.ts:803 | T6 | acceptance/aoe4-page-search.spec.ts:803 |
| acceptance/aoe4-page-search.spec.ts:804 | A20 | acceptance/aoe4-page-search.spec.ts:804 |
| acceptance/aoe4-page-search.spec.ts:807 | A7 Panel:449 guard compares with the initial state | acceptance/aoe4-page-search.spec.ts:815 |
| claim acceptance/aoe4-page-search.spec.ts:807 Copy build into the template is stored | A7 | acceptance/aoe4-page-search.spec.ts:815 |
| claim acceptance/aoe4-page-search.spec.ts:807 the copied build replaces the body | A23 Panel:463 copy sets 'x' | acceptance/aoe4-page-search.spec.ts:814 |
| claim acceptance/aoe4-page-search.spec.ts:807 comes back after a reload | A16 Panel:30 `body: text` | acceptance/aoe4-page-search.spec.ts:821 |
| acceptance/aoe4-page-search.spec.ts:812 | A24 Panel:479 `onBodyChange` does nothing | acceptance/aoe4-page-search.spec.ts:812 |
| acceptance/aoe4-page-search.spec.ts:814 | A23 | acceptance/aoe4-page-search.spec.ts:814 |
| acceptance/aoe4-page-search.spec.ts:815 | A7 | acceptance/aoe4-page-search.spec.ts:815 |
| acceptance/aoe4-page-search.spec.ts:821 | A16 | acceptance/aoe4-page-search.spec.ts:821 |
| acceptance/aoe4-page-search.spec.ts:824 | A8 Panel:451 write through `window.localStorage` | acceptance/aoe4-page-search.spec.ts:842 |
| claim acceptance/aoe4-page-search.spec.ts:824 Search opens seeded from the editor | A18 Panel:32 `body: ''` | acceptance/aoe4-page-search.spec.ts:836 |
| claim acceptance/aoe4-page-search.spec.ts:824 typing raises no error | A8 | acceptance/aoe4-page-search.spec.ts:842 |
| acceptance/aoe4-page-search.spec.ts:836 | A18 | acceptance/aoe4-page-search.spec.ts:836 |
| acceptance/aoe4-page-search.spec.ts:840 | A24 | acceptance/aoe4-page-search.spec.ts:840 |
| acceptance/aoe4-page-search.spec.ts:841 | A20 | acceptance/aoe4-page-search.spec.ts:841 |
| acceptance/aoe4-page-search.spec.ts:842 | A8 | acceptance/aoe4-page-search.spec.ts:842 |

Notes on rows: in every row the failing line is the failure of the named test or row under that break. Breaks A1 to A10 were run before the final test edit to the localStorage-throws case (which moved lines 824 and after by one); only A8 touched that case and it was rerun at the final tip. A12 to A26, T1 to T6 and A8 were run at the final test content.

## Codegen, build, lint

- Codegen: none (`commands.codegen` empty).
- Build: `npx next build` (after `link-node-modules.sh .`): succeeded at the final tip.
- Lint: `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones. The first lint run found a duplicated block in my spec (two tests with the same row setup); extracted into `storeRows` and `reloadToSearch` helpers.
- All stages ran; none skipped. Node came from `commands.shellSetup`.

## Invariant check

A1, A2, A3 upheld: no engine, data file, or simulation code is edited, and `new Date()` is used only for the stored `savedAt` stamp, which no simulation reads. No other invariant's paths are touched.

## Unverified assumptions added

None added. The ticket's own entry (Chromium `localStorage` keeps a value across `page.reload()`) is exercised for real by the acceptance cases; the unit tests fake it with `fakeStorage` and `throwingStorage`.

## Defects fixed in code this ticket adds or changes

- `search-panel.tsx` write effect: my first guard skipped the write whenever form and body equalled the mount state, so a `Copy build into the template` that returned the body to the seeded text was never stored (stale stored text came back after a reload). The guard now compares with the last state seen. Covered by the acceptance case "Copy build into the template is stored and comes back after a reload" (break A7 reproduces it).
- `search-template-storage.ts`: the first draft had an explicit object and null check and an `if (!raw)` line that no test could fail (the `catch` already returns null); both removed and the row set trimmed to what a break can fail.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 99d3312336092ec39b02fdaca8e95934ec00946e
