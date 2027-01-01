# SGS-281 review report (after rework 1)

- Branch `sgs-281-english-2tc-and-council-hall-guides`, tip `4d9c56a5e7ab4f3a16a130ea5d7a1ad9fc67b289`, base `origin/main` (c3ac2b1). Full review of the whole branch.
- Result: no blocking findings. The one Required fix of review 4 landed verbatim, and the rework changes nothing else.

## Blocking findings

None.

## Rework 1 check

- `english-2tc.json:46`: the move of 2 from deer to sheep is in place. The deer farm step has `repeat` 6. Both `choices` lines match the dictated text.
- I ran `compareGuide` on the tip. The White Tower step starts at 558.4 s with 43 villagers, the page's count. Castle is 595 s.
- With the move step removed, the run starts the White Tower at 578.4 s with 45 villagers. So the new test's limit of 44 separates the two cases.
- The new test also asserts that the step started, so a null `startedAt` cannot pass.
- The remaining 5 s before the White Tower starts is the walk of the moved villagers, not a wait for new ones.

## Acceptance criteria

| # | criterion | verdict | evidence |
|---|---|---|---|
| 1 | both guides listed with role and exactly the "Layouts" checkpoints | pass | `guides.test.ts:50-89` through the test at `:134`; I compared every row with design/M21.md "Layouts" |
| 2 | every `age` and `building` checkpoint reached, Castle included | pass | `guides.test.ts:143`; my run reaches all of them |
| 3 | `english-2tc` villagers at 11:00 at least the guide's | pass | `guides.test.ts:153`; 53 against 50 |
| 4 | SGS-280's per-guide tests pass for both files | pass | `guides.test.ts:180-197`; no problems reported in my run |
| 5 | White Tower starts with at most 44 villagers (rework 1) | pass | `guides.test.ts:160`; 43 at the tip, 45 without the move |
| 6 | no INVARIANTS.md regressions | pass | below |

## Invariants

- A1 holds: no number enters simulation code. The JSON holds guide statements and build steps.
- A2 and A3 hold: the engine and `compare.ts` are untouched.

## Transcription check

I fetched both live pages again and compared each line with the build, `notExpressed` and `choices`.

- **English 2 TC**: villager counts, splits and building order follow the page. Forced changes are in `choices`. After the White Tower takes its builders, 6 villagers stay on food, as the page says.
- **Council Hall**: the rally counts give the page's splits (8/8/3, 9/13/3, 11/14/3). Fertilization is age 3 in `aoe4world/english.json`, so its `notExpressed` line is right.
- The `choices` statements I could check against the run are true: 17 of the 25 food villagers are on sheep, and sheep run out at 680 s, before the deer at 874 s.
- No step has a `time` trigger and no tolerance exception is set.

## Tests and mutation record

- `mutation-items.py check` over the full range with both implementer reports printed nothing (exit 0).
- Report 5 re-ran every item at this tip. By reading, each failing line is the item's own assertion, and the claim rows cover the claims in both test names.
- No pre-existing assertion changed. The `describe.each` table gained two rows, and the branch adds two tests for the English 2 TC guide.

## Lint, build, tests, bot

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npx next build`: compiled.
- `vitest run lib/aoe4-build-order/guides`: passed, 173 tests plus my temporary probe, since deleted.
- Review bot: none configured.
- UI inspection: not run. The diff changes no UI, and no page or component imports the guides.

## Non-blocking notes

- `english-2tc.json` `choices`, "4:40 and later": the page has no 4:40 line. The simulator reaches 20 villagers at 4:40; the page reaches them at 4:45 and first sends a villager to food at 5:20. The statement itself is true, so this is only a label.
- `villagers-50` is `outside` (53 against 50). The ticket does not require it to be within tolerance.
- The implementer's out-of-scope finding is still open for triage: the Abbey of Kings description promises a free King, and the run makes none. I did not check `simulate.ts` for it.

## Coverage

- Reviewed: all four changed files, `compare.ts`, the data README "Guides" section, design/M21.md contracts, layouts and behavior rules, and both live pages.
- Did not run: the full `npm test` (the implementer records 5168 passed, 2 skipped) or any acceptance test. `LSP` was not available.
- `REVIEW.md` does not exist at the repo root.

## Verdict
verdict: APPROVE
tip: 4d9c56a5e7ab4f3a16a130ea5d7a1ad9fc67b289
