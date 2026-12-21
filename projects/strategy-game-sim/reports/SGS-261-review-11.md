# SGS-261 review (11), delta

Branch `sgs-261-page-civ-picker`, tip reviewed `243d6fcf753db770a47f697c088f0bcdeb1cf8a3`, base `origin/main`. Delta mode against the review-passed tip `42f6001b5f6c3da5a0012f27e65d2eceb09e9437` (`SGS-261-review-8.md`). The delta has two commits. `2476394` is acceptance-test's `acceptance/aoe4-civ-select.spec.ts`. `243d6fc` is the Rework 2 fix in `components/apps/aoe4-build-order/civ-select.tsx:26`.

## Blocking findings

- `components/apps/aoe4-build-order/civ-select.tsx:26` - contract - The fix sets `className="form-select form-select-sm"` and `style={{ width: '7.9rem', paddingInline: '0.4rem 1.4rem', fontSize: '0.75rem' }}`. The Civ select is now a smaller control than the Build select and the duration field in the same row. Measured at 1200, 1280 and 1800 px: its font is 13.5 px against 18 px, its height 31 px against 43 px, and the `Civ` label sits 11 px lower than the `Build` and `Duration (seconds)` labels (screenshot `w1280x800-english.png`). The ticket's Scope says the civ field is "a `styles.runField` wrapper with a `form-select` like the Build select". Out of scope lists "the select's styling beyond what the run bar already uses for selects". No other select in the run bar uses a shrunken font or custom padding. - It matters because a maintainer or the owner sees an odd-sized control in the main bar; this is a design choice the spec forbade and did not make. - Direction: none the implementer can apply alone. A select the same size as the Build select cannot fit the room left at 1280 px. The implementer measured 144 px (`SGS-261-implementer-10.md`). "Abbasid Dynasty" at 18 px is about 133 px of text, and `form-select` padding plus border adds 56 px, about 189 px in total. Even plain `form-select-sm` (15.75 px text) needs about 168 px. So the ticket's three constraints cannot all hold: same markup as the Build select, a fix only in the civ field's markup or width, and no run-bar spec edited (`aoe4-split-scroll.spec.ts:88` fails when the bar wraps to a third row). See Spec gaps.
- `reports/SGS-261-implementer-10.md` (Mutation checks) - test - `mutation-items.sh check` prints `no \`at <sha> <hash>\` line in the Mutation checks of .../SGS-261-implementer-10.md`. The newest implementer report lacks the record line, so the record cannot be shown to be current. All item rows are otherwise present. - Direction: the next implementer report quotes the `at <sha> <hash>` line that `mutation-items.sh <checkout> origin/main` prints for its tip (at this tip: `at 243d6fcf753db770a47f697c088f0bcdeb1cf8a3 7b078426c98214a8`).

## Acceptance criteria

Delta mode re-checks only criteria tagged `(rework N)`/`(respec N)` and those the delta touches. The others stand as passed in review 8, at a tip whose code and unit tests this delta leaves alone.

1. `withCiv` table: pass (unchanged since 42f6001).
2. `CivSelect` static render: pass. The delta adds a class and inline style only. Label, options, value and `disabled` are unchanged, and `civ-select.test.ts:44,51` still pins them.
3. `BuildInput` (respec 1): pass, unchanged.
4. `civSelectState` (respec 1): pass, unchanged.
5. `catalogForText` / `bestBuildOrder` (respec 1): pass, unchanged.
6. Auto-run controller per civ: pass, unchanged. The page boundary is also pinned by the new spec's test 2.
7. Set runs on a mixed set: pass, unchanged. The page boundary is also pinned by spec test 4.
8. Page-safe catalogs (respec 1): pass, unchanged. `npx tsc --noEmit` is clean at this tip.
9. Page wiring (respec 1): pass, unchanged.
10. Run-bar specs pass unchanged (respec 1): pass as measured, but under contract finding 1.
   - The implementer's run at this tip records `aoe4-split-scroll`, `aoe4-civ-select`, `aoe4-min-width`, `aoe4-split-tab-order` and `aoe4-data-patch` (51 passed), plus `aoe4-build-sets`, `aoe4-my-builds` and `aoe4-auto-run` (144 passed).
   - No spec or threshold changed: `git diff 42f6001..HEAD` touches only the new spec and `civ-select.tsx`.
   - My inspection measured the run bar at 215 px at 1200, 1280 (x800 and x720) and 1800, matching the base 214.9 px from `SGS-261-acceptance-test-9.md`.
   - The pass depends on the shrunken control in finding 1.
11. UI docs: pass, unchanged. The doc states no control size.
12. English results and existing assertions unchanged: pass. No pre-existing test was edited in the delta.
13. No invariant regressions: pass (below).

Invariants touched:
- A1, A2 and A3 (`components/apps/aoe4-build-order/**`) hold. The delta is styling plus an acceptance spec, with no simulation path, data literal or random/timer value.
- spec-checklist Contracts, Scope, Naming and A1-A3 hold. The Scope item "Out of scope" is the subject of finding 1, which is a ticket-level out-of-scope line, not CONTEXT/PROJECT.

