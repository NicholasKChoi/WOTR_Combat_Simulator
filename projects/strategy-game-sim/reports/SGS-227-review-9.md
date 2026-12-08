# SGS-227 review 9 (delta mode, Rework 2)

- Branch `sgs-227-compare-runs-pin-removal`, tip b2c917b3d830bef968a566aa78f815d5263761ba. Base `origin/main`.
- Delta reviewed: `git diff bf0a44f..b2c917b` (the tip review 6 approved, then acceptance-test 7 bounced). One commit, three files:
  - `components/apps/aoe4-build-order/workbench.module.css` (`.column` gains `position: relative`)
  - `acceptance/aoe4-split-layout.spec.ts` (adds a `scrollInstantly(page, 100_000)` before the 1280 rect poll)
  - `acceptance/aoe4-split-scroll.spec.ts` (the restored duration goes from `600` to `1201`)
- Scratch: `worktrees/review-sgs-227-compare-runs-pin-removal`.

## Blocking findings

None.

## Rework 2 Required fixes

- `acceptance/aoe4-split-layout.spec.ts:48` (`lastGoodTopInside`): landed. The test now scrolls the page to its end before the poll. The doc (`docs/aoe4-build-order-ui.md:13`) says the two columns "fill the viewport below the run bar", and that is the state the test now measures. All three assertions are unchanged, and the poll still reads them in one evaluate (LESSONS `acceptance/**` rule). The check still fails if either panel stacks, overflows sideways, or the results content above `results-last-good` grows past the column's visible height. Inspection at 1280x800 after the scroll: editor top 274, last-good top 618, split bottom 799.8. So the assertion has a real margin and cannot pass on every layout. See note 1.
- `acceptance/aoe4-split-scroll.spec.ts:254`: landed. The page scroll drift came from document overflow, which the CSS line removes. The `600` to `1201` change keeps the result's table shape across the re-run. `scrollColumn` scrolls the results column to `scrollHeight`, so any result with fewer rows would make the browser clamp `scrollTop`. That clamp is normal browser behavior, not a defect, and `after.results toBe before.results` still fails loudly if the shape ever changes. `1201` differs from the default `1200`, so `waitForRun` still sees a real request. The bar still shrinks (`after.barHeight < before.barHeight`), so the test still covers the error clearing. Every assertion is unchanged.
- `acceptance/aoe4-split-scroll.spec.ts:282` (`splitEndsAtViewport`): landed through the CSS line. Inspection confirms the fix: after scrolling to the end, `documentElement.scrollHeight - innerHeight` equals `scrollY`, and the split bottom matches the viewport within 1 px at 1200x800, 1280x800, 1280x720 and 1800x1000. At 1280x720 the two `.visually-hidden` paragraphs still sit below the split, but the column now contains them, so they no longer stretch the document (scrollHeight 965 = 720 + 245).

## CSS change

`position: relative` on `.column` makes each scrolling column the containing block of its absolutely positioned descendants. I checked every absolute or fixed element under the columns:

- `.dropIndicator` (`results.module.css:56`) already has a positioned parent, `.chartTableWrapper` (`:51-53`).
- recharts `Tooltip` sits inside the relatively positioned `recharts-wrapper`.
- `.annotationPopover` (`workbench.module.css:102`) is `position: fixed` and rendered through a portal (`annotation-popover.tsx:45`).
- Bootstrap `.visually-hidden` paragraphs are the target of the fix.

No `offsetTop`/`offsetParent` reads exist in the component or page code. No positioned UI changes its anchor, so nothing newly clips.

## Acceptance criteria

Delta mode: no criterion is tagged `(rework N)` or `(respec N)`. Review 6 approved every criterion at bf0a44f, and this delta changes none of the code they read (`compare.ts`, `compare-panel.tsx`, the page, `page-help.tsx`, the docs).

1. compareTable rows, order and cells: pass (unchanged since review 6).
2. best rule: pass (unchanged).
3. Missing-value duration per run: pass (unchanged).
4. Compare-run builder: pass (unchanged).
5. ComparePanel static render: pass (unchanged).
6. page-help compare section: pass (unchanged).
7. Browser, two-member set table: pass (unchanged spec).
8. Browser, held, unavailable and 400 members: pass (unchanged spec).
9. Browser, no set: one column, last numbers, fits at 1800: pass (unchanged spec). Inspection: `compare-scroll` fits at 1800.
10. Browser, pin gone, collapse survives reload: pass (unchanged spec).
11. Browser, old pin key untouched: pass (unchanged spec).
12. Typecheck and `lint:dup`: pass. I ran `npx tsc --noEmit && npm run lint:dup` at the tip: clean, 0 clones.
13. Whole acceptance suite passes: unverified. Review runs no acceptance tests. The implementer ran only the two split spec files (21 passed, twice). The whole-suite rerun belongs to acceptance-test, whose report 7 found these three failures as the only ones.
14. Docs: pass (unchanged since review 6; the delta adds no doc text).
15. No INVARIANTS regressions: pass (see below).

