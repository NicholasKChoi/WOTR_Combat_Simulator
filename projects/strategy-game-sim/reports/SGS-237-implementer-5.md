# SGS-237 implementer report 5

Ticket SGS-237 (Chore, standard). Branch `sgs-237-set-member-dropdown`, base `origin/main` (55ad6c8). Tip `a34318b78ca56484b0a25d61efbd86fedc6af31d` (one commit). Checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-237-set-member-dropdown`. The checkout did not exist before the call, so no own-commit check applies.

## Files touched

- `components/apps/aoe4-build-order/set-member-picker.tsx`: rewritten as a labelled run-bar field (`Set member`, `htmlFor`/`id`) holding a controlled native `<select>` (`set-member-picker`). One `<option data-testid="set-member" data-position>` per member, disabled when the member did not load, `title` is the active label, `onChange` calls `onSwitch(Number(value))`.
- `components/apps/aoe4-build-order/chart-rows.ts`: added the unexported `RUN_LINE_CUE` (box-drawing glyphs `───`, `┄┄┄`, `┈┈┈`, keyed by `RUN_LINE_STYLE`) and the exported pure `memberLabel(position, name)`, which builds `<position>. <cue> <name|unavailable>`.
- `components/apps/aoe4-build-order/workbench.module.css`: deleted `memberPicker`, `memberButton`, `memberPrefix`, `memberName`; added `.memberSelect { width: 16rem; max-width: 100% }`.
- `components/apps/aoe4-build-order/set-member-picker.test.ts`: rewritten for the select and the label function.
- `acceptance/helpers.ts`: added `memberPicker`, `memberOption`, `switchToMember` (`selectOption`), `activeMemberPosition` and `memberLabels`.
- `acceptance/aoe4-build-sets.spec.ts`: local `picker`/`member`/`activeMember` removed. `.click()` and `aria-pressed` replaced by `switchToMember` and `expect.poll(activeMemberPosition)`. Expected labels come from `memberLabels`/`memberLabel`. The `member labels` block is rewritten for the select. The busy test also checks the picker.
- `acceptance/aoe4-build-sets-compare.spec.ts`, `aoe4-chart-zoom.spec.ts`, `aoe4-marker-labels.spec.ts`, `aoe4-population-cap-mark.spec.ts`, `aoe4-set-active-member-upgrade-dots.spec.ts`, `aoe4-units-chart-upgrade-dots.spec.ts`: local `member`/`memberButton` locators removed. `.click()` and `aria-pressed` replaced by the shared helpers. A `grep` of `acceptance/` finds no other use of the toggle markup (`set-member-name`, `set-member-prefix`, `set-member-swatch`, `aria-pressed` on a member).
- `docs/aoe4-build-order-ui.md`: the Build sets paragraph on the picker is rewritten for the dropdown.

## Tests run

- Unit: `set-member-picker.test.ts` 7 passed. Full `npm test`: 106 files passed, 1 skipped; 3520 passed, 8 skipped (the pre-existing live-blob skips).
- Invariants encoded: one option per member in position order; the option equal to `active` is selected; an unavailable member's option is disabled and reads `<position>. <cue> unavailable`; the three cues differ and contain no letters or digits; the position prefix is kept; a longest-allowed name stays whole; `disabled` disables the select; `null` members render nothing; no buttons are rendered; the label and `htmlFor`/`id` pair is present; the title is the active label.
- Acceptance specs edited, each run alone with `npx playwright test acceptance/<file> --reporter=...` via `run.sh`, after `npm run acceptance:setup`:
  - `aoe4-build-sets.spec.ts`: 54 passed, plus a single-test rerun after adding the picker assertions (passed).
  - `aoe4-build-sets-compare.spec.ts`: first run 25 passed and 1 failed. The failure is `a key only member 3 has gets one series item with a dotted swatch` at line 390 (`owned.length > 0`). That test never uses the picker. It reads the series keys and path keys in separate un-polled calls, a pre-existing race. It failed again under the member-switch break below. Rerun alone: 26 passed.
  - `aoe4-chart-zoom.spec.ts`, `aoe4-marker-labels.spec.ts`, `aoe4-units-chart-upgrade-dots.spec.ts`: 68 passed together in one playwright invocation.
  - `aoe4-population-cap-mark.spec.ts`, `aoe4-set-active-member-upgrade-dots.spec.ts`: passed in the invocation that included compare (46 passed, only the line 390 flake failed).
- Every spec edit keeps its test's intent. Only the locator and the switch mechanics changed, except these:
  - Dropped the separate "member 2 is not pressed" assertion, since the single select value `1` covers it.
  - The three-member 1200 px test and the short-names test were rewritten per the ticket.
  - The per-button truncation cases were dropped: the ellipsis and third-of-picker test, and the 2-character/1800 px not-cut test.
  - Added picker enabled/disabled assertions to the held set-load test, renamed to `new-set, edit-set and the picker are disabled while a set load is in flight and enabled after`.

## Pre-existing tests edited

All edits are covered by the ticket's rule to rewrite every test that pins the toggle-button markup or testids. Per file: `aoe4-build-sets.spec.ts` (tests listed above), the six other specs (switch mechanics only), and `set-member-picker.test.ts` (the old button test replaced).

## Doc claims

All in `docs/aoe4-build-order-ui.md`, Build sets paragraph; each is true of `set-member-picker.tsx` and `chart-rows.ts` as committed.

- "is a dropdown (`set-member-picker`, a select labelled Set member) in the run bar right after the Build select": `SetMemberPicker` renders the select with its label, in `BuildInput`'s `memberPicker` slot after the Build field.
- "It holds one option per member (`set-member`, with `data-position`), in position order, with the active member's option selected; choosing another option switches to that member.": the `members.map`, `value={active}` and `onChange` calls.
- "`<position>. <cue> <name>`, where the cue is text for the position's chart line style: `───` solid (1), `┄┄┄` dashed (2), `┈┈┈` dotted (3)": `RUN_LINE_CUE` over `RUN_LINE_STYLE`.
- "A member whose build is not found or fails to load is a disabled option reading `<position>. <cue> unavailable` and draws nothing": `disabled={name === null}` and `memberLabel`. The "draws nothing" half is unchanged page behavior.
- "The select has a fixed width, so a long name does not widen the run bar: the closed select clips a long label, the open list shows every option's full label, and the select's hover title holds the active member's full label.": `.memberSelect { width: 16rem }`, the `title` prop, and the acceptance check that options and title hold full labels. The clipping and open-list behavior is native browser behavior and is not asserted by a test.
- The comment in `acceptance/helpers.ts` above `memberLabels`: "The labels the picker's options read for members named in position order; null is a member that did not load." True of `memberLabels`.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` line: `at a34318b78ca56484b0a25d61efbd86fedc6af31d 3ae002dcc041d179` (rerun at the final tip gives the same hash; no test file changed since).

