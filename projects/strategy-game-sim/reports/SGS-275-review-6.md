# SGS-275 review 6

- Ticket: SGS-275 (Feature, aoe4-build-order, risk standard), first review, full diff
- Branch `sgs-275-hole-uses-combinations`, tip `e977cb12c47d09884916037978f81e16c4bc8bda`, base `origin/main` (d758cfe)
- Scratch: `worktrees/review-sgs-275-hole-uses-combinations` (removed after this report)

## Blocking findings

1. `components/apps/aoe4-build-order/search-panel.tsx:190` - correctness - `textField` now takes a second parameter, `note?: ReactNode`, and this line still passes it straight to `.map`: `(['scoreTimes', 'floatWeight', 'floatFrom', 'floatTo'] as const).map(textField)`. `Array.prototype.map` passes the index as the second argument, so each of those four field blocks renders its index (`0`, `1`, `2`, `3`) as a stray digit under its input. tsc accepts it because a number is a `ReactNode`. Reproduced in the UI inspection: at 1200, 1280 and 1800 px the Search view shows `0` under Score times, `1` under Float weight, `2` under Float from and `3` under Float to (screenshots `w1200-fit.png` and `w1800-fit.png`). The base has no such digits, since `textField` had one parameter there. This is a visible defect on every Search view load. No test catches it: the static render tests never read the text of those field blocks. - direction: write `.map((field) => textField(field))` on line 190. Add a unit test in `components/apps/aoe4-build-order/search-panel.test.ts` that checks each of the four field blocks holds only its label and input. One way: for each of `scoreTimes`, `floatWeight`, `floatFrom` and `floatTo`, take the markup from that field's `<input ... data-testid="search-<field>" ...>` tag to the next `</div>`, and expect it to have no text (`''` after stripping tags). It fails on the production break `search-panel.tsx:190` `.map(textField)` (at the tip it reads `0`, `1`, `2`, `3`) and passes once the line passes only the field. The precondition holds in the default `view()` render: the four fields always render.
   criterion: new: Panel render unit test: the Score times, Float weight, Float from and Float to field blocks hold only their label and input, with no extra text (a test fails if a field block renders anything after its input).
2. `docs/aoe4-build-order-ui.md:286` and `lib/aoe4-build-order/search/template.ts:437` - contract (text) - Both sentences say a line the grammar rejects counts nothing. `holeUses` reads each line on a fresh state (`template.ts:442`), so it cannot see a line that is rejected only because of where it sits. Probe: 9 nested `#if A0` to `#if A8` blocks. `parseSearchTemplate` rejects body line 10 (`#if A8`) with `blocks nest more than 8 deep`, yet `holeUses(body).get('A8')` is `{ lines: [10], count: 1 }`. The owner can reach this by typing the body. The ticket's per-line scan is the intended behaviour, so the fix is the text. Facts to keep in each sentence: a rejected line counts nothing. In the doc, also keep "counted the way the parser reads the line (two `{N}` on a line count 2)" untouched. In the JSDoc, also keep the names in `{...}`, `@{...}`, `#if` and `#repeat` expressions, the distinct 1-based lines in ascending order, and the number of references. - direction: in `docs/aoe4-build-order-ui.md:286` replace "a line the template grammar rejects counts nothing." with "a line the template grammar rejects on its own counts nothing (each line is read apart from the others, so a line rejected only for where it sits, such as a block nested too deep, still counts)." In `lib/aoe4-build-order/search/template.ts:437` replace "a line the grammar rejects counts nothing." with "a line the grammar rejects on its own counts nothing (each line is read apart from the others, so a block nested too deep still counts)."

## Acceptance criteria

