# SGS-237 review 6

Full review (not delta) of `sgs-237-set-member-dropdown` at `a34318b78ca56484b0a25d61efbd86fedc6af31d` against `origin/main` (merge base 55ad6c8). Ticket type Chore, risk standard. Scratch `review-sgs-237-set-member-dropdown`.

The code, docs, CSS and spec edits are correct and match the ticket. Lint, unit tests, `next build` and the UI inspection are clean. One blocking finding: the implementer's mutation record has no claim rows for four claims in test names (record only, no code change needed).

## Blocking findings

1. `components/apps/aoe4-build-order/set-member-picker.test.ts:49`, `acceptance/aoe4-build-sets.spec.ts:342`, `acceptance/aoe4-build-sets.spec.ts:329` - test - The test names make claims that the record (`SGS-237-implementer-5.md` Mutation checks) has no claim row for, or that only a break failing on a different claim covers:
   - test.ts:49 claims "one option per member" and "in position order". The rows for this test list only selected, disabled, no buttons and test id.
   - spec.ts:342 claims "keeps the run bar within its share". The only row covering this test is the `name ?? ''` break at :351. That break fails the option labels, not the bar share.
   - spec.ts:329 claims "every option the full label". Its row (`.memberSelect width: auto`, failing :337) breaks the bar share only, since the option text is unchanged under that break.

   Why it matters: a name claim with no failing break on its own check is unproven. The assertions (test.ts:53, spec.ts:337/:351) do check these values, so this is a record gap, not a dead assertion.

   Direction: run each break below in a mutate scratch. Add one claim row per claim, with the claim's words, to a new implementer report:
   - "one option per member": `set-member-picker.tsx:33`, map `members.slice(0, 2)`. Expected to fail test.ts:53 (3 options before, 2 after).
   - "in position order": `set-member-picker.tsx:33`, map `[...members].reverse()`. Expected to fail test.ts:53 (order 1,2,3 before, 3,2,1 after).
   - spec.ts:342 "keeps the run bar within its share": `workbench.module.css:139`, add `height: 20rem` to `.memberSelect`. Expected to fail spec.ts:351. Precondition: at 1200x800 the short-names bar's share is 0.343 (inspection), below the 0.4 bound. After the break the select alone is 360 px, so the share exceeds 0.45.
   - spec.ts:329 "every option the full label": `set-member-picker.tsx:35`, option text `memberLabel(position, name?.slice(0, 50) ?? null)`. Expected to fail spec.ts:337 (option texts 107 characters before, 57 after; the title is unchanged).

## Acceptance criteria

1. pass - At every inspected width the select (`set-member-picker`) is the next run-bar field after the Build field's div (`nextAfterBuild: true`), with one option per member. The unit test fails on buttons (test.ts:51) and on a wrong selected option (test.ts:53, active 3 is not the default first option).
2. pass - `memberLabel` in `chart-rows.ts:25` builds `<position>. <cue> <name>`. The cues `───`/`┄┄┄`/`┈┈┈` are keyed by `RUN_LINE_STYLE`. The unit test fails on a shared cue (test.ts:33) and on a dropped prefix (test.ts:35).
3. pass - The option is `disabled={name === null}` and its text is `memberLabel(position, null)`. Unit test.ts:53 checks `disabled: true` and the `unavailable` text. The inspection shows option 2 disabled, reading `2. ┄┄┄ unavailable`.
4. pass - build-sets.spec.ts:197-206 calls `switchToMember` (selectOption), then checks the polled value 2, the editor text and `expectSetUrl`. The inspection's switch to 3 kept `?s=<id>`.
5. pass - build-sets.spec.ts:196-199 checks the dialog text, then that the polled value is back to 1. The record's `defaultValue={active}` break (the rejected uncontrolled alternative) fails :199.
6. pass - Disabled during a set load: spec :934/:938/:941 (enabled, then disabled, then enabled). Disabled during a set save: :965. Absent with no set open: :218/:229. The page passes `disabled={busy}` at `pages/apps/aoe4-build-order.tsx:558`.
7. pass - spec.ts:329-340 reads barShare, the title and the option texts in one `evaluate` under `expect.poll`, with active 1 and then 3. The inspection at 1200 px with three 100-character names measured a share of 0.384, a select width of 288 px, and 107-character option texts.
8. pass - A grep of `acceptance/` finds no `aria-pressed` member locator and no `set-member-name`, `-prefix` or `-swatch`. The seven specs are edited and the implementer's report lists each one with its single-file run. Assertion meanings are kept: `aria-pressed="true"` became the select's value, and `.click()` became `selectOption`. The dropped cases are the per-button truncation cases the ticket removes.
9. pass - The rewritten Build sets paragraph in `docs/aoe4-build-order-ui.md:389-397` was read against the code: the select and its label, the run-bar position, the option testids, the glyphs (U+2500, U+2504, U+2508 match `chart-rows.ts:23`), the disabled unavailable option, the 16rem fixed width and the title. All are true. The overview at :12 and the statements at :381 and :408 stay true. No button, swatch, `aria-pressed` or truncation wording remains for the picker.
10. pass - `npx tsc --noEmit` and `npm run lint:dup` are clean (0 clones). `npm test`: 106 files and 3520 tests pass, 8 skipped (the pre-existing live-blob skips). `npx next build` passes. All were run in the review scratch.

