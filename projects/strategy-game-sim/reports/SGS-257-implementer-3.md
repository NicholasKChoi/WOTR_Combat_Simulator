# SGS-257 implementer report 3

- Ticket: SGS-257 (Bug, standard). Branch: `sgs-257-search-hole-labels` (new, from origin/main 11e8a80).
- Tip: f32dc478355a43bc1e438652849f7175bc536002
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-257-search-hole-labels
- Spec-gate notes applied: the new Playwright locators are scoped to `search-holes`; the values example is visible label text (`(e.g. 6..25)`), not a placeholder.

## Files touched

- `components/apps/aoe4-build-order/search-panel.tsx`: `HoleRows` adds a visible `Holes` heading and a hint (`search-holes-hint`). Inside the group it renders the empty-state line (`search-holes-empty`) at zero rows, and otherwise an `aria-hidden` label row (`search-holes-labels`) with Name, Values plus the example, and Start. The labels are plain spans, so no tab stops are added. The existing testids, `aria-invalid` and `aria-label`s are untouched.
- `components/apps/aoe4-build-order/search-panel.module.css`: the hole grid's last column is a fixed `5rem` so the label row aligns with the row's inputs and Remove button; `.example` is added.
- `components/apps/aoe4-build-order/search-panel.test.ts`: two unit tests (zero rows; 1 and 3 rows).
- `acceptance/aoe4-page-search.spec.ts`: one Playwright test.
- `docs/aoe4-build-order-ui.md`: one paragraph in "Searching from the page" on the heading, hint, empty-state line and labels.

## Tests

- `npm test`: 130 files passed, 1 skipped (the pre-existing live blob skip); 4227 tests passed, 2 skipped.
- Unit tests encode:
  - at zero rows the heading, the `{NAME}` hint, the Copy-build sentence and the empty-state line show, and no label row;
  - at 1 and 3 rows the label row reads Name / Values / `(e.g. 6..25)` / Start, the hint stays, and the empty-state line is gone.
