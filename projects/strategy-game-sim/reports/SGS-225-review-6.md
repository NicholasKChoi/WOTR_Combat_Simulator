# SGS-225 review 6

- Ticket: SGS-225 (Feature, risk high), branch `sgs-225-open-build-set`, tip ada0ea800d1dc67a5b2c14c4ece8e3714e2a07d6
- Base: `origin/main` 74a61d7f2d79dba7becc58eb64f38667372a4349 (not stacked). Full review (first review of this ticket, no delta mode).
- Scratch: `worktrees/review-sgs-225-open-build-set` (removed after this report).

## Blocking findings

1. `acceptance/aoe4-build-sets.spec.ts:155` - test - The test is named "...shows disabled as unavailable and draws nothing, while the others draw", and criterion 15 says the unavailable member "draws no line". No assertion checks that position 2 draws nothing. The test asserts only `population` (:163) and `m3:population` (:164). Commit 5b5cf97 removed the `m2:population` count-0 assertion. - The name claims a check the test does not make, so a page that draws a line for an unavailable member passes. - Direction: after :164 add `await expect(populationLines(page, 'm2:population')).toHaveCount(0)`. The precondition is that :164 has already seen the `m3` line, so the charts are drawn. The break it fails on is `components/apps/aoe4-build-order/set-open.ts:96`: draw the shown result at a member that has no `ok` run (`else runs.push({ position: member.position, name: shown.name, result: shown.result })`), which is the realistic "draw something at every position" alternative. Under that break `population` and `m3:population` still count 1 each, so the new line fails first: the `m2` count goes from 0 to 1.
2. `acceptance/aoe4-build-sets.spec.ts:214` - test - The test is named "choosing a template closes the set: no picker, one run with bare keys, and s gone from the URL", and criterion 16 requires "one run drawn with bare data keys". After the template choice (:220) the test asserts only the picker (:221) and the URL (:222). Commit 5b5cf97 removed the `population`/`m2:population` assertions. - The "one run with bare keys" claim is unchecked. A page that hides the picker but keeps the set open would leave the template's run with no owning member, so it would draw no charts at all, and this test would still pass. - Direction: between :220 and :221 add `await expect(populationLines(page, 'population')).toHaveCount(1)`. It fails when `pages/apps/aoe4-build-order.tsx:333` (`setOpenSet(null)` in `showEntry`) is removed: the set stays open, the template's shown result belongs to no member, `chartRunList` returns no runs and `Results` does not render, so the count goes from 1 to 0. It must sit before the picker check so it is the first assertion to fail. :217 already shows that `m2:population` was drawn before the choice. If no break can fail a separate "one run" (`m2` count 0) assertion after the close, rename the test to "...no picker, the template's run drawn with bare keys, and s gone from the URL" rather than adding an assertion that cannot fail.
3. `acceptance/aoe4-build-sets.spec.ts:75-85` - convention - `postSet` (:75-79) repeats the set POST with the client header that `createSetFixture` makes inline at `acceptance/helpers.ts:477-478`. `createNamed` (:81-85) repeats the post, 201 check and id read in the `createSetFixture` loop (`acceptance/helpers.ts:472-475`). - Two copies of the fixture writes now live in one diff and can drift: status, timeout, header. The exemplar `acceptance/aoe4-chart-views.spec.ts` takes shared setup from `acceptance/helpers.ts`. - Direction: export one named-build create and one set create, each spending a client, from `acceptance/helpers.ts`, for example `createNamedFixture(request, body, client)` and `createSetAs(request, members, client, name = FIXTURE_SET_NAME)`. Build `createSetFixture` on them and import them in the spec in place of the local `createNamed`/`postSet`.

## Acceptance criteria

