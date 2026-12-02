# SGS-225 implementer 11 (Rework 1, review)

- Ticket: SGS-225 (Feature, risk high), Rework 1 from `reports/SGS-225-review-10.md`.
- Branch: `sgs-225-open-build-set`. Tip: `abe36787967701c730109dc3da9ee8f06c30ce55` (one commit on top of bbdb86f).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-225-open-build-set`. `checkout.sh task` reused it at bbdb86f. The checkout has no `origin/sgs-225-open-build-set` ref, so the own-commit check was skipped (common.md Checkouts, Skips). The tip was unchanged by the call.
- Base: `origin/main`.

## Rework 1 fix applied

- Done: `workbench.module.css:139`: `.memberPicker` is now `flex: 1 1 32rem` (was `18rem`). I added the `member labels` test in `acceptance/aoe4-build-sets.spec.ts:379`. It runs at `MIN_SUPPORTED_VIEWPORT` with a set of `Fast castle`, `MISSING_ID` and `Feudal rush`, built through `createNamedFixture` and `createSetAs`. One `expect.poll` over `readPicker` asserts `barShare: true` and that `cut` is `false` for all three members. I ticked the box in the ticket.

## Files touched

- `components/apps/aoe4-build-order/workbench.module.css`: the picker's flex basis goes from 18rem to 32rem.
- `acceptance/aoe4-build-sets.spec.ts`: new test "at 1200 px a set of short names around an unavailable member cuts no name and keeps the run bar within its share".

## Tests

- `npx playwright test acceptance/aoe4-build-sets.spec.ts`, as one `run.sh` command: `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-build-sets.spec.ts`. Result: 18 passed, 0 failed, 0 skipped. This is the whole edited spec file, including the new test.
- `npm test`: 106 files passed and 1 skipped (the pre-existing live blob test, REPO.md Tooling gaps). 3453 tests passed, 15 skipped.
- Invariant the new test encodes: at the minimum supported width, a set with no long member does not squeeze the picker onto the select's row. No name that fits is cut (Re-spec 2: no fixed clip at any width), and the run bar stays within 40% of the viewport height.
- I edited no pre-existing test.

## Doc claims

- No doc or comment sentence added or changed. `docs/aoe4-build-order-ui.md` says the picker "sits in the run bar right after the select". That is still true in DOM and Tab order. Its long-label sentences ("a name that fits shows in full at any width") are now true for short sets as well.

## Pinned outputs

None.

## Mutation checks

Built from: `at abe36787967701c730109dc3da9ee8f06c30ce55 fa0d5fda7961697e`. I ran it again at the final tip and the hash is unchanged.

What was re-run this pass:
- Every item in the new test.
- Every item whose line moved: the `leaving while a set loads` describe, shifted by +16 lines and with its text unchanged.
- The two older rows whose break edits `workbench.module.css:139`, the line this pass changed.

Every other row is carried over from `SGS-225-implementer-9.md` (`at bbdb86f… ebaf6c1aa6709423`). Those items' files, lines and text are unchanged, and so are the production lines they break.

Where the checks ran:
- Scratch `mutate-SGS-225`, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SGS-225 sgs-225-open-build-set sgs-225-open-build-set` at abe3678.
- The task checkout was clean (empty status listing), so nothing was copied in.
- Provisioning: `bash .../bin/link-node-modules.sh .` (the repo's lockfile install) and `npm run acceptance:setup`. Codegen is not set.
- Each break: edit, then one `run.sh <scratch>` command: `link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-build-sets.spec.ts -g '<test>' --retries=0`. After each break, `git checkout -- <file>` and `git diff --exit-code` (clean every time).
- Then `checkout.sh remove` (removed).

`tree-record.sh` on the task checkout:
- Before the scratch: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After the remove: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- They match.

Paths:
- BQ = `components/apps/aoe4-build-order/build-query.ts`, BL = `build-library.ts`, SO = `set-open.ts`, PK = `set-member-picker.tsx`, CSS = `workbench.module.css`
- PG = `pages/apps/aoe4-build-order.tsx`, BR = `lib/aoe4-build-order/builds-routes.ts`
- AS = `acceptance/aoe4-build-sets.spec.ts`, AC = `acceptance/aoe4-build-sets-compare.spec.ts`, H = `acceptance/helpers.ts`
- `*.test.ts` files are abbreviated the same way.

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
| PK.test:34 test / :35 (pressed claim) | PK:31 `pressed = position === 1` | pressed by position, not active | PK.test:35 |
| PK.test:34 (position label claim) | PK:49 prefix text `''` | | PK.test:35 |
| PK.test:34 (dash claim) | PK:21 `strokeDasharray` removed | | PK.test:35 |
| PK.test:34 (unavailable disabled claim) | PK:41 `disabled={disabled}` | | PK.test:35 |
| PK.test:34 (unavailable text) | PK:32 `name ?? ''` | | PK.test:35 |
| PK.test:42 test / :45 (title) | PK:42 `title={label.slice(0, 40)}` | cut title | PK.test:45 |
| PK.test:42 / :45 (aria-label) | PK:43 `aria-label` removed | | PK.test:45 |
| PK.test:48 test / :49 | PK:41 `disabled={name === null}` | | PK.test:49 |
| PK.test:52 test / :53 | PK:27 removed, `(members ?? []).map` | empty group rendered | PK.test:53 |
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
| AC:51 | PK:40 `aria-pressed={false}` | | AC:51 |
| AC:55 test / :63 | SO:96 shown result drawn at members with no ok run | shown result under another member | AC:63 |
| AC:58 | SO:92 owner's run not pushed | | AC:58 |
| AC:61 | PK:40 `aria-pressed={false}` | | AC:61 |
| H:471 (`createNamedFixture` 201 check) | BR:163 named create answers 200 | | H:471 |
| H:477 (`createSetAs` 201 check) | BR:163 set create answers 200 | | H:477 |
| AS:90 (`openSetLink` status) | PG:309 set success returns before `setLoadEnded` | | AS:90 (test :106) |
| AS:93 (`expectSetUrl`, called by :106, :124, :181, :228) | BQ:36 set branch removed | | AS:93 via :119, :141, :199, :242 |
| AS:93 (called by :261, :272, the "keeps ?s=" claims) | PG:431 guard -> `\|\| openSetRef.current !== null` | URL moves to `?n=` | AS:93 via :269, :288 |
| AS:106 test / :111 | PG:344 `editText` removed | | AS:111 |
| AS:112 | PG:345 duration not set | | AS:112 |
| AS:113 | PG:352 set entry not added | | AS:113 |
| AS:114 | PG:469 `selected={selected}` | | AS:114 |
| AS:115 | PG:352 members not added | | AS:115 |
| AS:116 | PK:49 prefix text `''` | | AS:116 |
| AS:117 | PK:40 `aria-pressed={false}` | | AS:117 |
| AS:118 | PK:40 `aria-pressed={true}` | | AS:118 |
| AS:121 (runs every member once) | SO:62 active not filtered | active run twice | AS:121 |
| AS:124 test / :128 | BL:78 `shared: true` | set in My sets labelled shared | AS:128 |
| AS:133 | PG:382 no confirm for set entries | | AS:133 |
| AS:135 | PG:382 cancel ignored for set entries | | AS:135 |
| AS:138 | PK:40 `aria-pressed={false}` | | AS:138 |
| AS:139 | PG:344 `editText` removed | | AS:139 |
| AS:140 | PG:469 `selected={selected}` | | AS:140 |
| AS:144 test / :150 | PK:41 `disabled={disabled}` | | AS:150 |
| AS:151 | PK:49 prefix text `''` | | AS:151 |
| AS:152 | SO:92 owner's run not pushed | | AS:152 |
| AS:153 (the others draw) | PG:206 `useSetRuns([], ...)` | | AS:153 |
| AS:154 (draws nothing) | SO:96 `else` draws the shown result at a member with no ok run | draw something at every position | AS:154 |
| AS:161 test (both rows) / :164 | PG:312 `LOAD_ERRORS` for sets | | AS:164 (both rows) |
| AS:165 (runs the default build) | PG:312 failed set link never ends the load | | AS:165 (both rows) |
| AS:169 test / :175 | PG:400 `SET_LOAD_ERRORS` for a choice | | AS:175 |
| AS:176 | PG:400 failed choice shows the first template | link fallback applied to a choice | AS:176 |
| AS:181 test / :185 | PG:206 `useSetRuns([], ...)` | | AS:185 |
| AS:190 | PG:362 no confirm on switch | | AS:190 |
| AS:191 | PG:362 confirm result ignored | | AS:191 |
| AS:195 | PG:363 active not updated | | AS:195 |
| AS:196 | PK:40 `aria-pressed={true}` | | AS:196 |
| AS:197 | PG:344 `editText` removed | | AS:197 |
| AS:198 | PG:345 duration set only when `openSetRef.current === null` | | AS:198 |
| AS:201 (without re-running one that stays) | use-set-runs.ts:114 `answers.clear()` on every `setMembers` | | AS:201 |
| AS:204 test / :207 | PG:206 `useSetRuns([], ...)` | | AS:207 |
| AS:211 (no picker) | PG:333 `setOpenSet(null)` removed | | AS:211 |
| AS:212 (template's run with bare keys) | SO:86 no set -> `NO_RUNS` | | AS:212 |
| AS:213 (s gone) | BQ:11 `s` not stripped | | AS:213 |
| AS:216 test / :221 | PG:424 copy URL replaced only when no set is open | | AS:221 |
| AS:222 | PG:421 `setOpenSet(null)` removed | | AS:222 |
| AS:225 (set still opens with its members) | PK:49 prefix text `''` | | AS:225 |
| AS:228 test / :240 | PG:420 sameInput ignored while a set is open | copy selected on a stale reply | AS:240 |
| AS:241 | PG:419-420 entry added only when sameInput | | AS:241 |
| AS:253 | PG:352 members not added | | AS:253 (test :261) |
| AS:255 | PG:211 `selectedEntry` from the select value | | AS:255 |
| AS:261 test / :267 | PG:430 saved version not stored | | AS:267 |
| AS:272 test / :281 | PK:40 `aria-pressed={false}` | | AS:281 |
| AS:287 | PG:430 saved version not stored | left member keeps its load-time text | AS:287 |
| AS:292 test / :297 | BL:78 `shared: true` | | AS:297 |
| AS:302 | PG:274 `MY_SETS_STORAGE_KEY` events ignored | | AS:302 |
| AS:302 (keeps the open set claim) | PG:278 keepKey `null` | | AS:302 |
| AS:341 test / :346 | build-input.tsx:83 picker slot removed | | AS:346 |
| AS:349-361 poll (one line, cut) | CSS:163 `white-space: normal` | labels wrap | AS:353 (`oneLine`, `cut`, `barShare` false) |
| AS:349-361 poll (ellipsis) | CSS:162 `text-overflow: clip` | | AS:353 (`ellipsis` false) |
| AS:349-361 poll (whole prefix) | CSS:155 prefix `flex: 0 1 auto; min-width: 0; overflow: hidden` | prefix cut | AS:353 (`prefixWhole` false) |
| AS:349-361 poll (swatch inside prefix) | CSS:155 prefix `max-width: 12px; overflow: hidden` | swatch cut | AS:353 (`prefixWhole` false) |
| AS:349-361 poll (third of the picker) | CSS:149 `max-width: calc(100% / 3)` removed | | AS:353 (`withinThird` false) |
| AS:349-361 poll (full label on hover) | PK:42 `title` removed | | AS:353 (`title` "") |
| AS:349-361 poll (aria-label) | PK:43 `aria-label` removed | | AS:353 (`ariaLabel` null) |
| AS:349-361 poll (cut only from the picker's own width) | CSS:139 picker `flex: none` (re-run this pass) | | AS:353 (`cut` false) |
| AS:362 test / :367 | build-input.tsx:83 picker slot removed | | AS:367 |
| AS:368 (2-character name not cut) | CSS:139 picker `flex: 0 1 0` (re-run this pass) | picker given no room | AS:368 |
| AS:370-376 poll (1800 px fits in full) | CSS:163 add `max-width: 8rem` to `.memberName` | fixed rem clip | AS:376 (`cut` true, `widerThan8rem` false) |
| AS:379 test, :386-392 poll (cuts no name) | CSS:139 `flex: 1 1 18rem` (the tip before this fix) | picker shares the select's row (fixed clip) | AS:392 (`cut` true, true, true) |
| AS:386-392 poll (keeps the run bar within its share) | CSS:139-140 add `min-height: 12rem` to `.memberPicker` | | AS:392 (`barShare` false) |
| AS:385 | PK:30 `members.filter((m) => m.name !== null).map` (unavailable member not rendered) | | AS:385 (count 2) |
| AS:397 test / :408 | BQ:20 `s` never read (condition `set === '\u0000'`) | base behavior | AS:408 |
| AS:409 | PG:196 `initialQuery.kind !== 'set'` added (set load not counted in flight) | | AS:409 |
| AS:415 | SO:32-33 signal replaced by a fresh one (no abort checks reach) | no abort support | AS:415 |
| AS:416 | SO:34 `loadSet` given a fresh signal | | AS:416 |
| AS:417 (no console error) | SO:33,35,38 throw `AbortError` | reject instead of droppable result | AS:417 |
| AS:420 test / :430 | SO:37 sequential member loads (`for … await`) | | AS:430 |
| AS:434 | SO:37 `loadMember` given a fresh signal | | AS:434 |
| AS:436 (no console error) | SO:33,35,38 throw `AbortError` | | AS:436 |

Notes:
- `mutation-items.sh` does not print the multi-line poll statements (AS:349-361, AS:370-376, AS:386-392) or the helper assertions (AS:90, AS:93, H:471, H:477). I listed and checked them anyway.
- Under the same `flex: none` break, the 18rem break and the `flex: 0 1 0` break, the new test fails at AS:392 and the two older label tests fail at their own lines (AS:353, AS:368). Each break was run with the tests it targets.
- A first try at a `barShare` break, `flex-direction: column` on the picker, left the bar within 40%. I replaced it with the `min-height` break listed above, which fails the `barShare` field alone.

## Codegen, build, lint

- codegen: not set.
- build (`link-node-modules.sh . && npx next build`): compiled. `/apps/aoe4-build-order` is SSG.
- lint (`npx tsc --noEmit && npm run lint:dup`): 0 type errors, and jscpd found 0 clones.
- unit: see Tests.
- `git diff --stat bbdb86f HEAD`: the 2 files above, and nothing changed by a tool.
- No stage was skipped, and every acceptance spec I edited was run.

## Invariant check

- A1, A2, A3: upheld. The change is one CSS layout value and one spec. It touches no game number, spend or simulation path.
- S1-S3: no shared site code touched.

## Unverified assumptions added

None.

## Out-of-scope findings

None new. Review 10's non-blocking notes stand: the unused swatch `data-testid`/`data-dash`, `createSetAs` versus `postBuildSet`, and `withRereadMyBuilds` resetting `loaded`.

## Verdict
verdict: needs_review
tip: abe36787967701c730109dc3da9ee8f06c30ce55