## Invariants touched

AoE4 A1, A2 and A3 (Paths `components/apps/aoe4-build-order/**`) hold. The delta is one CSS layout declaration and two spec inputs. It touches no game number, spend or simulation path.

## Tests and mutation record

- Pre-existing tests edited: two, both named in implementer report 8 under the ticket's rule for specs "whose assertions depend on the results column height now that the table shows without a pin ... unless it fails for that reason". Acceptance-test 7 showed they failed for that reason. No assertion changed.
- I ran `mutation-items.sh <task checkout> bf0a44f` over the delta range. It prints `at b2c917b… 35dfc2131e5be03f` and no items, which matches the implementer's statement that the delta adds or changes no test, row or assertion line.
- Over the full range (`origin/main`) it prints `at b2c917b3d830bef968a566aa78f815d5263761ba 9729aeec9057a981`, the same hash as implementer report 8. An earlier acceptance-test report (7) exists, so the hash comparison is skipped by rule anyway. It matches regardless.
- Whole-branch test files: the only test files changed since bf0a44f are the two above. Nothing else was deleted or weakened.

## Lint

`npx tsc --noEmit && npm run lint:dup` is clean (jscpd: 204 files, 0 clones).

## Bot reconciliation

`reviewBot.cli` is empty, so no bot ran. No rules file.

## UI inspection

- Setup: served the task checkout with `npx next dev -p 3877` (serve.sh). The start, the inspection and the stop ran in one script, because the sandbox gives each command its own network. The first attempt with a separate start could not connect, and that server was stopped.
- Loaded: `/apps/aoe4-build-order` at 1200x800, 1280x800, 1280x720 and 1800x1000, scrolled to the page end.
- Overflow: the only clipped element is the `chart-reorder-help` `.visually-hidden` paragraph, which is meant to be clipped. No other hidden-overflow clipping. Document `scrollWidth` equals the viewport width at every width.
- Split: split bottom equals `innerHeight` within 1 px at every size. No `.visually-hidden` element extends the document.
- Screenshots `/tmp/claude-1000/review-SGS-227/page-1280x800.png` and `page-1280x720.png`, read: run bar, Build order and Results columns side by side, Key results table with one column `1. ENG 1TC`, no clipped or overlapping text.
- Not run: a check for text wrapping inside a word. The delta adds no text and no new UI state.

## Non-blocking notes

1. `acceptance/aoe4-split-layout.spec.ts:33`: the test no longer checks that the last-good block starts above the fold on first load at 1280x800. With the table shown it starts at y=863, so that state is gone. The docs never promised a first-load fold position, and the ticket allows height-driven spec edits, so this is not a weakening of a stated contract. If the owner wants last-good visible on first load at 1280, that is a design decision, not this ticket's.
2. `components/apps/aoe4-build-order/workbench.module.css:38`: `position: relative` carries a constraint a reader would not guess: it keeps absolutely positioned visually-hidden text inside the scrolling column. Without it, that text stretches the page past the split. A one-line comment would stop someone from removing it as redundant. The split-scroll capped-bar test does guard it.
3. Outside the delta: at 1200 and 1280 the single-column `compare-key-numbers` table is wider than its `compare-scroll` box (`scrollWidth > clientWidth`). `compare-scroll` scrolls rather than clips, and criterion 9 only requires a fit at 1800, where it fits. Review 6 covered this area; I note it only for the record.

## Coverage

- Reviewed: the full delta (3 files), the specs' helpers (`scrollInstantly`, `scrollColumn`, `openLongBuild`, `barSnapshot`), every positioned CSS rule and inline position in `components/apps/aoe4-build-order/`, the layout sentence in `docs/aoe4-build-order-ui.md`, LESSONS (`acceptance/**`), and the spec-checklist sections for `components/**` and A1-A3.
- REPO.md Review checklist "Every diff" asks for `npx next build`. I did not run it. The delta is one CSS declaration plus specs, and implementer report 8 records a completed build at this tip. The page loaded and rendered in `next dev` during inspection.
- Not run: acceptance specs (rule).

## Verdict
verdict: APPROVE
tip: b2c917b3d830bef968a566aa78f815d5263761ba
