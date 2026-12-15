# SGS-242 acceptance-test 7

Branch `sgs-242-data-patch-line-and-notice`, tip `2037df53c9c82e297ff1800066629e2c7d85d16f` (unchanged; no commit by this gate).

## Tests written

None. `acceptance/aoe4-data-patch.spec.ts` (added by the implementer) already covers every ticket criterion observable through the page: the patch line for default, `?b=`, `?n=` and `?s=`, the notice fixtures, the named-build lifetime, the sets cases including 403 and 412, and the layout at 1200, 1280 and 1800 px. Nothing was left uncovered, so adding more would duplicate it.

## Run

One `run.sh` command in the task checkout: `link-node-modules.sh . && npm run acceptance:setup && npm run acceptance -- <files>`. Files: `aoe4-data-patch`, `aoe4-record-data-patch`, `aoe4-split-scroll`, `aoe4-split-tab-order`, `aoe4-min-width`, `aoe4-build-sets`, `aoe4-compare-table-fit`. Result: 111 passed, 0 failed, no skipped test reported. The harness ran (Playwright, Chromium, its own `next dev`).

## Skipped tests

None.

## Mutation checks

The spec is the implementer's; I judged whether it covers what it claims by breaking production code in the `mutate-SGS-242` scratch (provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`), each run against `aoe4-data-patch.spec.ts`:

1. `components/apps/aoe4-build-order/patch-notice.ts:17`, absent patch treated as differing (`save.dataPatch !== current`). Failed on "a ?b= / named build / set with no recorded patch shows no notice" and the named-build lifetime test (`Expected: 0, Received: 1`). Reset.
2. `pages/apps/aoe4-build-order.tsx:508`, the set save success stamps the open set's old patch instead of `catalog.dataPatch`. Failed `:287` "Edit set that changes only the name removes the set from the notice" (`not "Renamed set"`). Reset.
3. `pages/apps/aoe4-build-order.tsx:450` (`recordUpdated`), the saved version keeps an older patch (`'17.0.12182'`). Failed `:214` "Save a new version removes the build from the notice" and `:336` "saving a member while the set is open removes that member". Reset.
   - First tried dropping the field: that passes, because an absent patch shows no notice, so it is behavior-equivalent. That is not a gap in the spec.

Each scratch file was reset with `git checkout -- <file>` and `git diff --exit-code` was clean before the next break. The scratch was removed with `checkout.sh remove`. `tree-record.sh` on the task checkout before and after: status listing empty both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, matching. No stated choice in a test name needed a further alternative beyond break 1 (absent versus differing) and break 3 (stamp current versus keep old).

I did not re-break every item of the implementer's spec; the review report records that every mutation item has a failing row.

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict
verdict: PASS
tip: 2037df53c9c82e297ff1800066629e2c7d85d16f
