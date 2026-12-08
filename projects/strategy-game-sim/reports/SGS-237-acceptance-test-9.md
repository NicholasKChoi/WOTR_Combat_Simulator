# SGS-237 acceptance-test 9

Branch sgs-237-set-member-dropdown, input tip a34318b, new tip be1a8c648ac2bfad49dbee9af3683f54da256444 (one test file added). Harness provisioned and run (`link-node-modules.sh` and `npm run acceptance:setup`, then Playwright, Chromium).

## Tests written

New file `acceptance/aoe4-set-member-dropdown.spec.ts`, covering what the implementer's edited specs left out:

- Labelled "Set member" and Tab from the Build select reaches it next (criterion 1, run-bar placement and label).
- Every option reads its full label, and ArrowDown on the focused select moves the selection to position 2 and the title to that member's full label (criteria 1, 2 and 7, keyboard path).

The diff's edited specs already cover the switch, cancelled discard, disabled states, unavailable option and long-name layout. I did not rewrite them.

## Results

- `aoe4-build-sets.spec.ts`: 54 passed.
- The six other edited specs (compare, chart-zoom, marker-labels, population-cap-mark, set-active-member-upgrade-dots, units-chart-upgrade-dots) plus help-modal, chart-layout, gathered-resources, compare-table-fit and chart-views: 188 passed.
- New spec: 2 passed.
- `npx tsc --noEmit` and `npm run lint:dup` clean (0 clones).
- No skipped tests in these runs.

## Mutation checks

Ran in scratch `mutate-SGS-237` (created with `checkout.sh scratch`, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`, then removed). Each break was reset with `git checkout -- <file>`. The scratch's components diff was clean after each.

| Break | Item | Failing assertion |
|---|---|---|
| `build-input.tsx`: `{memberPicker}` moved after the Duration field | Tab reaches picker next | `toBeFocused` expected focused, received inactive |
| `set-member-picker.tsx`: `htmlFor="set-member-select"` changed to `"other"` | labelled "Set member" | `getByLabel('Set member')` found no element |
| `set-member-picker.tsx:~27`: `title` built from `members[0]` instead of the active member | title holds the active label | expected `2. ┄┄┄ Bravo build`, received `1. ─── Alpha build` |
| `set-member-picker.tsx:~31`: options mapped over `[...members].reverse()` | options in full label, position order | `toHaveText` mismatch |
| `set-member-picker.tsx:~27`: `onSwitch(Number(e.target.value))` replaced with `onSwitch(1)` | keyboard switch | `activeMemberPosition` expected 2, received 1 |

The `value={active}` break was run and failed on the ArrowDown poll, not on an initial-state check. I deleted the initial `activeMemberPosition === 1` and `duration 300` assertions and the final `duration 360` assertion, because no break failed them on their own. I renamed the tests to match what is left. The title, order and onchange breaks were rerun against the final file and failed as above. The tab-order and label breaks ran against the earlier version of the spec, where those two tests were identical to the final ones.

tree-record of the task checkout:

- Before the scratch: `?? acceptance/aoe4-set-member-dropdown.spec.ts`, hash 598a4985513c8a3b9c7d83ddfffb543379330d7c.
- After: same listing, hash 7e1abee070aa664c9218ad78af2afed38ae99e72.

The two hashes differ only because I edited the new spec after the first record, when I deleted the unmatched assertions. The task checkout's other files were untouched.

## Failures

None.

## Criteria not expressible

None. The "cancelled discard keeps the select's value" and "disabled while busy" criteria are covered by the implementer's edited `aoe4-build-sets.spec.ts`, which passes.

## Verdict
verdict: PASS
tip: be1a8c648ac2bfad49dbee9af3683f54da256444
