# SGS-275 review 8

- Ticket: SGS-275 (Feature, aoe4-build-order, risk standard). This is the review of rework 1, after my review 6 (REQUEST_CHANGES at `e977cb12c47d09884916037978f81e16c4bc8bda`).
- Branch `sgs-275-hole-uses-combinations`, tip `40ea45bc02c16aa61ddae85420c03be85dc362d4`, base `origin/main` (d758cfe). The rework is one commit (`40ea45b`) on top of the bounced tip.
- Scratch: `worktrees/review-sgs-275-hole-uses-combinations`, removed after this report.
- Scope: review 6 covered the full branch at `e977cb1`. This pass reads the rework delta (`git diff e977cb1..HEAD`) and everything it touches. It also re-checks every test file across the whole branch against the Bar, and re-runs lint, the unit files, the mutation-items check and a UI inspection on the tip.

## Blocking findings

None.

## Required fixes from review 6

1. `search-panel.tsx:190`: landed. The line now reads `.map((field) => textField(field))`, so the map index no longer reaches `note`. The other `textField` callers are fine: line 170 passes one argument, and line 206 passes `<Combinations>` only for `budget`, `undefined` otherwise. A new test was added as dictated: the `SearchPanelView text fields` `it.each` table in `search-panel.test.ts:286-294`. It takes the markup from each field's `data-testid` input tag to the next `</div>` and expects `''`. It first checks that the field exists (`start > -1`).
   - The test can fail. With the old `.map(textField)`, React renders `0` to `3` as text nodes after the `<input/>` and before `</div>` (`search-panel.tsx:164`). The implementer's record shows 4/4 rows failing at :292 on that break.
2. `docs/aoe4-build-order-ui.md:286`: landed verbatim. The facts kept are all there: the use definition, "counted the way the parser reads the line (two `{N}` on a line count 2)", and that a rejected line counts nothing.
3. `lib/aoe4-build-order/search/template.ts:437`: landed verbatim. The facts kept are all there: `{...}`, `@{...}`, `#if` and `#repeat` expressions, the distinct 1-based lines in ascending order, the number of references, and that a rejected line counts nothing.
   - The new text matches the code. `holeUses` reads each line on a fresh state, which is what the review 6 probe showed (`A8` on a 9-deep `#if` line is still counted).

The delta touches nothing else.

## Acceptance criteria

