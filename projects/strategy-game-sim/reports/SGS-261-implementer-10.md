# SGS-261 implementer report (10), Rework 2

- Ticket SGS-261, branch `sgs-261-page-civ-picker`, tip `243d6fcf753db770a47f697c088f0bcdeb1cf8a3`, checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-261-page-civ-picker`.

## Files touched

- `components/apps/aoe4-build-order/civ-select.tsx`: the `<select>` is now `form-select form-select-sm` with inline `width: 7.9rem`, `paddingInline: 0.4rem 1.4rem`, `fontSize: 0.75rem`. No change to `workbench.module.css`, specs or thresholds.

## Required fix

- [x] `civ-select.tsx:24` fit the run bar's row at 1280x800. Measured with a temporary probe spec (deleted, not committed) at the split viewport: bar height 275.4 px before, 214.9 px after (the base value). Build 405, Civ 142, Duration 265 and the view buttons now share the first row; the row's content width allows 144 px for the Civ field (1086 - 405 - 265 - 218 - 3x18 gap). Intermediate widths (9.5rem, then sm at auto, 8.75rem, 8.4rem) still wrapped. A screenshot of "Abbasid Dynasty" selected shows the full text, no clipping, at the final size.

## Tests run

- `aoe4-split-scroll`, `aoe4-civ-select`, `aoe4-min-width`, `aoe4-split-tab-order`, `aoe4-data-patch`: 51 passed (includes `aoe4-split-scroll.spec.ts:88`, which failed before).
- `aoe4-build-sets`, `aoe4-my-builds`, `aoe4-auto-run`: 144 passed.
- These are existing specs, run only to confirm the fix (acceptance-test owns the suite run); none edited.
- `npx vitest run components/apps/aoe4-build-order`: 52 files, 1483 passed. `npm test`: 4397 passed, 2 skipped.
- `npx tsc --noEmit && npm run lint:dup`: clean. `npx next build`: succeeds. No codegen is set.

## Pre-existing tests edited

None. No unit test was added or changed (style-only change), so no mutation items.

## Mutation checks

No test, row or assertion was added or changed in this pass (`mutation-items.sh` lists nothing new for this commit). The layout is checked by the existing `aoe4-split-scroll.spec.ts:88`, which failed on the previous tip (275.4 px bar) and passes now. No `mutate` scratch was created.

## Doc claims

None added or changed.

## Invariant check

A1, A2, A3 are not touched; English results and existing assertions are unchanged.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 243d6fcf753db770a47f697c088f0bcdeb1cf8a3