1. `holeUses` unit table: pass. `template.test.ts:550-571` has one row per listed case. The record has a claim row and a failing break for each.
2. `holeUses` agrees with the parser: pass. `template.test.ts:573-588` walks the parsed template and pins `{A: 2, B: 2, N: 3}`. The body includes the `and`/`or` keywords and a number. The regex-tokenizer break fails at :587.
3. `holeValueCount` table: pass. `template.test.ts:591-607`. Each numeric row also checks the parser's own value count for the same text.
4. Combination count table: pass. `template.test.ts:610-621`. It covers no rows, the product, null first, middle and last, and 1e16.
5. Text function table (respec 1): pass. `search-panel.test.ts:309-349`. It covers 1e15 with separators, the exponent form for 1e15+2, 1.23456e16, 9.996e20 and 1e32, `—`, equality as a fit, a padded budget, 0, empty, `1.5`, `1e3` and a word.
6. Panel render tests: pass. `search-panel.test.ts:239-306`. Zero, one and several rows are covered at :289. That the text sits beside the budget field is covered at :295.
7. Playwright hole-use marks: pass by reading. `acceptance/aoe4-page-search.spec.ts:705-752`. It reads computed background colours (3 distinct values), keeps the marks across name, values and start, moves them to row 2, clears them on body focus and on Remove, and moves them on a body edit. The implementer ran the spec file: 32 passed.
8. Playwright counts and combinations (respec 1): pass by reading. `aoe4-page-search.spec.ts:754-808`.
9. Tab order unchanged: pass. No existing tab-order unit or Playwright assertion was edited. The count spans have no tabindex (`search-panel.test.ts:274`).
10. Docs: fail. See blocking finding 2: one sentence, in both the UI doc and the JSDoc, says more than the code does. The README row for `search/template.ts` matches the three exports.
11. No INVARIANTS.md regressions: pass (below).

## Invariants touched

- A1: holds. No game number added. `EXPONENT_FORM_ABOVE` (1e15) is a display threshold the ticket sets.
- A2: holds. No payment path touched.
- A3: holds. The new functions are pure, with no randomness and no clock.
- S1 to S3: no site-wide paths touched. No new numeric input or loop needs a cap: `holeValueCount` goes through the parser's 100-value limit.

## spec-checklist

- Contracts: `holeUses`, `holeValueCount` and `combinationCount` match the ticket's names and the On merge Key surfaces line.
- Scope: nothing out of scope is implemented. No change to the grammar, `parseSearchTemplate`, Run or the worker. `golang/` is untouched.
- No open question is answered with an invented constant.
- Naming: the names state intent.
- A1 to A3: as above.

## Tests and mutation record

- `mutation-items.sh check` over `origin/main` with `SGS-275-implementer-5.md` printed nothing and exited 0. Every item has an item row and the hash is current.
- I read the claim rows against each test name: every claim in each name has a row whose failing line is an assertion of that test. Stated choices have the rejected alternative as a working implementation: own tokenizer, sum instead of product, equality not fitting, `Number.isFinite` reading `1e3`, and untrimmed names.
- Pre-existing tests: only `view()` in `search-panel.test.ts:27,30` gained the two new prop defaults, as ticket item 4 allows. No assertion changed. The acceptance spec diff only appends.
- No Bug-ticket regression requirement applies (Feature).

## Linter

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones in both jscpd configs. tsc cannot see finding 1, because a number index is a valid `ReactNode`.

## Review bot

- `reviewBot.cli` is empty and there is no rules file. Skipped.

## Conventions

- `holeValueCount` follows the same try/catch-to-null shape as `parseTemplateSeconds` (`template.ts:151`), and rethrows anything that is not a `LineIssue`, as `parseSearchTemplate:560` does.
- The gutter class is combined with `cn` (`search-panel.tsx:329`), as the issue mark is. No Bootstrap utilities are mixed with module CSS on one element: `.uses` is module-only, and `Combinations` uses only `form-text mt-1`.
- The new tests use the file's existing `view()`, `tag` and `textOf` helpers and `it.each` tables. The acceptance spec reads the gutter state in one `evaluate` under `expect.poll`, and scrolls targets into view instantly before focusing them, as the exemplar `acceptance/aoe4-build-order-step-band.spec.ts` and LESSONS.md require.
- No helper was copied from another `lib/aoe4-build-order/` module. `holeUses` and `holeValueCount` reuse `readLine` and `holeValues`.

## Correctness notes

- Focus: the row's `onBlur` clears the focus and `onFocus` sets it, so moving between one row's controls ends on the same index. Remove clears the focus before `removeHole`. The Playwright case at :741 fails without that clearing.
- `combinationSummary`: the digits-only regex comes before `Number()`, the fit uses `count > budget` (so equality fits), and leading zeros are stripped only for display. The count is at least 1, so a budget of 0 never fits. The largest product is 100^16 = 1e32, which is finite. `toExponential(2)` is within about 0.5% of the count.
- `combinationCount` counts a row with no name and no values as a row, which shows `—`. `composeSearchTemplate` (`template-form.ts:67`) drops that row from Run, but the ticket asks for this.

