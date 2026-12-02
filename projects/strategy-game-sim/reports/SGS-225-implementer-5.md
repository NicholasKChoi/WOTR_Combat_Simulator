# SGS-225 implementer report

- Ticket: SGS-225 (Open a build set by link or from the select, switch members, and draw every member's run)
- Branch: `sgs-225-open-build-set`, base `origin/main` 74a61d7 (SGS-221, SGS-222, SGS-223, SGS-224 all on it)
- Tip: ada0ea800d1dc67a5b2c14c4ece8e3714e2a07d6
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-225-open-build-set
- Node v24.22.2 (engines 24.x): matches.

## Files touched

- `components/apps/aoe4-build-order/build-query.ts`: `BUILD_SET_QUERY_KEY`, `{kind:'set', id}`, `s` > `n` > `b`, `nextBuildQuery` strips `s` and sets it for a set entry.
- `components/apps/aoe4-build-order/build-library.ts`: kind `'set'`, `entryKey.set`, optional `shared` flag (set entries only), `setEntry`, `mySetEntries`, `withMySets` (cross-tab re-read keeping the open set), Build sets group, set label rule.
- `components/apps/aoe4-build-order/set-open.ts` (new): `openBuildSet` (set, then members in parallel, abort-aware, droppable `aborted` result), `memberEntry`, `loadedMember`, `currentMember`, `setRunMembers`, `chartRunList`.
- `components/apps/aoe4-build-order/set-member-picker.tsx` (new): `SetMemberPicker`.
- `components/apps/aoe4-build-order/build-input.tsx`: `memberPicker` slot after the select (null renders nothing, so the DOM without a set is unchanged).
- `components/apps/aoe4-build-order/workbench.module.css`: `.memberName` (8rem truncation of a member label).
- `pages/apps/aoe4-build-order.tsx`: `?s=` open, set choice, member switch, open-set state, `useSetRuns`, run list to `Results`, My sets read and `storage` re-read, save handlers' set rules.
- `acceptance/helpers.ts`: `createSetFixture`, `FIXTURE_SET_NAME`, `SetFixture`, `setMemberBody`.
- `acceptance/aoe4-build-sets.spec.ts`, `acceptance/aoe4-build-sets-compare.spec.ts` (new).
- `components/apps/aoe4-build-order/set-open.test.ts`, `set-member-picker.test.ts` (new); `build-library.test.ts`, `build-query.test.ts` (rows and tests added).
- `docs/aoe4-build-order-ui.md`: Page, select groups, choosing paragraph, load sentence, address/precedence paragraph, Save as copy / Save a new version, new `## Build sets` section.

## Tests

- Unit (`npm test`): 106 files passed, 1 skipped (the pre-existing `blob-build-store.live.test.ts`, REPO.md Tooling gaps); 3452 passed, 15 skipped (none mine). New/changed files: `set-open.test.ts` 22, `set-member-picker.test.ts` 3, `build-library.test.ts` 68, `build-query.test.ts` 26, all pass.
- Invariants encoded: `s` wins over `n` over `b`, empty `s` absent, array first; every non-set choice strips `s`; set label shared only when not in My sets; group order; a member not in My builds is `shared`; members load in parallel, keep their position, first loaded member active (not simply position 1); 404 vs failed vs all-members-failed; abort before the set reply requests no member; abort while members are held resolves `aborted` and aborts every member signal; `useSetRuns` gets every member but the active one with its loaded (or saved) text; the shown result is drawn only at its own member's position, never twice, `activePosition` always in `runs`, no runs for a non-member or missing shown result.
- Acceptance spec files (each run as one `run.sh` command, setup first):
  - `bash /home/choin/git/code-factory/scripts/run.sh <checkout> "bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup >/dev/null && npx playwright test acceptance/aoe4-build-sets.spec.ts acceptance/aoe4-build-sets-compare.spec.ts --reporter=line"` at the tip: 20 passed (16 + 4), 0 skipped.
- The base: `initialBuildQuery` at base has no `s`, so `?s=` opens nothing there. The break that reproduces it (BQ:20, `s` never read) failed the two leaving specs at AS:344 and AS:366 and the Save copy spec at AS:234 (the only specs that run selected); the specs were not run against the base checkout itself.

## Pre-existing tests edited

- `build-library.test.ts:LIBRARY_GROUPS` "lists My builds, Opened links, Templates in order" renamed and its expected list gains Build sets; the ticket's Existing tests paragraph names this change.
- `build-library.test.ts:entryKey prefixes by kind`: one assertion added for `entryKey.set`.
- `build-library.test.ts:entryLabel`: new table of set label rows added beside the existing rows (existing rows untouched).
- `build-query.test.ts`: rows added to both tables; existing rows keep their expectations (ticket: "rows keep their expectations ... and gain rows").

## Doc claims

- "the member picker right after it while a build set is open (see Build sets)": `build-input.tsx:BuildInput` renders `{memberPicker}` right after the select field; `SetMemberPicker` returns null without members.
- Select groups sentence (Build sets: My sets by name, a link-opened set `<name> (shared)`; Opened links includes members not in My builds): `build-library.ts:LIBRARY_GROUPS`, `entryLabel`, `setEntry`; `set-open.ts:memberEntry`; page `showSet` adds the entries with `withLoadedEntry`.
- "Choosing a set opens it ... a failure keeps the current build and shows `That build set was not found. The current build is unchanged.` or `That build set could not be loaded. ...`": page `chooseEntry` set branch, `SET_CHOOSE_ERRORS`.
- "with a `?s=` link the set's first loaded member, once the load ends (the default build runs if the load fails)": page router effect, `openBuildSet` `active`, `hold` until `loadEnded`.
- "which closes a set that is open; when the settled input changed while the save was in flight (an edit or a member switch), the new build is only added to My builds and an open set stays open": page `recordCreated`.
- "With a set open it saves the active member and the address keeps `s=<id>`": page `recordUpdated` (`openSetRef.current === null` guard); SaveBuild `entry` is the active member (`selectedEntry` by `selected`).
- Address paragraph ("`s` wins over `n` and `n` over `b`, and only the winner is fetched; an empty value counts as absent ... `s=<id>` for a set"): `build-query.ts:initialBuildQuery`, `nextBuildQuery`.
- `## Build sets` section: load order and disabled controls (`openBuildSet`, page `busy`, `SetMemberPicker disabled`); labels (`entryLabel`); active member and other members' runs (`openBuildSet` active, `setRunMembers`, `useSetRuns`, `chartRunList`); picker markup and Tab order (`set-member-picker.tsx`, slot position); unavailable member (`disabled || name === null`, label); switch and discard (`switchMember`); "a member that stays inactive is not run again" (`useSetRuns` cache by text and duration); interim drawing after a switch and no charts for a non-member shown run (`chartRunList`, `runList.runs.length > 0`); URL rules (`nextBuildQuery`, `recordUpdated`, `recordCreated`, `showEntry` `setOpenSet(null)`); failure messages (`SET_LOAD_ERRORS`); "Leaving the page while a set or its members load cancels those requests" (router effect cleanup aborts; `openBuildSet` passes the signal to every load); My sets read on load "while the browser can store it" (`myBuildsAvailable` guard) and the `storage` re-read keeping the open set (`withMySets(..., openSetKey)`).

## Pinned outputs

None.

## Mutation checks

Built from: `at a8803290b13ea0c84012af2a3a583b0902f38e63 873488aa1eddd27d` (first full table), items whose line or text changed after it were re-run; final run at the tip: `at ada0ea800d1dc67a5b2c14c4ece8e3714e2a07d6 7b4f519c0602527b` (the table below uses the tip's line numbers; every item that run prints has a row).

Ran in the `mutate-SGS-225` scratch (`checkout.sh scratch ... mutate-SGS-225 sgs-225-open-build-set sgs-225-open-build-set`), recreated at each committed task tip; my later spec, picker and CSS edits were made in the task checkout, committed there, copied into the scratch and committed in the scratch with explicit paths (tree hashes matched: b2332bea...). Provisioning in the scratch: `link-node-modules.sh .` (the repo's lockfile-keyed install), `npm run acceptance:setup`; no codegen. Each break: edit, run (`npx vitest run <file>` or the single-file playwright command with setup first), `git checkout -- . && git diff --exit-code` before the next.
`tree-record.sh` on the task checkout before the final scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after `checkout.sh remove`: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. They match.

Paths: BQ = `components/apps/aoe4-build-order/build-query.ts`, BL = `build-library.ts`, SO = `set-open.ts`, PK = `set-member-picker.tsx`, PG = `pages/apps/aoe4-build-order.tsx`; test files abbreviated the same way (`*.test.ts`), AS = `acceptance/aoe4-build-sets.spec.ts`, AC = `acceptance/aoe4-build-sets-compare.spec.ts`.

| item | break (file:line, change) | alternative substituted | failing assertion |
|---|---|---|---|
| BQ.test:15 row s | BQ:20 set branch never taken | | BQ.test:21 |
| BQ.test:16 row n+s | BQ:19-22 read `n` before `s` | `n` wins over `s` | BQ.test:21 |
| BQ.test:17 row b+n+s | BQ:19-22 read `n` before `s` | `n` wins over `s` | BQ.test:21 |
| BQ.test:18 row empty s | BQ:19 raw `query.s` (no firstValue) | empty value counts | BQ.test:21 |
| BQ.test:19 row array s | BQ:19 raw `query.s` | whole array value | BQ.test:21 |
| BQ.test:33 row set entry | BQ:36 set branch removed | | BQ.test:39 |
| BQ.test:34 row mine while set open | BQ:11 `s` not stripped | | BQ.test:39 |
| BQ.test:35 row shared while set open | BQ:11 `s` not stripped | | BQ.test:39 |
| BQ.test:36 row link while set open | BQ:11 `s` not stripped | | BQ.test:39 |
| BQ.test:37 row template while set open | BQ:11 `s` not stripped | | BQ.test:39 |
| BL.test:65 | BL:36 `set:` -> `named:` | | BL.test:65 |
| BL.test:70 test (group order) | BL:27 Build sets after Opened links | other order | BL.test:71 |
| BL.test:98 test, both rows | BL:78 `shared: mine` | | BL.test:99 |
| BL.test:99 | BL:78 `shared: mine` | | BL.test:99 |
| BL.test:102 test / :107 | BL:82 `setEntry(entry, false)` | | BL.test:107 |
| BL.test:224 test, :225 row drops | BL:99 keep every unlisted set | | BL.test:228 |
| BL.test:226 row keeps open set | BL:99 keepKey ignored | keepKey not honoured | BL.test:228 |
| BL.test:228 | BL:99 keepKey ignored | | BL.test:228 |
| BL.test:231 test / :233 | BL:99 mineKeys exclusion removed | | BL.test:233 |
| BL.test:287 test, :288, :289 rows | BL:133 a set is always shared | set in My sets labelled shared | BL.test:293 |
| BL.test:290, :291 rows | BL:133 a set is never shared | | BL.test:293 |
| BL.test:293 | BL:133 a set is always shared | | BL.test:293 |
| PK.test:27 test / :28 (pressed claim) | PK:31 `pressed = position === 1` | pressed by position, not active | PK.test:28 |
| PK.test:27 (label claim) | PK:32 label `${name}` | | PK.test:28 |
| PK.test:27 (dash claim) | PK:21 `strokeDasharray` removed | | PK.test:28 |
| PK.test:27 (unavailable disabled claim) | PK:40 `disabled={disabled}` | | PK.test:28 |
| PK.test:35 test / :36 | PK:40 `disabled={name === null}` | | PK.test:36 |
| PK.test:39 test / :40 | PK:27 removed, `(members ?? []).map` | empty group rendered | PK.test:40 |
| SO.test:67 test / :72 (parallel) | SO:37 members loaded one after another | sequential loads | SO.test:72 |
| SO.test:74 | SO:44 `failed` when more than 2 members | | SO.test:74 |
| SO.test:77 test / :79 | SO:43 unavailable members filtered out | | SO.test:79 |
| SO.test:80 | SO:40 unavailable position set to 3 | | SO.test:80 |
| SO.test:81 | SO:43-44 `active = members[0]` | active is simply position 1 | SO.test:81 |
| SO.test:84 test / :86 | SO:28 always `'mine'` | non-mine member added as mine | SO.test:86 |
| SO.test:92 test, :93, :94 rows, :97 | SO:45 mine flag inverted | | SO.test:97 |
| SO.test:100 test, :101 row 404 | SO:36 every failure `failed` | | SO.test:109 |
| SO.test:102, :103, :104 rows | SO:36 every failure `not-found` | | SO.test:109 |
| SO.test:109 | SO:36 every failure `failed` | | SO.test:109 |
| SO.test:112 test, :113 row all fail | SO:44 all failed -> `not-found` | all-failed reported not-found | SO.test:116 |
| SO.test:114 row one loads | SO:43 active only when member 1 loaded | | SO.test:116 |
| SO.test:116 | SO:44 all failed -> `not-found` | | SO.test:116 |
| SO.test:119 test / :126 | SO:35 abort check after set reply removed | | SO.test:126 |
| SO.test:127 | SO:35 aborted -> `failed` | | SO.test:127 |
| SO.test:130 test / :139 | SO:38 abort check after members removed | opened set after abort | SO.test:139 |
| SO.test:136 | SO:37 members get `AbortSignal.abort()` | | SO.test:136 |
| SO.test:140 | SO:37 members get a fresh signal | | SO.test:140 |
| SO.test:152 test / :154 | SO:62 unavailable member filtered out | | SO.test:154 |
| SO.test:160 test / :164 (saved text) | SO:57 list ignored | load-time text used | SO.test:164 |
| SO.test:160 (never the active member claim) | SO:62 active not filtered | active listed in both | SO.test:164 |
| SO.test:167 test / :170 | SO:57 listed entry taken without loaded | | SO.test:170 |
| SO.test:180 test / :181 | SO:86 no set -> no runs | | SO.test:181 |
| SO.test:187 test / :189 | SO:92 owner's shown run not pushed | | SO.test:189 |
| SO.test:198 test / :201 | SO:93 `continue` removed | member drawn twice | SO.test:201 |
| SO.test:210 test / :213 | SO:92 position = runs.length + 1 | | SO.test:213 |
| SO.test:216 test, :217 row non-member | SO:88 non-member shown drawn at 1 | | SO.test:220 |
| SO.test:218 row no shown | SO:85 no shown -> others' ok runs | | SO.test:220 |
| SO.test:220 | SO:88 non-member shown drawn at 1 | | SO.test:220 |
| AC:26 | PG:309 set success returns before `setLoadEnded` | | AC:26 |
| AC:30 | SO:92 owner's run not pushed | | AC:30 (test :34) |
| AC:31 | PG:206 `useSetRuns([], ...)` | | AC:31 (test :34) |
| AC:34 test / :38 | SO:96 other runs named `shown.name` | | AC:38 |
| AC:41 test / :43 | SO:92 owner's run not pushed | | AC:43 |
| AC:44 | line-chart.tsx:401 `>= 2` -> `>= 1` | | AC:44 |
| AC:47 test (keeps both drawn) | SO:62 filter `position !== 1` | | AC:30 (second call, test :47) |
| AC:51 | PK:39 `aria-pressed={false}` | | AC:51 |
| AC:55 test / :63 | SO:96 shown result drawn at members with no ok run | shown result under another member | AC:63 |
| AC:58 | SO:92 owner's run not pushed | | AC:58 |
| AC:61 | PK:39 `aria-pressed={false}` | | AC:61 |
| AS:77 | build-sets-routes.ts:53 reply status 200 | | AS:77 (test :155) |
| AS:83 | named-builds-routes.ts:55 reply status 200 | | AS:83 (test :155) |
| AS:101 | PG:309 set success returns before `setLoadEnded` | | AS:101 (test :117) |
| AS:104 (`expectSetUrl`, called by :117, :135, :191, :237) | BQ:36 set branch removed | | AS:104 in each |
| AS:104 (called by :270, :281, the "keeps ?s=" claims) | PG:431 guard -> `\|\| openSetRef.current !== null` | URL moves to `?n=` | AS:104 in each |
| AS:117 test / :122 | PG:344 `editText` removed | | AS:122 |
| AS:123 | PG:345 duration not set | | AS:123 |
| AS:124 | PG:352 set entry not added | | AS:124 |
| AS:125 | PG:469 `selected={selected}` | | AS:125 |
| AS:126 | PG:352 members not added | | AS:126 |
| AS:127 | PK:32 label `${name}` | | AS:127 |
| AS:128 | PK:39 `aria-pressed={false}` | | AS:128 |
| AS:129 | PK:39 `aria-pressed={true}` | | AS:129 |
| AS:132 (runs every member once) | SO:62 active not filtered | active run twice | AS:132 |
| AS:135 test / :139 | BL:78 `shared: mine` | | AS:139 |
| AS:144 | PG:382 no confirm for set entries | | AS:144 |
| AS:146 | PG:382 cancel ignored for set entries | | AS:146 |
| AS:149 | PK:39 `aria-pressed={false}` | | AS:149 |
| AS:150 | PG:344 `editText` removed | | AS:150 |
| AS:151 | PG:469 `selected={selected}` | | AS:151 |
| AS:155 test / :161 | PK:40 `disabled={disabled}` | | AS:161 |
| AS:162 | PK:32 unavailable label `${position}. ` | | AS:162 |
| AS:163 | SO:92 owner's run not pushed | | AS:163 |
| AS:164 | PG:206 `useSetRuns([], ...)` | | AS:164 |
| AS:171 test (both rows) / :174 | PG:312 `LOAD_ERRORS` for sets | | AS:174 |
| AS:175 | PG:312 failed set link never ends the load | | AS:175 |
| AS:179 test / :185 | PG:400 `SET_LOAD_ERRORS` for a choice | | AS:185 |
| AS:186 | PG:400 failed choice shows the first template | link fallback applied to a choice | AS:186 |
| AS:191 test / :195 | PG:206 `useSetRuns([], ...)` | | AS:195 |
| AS:200 | PG:362 no confirm on switch | | AS:200 |
| AS:201 | PG:362 confirm result ignored | | AS:201 |
| AS:205 | PG:363 active not updated | | AS:205 |
| AS:206 | PK:39 `aria-pressed={true}` | | AS:206 |
| AS:207 | PG:344 `editText` removed | | AS:207 |
| AS:208 | PG:345 duration set only when no set is open | | AS:208 |
| AS:211 | use-set-runs.ts:115 `answers.clear()` on every `setMembers` | | AS:211 |
| AS:214 test / :217 | PG:206 `useSetRuns([], ...)` | | AS:217 |
| AS:221 | PG:333 `setOpenSet(null)` removed | | AS:221 |
| AS:222 | BQ:11 `s` not stripped | | AS:222 |
| AS:225 test / :230 | PG:424 copy URL not replaced while a set is open | | AS:230 |
| AS:231 | PG:421 `setOpenSet(null)` removed | | AS:231 |
| AS:234 | PK:32 label `${name}` | | AS:234 |
| AS:237 test / :249 | PG:420 sameInput ignored while a set is open | copy selected on a stale reply | AS:249 |
| AS:250 | PG:419-420 entry added only when sameInput | | AS:250 |
| AS:262 | PG:352 members not added | | AS:262 (test :270) |
| AS:264 | PG:211 `selectedEntry` from the select value | | AS:264 |
| AS:270 test / :276 | PG:430 saved version not stored | | AS:276 |
| AS:281 test / :290 | PK:39 `aria-pressed={false}` | | AS:290 |
| AS:296 | PG:430 saved version not stored | left member keeps its load-time text | AS:296 |
| AS:301 test / :306 | BL:78 `shared: mine` | | AS:306 |
| AS:311 | PG:274 `MY_SETS_STORAGE_KEY` events ignored | | AS:311 |
| AS:311 (keeps the open set claim) | PG:278 keepKey `null` | | AS:311 |
| AS:314 test / :319 | build-input.tsx:83 picker slot removed | | AS:319 |
| AS:328 (layout poll; not printed by the tool) | workbench.module.css:140 `max-width` removed | | AS:328 |
| AS:333 test / :344 | BQ:20 `s` never read | base behavior | AS:344 |
| AS:345 | PG:196 set load not counted in flight | | AS:345 |
| AS:351 | SO:33-38 signal ignored (fresh signals, no checks) | no abort support | AS:351 |
| AS:352 | SO:34 `loadSet` given a fresh signal | | AS:352 |
| AS:353 | SO:33,35,38 throw AbortError instead of `aborted` | reject instead of droppable result | AS:353 |
| AS:356 test / :366 | SO:37 sequential member loads | | AS:366 |
| AS:370 | SO:37 `loadMember` given a fresh signal | | AS:370 |
| AS:372 | SO:33,35,38 throw AbortError | | AS:372 |

Notes: the AS:328 layout poll is a multi-line statement `mutation-items.sh` does not print; it is listed and checked anyway. One exploratory run in the scratch added a temporary `console.log` to the spec and `set-open.ts` to see why a narrower signal break left AS:351 passing (a member `fetch` given the already aborted signal makes no request), then was reset like every break.

## Codegen, build, lint

- codegen: not set.
- build (`link-node-modules.sh . && npx next build`): compiled, `/apps/aoe4-build-order` SSG.
- lint (`npx tsc --noEmit && npm run lint:dup`): 0 type errors, jscpd 0 clones in both configs.
- unit: see Tests. No stage skipped; both new spec files ran and passed.
- `git diff --stat origin/main`: 15 files, only those above; no tool-made changes to revert. `workbench.module.css` is not named by the ticket; it holds the picker label truncation that keeps the run bar within 40% at 1200 px (bar content 264 px of 800 with three long member names; it was 325 px, scrolling inside the bar, before the truncation).

## Invariant check

- A1, A2, A3: upheld; no game number, spend or simulation code touched.
- S1-S3: no shared site code touched.

## Unverified assumptions

None added. The new code relies on SGS-224's `loadBuildSet` / `readMySets` and SGS-222's `useSetRuns` as merged; unit tests fake `loadBuildSet`/`loadNamedBuild` (already listed in the ticket). The acceptance specs exercise the real ones.

## Out-of-scope findings

- None blocking. Observation: after a member switch the auto-run posts the new active member's text even when `useSetRuns` already has its result (the two caches are separate), so a switch costs one simulate request for the newly active member; the ticket only forbids a request for a member that stays inactive, which holds.

## Verdict
verdict: needs_review
tip: ada0ea800d1dc67a5b2c14c4ece8e3714e2a07d6
