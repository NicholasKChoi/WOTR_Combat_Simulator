# SGS-261 acceptance-test report (9)

Branch `sgs-261-page-civ-picker`, tip under test `42f6001b5f6c3da5a0012f27e65d2eceb09e9437`, tip after my work `2476394f079b8945e526200db230ce53554c3cfd` (one test commit). Harness ran: Playwright (Chromium) through `run.sh`, setup `link-node-modules.sh . && npm run acceptance:setup` first.

## Tests written

`acceptance/aoe4-civ-select.spec.ts` (4 tests, all pass). The diff added no acceptance spec; the unit criteria (withCiv, CivSelect, BuildInput, civSelectState, catalogForText, bestBuildOrder, page-safe catalogs) are covered by the implementer's unit tests, so these pin the page boundary.

- Civ select is labelled `Civ`, lists English and Abbasid Dynasty, and sits after the Build select and before the duration field (criteria 2, 3).
- Choosing Abbasid on an English-text page writes `civ: abbasid` first and keeps the steps, the post carries `buildOrder.civ` abbasid and the run goes from invalid (unknown Abbasid-only id) to current; choosing English removes the line and the run goes invalid again (criteria 1, 6; catalog follows the text on the page).
- A `civ: french` line shows English in the select and is replaced by the choice (criteria 1, 4).
- A mixed English and Abbasid set: the civ select is disabled while the set is open, the Build select stays enabled, switching to the Abbasid member shows Abbasid and its text, and its run is current (criteria 3, 4, 7).

## Results

- New spec: 4 passed, 0 skipped.
- Criterion 10 run (`aoe4-build-sets`, `aoe4-my-builds`, `aoe4-min-width`, `aoe4-split-scroll`, `aoe4-data-patch`, `aoe4-auto-run`, `aoe4-split-tab-order`): 190 passed, 1 failed, 0 skipped.
- Failure: `acceptance/aoe4-split-scroll.spec.ts:88` "hovering the last step annotation shades a chart that is on screen". Failed 4 of 4 runs on the branch (once in the batch, once alone, three times with `--repeat-each=3`); passes at the base `96f3221` in a scratch checkout. Timing out at the poll `expect(...).toBe(true)` at `:108`: no chart ends up on screen with a visible step band.
- Cause measured at 1280x800 (probe spec, deleted afterward): run bar height 214.9 px at the base, 275.4 px on the branch (+60.5 px, a new row); workbench top 477.7 to 538.2 and height 567.1 to 506.6. The civ field makes the bar wrap onto an extra line at the split viewport. The ticket says such a failure is fixed in the layout (the civ field's markup or width), never in the spec.
- Skipped tests: none.

## Mutation checks

All in scratch `mutate-261` (branch tip plus my spec committed), provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`, each break reset with `git checkout -- <file>` and `git diff --exit-code` before the next.

| Break | Test and assertion it failed |
|---|---|
| `build-input.tsx:117` CivSelect moved after the duration block | test 1, order check (`[true,true,true]` expected) |
| `civ-select.tsx:13` line appended last instead of first | tests 2 and 3, textarea `toHaveValue` |
| `civ-select.tsx:13` `civ: english` written for English (default civ test disabled) | test 2, textarea value after choosing English |
| `civ-select.tsx:12` alternative: strip only valid `english`/`abbasid` lines, keep rejected ones | test 3, textarea value (`civ: french` kept) |
| `auto-run.ts:82` `catalogForText` returns `catalogs.english` for every text (rejected alternative: one fixed catalog) | test 2 (status stays invalid) and test 4 (status `invalid`, expected `current`) |
| `civ-select.tsx:6` `disabled: busy` only | test 4, `toBeDisabled` on the civ select |
| `civ-select.tsx:27` options filtered to English only | test 1, option texts |
| `civ-select.tsx:25` label text `Civilization` | test 1, `getByLabel('Civ')` not found |
| `build-input.tsx:96` Build select `disabled={busy || civDisabled}` | test 4, `toBeEnabled` on `build-order-select` |
| `civ-select.tsx:6` `civ: DEFAULT_CIV` instead of `textCiv(text)` | tests 2 and 4, select value `english` expected `abbasid` |

Every test and claimed assertion is matched by a break. The title's earlier claim that both set members run was dropped: the page's set-run results are not asserted here, only the active member's run, so the title says only what is pinned.

Tree record of the task checkout before the scratch (untracked `acceptance/aoe4-civ-select.spec.ts`, hash `2f363d3e475238e6ffd4e015d3d9bf11bd758c83`) and after (same listing, hash `63411b07f570dacb9480fa1940127de6266bdb6f`). The hash differs only because I edited the new spec's title between the two records (a rename of one test title); the scratch never touched the task checkout, and the spec's committed state is what the final run of 4 passes used. Scratch removed.

## Lint

`npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.

## Failures

- `acceptance/aoe4-split-scroll.spec.ts:88` (hovering the last step annotation shades a chart that is on screen): expected a chart on screen with a visible step band; observed none within 5 s. Classification: **impl-defect**. The Civ field wraps the run bar onto an extra line at 1280x800 (+60.5 px), which criterion 9 forbids; the layout must be fixed, not the spec.

Criteria not expressible in this harness: none. The `#search` and docs criteria are unit and review checks.

## Required fixes

- [ ] components/apps/aoe4-build-order/civ-select.tsx:24 - Make the Civ field fit the run bar's existing row at 1280x800 so the bar keeps its base height (214.9 px, not 275.4 px) (the civ field's markup or width), so `aoe4-split-scroll.spec.ts:88` passes unchanged; no spec or threshold edits, per the ticket's Scope.

## Verdict
verdict: IMPL_DEFECT
tip: 2476394f079b8945e526200db230ce53554c3cfd
fail: acceptance/aoe4-split-scroll.spec.ts:88 hovering the last step annotation shades a chart that is on screen