Invariants touched (paths `components/apps/aoe4-build-order/**`):
- A1 holds: no game number is added (the glyph strings are UI text).
- A2 holds: no spend path is touched.
- A3 holds: no randomness or clock is added.
- S1-S3 do not apply: no matching paths and no cross-app import.

Chore rule: this ticket changes visible UI under the PROJECT.md Decision (Q138), so it is not bounced for that. Every pre-existing test assertion it edits pins the toggle markup and falls under the ticket's rewrite rule (implementer report, "Pre-existing tests edited").

Mutation record: `mutation-items.sh` over `origin/main..HEAD` prints `at a34318b... 3ae002dcc041d179`, which equals the hash quoted in implementer-5. There is no acceptance-test report for this ticket. Every printed item has a row whose failing line is its own, except the claims in finding 1.

## Bot reconciliation

There is no `reviewBot.cli` and no `rulesFile`, so this section was skipped.

## UI inspection

Served the task checkout with `next dev` on port 3877, with the file store pointed at the review scratch dir. Ran `inspect.cjs` on two sets:
- three 100-character names;
- `Fast castle`, a missing member, `Feudal rush`.

Each set was loaded at 1200, 1280 and 1800 px (800 px high). At 1200 px it also switched to member 3 and focused the select.

- No overlapping run-bar children and no clipped elements outside the select. The select clips its own closed value, which the ticket accepts. No horizontal document overflow.
- No text wraps inside a word (the select is single-line).
- Bar share by width:

  | Set | 1200 px | 1280 px | 1800 px |
  |---|---|---|---|
  | long names | 0.384 | 0.384 | 0.384 |
  | short names | 0.343 | 0.343 | 0.268 |

  All are within 0.4.
- The select is 288 px (16rem) wide at every width. Value and title follow the switch.
- Screenshots read: `long-1200-bar`, `short-1200-switched3-bar`, `short-1800`. The cues render as line glyphs, not missing-glyph boxes. With long names the Build select takes a full row, so the picker wraps to the second row. That comes from the pre-existing Build select, which has no width rule, and the bar stays within its share.

The server was stopped and port 3877 is free.

## Non-blocking notes

- `acceptance/aoe4-build-sets-compare.spec.ts:384-390`: the implementer reports a pre-existing flake in two separate un-polled `evaluateAll` reads. It is outside this diff and breaks the layout-reads lesson. It belongs in the backlog.
- New helper names are appended after `type SetFixture` in several import lists, not kept in the list's order. This is cosmetic.

## Coverage

Reviewed the whole diff, 13 files:
- `set-member-picker.tsx`, `set-member-picker.test.ts`, `chart-rows.ts`, `workbench.module.css`;
- `acceptance/helpers.ts` and the seven acceptance specs;
- `docs/aoe4-build-order-ui.md`.

Also read `build-input.tsx` (the run-bar sibling fields) and the page's picker wiring. REPO.md Review checklist: "Every diff" was covered by `next build` and loading the page; the "AoE4 build order" section was covered by screenshots at 1200, 1280 and 1800 px. The 1200x800 sticky share is within 60%. There is no 1280x720 check because the bar height does not depend on height. No `REVIEW.md` exists. I ran no acceptance tests (by role).

## Required fixes

- [ ] components/apps/aoe4-build-order/set-member-picker.test.ts:49 - In a new implementer report, add claim rows for "one option per member" (break: `set-member-picker.tsx:33` maps `members.slice(0, 2)`, expected to fail test.ts:53) and "in position order" (break: maps `[...members].reverse()`, expected to fail test.ts:53).
- [ ] acceptance/aoe4-build-sets.spec.ts:342 - Add a claim row for "keeps the run bar within its share". Break: `workbench.module.css:139` `.memberSelect` gets `height: 20rem`, expected to fail spec.ts:351 (share 0.343 before, above 0.4 after).
- [ ] acceptance/aoe4-build-sets.spec.ts:329 - Add a claim row for "every option the full label". Break: `set-member-picker.tsx:35` option text `memberLabel(position, name?.slice(0, 50) ?? null)`, expected to fail spec.ts:337 (option texts 107 characters before, 57 after).

## Verdict
verdict: REQUEST_CHANGES
tip: a34318b78ca56484b0a25d61efbd86fedc6af31d
text-only: no
