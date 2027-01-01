# SGS-285 acceptance-test report 4

- Ticket: SGS-285
- Branch: sgs-285-help-accuracy-section (local, not pushed)
- Reviewed tip: 4e1ccb414b53f952cdf42390437fca24da8a4c6a; new tip: 3d5d074b842cb880fbbf75441d63bdabadaf08d9 (one test commit)
- Base: origin/main 1b968e0. First, full run.
- Result: PASS. The harness ran (Chromium). No failures and no skipped tests.

## Tests written

One test in `acceptance/aoe4-help-modal.spec.ts:338`, through the real page, reusing the spec's helpers:

- `the accuracy section shows its heading, that real games are not checked, and the committed Feudal and Castle misses`: criterion 1 (heading and caveat as rendered) and the Scope rule that both misses come from the committed `summary.json`. The unit tests mock that file, and the implementer's acceptance test does not read the misses.

The implementer's test at `:317` covers criterion 4 (scroll to the section, committed patch and four counts). It is not duplicated or changed.

## Results

One `run-command.py` call: `link-node-modules.sh . && npm run acceptance:setup && timeout 570 npx playwright test` on the spec files below. 67 passed, 0 failed, 0 skipped.

- `aoe4-help-modal.spec.ts` (includes the new test at `:338` and the implementer's at `:317`, both passed)
- `aoe4-build-order-knight-longbow-page.spec.ts`, `aoe4-compact-view.spec.ts`, `aoe4-results-split.spec.ts`, `aoe4-step-annotations.spec.ts` (the other specs that use the help dialog or its legend)

The rest of the acceptance suite was not run. None of the failures listed in the SGS-284 and SGS-282 reports occurred in these files' runs.

## Mutation checks

Run in the `mutate-SGS-285` scratch (`checkout.py scratch`, with the edited spec copied in and committed there). Provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`, repeated before each break's run. Each break was reset with `git checkout -- <file>` and confirmed with `git diff --exit-code` (exit 0) before the next. The scratch is removed.

All breaks were run against the new test (`:338`). `tsx` is `components/apps/aoe4-build-order/page-help.tsx`, `json` is `data/aoe4-build-order/guides/summary.json`.

| Break | Item | Assertion that failed |
|---|---|---|
| `tsx:129` title becomes "How close is this to the real game?" | heading text, assertion `:347` | `:347` `toBeVisible`, element not found |
| `tsx:19` accuracy h3 rendered with `visibility: hidden` (alternative: in the markup but not seen) | "shows its heading" | `:347` `toBeVisible`, element not found by role |
| `tsx:131` "is not checked" becomes "has been checked" | "real games are not checked", assertion `:348` | `:348` `toContainText` |
| `tsx:139` Feudal and Castle misses swapped (alternative: each age shows the other's number) | Feudal miss, `:351` Feudal row | `:351`, expected "Largest Feudal miss: 23 s." |
| `tsx:140` Castle miss typed as 23 (alternative: a number not read for that age) | Castle miss, `:351` Castle row | `:351`, expected "Largest Castle miss: 25 s." |
| `json:10` Feudal miss `null` | `:350` Feudal row (data condition) | `:350` `toBe('number')`, "Feudal" |
| `json:14` Castle miss `null` | `:350` Castle row (data condition) | `:350` `toBe('number')`, "Castle" |

`tree-record.py` on the task checkout gave the same output before the scratch and after its removal: ` M acceptance/aoe4-help-modal.spec.ts`, `hash f983eb3679d7d8c2c93088a3b339d1e0e893faa5`. The two match.

## Lint and commit

`npx tsc --noEmit && npm run lint:dup` passed with 0 clones. Committed `3d5d074b842cb880fbbf75441d63bdabadaf08d9`, authored and committed as NicholasKChoi <choinickolas@gmail.com>, set for that commit only. Not pushed.

## Criteria not expressible in this harness

- 2 and 3 (values unlike the committed ones, a `null` miss): the page imports the committed JSON, so no other values can be given to it. `page-help.test.ts` covers them.
- 5 (docs) and 6 (invariants): review checks.

## Out of scope

None.

## Verdict
verdict: PASS
tip: 3d5d074b842cb880fbbf75441d63bdabadaf08d9
