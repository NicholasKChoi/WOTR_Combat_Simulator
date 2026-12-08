# SGS-227 implementer report 8 (Rework 2)

- Ticket: SGS-227. Branch: sgs-227-compare-runs-pin-removal. Tip: b2c917b3d830bef968a566aa78f815d5263761ba (on top of bf0a44f). Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-227-compare-runs-pin-removal
- `checkout.sh task` reused the checkout at bf0a44f. The checkout had no `origin/<branch>` ref, so no own-commit check applied.

## Root cause

All three failures had one cause that was not the table's height. `.visually-hidden` paragraphs (`chart-reorder-help`, `chart-order-status`) sit inside `results-last-good`. They are absolutely positioned, and no ancestor is positioned, so the scrolling columns do not clip them. With the table shown, `results-last-good` sits lower, so these paragraphs landed past the workbench's bottom edge. That stretched the document 92 px beyond the split (html scrollHeight 1057 against 965 for the body). This made `splitEndsAtViewport` false and made the page scroll drift.

I found it with a temporary debug spec (deleted, never committed). With Key results collapsed the document ended at the split. With it expanded, the only overflow came from these absolute elements.

## Files touched

- `components/apps/aoe4-build-order/workbench.module.css`: `.column` gains `position: relative`, so each scrolling column contains absolutely positioned descendants.
- `acceptance/aoe4-split-layout.spec.ts`: the 1280 test calls `scrollInstantly(page, 100_000)` before the rect poll. On first load the split begins at y=478 of 800 (header and run bar above it), so the last-good block now starts at y=863 (table shown). The test now checks both the editor top and the last-good top inside the viewport once the page is scrolled to the workbench. The assertions are unchanged.
- `acceptance/aoe4-split-scroll.spec.ts`: the "clearing the duration error" test restores 1201 instead of 600. 600 changes the result's table row count (3 rows to 2 in the debug run), which shrank the results column and moved its `scrollTop`, so `after.results toBe before.results` failed. 1201 keeps the shape: 3 rows before and after, with `scrollTop` equal. 1199 also drops a row, so I did not use it. The restored value must differ from the default 1200, because the same input is served from cache and makes no request. All assertions are unchanged.
- Ticket `SGS-227-compare-runs-pin-removal.md`: the Rework 2 boxes are ticked.

## Rework 2 checklist

- [x] `aoe4-split-layout.spec.ts:48` passes (scroll to the workbench, same assertions).
- [x] `aoe4-split-scroll.spec.ts:254`: the 12 px scroll drift came from the stray document overflow. The CSS fix and the 1201 restore remove it, and scrollY holds within 1 px.
- [x] `aoe4-split-scroll.spec.ts:282`: `splitEndsAtViewport` is true after the CSS fix.

## Tests run

- `npx playwright test acceptance/aoe4-split-layout.spec.ts acceptance/aoe4-split-scroll.spec.ts` ran twice at the final state: 21 passed each time. Before the CSS fix, the capped-bar test failed on `splitEndsAtViewport`. It passed after the fix, so the CSS line is what that assertion detects. The other two failures were reproduced and then cleared by the spec adjustments above.
- `npm test`: 106 files passed and 1 skipped; 3513 tests passed, 9 skipped.
- `npx tsc --noEmit && npm run lint:dup` passed. `npx next build` completed.
- I did not run the whole acceptance suite; that is acceptance-test's.

## Pre-existing tests edited

- `acceptance/aoe4-split-layout.spec.ts`, test "split at 1280: both panels shown side by side inside the viewport": added a scroll step. The ticket's rule for specs that depend on results-column height allows it, because the spec failed for that reason.
- `acceptance/aoe4-split-scroll.spec.ts`, test "clearing the duration error at the end of the page keeps the scroll position and the columns": the restored duration changed from 600 to 1201. The same rule allows it.

## Mutation checks

`mutation-items.sh . origin/main` prints `at b2c917b3d830bef968a566aa78f815d5263761ba 9729aeec9057a981`. It lists no item for the two spec files I changed, because I added or changed no test, row or assertion line (a `scrollInstantly` call and a literal in a call argument), so there are no breaks to run and no mutate scratch was created. The tree is unchanged, so the `tree-record.sh` before and after comparison does not apply.

The CSS line's guard is the pre-fix failure: with the line absent, `aoe4-split-scroll.spec.ts:282` (`splitEndsAtViewport`) fails. With it present, the test passes.

## Doc claims

None added.

## Codegen, build, lint

- No codegen is configured.
- Build, `tsc` and `lint:dup` are clean.

## Invariant check

No game number, simulation output or AoE4 A1-A3 path is touched. The change is CSS layout and two specs.

## Unverified assumptions added

None.

## Defects fixed in code this ticket changes

The document overflow from absolutely positioned visually-hidden chart text, described under Root cause. It was latent before this ticket and the table exposed it. The two split specs cover it.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: b2c917b3d830bef968a566aa78f815d5263761ba
