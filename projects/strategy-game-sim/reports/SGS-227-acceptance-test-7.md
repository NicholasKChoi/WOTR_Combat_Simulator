# SGS-227 acceptance-test report 7

Tip tested: bf0a44f44b9f814a70983f02b7ce70c9fe31c45c (branch sgs-227-compare-runs-pin-removal). Checkout clean.

## Tests written

None. The branch already carries the ticket's acceptance specs, and the rework since b7678d6 changed only text and mutation records, so no new tests were needed. Nothing committed.

## Run

The harness ran: `acceptance:setup && npm run acceptance` over the whole suite (criterion 13), one `run.sh` command. Result: 1449 passed, 3 failed, 0 skipped (1452 tests, 5.4m).

The ticket's specs, including `aoe4-build-sets-compare.spec.ts`, `aoe4-build-order-m4-flow.spec.ts`, `aoe4-key-results-collapse.spec.ts`, `aoe4-auto-run*.spec.ts` and `aoe4-my-builds.spec.ts`, all passed.

Skipped tests: none.

## Failures

The 3 failures reproduce when rerun on their own (18 passed, 3 failed in those two files). The same two files run in a `mutate-SGS-227` scratch at the merge-base (24653882) pass 21 of 21. So the branch causes them. Cause: the compare table now shows once a run has a result, without a pin, so the results column is taller.

1. `acceptance/aoe4-split-layout.spec.ts:23` "split at 1280: both panels shown side by side inside the viewport". The poll at `:48` expected `lastGoodTopInside: true` and got `false`. `results-last-good` now starts below the 1280 viewport fold. **impl-defect.**
2. `acceptance/aoe4-split-scroll.spec.ts:235` "clearing the duration error at the end of the page keeps the scroll position and the columns". `:254` expected a scrollY drift of at most 1 and got 12.
   **impl-defect.**
3. `acceptance/aoe4-split-scroll.spec.ts:261` "with the link, the copy form and the storage warning open the bar is capped and scrolls inside". The poll at `:282` expected `splitEndsAtViewport: true` and got `false`.
   **impl-defect.**

The ticket's rule for existing specs covers these. A spec whose assertions depend on the results column height now that the table shows without a pin keeps its assertions unless it fails for that reason. Here it fails for that reason, so the implementer updates it. Whether to change the spec or the layout is the implementer's call.

## Mutation checks

No tests, rows or assertions were added or changed by me, so there are no mutation breaks. A scratch `mutate-SGS-227` at the merge-base was used only for the base comparison run. Provisioning there was `link-node-modules.sh` and `npm run acceptance:setup`. The scratch was removed. `tree-record.sh` on the task checkout gave hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f with an empty status listing. The output taken after the scratch removal was identical to the one taken before the scratch was created.

Criteria I could not express in this harness: none.

## Required fixes

- [ ] acceptance/aoe4-split-layout.spec.ts:48 - with the compare table now visible by default, `results-last-good` falls below the 1280 viewport fold, so `lastGoodTopInside` fails. Make the spec pass (adjust it, or the layout so the last-good block's top stays inside) without weakening what it pins.
- [ ] acceptance/aoe4-split-scroll.spec.ts:254 - the results column is taller with the table shown, so the scroll position drifts by 12 px after the duration error clears. Fix the spec or layout so that the scroll position holds within 1 px.
- [ ] acceptance/aoe4-split-scroll.spec.ts:282 - `splitEndsAtViewport` is false in the capped-bar state with the table shown. Fix the spec or layout so the split ends at the viewport.

## Verdict
verdict: IMPL_DEFECT
tip: bf0a44f44b9f814a70983f02b7ce70c9fe31c45c