- The existing tab-order test and hole-marking test pass with their assertions unedited.
- Acceptance spec `acceptance/aoe4-page-search.spec.ts` (edited).
  - Command (one `run.sh` call): `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-page-search.spec.ts -g 'Holes section'`
  - Result: 1 passed.
  - Not run: the rest of the spec file and the full acceptance suite (acceptance-test's job).

## Pre-existing tests edited

None.

## Doc claims

- `docs/aoe4-build-order-ui.md`: "Under the form, a visible `Holes` heading and a one-line hint show at all times". True: `HoleRows` renders the heading and `search-holes-hint` unconditionally (`search-panel.tsx:213-216`). It sits after the form fields and before the template body. The hint is one paragraph; its text is `search-panel.tsx:215`.
- "a hole is written as `{NAME}` ... and `Copy build into the template` does not add holes": the hint text at `search-panel.tsx:215`. The second half matches the existing doc statement that Copy build leaves the form alone.
- "With no hole rows the group shows the line `No holes yet. Add one to search over a number.`": `search-panel.tsx:218-221`.
- "with one or more rows it shows the labels `Name`, `Values` (with the example `(e.g. 6..25)`) and `Start`": `search-panel.tsx:223-229`.
- "The labels are not focusable, and each input keeps its own accessible name": the label row is spans with `aria-hidden`, and the inputs keep their `aria-label`s.
- No code comments were added.

## Pinned outputs

None.

## Bug regression at base

- Test: `acceptance/aoe4-page-search.spec.ts` "the Holes section is visible with no rows, and Add hole swaps the empty-state line for the row labels".
- Base SHA: 11e8a80812d70d65b18a0742e619d17e57248638, in the scratch `regress-SGS-257` (removed afterwards).
- Command: `link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-page-search.spec.ts -g 'Holes section'`.
- Result: failed at `acceptance/aoe4-page-search.spec.ts:342`, `expect(page.getByText('Holes', { exact: true })).toBeVisible()`, "element(s) not found".

## Mutation checks

Built from `mutation-items.sh`: `at f32dc478355a43bc1e438652849f7175bc536002 9081e3e9e5744e0d`

Checks ran in the scratch `mutate-SGS-257`, which was created from the committed branch tip, so the task checkout held nothing uncommitted. Provisioning there: `link-node-modules.sh .` and `npm run acceptance:setup`.
`tree-record.sh` on the task checkout before the scratch and after removing it: empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, so the two match.
Each break was reset with `git checkout -- <file>` followed by `git diff --exit-code` (exit 0).
Breaks are in `search-panel.tsx` (`tsx`). "Fails at" is the assertion that failed.

| Item | Break | Alternative substituted | Fails at |
|------|-------|-------------------------|----------|
| components/apps/aoe4-build-order/search-panel.test.ts:124 | tsx:213 heading text `Holes` to `Group` | | components/apps/aoe4-build-order/search-panel.test.ts:126 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:124 heading | tsx:213 heading text `Holes` to `Group` | | components/apps/aoe4-build-order/search-panel.test.ts:126 |
| components/apps/aoe4-build-order/search-panel.test.ts:126 | same break | | components/apps/aoe4-build-order/search-panel.test.ts:126 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:124 hint | tsx:215 `{'{NAME}'}` to `{'{X}'}` | | components/apps/aoe4-build-order/search-panel.test.ts:127 |
| components/apps/aoe4-build-order/search-panel.test.ts:127 | same break | | components/apps/aoe4-build-order/search-panel.test.ts:127 |
| components/apps/aoe4-build-order/search-panel.test.ts:128 | tsx:215 drop the "Copy build ..." sentence | | components/apps/aoe4-build-order/search-panel.test.ts:128 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:124 empty-state line | tsx:220 text changed to `Nothing here.` | | components/apps/aoe4-build-order/search-panel.test.ts:129 |
| components/apps/aoe4-build-order/search-panel.test.ts:129 | same break | | components/apps/aoe4-build-order/search-panel.test.ts:129 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:124 no column labels | tsx:219 render a `search-holes-labels` element at zero rows too | label row shown at every row count | components/apps/aoe4-build-order/search-panel.test.ts:130 |
| components/apps/aoe4-build-order/search-panel.test.ts:130 | same break | | components/apps/aoe4-build-order/search-panel.test.ts:130 |
| components/apps/aoe4-build-order/search-panel.test.ts:133 | tsx:218 condition `=== 0` to `>= 0` | empty-state line always shown | components/apps/aoe4-build-order/search-panel.test.ts:136 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:133 hint at one or more rows | tsx:214 hint testid only at zero rows | | components/apps/aoe4-build-order/search-panel.test.ts:135 |
| components/apps/aoe4-build-order/search-panel.test.ts:135 | same break | | components/apps/aoe4-build-order/search-panel.test.ts:135 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:133 no empty-state line (row 3) | tsx:218 condition `=== 0` to `>= 0` | empty-state line always shown | components/apps/aoe4-build-order/search-panel.test.ts:136 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:133 no empty-state line (row 1) | tsx:218 condition `=== 0` to `< 2` | empty-state line at one row | components/apps/aoe4-build-order/search-panel.test.ts:136 |
| components/apps/aoe4-build-order/search-panel.test.ts:136 | same breaks | | components/apps/aoe4-build-order/search-panel.test.ts:136 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:133 Name, Values, Start labels | tsx:228 `Start` to `Begin` | | components/apps/aoe4-build-order/search-panel.test.ts:138 |
| claim components/apps/aoe4-build-order/search-panel.test.ts:133 values example | tsx:226 `(e.g. 6..25)` to `(e.g. 7..30)` | | components/apps/aoe4-build-order/search-panel.test.ts:138 |
| components/apps/aoe4-build-order/search-panel.test.ts:138 | same breaks | | components/apps/aoe4-build-order/search-panel.test.ts:138 |
| acceptance/aoe4-page-search.spec.ts:338 | tsx:213 heading text `Holes` to `Group` (base: no heading) | | acceptance/aoe4-page-search.spec.ts:342 |
| claim acceptance/aoe4-page-search.spec.ts:338 Holes section visible with no rows | tsx:219 empty-state line gets `absolute` position, so the group stays 0 px tall (base behavior) | | acceptance/aoe4-page-search.spec.ts:346 |
| acceptance/aoe4-page-search.spec.ts:342 | tsx:213 heading `Holes` to `Group` | | acceptance/aoe4-page-search.spec.ts:342 |
| acceptance/aoe4-page-search.spec.ts:343 | tsx:215 `{'{NAME}'}` to `{'{X}'}` | | acceptance/aoe4-page-search.spec.ts:343 |
| acceptance/aoe4-page-search.spec.ts:344 | tsx:219 add `d-none` to the empty-state line | | acceptance/aoe4-page-search.spec.ts:344 |
| acceptance/aoe4-page-search.spec.ts:345 | tsx:219 a `Name` span next to the empty-state line at zero rows | | acceptance/aoe4-page-search.spec.ts:345 |
| acceptance/aoe4-page-search.spec.ts:346 | tsx:219 absolute positioning (above) | | acceptance/aoe4-page-search.spec.ts:346 |
| claim acceptance/aoe4-page-search.spec.ts:338 Add hole swaps the empty-state line for the labels | tsx:218 `=== 0` to `>= 0` (empty-state line stays after Add hole, labels never show) | | acceptance/aoe4-page-search.spec.ts:349 |
| acceptance/aoe4-page-search.spec.ts:349 | same break | | acceptance/aoe4-page-search.spec.ts:349 |
| claim acceptance/aoe4-page-search.spec.ts:338 Name and Start labels visible | tsx:224 `Name` to `Nom` | | acceptance/aoe4-page-search.spec.ts:350 |
| acceptance/aoe4-page-search.spec.ts:351 | tsx:226 `Values` to `Value` | | acceptance/aoe4-page-search.spec.ts:351 |
| acceptance/aoe4-page-search.spec.ts:352 | tsx:226 `(e.g. 6..25)` to `(e.g. 7..30)` | | acceptance/aoe4-page-search.spec.ts:352 |

The `tsx:226 Values to Value` break is the only change to the Values label text, so the claim that the labels are exact (not substring) text is covered by the exact-match locators at lines 345, 350 and 351.

## Codegen, build, lint

- codegen: not set.
- `npx next build`: passed.
- `npx tsc --noEmit && npm run lint:dup`: no type errors, 0 clones.
- `npm test`: passed (above).
- No tool-made changes in the diff; only the five files above are committed.

## Invariant check

A1, A2 and A3 are untouched: markup only, no simulation or data change.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: f32dc478355a43bc1e438652849f7175bc536002
