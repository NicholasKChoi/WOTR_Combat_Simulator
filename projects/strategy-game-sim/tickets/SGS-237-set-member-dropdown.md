# SGS-237: Replace the build-set member toggle row with a dropdown

- **Type**: Chore
- **Component**: aoe4-build-order
- **Milestone**: none
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (the touched paths match their `Paths:`; the change moves no game number, spends nothing and adds no randomness)
- **Unverified assumptions**: a controlled React `<select>` whose `onChange` does not change its `value` prop snaps back to the prop's value when the handler returns (the cancelled-discard case relies on it); Playwright `selectOption` on that select fires the `change` event React listens to; the line-style text markers chosen for the options render as glyphs, not missing-glyph boxes, in the Chromium of the acceptance harness
- **LOC estimate**: 70 (`set-member-picker.tsx` rewrite about 40 lines, one pure label function about 15, `workbench.module.css` picker rules removed and one width rule added; tests, docs and acceptance excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: BACKLOG.md item "AoE4 build sets: replace the set member picker with a dropdown" (owner request 2026-12-08 after the Q170 production check)

## Context

While a build set is open, the run bar shows `SetMemberPicker` (`components/apps/aoe4-build-order/set-member-picker.tsx`): a `btn-group` of `aria-pressed` toggle buttons, one per member, each `<position>. <name>` after an SVG line swatch. The owner wants a dropdown instead. This is a Chore under the PROJECT.md Decision that a backlog item tagged `(standalone chore)` stays a Chore when it changes visible UI (owner 2026-11-18, Q138); the switch behavior, URL, and run semantics do not change, only the control.

## Scope

Behavior kept as is: choosing another member runs `switchMember` in `pages/apps/aoe4-build-order.tsx` unchanged (discard confirm `Discard your edits to "<label>"?` when the active member is edited and cancelling keeps it; the address stays `?s=<id>`; an unavailable member cannot be chosen; the whole control is disabled while `busy`; nothing is rendered when no set is open). The control stays in `BuildInput`'s `memberPicker` slot, right after the Build select, so Tab reaches it next.

- `components/apps/aoe4-build-order/set-member-picker.tsx`: `SetMemberPicker` renders a native `<select>` (controlled; value is the active position; `onChange` calls `onSwitch` with the chosen position) with one `<option>` per member. Keep the exported names `SetMemberPicker` and `PickerMember` and the props `members`, `active`, `disabled`, `onSwitch`. Test ids: the select is `set-member-picker`, each option is `set-member` with `data-position`. Wrap it in a labelled run-bar field like its siblings (the label and `htmlFor`/`id` pair as the Build select has, text "Set member"), so it aligns with the Build and Duration fields. The select's `title` holds the active member's full label.
- Option text is the full label: `<position>. ` then a line-style cue, then the name (`unavailable` for a member that did not load; that option is `disabled` and still carries its cue). The cue is text, since a native option cannot hold the SVG swatch, and it differs for solid (position 1), dashed (2) and dotted (3), taken from `RUN_LINE_STYLE` in `chart-rows.ts`. Put the label construction in one exported pure function with no CSS-module import, in `chart-rows.ts` (acceptance specs already import `RUN_STROKE_DASH` from it, and a spec cannot import the `.tsx` that pulls in CSS), so the component and the acceptance specs build the same label. Choosing the exact glyphs is the implementer's; they must read as the three line styles, not as letters.
- `workbench.module.css`: delete the `memberPicker`, `memberButton`, `memberPrefix` and `memberName` rules and the swatch component they served; give the select field a rule that lets it share the run bar like the Build select, with no width growth from a long name (names go up to `SAVED_NAME_MAX_CHARS` characters). The native control clips a long closed value; the open list shows the full option text.
- Tests to rewrite, a rule not a closed list: every test that pins the toggle-button markup or its testids. Example: `set-member-picker.test.ts` (rewrite for the select: one option per member in position order, the option matching `active` is the selected one, an unavailable member's option is disabled and reads `<position>. <cue> unavailable`, the three cues differ, `disabled` disables the select, `null` members render nothing, the label function's output for a longest-allowed name is the whole label).
- Acceptance specs that use `[data-testid="set-member"]` with `aria-pressed` or `.click()` on a member, or the picker's layout (`aoe4-build-sets.spec.ts`, `aoe4-build-sets-compare.spec.ts`, `aoe4-chart-zoom.spec.ts`, `aoe4-marker-labels.spec.ts`, `aoe4-population-cap-mark.spec.ts`, `aoe4-set-active-member-upgrade-dots.spec.ts`, `aoe4-units-chart-upgrade-dots.spec.ts` are examples found; search `acceptance/` for the rest): add shared helpers to `acceptance/helpers.ts` for the picker select, a member's option, switching to a position (`selectOption`), and reading the active position, and replace each spec's local `member`/`memberButton`/`activeMember` locator and its `aria-pressed` and `.click()` uses with them. Expected labels in `toHaveText` come from the label function, not literals with glyphs. A disabled-while-busy check reads the select, not the options. The `member labels` block in `aoe4-build-sets.spec.ts` (`readPicker`, ellipsis, third-of-picker, whole prefix) tested the button layout: replace it with checks that fit the select (long names do not grow the run bar past its existing share-of-viewport bound at 1200 px, the select title and the options hold the full labels), and drop the cases about per-button truncation.
- `docs/aoe4-build-order-ui.md`: in the Build sets section the account of the picker becomes untrue: "one button per member", the swatch in the position's line style, `aria-pressed="true"` on the active member, "Enter or Space on a button switches to it", "a disabled button reading `<position>. unavailable`", and the sentences on labels staying on one line, each button at most a third of the picker, only the name cut with an ellipsis, and the hover title and accessible name of a button. The run-bar overview sentence and the "disabled until the loads end" and "the picker goes" statements stay true. State the dropdown's behavior against the code (options, text cue per line style, disabled unavailable option, title holds the active label, full label in the open list).

**Out of scope:** the milestone design `design/M14.md` (history); `switchMember`, `useSetRuns`, charts, compare table and their legend swatches (`RunLegend`); the New set form's `set-member-1..3` selects; the Build select; the `RUN_STROKE_DASH` values.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] While a set is open the run bar holds, right after the Build select, a `<select>` (`set-member-picker`) with one option per member, the option for the active member selected; a unit test over `SetMemberPicker` fails if the control renders buttons, or if the selected option is not the `active` position
- [ ] Each option's text starts with `<position>. `, carries a cue that differs for positions 1, 2 and 3, and ends with the member name; a unit test over the label function fails if two positions share a cue or the position prefix is dropped
- [ ] A member that did not load is a disabled option reading `<position>. ` plus its cue plus `unavailable`, and choosing it is impossible; the unit test fails if that option is enabled
- [ ] Choosing another member through the select switches to it as the buttons did: the editor and run follow the chosen member, and the address stays `?s=<id>` (acceptance: `selectOption` on the picker, then the select's value, the editor text and the URL)
- [ ] With the active member edited, choosing another member asks `Discard your edits to "<label>"?` with the active member's label; on cancel the select's value is still the active position and the editor text is kept (acceptance; fails if the select keeps the cancelled choice)
- [ ] The select is disabled while a set or its members load and while a set save is in flight, and is absent when no set is open (acceptance)
- [ ] With three members whose names are `SAVED_NAME_MAX_CHARS` characters long, at 1200 px the run bar's height stays within the existing share-of-viewport bound, the select's `title` is the active member's full label, and every option's text is a full label (acceptance, values read in one `evaluate` under `expect.poll`)
- [ ] (respec 1) No acceptance spec locates a member by `[data-testid="set-member"]` with `aria-pressed`, and every acceptance spec that used the toggle-button markup or its testids is edited and passes when run alone; a spec edit keeps its test's intent and each existing assertion's meaning, only its locator and mechanics change (the implementer lists each spec edited)
- [ ] `docs/aoe4-build-order-ui.md` no longer describes the member picker as buttons, a swatch, `aria-pressed`, or per-button truncation, and states the dropdown behavior above (review reads it against the code)
- [ ] `npx tsc --noEmit`, `npm run lint:dup` and `npm test` pass; no INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-08

- Underspecified: an acceptance criterion closed the affected acceptance specs to a list of seven names, which goes stale when another spec uses the toggle markup.
- Changed: the criterion now states the rule (every spec that used the toggle-button markup or its testids is edited and passes run alone, each edit listed); the seven names in Scope are marked as examples.
- Existing branch work: none yet.

## Rework 1 - 2026-12-08 (review)

Source: reports/SGS-237-review-6.md; passed tips: none; bounced tip: a34318b78ca56484b0a25d61efbd86fedc6af31d

### Findings

The code passes review; the implementer's mutation record lacks rows for four claims in test names.

### Required fixes

- [ ] components/apps/aoe4-build-order/set-member-picker.test.ts:49 - In a new implementer report, add claim rows for "one option per member" (break: `set-member-picker.tsx:33` maps `members.slice(0, 2)`, expected to fail test.ts:53) and "in position order" (break: maps `[...members].reverse()`, expected to fail test.ts:53).
- [ ] acceptance/aoe4-build-sets.spec.ts:342 - Add a claim row for "keeps the run bar within its share". Break: `workbench.module.css:139` `.memberSelect` gets `height: 20rem`, expected to fail spec.ts:351 (share 0.343 before, above 0.4 after).
- [ ] acceptance/aoe4-build-sets.spec.ts:329 - Add a claim row for "every option the full label". Break: `set-member-picker.tsx:35` option text `memberLabel(position, name?.slice(0, 50) ?? null)`, expected to fail spec.ts:337 (option texts 107 characters before, 57 after).
