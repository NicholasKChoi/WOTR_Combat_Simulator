# SGS-261 implementer report (18), Rework 3

- Ticket SGS-261, branch `sgs-261-page-civ-picker`, tip `e238161019aeff8c5f3fe3ec79aed251cb7ee3da`, checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-261-page-civ-picker`.
- `checkout.sh task` reused the checkout at tip `3a05acfc961cb93d2b1ef2374222d3120a99d41e`; the checkout has no `origin/sgs-261-page-civ-picker` ref, so no own-commit check applies. Tip unchanged by the call.

## Files touched

- `docs/aoe4-build-order-ui.md:408`: the civ-select sentence replaced with the exact text of the Rework 3 fix.
- `acceptance/aoe4-civ-select.spec.ts`: the `read()` call and every assertion after it are wrapped in `await expect(async () => { ... }).toPass()`, assertions unchanged.

Both Required-fixes items are done (ticket boxes are ticked by tech-lead's record, not edited here).

## Tests run

- Acceptance, single file: `bash run.sh . "link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-civ-select.spec.ts"` gave 1 passed.
- No code outside the spec changed; unit suite and build not re-run (previous pass: `npm test` 4397 passed, `npx next build` clean). `commands.lint` (`npx tsc --noEmit && npm run lint:dup`) not re-run for a one-spec wrap and a docs sentence.

## Pre-existing tests edited

`acceptance/aoe4-civ-select.spec.ts` is this ticket's own spec; its assertions are unchanged, only wrapped in `toPass()`.

## Doc claims

`docs/aoe4-build-order-ui.md:408`: "A second civ line is rejected too and does not change the select: it shows the first civ line's civ when that line is accepted, and English otherwise." Made true by `lib/aoe4-build-order/parse-text.ts` `textCiv` (the civ of the first accepted `civ:` line; a later line is rejected) and `civ-select.tsx` `civSelectState`, covered by `civ-select.test.ts:36` rows. "The issue list reports each rejected line as for any parse issue." The sentence's remaining claims are the Rework 3 text verbatim.

## Pinned outputs

None.

## Mutation checks

`mutation-items.sh` line: `at e238161019aeff8c5f3fe3ec79aed251cb7ee3da 51fccc23c4f84acd`

Checks ran in the `mutate-SGS-261` scratch (`checkout.sh scratch`, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`; codegen is empty), removed after. `tree-record.sh` on the task checkout before and after: `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match; empty status listing). Each break was run as `npx playwright test acceptance/aoe4-civ-select.spec.ts` in the scratch and reset with `git checkout -- <file>` and a clean `git diff --exit-code`. To name the failing line, the scratch copy of the spec carried line tags in the assertion messages (`L40`, `L43 civ-select`, ...) and a 3 s `toPass` timeout; that edit is scratch-only. Playwright reports a failure inside `toPass` at the `toPass` line, so the tag in the error message is the failing assertion. Every other row is unchanged in text and carried from report 16 (unit test rows) and report 7.

| item | break (file:line, change) | alternative | failing assertion |
|------|---------------------------|-------------|-------------------|
| acceptance/aoe4-civ-select.spec.ts:13 | `civ-select.tsx:26` select gets `form-select-sm` plus `fontSize: 0.75rem` | shrunk select | acceptance/aoe4-civ-select.spec.ts:40 |
| claim acceptance/aoe4-civ-select.spec.ts:13 "full size like the Build select" | shrunk select; then `style height: 2rem` | | acceptance/aoe4-civ-select.spec.ts:40 (font 18px vs 13.5px), :41 (42.5 vs 36) |
| claim acceptance/aoe4-civ-select.spec.ts:13 "every run bar label sits directly above its own control" | Civ label `position: absolute; marginTop: 5rem`; `translateX(3rem)` on the select; `build-input.tsx:81` bar `height: 20px`; duration label `marginBottom: 3rem` | detached label | acceptance/aoe4-civ-select.spec.ts:43, :44, :45, :46 |
| acceptance/aoe4-civ-select.spec.ts:16 | `build-input.tsx:117` `<CivSelect>` removed (unchanged line and text; run in report 16) | | acceptance/aoe4-civ-select.spec.ts:16 |
| acceptance/aoe4-civ-select.spec.ts:38 | the wrapper: any break below fails inside it; a shrunk select makes `toPass` throw the inner `expect` error | | acceptance/aoe4-civ-select.spec.ts:40 |
| acceptance/aoe4-civ-select.spec.ts:40 | shrunk select (`form-select-sm`, `fontSize: 0.75rem`): "18px" vs "13.5px" | | acceptance/aoe4-civ-select.spec.ts:40 |
| acceptance/aoe4-civ-select.spec.ts:41 | `style height: 2rem` on the Civ select, same font size: 42.5 vs 36 | | acceptance/aoe4-civ-select.spec.ts:41 |
| acceptance/aoe4-civ-select.spec.ts:43 | Civ label `position: absolute; marginTop: 5rem` | | acceptance/aoe4-civ-select.spec.ts:43 |
| acceptance/aoe4-civ-select.spec.ts:44 | `transform: translateX(3rem)` on the Civ select | | acceptance/aoe4-civ-select.spec.ts:44 |
| acceptance/aoe4-civ-select.spec.ts:45 | run bar `style height: 20px` | | acceptance/aoe4-civ-select.spec.ts:45 |
| acceptance/aoe4-civ-select.spec.ts:46 | duration label `marginBottom: 3rem` (gap 54 vs 8) | | acceptance/aoe4-civ-select.spec.ts:46 |

## Codegen, build, lint

- codegen: not configured. Build and lint not re-run this pass (spec wrap and docs sentence only); see Tests run.

## Invariant check

A1, A2, A3 not touched.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None beyond the two Required fixes.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: e238161019aeff8c5f3fe3ec79aed251cb7ee3da