## UI inspection

- Served the task checkout with `npx next dev -p 3877` through `serve.sh` and stopped it afterwards (`stopped: port 3877 free`). The start, the script and the stop ran in one wrapper command because of the sandbox's per-command network.
- Loaded `/apps/aoe4-build-order` in the Search view at 1200, 1280 and 1800 px (the REPO.md AoE4 checklist widths; the ticket names none). The setup: a 6-line body using V on lines 2-3 and W on line 4, and hole rows V `6..25`, W `1..5`, an empty row, and a wide name with `0..300 step 60`. Budget 1500, then Run. Three states: values of row 1 focused (combinations `—`), name of row 2 focused with all rows valid (`1,200, every combination fits in the budget of 1500`, `data-fits=true`), and body focused with budget 50 (`1,200`, no `data-fits`).
- Overflow: the only element whose content overflows its box is the hole-name input holding the wide name. That is ordinary text scrolling inside an input, and the existing layout case covers it. No panel or page scrolls sideways at any width.
- Overlaps: none in the hole rows or the labels row.
- Mid-word wraps: none. The fit text wraps over 3 lines at word boundaries in the budget column.
- Styles: marked gutter lines are `rgb(207, 244, 252)` with an inset `rgb(13, 202, 240)` bar. Unmarked lines are transparent. The marks moved from V's lines [2, 3] to W's line [4] and cleared on body focus. Counts read `3 uses`, `1 use`, empty for the empty-name row, and `0 uses`.
- Screenshots (`$TMPDIR/review-SGS-275/w{1200,1280,1800}-{focusV,fit,nofit}.png`) show the stray `0`, `1`, `2`, `3` under the four float and score fields (finding 1).
- Run did not mark an issue line in this setup, so I could not compare the issue and hole-use colours on screen. The Playwright case at :721 asserts 3 distinct backgrounds.

## Non-blocking notes

- The vitest run of the two changed files gives 269 passed, where the implementer report says 270. That is likely a count taken before `df4b627` dropped a duplicate test. Not material.
- `holeUses` runs on every `SearchPanelView` render over the whole body. That is cheap at textarea sizes, so it is not a finding.

## Coverage

- Reviewed all 8 changed files: `template.ts`, `template.test.ts`, `search-panel.tsx`, `search-panel.module.css`, `search-panel.test.ts`, `acceptance/aoe4-page-search.spec.ts`, `docs/aoe4-build-order-ui.md`, and `lib/aoe4-build-order/README.md`.
- Ran `npx next build` (succeeded), lint, the two changed unit files, and a review probe that I deleted after. I ran no acceptance tests.
- REPO.md checklist: Every diff (build, page loaded) and AoE4 build order (no copied helper, docs read against code, screenshots at 1200/1280/1800, no `d-*` mixing, `cn` used) were both applied. The other sections' paths were not touched.
- The `LSP` tool is not available. I found the callers of `textField` with grep, which is how finding 1 surfaced.

## Required fixes

- [ ] components/apps/aoe4-build-order/search-panel.tsx:190 - Change `(['scoreTimes', 'floatWeight', 'floatFrom', 'floatTo'] as const).map(textField)` to `.map((field) => textField(field))`, so the map index is no longer passed as `note` and rendered as a stray digit under each field. Add a `search-panel.test.ts` test that, for each of `scoreTimes`, `floatWeight`, `floatFrom` and `floatTo`, reads the markup from that field's input tag to the next `</div>` and expects no text. At the tip it reads `0`, `1`, `2`, `3`; after the fix it reads `''`.
  criterion: new: Panel render unit test: the Score times, Float weight, Float from and Float to field blocks hold only their label and input, with no extra text (a test fails if a field block renders anything after its input).
- [ ] docs/aoe4-build-order-ui.md:286 - (text) Replace "a line the template grammar rejects counts nothing." with "a line the template grammar rejects on its own counts nothing (each line is read apart from the others, so a line rejected only for where it sits, such as a block nested too deep, still counts)."
- [ ] lib/aoe4-build-order/search/template.ts:437 - (text) Replace "a line the grammar rejects counts nothing." with "a line the grammar rejects on its own counts nothing (each line is read apart from the others, so a block nested too deep still counts)."

## Verdict
verdict: REQUEST_CHANGES
tip: e977cb12c47d09884916037978f81e16c4bc8bda
text-only: no
