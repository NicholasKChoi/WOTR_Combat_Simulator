# SGS-236 implementer report

- Ticket: SGS-236. Branch: sgs-236-key-results-table-fits-1200-1280. Tip: 8345d508b98fb2fd0f0a602c9fd3d43a203716b7 (one commit on origin/main d70b9a6).
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-236-key-results-table-fits-1200-1280

## Files touched
- components/apps/aoe4-build-order/results.module.css: removed `.scrolledTable { min-width: 30rem }`; `.scrollBox` overflow-x auto kept.
- components/apps/aoe4-build-order/compare-panel.tsx: the table's className is now the plain `table table-sm` (the removed class was used only here).
- acceptance/aoe4-compare-table-fit.spec.ts (new): 6 tests, widths 1200 (MIN_SUPPORTED_VIEWPORT), 1280 (SPLIT_VIEWPORT), 1800 (WIDE_VIEWPORT) x default page (2 columns) and a three-member set (4 columns).

## Tests
- Spec, single file: `run.sh . "npx playwright test acceptance/aoe4-compare-table-fit.spec.ts"` after `link-node-modules.sh . && npm run acceptance:setup`: 6 passed. Run together with acceptance/aoe4-build-sets-compare.spec.ts (the existing wrapper test): 32 passed.
- Invariant encoded: the compare-scroll wrapper has no sideways scroll (scrollWidth - clientWidth = 0), the document has no horizontal overflow, no th/td has scrollWidth > clientWidth, the wrapper computes overflow-x auto, the table is visible, and the th count is 2 or 4. All read in one evaluate under expect.poll.
- `npm test`: 106 files passed, 1 skipped (blob live); 3513 tests passed, 9 skipped (pre-existing).
- Pre-existing tests edited: none.

## Bug regression at base
Base d70b9a6 (the unchanged production code, with the new spec copied in): 4 failed, 2 passed. The four 1200 and 1280 px cases failed on `.toEqual({ wrapperOverflow: 0, pageOverflow: 0, clippedCells: 0 })` (spec line 65) with `wrapperOverflow: 6`. The two 1800 px cases passed, as the ticket expects. Verified by running the spec in the task checkout before the CSS change.

## Mutation checks
`at 8345d508b98fb2fd0f0a602c9fd3d43a203716b7 ec61a97331c304ad`, unchanged at the final tip. Ran in the `mutate-sgs-236` scratch, provisioned with `link-node-modules.sh . && npm run acceptance:setup`. tree-record.sh on the task checkout before and after: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). The scratch was removed.

| Item | Break | Failing line |
|---|---|---|
| spec:44 test (reproduces base: minimum width wider than the column) | results.module.css: `.scrollBox table { min-width: 30rem }`; rows 1200 and 1280 fail with wrapperOverflow 6, 1800 passes | spec:65 |
| spec:44 claim "fits its wrapper", all widths | `.scrollBox table { min-width: 100rem }`; all 6 fail | spec:65 |
| spec:44 claim "fits the page" | `:global(body) { min-width: 3000px }`; all 6 fail with pageOverflow 1800/1720/1200 | spec:65 |
| spec:44 claim "every cell readable" | `.scrollBox td, th { display: inline-block; width: 20px; overflow: hidden; white-space: nowrap }`; all 6 fail with clippedCells 8 or 12 | spec:65 |
| spec:44 claim "on a set of three members" (columns) | compare-panel.tsx:50 `runs.slice(0, 1).map`; the three 4-column rows fail | spec:49 |
| spec:47 assertion | compare-panel.tsx:46 table `hidden`; all 6 fail | spec:47 |
| spec:48 assertion | `.scrollBox { overflow-x: visible }`; all 6 fail | spec:48 |
| spec:49 assertion | same break as the th-count row | spec:49 |

A page-overflow break through the wrapper itself (width 3000px, absolute left 2500px, margin-right -300px) did not move the document width, because an ancestor clips it. That is why the page break uses body. Page overflow was 0 at base, so the wrapper assertion is the one that catches the bug.

## Codegen, build, lint
- codegen: not set. `npx next build`: passed. `npx tsc --noEmit && npm run lint:dup`: passed, 0 clones.
- `git status` clean; `git diff --stat origin/main` shows only the three files above.

## Doc claims
None added or changed.

## Invariant check
A1-A3 untouched (CSS and a className only).

## Unverified assumptions added
None.

## Defects fixed in code this ticket changes
None beyond the bug itself.

## Out-of-scope findings
None.

## Verdict
verdict: needs_review
tip: 8345d508b98fb2fd0f0a602c9fd3d43a203716b7