1. `holeUses` unit table: pass. The tests are unchanged from review 6 (`template.test.ts:550-571`).
2. `holeUses` agrees with the parser: pass (`template.test.ts:573-588`).
3. `holeValueCount` table: pass (`template.test.ts:591-607`).
4. Combination count table: pass (`template.test.ts:610-621`).
5. Text function table (respec 1): pass. The tests are unchanged; their lines shifted by 10 in `search-panel.test.ts`.
6. Panel render tests: pass. The tests are unchanged.
7. Playwright hole-use marks: pass by reading. The spec is unchanged since review 6. The implementer's spec run (report 5) still applies, because the delta touches no code the spec exercises apart from removing the stray digits.
8. Playwright counts and combinations (respec 1): pass by reading, as in criterion 7.
9. Tab order unchanged: pass. No tab-order assertion was edited, and the delta adds nothing focusable.
10. Docs: pass. The over-claiming sentence is fixed in both the UI doc and the JSDoc. The README row is unchanged and still matches the three exports.
11. No INVARIANTS.md regressions: pass (below).
12. New criterion (rework 1, from the `criterion: new:` line; not yet added to the ticket's list): pass. `search-panel.test.ts:286-294` checks that the Score times, Float weight, Float from and Float to field blocks hold nothing after their input. The UI inspection confirms it at the tip.

## Invariants touched

- A1: holds. The delta adds no game number.
- A2: holds. No payment path is touched.
- A3: holds. The delta adds no randomness or clock.
- S1 to S3: no site-wide paths are touched.

## spec-checklist

- The delta changes no names, contracts or scope. The review 6 checklist results stand (contracts match Key surfaces and the On merge line, nothing out of scope, no invented constant).

## Tests and mutation record

- `mutation-items.sh check` over `origin/main`, with `SGS-275-implementer-5.md` and `SGS-275-implementer-7.md`, printed nothing and exited 0. Every item has an item row and the hash is current. There is no acceptance-test report for this ticket, so no `--skip-hash` or `--skip-item` was needed.
- The new test's item row and claim row (`search-panel.test.ts:287`) fail at :292, which is the test's own assertion, on the dictated production break. Report 7 carries the other rows from report 5 shifted by 10 lines. I spot-read several of the shifted rows (:299/:300-302, :305/:307/:309, :339/:352/:354) against the tip file, and they point at the matching assertions.
- Test files across the branch: compared with review 6, the only test change is the added table. No pre-existing assertion was edited. `view()` still gains only the two new prop defaults allowed by ticket item 4, and the acceptance spec diff still only appends lines.
- The new test follows the file's conventions: an `it.each` table and the shared `view()` helper.

## Linter

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.

## Review bot

- `reviewBot.cli` is empty and there is no rules file, so this section was skipped.

## Conventions

- The arrow-wrapper fix matches line 206 in the same component (`.map((field) => textField(field, ...))`).
- The new test sits in its own `describe` beside the hole-uses and combinations blocks, like its neighbours in `search-panel.test.ts`.

## Correctness

- The delta is a one-line call-site fix plus two comment/doc sentences. No new branch, resource or async path.

## UI inspection

- I served the task checkout (at tip `40ea45b`, clean status) with `npx next dev -p 3879` through `serve.sh`, in one wrapper command because of the sandbox's per-command network. It was stopped afterwards (`stopped: port 3879 free`).
- I loaded `/apps/aoe4-build-order`, Search view, at 1200 and 1280 px. The setup was a 5-line body using V on lines 2-3 and W on line 4, rows V `6..25` and W `1..5`, budget 1500, and the focus in row 1's values input.
- Text after each field's input: empty for `scoreTimes`, `floatWeight`, `floatFrom`, `floatTo`, `stallSeconds`, `seed` and `name`. For `budget` it reads `Combinations: 100, every combination fits in the budget of 1500` (`data-fits=true`). The stray digits from review 6 are gone.
- Overflow and overlap: none in the panel. Hole rows and the labels row have no overlapping children. The page does not scroll sideways at either width.
- Gutter: lines 2-3 are `rgb(207, 244, 252)` with `data-hole-use`; lines 1, 4 and 5 are transparent. Counts read `3 uses` and `1 use`.
- Screenshot: `$TMPDIR/review-SGS-275-8/w1280-panel.png`. It shows the fields, the combination text wrapping at word boundaries, and the counts beside the rows, with no digits under any field. The element screenshot is cropped oddly by the page's scroll layout, which is an artifact of the capture, not of the page.

## Non-blocking notes

- The rework's `criterion: new:` line is not yet in the ticket's Acceptance criteria list. The implementer left it for the ticket owner, so the manager should append it as criterion 12. It is judged above as passing.

## Coverage

- I read the full rework delta (`search-panel.tsx`, `search-panel.test.ts`, `docs/aoe4-build-order-ui.md`, `template.ts`) and the `textField` definition and callers. I re-checked the test files across the branch.
- I ran lint, the two changed unit files (273 passed), the mutation-items check, and the UI inspection. I ran no acceptance tests and did not re-run `npx next build`: the delta changes one call expression and comments, tsc is clean, and the dev server compiled and rendered the page.
- REPO.md checklist: Every diff (page loaded) and AoE4 build order (docs read against the code, no copied helper, screenshots at 1200 and 1280) were applied to the delta. 1800 px was covered in review 6, and the delta changes no layout.
- The `LSP` tool is not available. I found the callers of `textField` with grep.

## Verdict
verdict: APPROVE
tip: 40ea45bc02c16aa61ddae85420c03be85dc362d4