Ran in the `mutate-SGS-237` scratch (`checkout.sh scratch`, provisioned with `link-node-modules.sh .`; no codegen set). `tree-record.sh` of the task checkout before the scratch and after removing it: both `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing, so they match. Each break was reset after its run. The scratch was removed.

Unit (`set-member-picker.test.ts`):

| item | break | failing line |
|---|---|---|
| test:31 and claim "carries a cue that differs per position" (33) | `chart-rows.ts` dashed cue set to the solid cue | test.ts:33 |
| claim "the cue is a glyph, not letters" | `chart-rows.ts` label puts the name before the cue | test.ts:34 |
| claim "starts with `<position>. `" (35) | `chart-rows.ts` label `${position} ` (drops the dot) | test.ts:35 |
| claim "ends with the name" (35) | `chart-rows.ts` appends `!` after the name | test.ts:35 |
| test:38, assertion 39 | `chart-rows.ts` `name ?? ''` | test.ts:39 |
| test:42, assertion 44 | `chart-rows.ts` truncates the name to 50 characters | test.ts:44 |
| test:49, assertion 53 (selected option) | `set-member-picker.tsx` `value={1}` | test.ts:53 |
| assertion 53 (disabled unavailable option) | `disabled={false}` on the option | test.ts:53 |
| assertion 51 (no buttons) | `<button type="button" />` added after the select | test.ts:51 |
| assertion 52 (test id) | `data-testid="picker"` | test.ts:52 |
| test:60, assertion 62 (label `for`) | `<label>` without `htmlFor` | test.ts:62 |
| assertion 63 (`id`) | `id` removed from the select | test.ts:63 |
| assertion 64 (title is the active label) | `title` set to the first member's label | test.ts:64 |
| test:67, assertion 68 (disabled) | `disabled={false}` | test.ts:68 |
| assertion 69 (enabled when not busy) | `disabled={true}` | test.ts:69 |

Acceptance (an item and its claim rows are one row per assertion):

| item | break | failing line |
|---|---|---|
| compare:93, :103, :194 (switching works) | `onSwitch(((value % 3) + 1))`, so the wrong member is chosen | compare.spec.ts:93, :103, :194 |
| zoom:846 | same | zoom.spec.ts:846 |
| marker-labels:318, :333 | same | marker-labels.spec.ts:318, :333 |
| population-cap:395 | same | population-cap-mark.spec.ts:395 |
| active-member-upgrade-dots:118 | same | set-active-member-upgrade-dots.spec.ts:118 |
| units-chart-upgrade-dots:608, :643 | same | units-chart-upgrade-dots.spec.ts:608, :643 |
| build-sets:203, :288 | same | build-sets.spec.ts:203, :288 |
| build-sets:713 | same | build-sets.spec.ts:713 |
| build-sets:126, :146 (active is the first member) | `value` set to the last member's position | build-sets.spec.ts:126, :146 |
| build-sets:199 (cancelled discard keeps the active value); rejected alternative `defaultValue={active}` (uncontrolled, keeps the cancelled choice) | `defaultValue={active}` instead of `value` | build-sets.spec.ts:199 |
| build-sets:158 | option `disabled={false}` | build-sets.spec.ts:158 |
| build-sets:159, :351 | option text `memberLabel(position, name ?? '')` | build-sets.spec.ts:159, :351 |
| build-sets:125, :232, :743, :786 (label text) | option text without the cue (`${position}. ${name ?? 'unavailable'}`) | build-sets.spec.ts:125, :232, :743, :786 |
| build-sets:337 (bar share and options at 1200 px) | `.memberSelect` `width: auto` | build-sets.spec.ts:337 |
| build-sets:339 (title follows the active member) | `title` set to the first member's label | build-sets.spec.ts:339 |
| build-sets:218, :229 (no picker without a set) | `members = []` instead of returning null | build-sets.spec.ts:218, :229 |
| build-sets:934 (enabled before) | `disabled={true}` | build-sets.spec.ts:934 |
| build-sets:938, :965 (disabled while busy) | `disabled={false}` | build-sets.spec.ts:938, :965 |
| build-sets:941 (enabled again after the load) | module-level flag keeps the select disabled once it was | build-sets.spec.ts:941 |
| build-sets:721 (active member kept after an edit) | `pages/apps/aoe4-build-order.tsx` drops `preferred: activeId` | build-sets.spec.ts:721 |
| build-sets:329 and :342 (test items) | covered by their assertion rows 337/339/351 | build-sets.spec.ts:337, :339, :351 |
| build-sets:926 (test item) | covered by 934/938/941 | build-sets.spec.ts:934, :938, :941 |

Removed two precondition assertions that no production break can fail (`toHaveLength(SAVED_NAME_MAX_CHARS)` in the unit test and the `names.every(length)` check in the spec); the test data is built to that length by construction.

The compare spec's line 390 flake is unrelated to these breaks. It is a pre-existing un-polled read, not an item of this diff.

## Codegen, build, lint

- codegen: not set.
- `npx next build`: passed.
- `npx tsc --noEmit` and `npm run lint:dup`: passed, 0 clones.
- No stage skipped. `git diff --stat` and `git status` show no stray files.

## Invariant check

A1, A2, A3: upheld. No game number, spend or randomness changed. `switchMember`, `useSetRuns` and charts are untouched.

## Unverified assumptions

The ticket's field already lists the three this change relies on (controlled select snap-back on a cancelled discard, `selectOption` firing React's change, the cue glyphs rendering in the harness Chromium). The acceptance runs exercised the first two for real (cancelled-discard test, build-sets:199). Glyph rendering is not asserted by a test (the specs compare text, not glyph shapes). No new assumption added.

## Defects fixed in code this ticket changes

None found beyond the rewritten markup.

## Out-of-scope findings

- `acceptance/aoe4-build-sets-compare.spec.ts:384-390` (`a key only member N has gets one series item ...`): reads `keys` and `present` in two separate un-polled `evaluateAll` calls, so it can see an unrendered chart and fail `owned.length > 0` (seen once in a clean run, passed on rerun). Violates the layout-reads-in-one-evaluate-under-poll lesson. The test does not use the picker.

## Verdict
verdict: needs_review
tip: a34318b78ca56484b0a25d61efbd86fedc6af31d