1. `initialBuildQuery` / `nextBuildQuery` - pass. `build-query.ts:19-20,35-36`. Rows at `build-query.test.ts:15-19,33-37`, each with a failing break in the record (`s` losing to `n`, `s` kept on a non-set choice).
2. `entryKey.set`, group order, set label, `setEntry`/`mySetEntries` - pass. `build-library.ts:27,36,77-83,133`; tests at `build-library.test.ts:65,70,98,102,287`.
3. A member in My builds is `mine`, any other is `shared` - pass. `set-open.ts:28`; `set-open.test.ts:84`.
4. Parallel member loads, position order, first loaded member active - pass. `set-open.ts:37,39-44`; `set-open.test.ts:67,77` (break: sequential loads; break: `active = members[0]`).
5. 404 gives not-found; other failures give failed; all members failed gives failed; one member loaded opens - pass. `set-open.ts:36,44`; `set-open.test.ts:100,112`.
6. An abort before the set reply requests no member - pass. `set-open.ts:35`; `set-open.test.ts:119`.
7. (respec 1) An abort while member replies are held gives the droppable result, and every member signal is aborted - pass. `set-open.ts:37-38`; `set-open.test.ts:130`.
8. (respec 1) Browser: select disabled while the set GET is held, leaving aborts it, no member GET, no console error; the same while member GETs are held - pass. `aoe4-build-sets.spec.ts:333,356`. The picker does not exist during the initial set load, so the "picker disabled" half applies only to a set chosen while another is open. There `disabled={busy}` (`aoe4-build-order.tsx:474`) and `set-member-picker.test.ts:35` cover it.
9. `useSetRuns` members exclude the active member and use the loaded (or saved) text; run positions are kept - pass. `set-open.ts:54-68`; `set-open.test.ts:152,160,210`.
10. (respec 1) Run-list function over the three shown-result cases - pass. `set-open.ts:84-99`; `set-open.test.ts:187,198,216`. `activePosition` is always `owner.position`, which is in `runs`.
11. `SetMemberPicker` static render - pass. `set-member-picker.test.ts:27,35,39`.
12. Browser `?s=` in a fresh context (shared labels, picker, editor text, URL, one simulate per member) - pass. `aoe4-build-sets.spec.ts:117`.
13. My sets label, open from the select, discard confirm - pass. `aoe4-build-sets.spec.ts:135`. The spec asserts the kept text but not the kept selection. The selection is kept because `chooseEntry` returns before any state change (`aoe4-build-order.tsx:382-385`), which is unchanged code.
14. Member switch with discard, the new member runs, no request for a member that stays inactive, URL kept - pass. `aoe4-build-sets.spec.ts:191`. The new member's run is shown drawn by `aoe4-build-sets-compare.spec.ts:47`.
15. Unavailable member disabled and drawing no line; 404 and all-failed sets show `saved-build-error`, the default build for a link, the current build for a choice - **fail**: "draws no line" is not asserted (finding 1). The rest passes: `aoe4-build-sets.spec.ts:155,171,179`.
16. Closing the set by a non-set choice; Save copy closes the set and leaves the record unchanged; Save version keeps `?s=` - **fail**: "one run drawn with bare data keys" is not asserted (finding 2). The Save copy and Save version halves pass: `aoe4-build-sets.spec.ts:225,270`. A re-open with the original members shows the record is unchanged.
17. (respec 1) A held Save copy after a text change keeps the set - pass. `aoe4-build-sets.spec.ts:237`. The select shows the set entry only while `openSet` is set, so :249 also shows the set (and its picker) stayed open.
18. (respec 1) A Save version reply after a switch updates the left member and keeps `?s=` - pass. `aoe4-build-sets.spec.ts:281`; `aoe4-build-order.tsx:427-432` with `currentMember`.
19. A `storage` event re-reads Build sets and keeps the open set - pass. `aoe4-build-sets.spec.ts:301`; `build-library.ts:97-101`.
20. Two-run chart smoke - pass. `aoe4-build-sets-compare.spec.ts:34,41,47,55`.
21. `createSetFixture` returns ids in order and the set opens - pass. `acceptance/helpers.ts:470-481`, used by both new specs (see finding 3 on its duplication).
22. Run bar within its share at 1200 px with the picker - pass. `aoe4-build-sets.spec.ts:314`. The inspection measured 265 px of 800 (33.2%) and 265 of 720 at 1280x720 (36.8%).
23. Typecheck and `lint:dup` - pass (I ran them; see Linter).
24. `docs/aoe4-build-order-ui.md` documents Build sets - pass, apart from the picker label rule (see Spec gaps) and the note on "For either key" below. Each Doc claim in the implementer report was checked against the cited code and holds.
25. No INVARIANTS.md regressions - pass.

## Invariants touched

- A1 (game numbers from data): holds. No cost, time or rate literal was added. `8rem` is a CSS width.
- A2 (resources never negative): holds. No simulation or spend code changed.
- A3 (deterministic timings): holds. Nothing in the simulation path changed. `useSetRuns` and the auto-run post the same request shapes as before.
- S1-S3 (site): no shared site code touched, and no new app or numeric input.

## Linter

`npx tsc --noEmit && npm run lint:dup`: 0 type errors, jscpd 0 clones. There is no ESLint config (REPO.md Tooling gaps). `npm test`: 106 files passed, 1 skipped (the pre-existing live blob test), 3452 tests passed, 15 skipped. `npx next build`: compiled; `/apps/aoe4-build-order` is SSG.

## Mutation record

`mutation-items.sh <checkout> origin/main` gives `at ada0ea800d1dc67a5b2c14c4ece8e3714e2a07d6 7b4f519c0602527b`. That equals the hash in `SGS-225-implementer-5.md` (no acceptance-test report exists, so the comparison applies). Every printed item has a row, and each row's failing `file:line` is the item's own line, or that test's assertion for a test item. No missing or empty rows.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile` in REPO.md, so there are no bot findings.

## UI inspection