## Acceptance spec review (`acceptance/aoe4-civ-select.spec.ts`, acceptance-test's own)

Read against the Bar (its mutation record stays acceptance-test's own check):
- Test 2 asserts the opposite state first (`invalid` at `:48`, then `current` at `:54`).
- Test 4's `toBeDisabled` at `:79` and `:88` runs after `openBuildSetLink` has waited for `current`, and `:80` shows the Build select enabled at the same time, so a busy-only flag cannot pass it.
- The DOM-order check reads in one `evaluate` (`:37`), which matches the LESSONS.md `acceptance/**` entry.
- Shared setup is imported from `acceptance/helpers.ts`, following the exemplar.

No blocking finding.

## UI inspection

Served the task checkout at tip 243d6fc with `npx next dev` on port 3881, using `/tmp/claude-1000/review-SGS-261/r11/inspect.cjs` with the repo's Playwright. I loaded `/apps/aoe4-build-order` at 1200x800, 1280x800, 1280x720, 1800x800 and 375x844, first with the default English text and then with Abbasid chosen.

- Clipped overflow in the run bar: none in any size or state.
- Overlapping run-bar children: none.
- Text broken mid-word: none. "Abbasid Dynasty" needs 100 px of text in a 108 px content box.
- Sideways scroll: only at 375, which the below-minimum rule allows.
- Run bar height: 215 px at every size and state, the base height.
- Computed styles:
  - Civ select: 13.5 px font, 142x31 px.
  - Build select: 18 px font, 405x43 px.
  - Duration field: 18 px font, 265x43 px.
  - The select's top is 11 px below the Build and Duration fields (`y` 297 against 286). This is finding 1.
- Screenshots read: `w1280x800-english.png` (full page) and `w1280x800-abbasid-bar.png` (bar crop), both in `/tmp/claude-1000/review-SGS-261/r11/`.
- Server stopped: port 3881 is free.

## Bot reconciliation

`REPO.md` `reviewBot.cli` is empty and there is no `rulesFile`. Nothing to reconcile.

## Lint

`npx tsc --noEmit && npm run lint:dup` at the tip: clean, 0 clones.

## Non-blocking notes

- `civ-select.tsx:26`: the fit has 2 px of slack at 1280 px (142 of 144 px). The Build select is content-sized, so a longer stored or named build label, or a wider system font, wraps the bar again. The base had about 160 px more slack for the same case. Whatever the spec decides for finding 1 should leave margin.
- `acceptance/aoe4-civ-select.spec.ts:82`: `openBuildSetLink` already waits for `data-status` `current`, so this assertion re-checks a state the helper established.
- `acceptance/aoe4-civ-select.spec.ts:69`: a stray blank line before the closing `})` of the first `describe`.

## Coverage

- Reviewed:
  - `git diff 42f6001..HEAD`: `civ-select.tsx` and `acceptance/aoe4-civ-select.spec.ts`.
  - The branch-wide test-file diff (`git diff origin/main...HEAD` on test paths). The six unit test files are unchanged since 42f6001.
  - Also read: `build-input.tsx` (the run bar's markup), `workbench.module.css` (`.runField`, `.memberSelect`), the inline-style siblings at `step-table.tsx:134` and `chart-legend.tsx:34`, `acceptance/helpers.ts` (`openBuildSetLink`), and `build-library.ts:138` (`entryLabel`).
- Ran:
  - `mutation-items.sh` listing and `check`, with `--skip-hash` and one `--skip-item` per item of acceptance-test's own spec (26 items), over implementer reports 5, 7 and 10. Output: the one line in finding 2.
  - Lint.
  - The UI inspection.
- REPO.md Review checklist:
  - Every diff: page loaded and the civ change flow exercised.
  - AoE4 build order: screenshots at 1200, 1280 and 1800, plus 375 for below-minimum. The sticky bar is 215 px, which leaves 73% of 1200x800 and 70% of 1280x720. No Bootstrap `d-*`/`flex-*`/spacing utility is mixed with module CSS on the select. No template-literal classNames.
  - Shared code: not touched.
- No `REVIEW.md` at the repo root.
- Not run: acceptance specs (acceptance-test's stage). I did not inspect the disabled state with a set open in the browser; spec test 4 pins it.

## Spec gaps

- The Civ field cannot be "a `form-select` like the Build select" and still fit the run bar's first row at 1280 px. About 144 px is left, and a same-size select showing "Abbasid Dynasty" needs about 189 px (about 168 px as `form-select-sm`). The ticket allows a fix only in the civ field's markup or width, with no run-bar spec or threshold edited and no styling beyond the run bar's selects. The spec must pick one of these: (a) accept a smaller Civ control than its neighbours, as at this tip (13.5 px text, 31 px tall, label 11 px lower), and say so in Scope; (b) let the fix narrow another run-bar control, for example cap the Build select's width with an ellipsis, so a full-size Civ select fits; or (c) accept the extra bar row and re-baseline `aoe4-split-scroll.spec.ts:88` and the other run-bar specs. [owner]

## Verdict
verdict: NEEDS_SPEC
tip: 243d6fcf753db770a47f697c088f0bcdeb1cf8a3
