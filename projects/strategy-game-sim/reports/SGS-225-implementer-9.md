# SGS-225 implementer 9

- Ticket: SGS-225 (Feature, risk high), pass after Re-spec 2 (2026-12-01).
- Branch: `sgs-225-open-build-set`, tip `bbdb86fda30f30ff44f67fe4c15df400d8679844`.
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-225-open-build-set`.
- Base: `origin/main`. The branch is based on 74a61d7. `origin/main` has since moved one unrelated commit (fecbce7, a prebuilt-build data check). Nothing conflicts and no merge was needed for this pass.
- `checkout.sh task` reused the checkout at ada0ea8. There was no `origin/sgs-225-open-build-set` ref, so the own-commit check is skipped (common.md Skips).

Work this pass, on top of ada0ea8, which Re-spec 2 says still stands:
1. Picker long-label rule (Re-spec 2). The fixed `max-width: 8rem` clip is removed. Each button is capped at a third of the picker. Only the name shrinks and gets the ellipsis. The swatch and `<position>. ` sit in a prefix span that never shrinks. The full label is in both `title` and `aria-label`.
2. Review 6 finding 1. The unavailable member's "draws nothing" claim is now asserted (`m2:population` count 0).
3. Review 6 finding 2. The template-choice test now asserts the template's run is drawn with bare keys. It is renamed to say only what it checks, and the picker check runs first so each check has its own break.
4. Review 6 finding 3. The fixture writes are now shared: `createNamedFixture` and `createSetAs` in `acceptance/helpers.ts`. `createSetFixture` is built on them, and the spec's local `createNamed`/`postSet` are deleted.
5. Docs. The "For either key" sentence is fixed, and the long-label rule is added to the Build sets section.
6. The old run-bar-share spec is replaced by two long-label specs at 1200 and 1800 px. A static-render unit test covers `title`/`aria-label` with a 100-character name.

Commits this pass: 35bf9f5, 23f1b39, fd16604, bbdb86f.

## Files touched (this pass)

- `components/apps/aoe4-build-order/set-member-picker.tsx`: adds the prefix span (swatch + `<position>. `), the name span, `aria-label`, and the module classes.
- `components/apps/aoe4-build-order/workbench.module.css`: adds `.memberPicker`, `.memberButton` (a third of the picker at most, can shrink), `.memberPrefix` (never shrinks) and `.memberName` (ellipsis only on overflow, no fixed width).
- `components/apps/aoe4-build-order/set-member-picker.test.ts`: adds a test that a `SAVED_NAME_MAX_CHARS` name's full label is in `title` and `aria-label`.
- `acceptance/helpers.ts`: adds `createNamedFixture` and `createSetAs`; `createSetFixture` now uses them.
- `acceptance/aoe4-build-sets.spec.ts`: uses the shared fixture helpers, adds the `m2` count 0 and template bare-key assertions, renames one test, and adds the `member labels` describe (1200 and 1800 px specs).
- `docs/aoe4-build-order-ui.md`: fixes the "For `n` or `b`" sentence and adds the picker long-label rule.

## Tests

- Unit: `npx vitest run components/apps/aoe4-build-order/set-member-picker.test.ts` gave 4/4 passed. Full `npm test` gave 106 files passed, 1 skipped (the pre-existing live blob test, REPO.md Tooling gaps), 3453 tests passed and 15 skipped.
- Acceptance spec files I edited. Each was run alone with setup first, in one `run.sh` call:
  - `acceptance/aoe4-build-sets.spec.ts` and `acceptance/aoe4-build-sets-compare.spec.ts` (the compare spec is unedited but uses `createSetFixture`). Command: `bash /home/choin/git/code-factory/scripts/run.sh <checkout> "bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 560 npx playwright test acceptance/aoe4-build-sets.spec.ts acceptance/aoe4-build-sets-compare.spec.ts --reporter=line"`. Result at bbdb86f: 21 passed (17 + 4), none skipped.
- Invariants the new tests encode:
  - A picker label never wraps.
  - Only the name is cut, with an ellipsis, and only on overflow. A 2-character name is not cut. At 1800 px a name wider than 8rem that fits its third is shown in full.
  - No button exceeds a third of the picker.
  - The prefix (which holds the swatch) is never cut.
  - `title` and `aria-label` hold the full label.
  - The run bar stays within 40% of an 800 px viewport at 1200 px with three 100-character names.

Pre-existing tests edited: none outside this ticket's own files. `aoe4-build-sets.spec.ts` and `set-member-picker.test.ts` are this branch's new files.

## Doc claims

- `docs/aoe4-build-order-ui.md`: "For `n` or `b`, an unknown or malformed id shows `That saved build was not found. Showing the default build.`". This holds: `pages/apps/aoe4-build-order.tsx:312` uses `LOAD_ERRORS` only when `query.kind !== 'set'`.
- "A label stays on one line." `workbench.module.css` `.memberName { white-space: nowrap }`, and the prefix uses `white-space: pre`.
- "Each button is at most a third of the picker's width". `.memberPicker > button.memberButton { max-width: calc(100% / 3) }`.
- "when a name does not fit its button only the name is cut, ending in an ellipsis". `.memberName { min-width: 0; overflow: hidden; text-overflow: ellipsis }` is the only shrinking child.
- "the swatch and `<position>. ` are never cut". `.memberPrefix { flex: none }` holds both (`set-member-picker.tsx:47-50`).
- "a name that fits shows in full at any width". No width cap is set on `.memberName`; only overflow cuts it. The 1800 px spec checks this.
- "The button's hover title and accessible name hold the full label `<position>. <name>`." `set-member-picker.tsx:42-43` (`title={label}`, `aria-label={label}`, `label = `${position}. ${shownName}``).

## Pinned outputs

None.

## Mutation checks

Built from: `at bbdb86fda30f30ff44f67fe4c15df400d8679844 ebaf6c1aa6709423`. This is the final tip. I ran it again at handoff and the hash is unchanged.

The items carried over from `SGS-225-implementer-5.md` (`at ada0ea8… 7b4f519c0602527b`) are `build-query.test.ts`, `build-library.test.ts`, `set-open.test.ts` and `aoe4-build-sets-compare.spec.ts`. Their files, lines and text are unchanged, and so are the production lines they break (`pages/apps/aoe4-build-order.tsx`, `set-open.ts`, `build-query.ts`, `build-library.ts`). Their rows below are carried over as is. The exception is AC:51 and AC:61, whose break line in `set-member-picker.tsx` moved; I re-ran both.

Every item in `aoe4-build-sets.spec.ts` (all lines moved) and `set-member-picker.test.ts` was re-run this pass.

Where the checks ran:
- Scratch `mutate-SGS-225`, created with `checkout.sh scratch … mutate-SGS-225 sgs-225-open-build-set sgs-225-open-build-set`. It was created once at 35bf9f5 and once at 23f1b39 (the task checkout was clean each time).
- My later spec commits (fd16604, bbdb86f) were copied into the scratch and committed there with an explicit path. The scratch tree hash then equalled the task tip's: `302aeb4c9b95af3b735d67bd01f59b94a9d84dec` in both.
- Provisioning in the scratch: `link-node-modules.sh .` (the repo's lockfile install) and `npm run acceptance:setup`. No codegen is set.
- Each break: edit, then run (`npx vitest run <file>`, or the single-file playwright command with `link-node-modules.sh . && npm run acceptance:setup &&` first, filtered with `-g` to the tests concerned), then `git checkout -- <file>` and `git diff --exit-code` (clean after every break).

`tree-record.sh` on the task checkout:
- Before the second scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After `checkout.sh remove`: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- They match. The first scratch round also showed the same record before and after.

Paths:
- BQ = `components/apps/aoe4-build-order/build-query.ts`
- BL = `build-library.ts`
- SO = `set-open.ts`
- PK = `set-member-picker.tsx`
- CSS = `workbench.module.css`
- PG = `pages/apps/aoe4-build-order.tsx`
- BR = `lib/aoe4-build-order/builds-routes.ts`
- Test files are abbreviated the same way (`*.test.ts`).
- AS = `acceptance/aoe4-build-sets.spec.ts`, AC = `acceptance/aoe4-build-sets-compare.spec.ts`, H = `acceptance/helpers.ts`.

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
| AC:51 | PK:40 `aria-pressed={false}` (re-run) | | AC:51 |
| AC:55 test / :63 | SO:96 shown result drawn at members with no ok run | shown result under another member | AC:63 |
| AC:58 | SO:92 owner's run not pushed | | AC:58 |
| AC:61 | PK:40 `aria-pressed={false}` (re-run) | | AC:61 |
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
| AS:349-361 poll (cut only from the picker's own width) | CSS:139-140 picker `flex: none` | | AS:353 (`cut` false) |
| AS:362 test / :367 | build-input.tsx:83 picker slot removed | | AS:367 |
| AS:368 (2-character name not cut) | CSS:139 picker `flex: 0 1 0` | picker given no room | AS:368 |
| AS:370-376 poll (1800 px fits in full) | CSS:163 add `max-width: 8rem` to `.memberName` | fixed rem clip | AS:376 (`cut` true, `widerThan8rem` false) |
| AS:381 test / :392 | BQ:20 `s` never read | base behavior | AS:392 |
| AS:393 | PG:196 set load not counted in flight | | AS:393 |
| AS:399 | SO:33-38 signal ignored (fresh signals, no checks) | no abort support | AS:399 |
| AS:400 | SO:34 `loadSet` given a fresh signal | | AS:400 |
| AS:401 (no console error) | SO:33,35,38 throw AbortError | reject instead of droppable result | AS:401 |
| AS:404 test / :414 | SO:37 sequential member loads | | AS:414 |
| AS:418 | SO:37 `loadMember` given a fresh signal | | AS:418 |
| AS:420 (no console error) | SO:33,35,38 throw AbortError | | AS:420 |

Notes:
- `mutation-items.sh` does not print the multi-line poll statements (AS:349-361, AS:370-376) or the helper assertions (AS:90, AS:93, H:471, H:477). They are listed and checked anyway.
- While building the table I removed assertions and fields that no break could fail:
  - two length preconditions on names whose length is fixed by how they are built;
  - the `editorUnderBar` and `sideways` fields (a picker change cannot cause either);
  - a separate `swatchWhole` field. The swatch sits inside the prefix, so `prefixWhole` covers it; see the swatch row.

## Codegen, build, lint

- codegen: not set.
- build (`link-node-modules.sh . && npx next build`): compiled; `/apps/aoe4-build-order` is SSG.
- lint (`npx tsc --noEmit && npm run lint:dup`): 0 type errors, and jscpd found 0 clones in both configs.
- unit: see Tests. No stage was skipped, and no acceptance spec went unrun.
- `git diff --stat ada0ea8 HEAD`: 6 files, all listed above. No tool-made changes. `git diff --stat origin/main` also shows `lib/aoe4-build-order/builds.test.ts`. That file is main's newer commit fecbce7, not this branch; `git diff origin/main...HEAD` has 15 files, none of them that one.
- Layout seen in screenshots taken during development: at 1200 px the picker sits on the duration row with all three labels on one line, and only the long names are cut. At 1800 px, `2. Fast castle into knights` shows in full and the 100-character name is cut at its third.

## Invariant check

- A1, A2, A3: upheld. No game number, spend or simulation code was touched; the CSS widths are layout only.
- S1-S3: no shared site code touched.

## Unverified assumptions

None added. The picker CSS relies on Chromium's flex layout, which the acceptance specs exercise directly; nothing in the unit tests fakes it.

## Out-of-scope findings

- The swatch still carries `data-testid="set-member-swatch"` and `data-dash`, and no test reads them now. They are harmless, and I left them unchanged.
- Carried over from review 6 (non-blocking): `withRereadMyBuilds` (`pages/apps/aoe4-build-order.tsx:290`). A My builds write in another tab resets `loaded` on mine entries other than the selected one. A member that was version-saved and then left falls back to its open-time text.

## Verdict
verdict: needs_review
tip: bbdb86fda30f30ff44f67fe4c15df400d8679844
