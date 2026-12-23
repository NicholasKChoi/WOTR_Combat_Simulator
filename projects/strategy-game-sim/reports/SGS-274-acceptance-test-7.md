# SGS-274 acceptance-test (7)

Branch `sgs-274-opened-sets`, reviewed tip 2606ac566ebe9d747efab074da29a53c455382d9, task checkout reused.

## Tests written

- `acceptance/aoe4-opened-sets-order.spec.ts` (new, 1 test): opening a remembered set again from the select moves it to the front of the stored opened list (stored order `[second, first]` then `[first, second]`), and the next load lists it first under Build sets. This is not covered by the implementer's `acceptance/aoe4-opened-sets.spec.ts`, which asserts no ordering across two opens.

The implementer's spec (`acceptance/aoe4-opened-sets.spec.ts`, 10 tests) already covers the remember, owned, My-sets-wins, Forget, 404 (choose and link), cross-tab and unavailable-storage criteria. I did not duplicate or edit it.

## Run

Harness ran: one `run-command.py` command, setup first (`link-node-modules.sh . && npm run acceptance:setup && npx playwright test ...`). Files run: `aoe4-opened-sets.spec.ts`, `aoe4-opened-sets-order.spec.ts`, and the existing `aoe4-build-sets.spec.ts` and `aoe4-set-member-dropdown.spec.ts`. Result: 67 passed, 0 failed, 0 skipped.

Commit: 92f677d5697dae0975baae80ba34dd34e91e2df6 (test file only). `npx tsc --noEmit` and `npm run lint:dup` clean (0 clones).

## Skipped tests

None.

## Mutation checks

Run in scratch `mutate-sgs-274` (provisioned with `link-node-modules.sh .` and `npm run acceptance:setup` through `run-command.py`; my spec copied in and committed there). Each break reset with `git checkout -- <file>` and `git diff --exit-code` before the next.

- `pages/apps/aoe4-build-order.tsx` `startOpenSet` (`rememberOpenedSet(opened.set)` removed): fails at spec line 30, stored ids `[second, first]` instead of `[first, second]`. Reset.
- `pages/apps/aoe4-build-order.tsx` mount effect (`readOpenedSets(storage)` reversed, `.reverse()`): fails at line 34, the first Build sets option is the wrong set. Reset.
- Rejected alternative, a working "reopen keeps the old entry" implementation (`rememberOpenedSet` returns early when the id is already stored): fails at line 30, stored order unchanged. Reset.

Each item of my one test (the stored move-to-front assertion, the listed-first assertion) is matched by a break failing on its own check. Checks ran in the scratch, never the task checkout. `tree-record.py` of the task checkout before and after (the new spec untracked, before commit): status `?? acceptance/aoe4-opened-sets-order.spec.ts`, hash `6db23d4074fd47614cf174ab7cae61cc06804170`, identical. Scratch removed.

## Criteria not expressed

- `rememberSet` removing the id from the opened list when a set becomes mine (create, edit, 412 reload, append): no unowned-set path in the page's UI makes an opened set become mine, so it cannot be driven through the boundary; the implementer's unit coverage stands.

## Verdict

verdict: PASS
tip: 92f677d5697dae0975baae80ba34dd34e91e2df6
