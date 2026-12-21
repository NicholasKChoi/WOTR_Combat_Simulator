# SGS-257 implementer report 5 (Rework 1)

- Ticket: SGS-257. Branch: `sgs-257-search-hole-labels`. Base: origin/main.
- Tip: c4749c3562a1312005341257b5527aef89ba49c3 (one commit on top of f32dc478355a43bc1e438652849f7175bc536002; not pushed).
- Checkout: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-257-search-hole-labels

## Required fixes done

- [x] `docs/aoe4-build-order-ui.md:275`: `a one-line hint` is now `a short hint`; nothing else in the paragraph changed.
- [x] `acceptance/aoe4-page-search.spec.ts:343`: added `await expect(byId(page, 'search-holes-hint')).toBeVisible()` before the `toContainText('{NAME}')` line. The old lines 343-352 are now 344-353.

## Files touched

- `docs/aoe4-build-order-ui.md`: one word.
- `acceptance/aoe4-page-search.spec.ts`: one added assertion.

## Tests

- Acceptance spec `acceptance/aoe4-page-search.spec.ts` (edited).
  - Command: `run.sh <scratch> "npx playwright test acceptance/aoe4-page-search.spec.ts -g 'Holes section'"`, after `link-node-modules.sh . && npm run acceptance:setup` in the same scratch.
  - Result: 1 passed unmutated at the tip. The rest of the spec file and the full suite were not run (acceptance-test's job).
- No production code changed, so build, lint and unit tests were not rerun. Codegen is not set.

## Pre-existing tests edited

None.

## Doc claims

- `docs/aoe4-build-order-ui.md:275` "a short hint show at all times": `HoleRows` renders `search-holes-hint` unconditionally (`components/apps/aoe4-build-order/search-panel.tsx:214`), and the new assertion at spec line 343 checks it is visible at zero rows. The hint is two sentences, so "one-line" was dropped.

## Pinned outputs

None.

## Bug regression at base

Unchanged from implementer report 3: the test fails at base 11e8a80 at the `Holes` heading assertion (now spec line 342). The new line 343 comes after it.

## Mutation checks

`at c4749c3562a1312005341257b5527aef89ba49c3 0c1dfbcdcd748916`

Checks ran in the scratch `mutate-SGS-257`, made from the committed tip. Provisioning there: `link-node-modules.sh .` and `npm run acceptance:setup`.
`tree-record.sh` on the task checkout before the scratch and after removing it: empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, so the two match.
The break was reset with `git checkout -- <file>` and `git diff --exit-code` (exit 0). The unmutated spec then passed, so the hint was visible before the break.

New item, with its own break run this pass: adding `d-none` to the hint `<p>` at `search-panel.tsx:214` fails the spec at line 343 with `Expected: visible, Received: hidden` on `getByTestId('search-holes-hint')`.

The other rows are carried over from implementer report 3 with updated spec line numbers (every spec line after the insert moved down by one). The code lines in those breaks did not change, and the test text did not change; I did not rerun them. The claim rows keep their breaks.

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
| claim acceptance/aoe4-page-search.spec.ts:338 Holes section visible with no rows | tsx:219 empty-state line gets `absolute` position, so the group stays 0 px tall (base behavior) | | acceptance/aoe4-page-search.spec.ts:347 |
| acceptance/aoe4-page-search.spec.ts:342 | tsx:213 heading `Holes` to `Group` | | acceptance/aoe4-page-search.spec.ts:342 |
| acceptance/aoe4-page-search.spec.ts:343 | tsx:214 add `d-none` to the hint `<p>` (visible before, hidden after) | | acceptance/aoe4-page-search.spec.ts:343 |
| acceptance/aoe4-page-search.spec.ts:344 | tsx:215 `{'{NAME}'}` to `{'{X}'}` | | acceptance/aoe4-page-search.spec.ts:344 |
| acceptance/aoe4-page-search.spec.ts:345 | tsx:219 add `d-none` to the empty-state line | | acceptance/aoe4-page-search.spec.ts:345 |
| acceptance/aoe4-page-search.spec.ts:346 | tsx:219 a `Name` span next to the empty-state line at zero rows | | acceptance/aoe4-page-search.spec.ts:346 |
| acceptance/aoe4-page-search.spec.ts:347 | tsx:219 absolute positioning (above) | | acceptance/aoe4-page-search.spec.ts:347 |
| claim acceptance/aoe4-page-search.spec.ts:338 Add hole swaps the empty-state line for the labels | tsx:218 `=== 0` to `>= 0` (empty-state line stays after Add hole, labels never show) | | acceptance/aoe4-page-search.spec.ts:350 |
| acceptance/aoe4-page-search.spec.ts:350 | same break | | acceptance/aoe4-page-search.spec.ts:350 |
| claim acceptance/aoe4-page-search.spec.ts:338 Name and Start labels visible | tsx:224 `Name` to `Nom` | | acceptance/aoe4-page-search.spec.ts:351 |
| acceptance/aoe4-page-search.spec.ts:352 | tsx:226 `Values` to `Value` | | acceptance/aoe4-page-search.spec.ts:352 |
| acceptance/aoe4-page-search.spec.ts:353 | tsx:226 `(e.g. 6..25)` to `(e.g. 7..30)` | | acceptance/aoe4-page-search.spec.ts:353 |

## Codegen, build, lint

Not rerun: only one doc word and one test assertion changed.

## Invariant check

No production code touched; invariants unaffected.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

None.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: c4749c3562a1312005341257b5527aef89ba49c3