The task checkout was served with `next dev` on port 3877 (`BUILDS_LOCAL_DIR` pointed at my scratch dir, no Blob store), then stopped. Through the API I created five named builds and two sets: "Long names set" (two names of about 50 characters, plus "Charlie") and "Short set" (Fast castle, a missing id, Feudal rush). Each was loaded by `?s=` at 1200x800, 1280x800 and 1800x800, in these states: open, a member button hovered, switched to another member, and the editor edited.

- Clipped content: in the long set, the `memberName` spans of members 1 and 2 overflow (scrollWidth 354 against clientWidth 144) at every width, 1800 px included. Screenshots `1200-long-open.png` and `1800-long-open.png` show `1. Alpha with a lo…` and `2. Bravo with a lo…`. At 1800 px about 500 px of the row is empty to the right of the picker. Short labels and `2. unavailable` are not clipped. See Spec gaps.
- Overlap between run-bar children: none. Words broken mid-word: none. Sideways overflow: none.
- States: a pressed button has background rgb(108,117,125) and white text, an unpressed one is transparent with grey text, and the pressed state follows the switch. The unavailable button is disabled and drawn dimmed (`1280-short-unavailable-switched.png`). An edited member shows the set option as `<set> (shared) (edited)`.
- Lines drawn: long set `population`, `m2:population`, `m3:population`, all kept after the switch. Short set `population`, `m3:population` (no `m2` for the unavailable member).
- Run bar: 265 px tall at every width for both sets (232 px at 1800 for the short set), with no scrolling inside it.

## Non-blocking notes

- `docs/aoe4-build-order-ui.md:377`: "For either key, an unknown or malformed id shows `That saved build was not found...`". The paragraph now names three keys, and an `s` id gets the build-set messages instead. Suggested wording: "For `n` or `b`, an unknown or malformed id shows ...", keeping the rest of the sentence.
- `pages/apps/aoe4-build-order.tsx:290` with `withRereadMyBuilds`: a My builds write in another tab resets `loaded` to null for every mine entry except the selected one. `currentMember` then falls back to the version loaded when the set opened. A mine member that was saved with Save a new version and then left would switch back to (and run in `useSetRuns` with) its open-time text. This needs a cross-tab write during the set session, so it is an edge case.
- Implementer's observation, confirmed: on a switch the auto-run posts the newly active member's text even when `useSetRuns` already holds its result, because the two caches are separate. The ticket forbids only a re-run of a member that stays inactive, and that holds.
- `aoe4-build-sets.spec.ts:94-95` `seedStorage` repeats the init-script seed in `aoe4-my-builds.spec.ts:102`. A shared helper in `acceptance/helpers.ts` would serve both. This is pre-existing in one copy, so it is not blocking.
- The test names at `aoe4-build-sets.spec.ts:171` ("runs the default build") are backed only by `data-status` `current`. Asserting the default text would be a check that cannot fail, since the default text is the starting state, so this is fine as is.

## Coverage

Reviewed: every file in `git diff origin/main...HEAD` (15 files): `pages/apps/aoe4-build-order.tsx`; `components/apps/aoe4-build-order/{build-input.tsx, build-library.ts, build-query.ts, set-open.ts, set-member-picker.tsx, workbench.module.css}` and the four test files; `acceptance/{helpers.ts, aoe4-build-sets.spec.ts, aoe4-build-sets-compare.spec.ts}`; `docs/aoe4-build-order-ui.md`. Read for context: `use-set-runs.ts`, `auto-run.ts` (`fire`, `resultsStale`), `build-set-client.ts`, `chart-rows.ts`, `lib/aoe4-build-order/build-sets.ts` (members are distinct), `page-help.tsx`.

REPO.md Review checklist: I applied "Every diff" (build run, page loaded) and "AoE4 build order" (no copied helpers in lib, `cn` used, no Bootstrap utility mixed with module CSS on one element, widths 1200/1280/1800, sticky bar share). The "Shared code" and other sections do not apply. I ran no acceptance specs (common.md). Their runs are the implementer's record: 20 passed.

## Spec gaps

- Ticket Scope `set-member-picker.tsx` and `design/M14.md` Behavior rules "member picker" (label `<position>. <name>`): how a member label too long for the run bar is shown is undecided. Names run up to 100 characters (`SAVED_NAME_MAX_CHARS`), and the run bar must stay within 40% of the viewport at 1200 px (ticket criterion 22 and the page rule), so three long names cannot all show in full. The diff picks a rule nobody decided: every label is clipped at a fixed `8rem` with an ellipsis at every width (1800 px included, with room to spare), the full label is only in a hover `title`, and the doc says nothing about it. Two members whose names share a long prefix read the same apart from position and swatch. The designer (or the owner, if the designer leaves it open) must decide: truncate or wrap; if truncating, at what width and only when the row lacks room; how the full name is reached. The doc's picker sentence then states the rule.

## Verdict
verdict: NEEDS_SPEC
tip: ada0ea800d1dc67a5b2c14c4ece8e3714e2a07d6
