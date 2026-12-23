# SGS-278 acceptance-test report 7

Branch sgs-278-set-browser, tip 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15 (unchanged; no commit made).

## Tests written

None kept. The implementer's `acceptance/aoe4-set-browser.spec.ts` (16 tests) already covers every Playwright criterion in the ticket. One gap candidate was tried and deleted (see Mutation checks).

## Run

One `run-command.py` command: link-node-modules, `npm run acceptance:setup`, then `npx playwright test acceptance/aoe4-set-browser.spec.ts acceptance/aoe4-help-modal.spec.ts acceptance/aoe4-build-sets.spec.ts`. Chromium harness ran. 87 passed, 0 failed, 0 skipped.

- `aoe4-set-browser.spec.ts`: all pass (find, Open and reload as shared, owned set left out, More over only My sets, paging append and restart on changed name, stale rows hidden while loading, Enter, Escape and Close focus return, Tab wrap, Browse sets disabled while a set loads, busy and abort of a stale result, 429, 503 with Retry, 500-set note, discard decline and accept, not-found Open outcome, layout at 1200, 1280 and 1800, and the closed-dialog set button line).
- Page help coverage after the Tab wrap moved to the shared module: `aoe4-help-modal.spec.ts` passes, including "Tab and Shift+Tab only land inside the open dialog and wrap within it" (line 195). `aoe4-build-sets.spec.ts` (set button layout with the new button) passes.

## Skipped tests

None.

## Mutation checks

No test, row, or assertion was added, so no kept item needs a break. The one candidate I added, "Enter in the name field sends no simulate request and leaves the run status alone" (using `expectNoRun`), passed in the `mutate-SGS-278` scratch with `event.preventDefault()` removed at `components/apps/aoe4-build-order/set-browser.tsx:102`. It cannot fail: the run bar form has no submit button and more than one text field, so Enter never submits it implicitly. The existing test at `aoe4-set-browser.spec.ts:219` does fail under that break, on `expect(enterPrevented).toBe(true)` (Expected true, Received false). I deleted my test and reverted my spec edit with `git checkout`. The scratch file was reset (`git checkout --`, `git diff --exit-code` clean) and the scratch removed. Provisioning in the scratch: `link-node-modules.sh .`.

`tree-record.py` on the task checkout: before the scratch, the listing was ` M acceptance/aoe4-set-browser.spec.ts` (my added test) with hash 14de2f92...; after I reverted that edit, the listing is empty with hash 6d9b3f28.... They differ only by my deliberate revert, and the checkout is back to the clean reviewed tip. Nothing else changed.

## Criteria not expressible

- "Enter sends no simulate request" cannot be asserted as a failing check, because no implementation of the name field submits the run bar in this DOM. The `defaultPrevented` assertion in the existing test is the observable form.
- The more-than-20-sets paging criterion is covered by an intercepted list route, which the ticket permits.

## Failures

None.

## Verdict
verdict: PASS
tip: 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15
