# SGS-225 acceptance-test 13

- Branch `sgs-225-open-build-set`, tip `abe36787967701c730109dc3da9ee8f06c30ce55`, checkout `$FACTORY_DIR/worktrees/sgs-225-open-build-set` (existing, clean, unchanged).

## Coverage assessment

The diff already adds `acceptance/aoe4-build-sets.spec.ts` (18 tests) and `acceptance/aoe4-build-sets-compare.spec.ts` (4 tests). I read both against every browser-observable criterion: `?s=` open in a fresh context, My sets label and discard confirm, unavailable member, 404 and all-failed sets, choose-failure keeps the build, member switch with discard and no re-run, template closes the set, Save copy of a non-mine member, a stale Save copy reply, Save version keeping `?s=` (also after a switch), the storage event, long labels at 1200 and 1800 px, short names with an unavailable member, aborts while the set or member replies are held, and the two-run chart smoke including the held-reply switch. Each is covered through the real boundary and has a failing-capable assertion, so I wrote no new tests and made no commit. The unit criteria (query, library, open function, run list, picker) are covered by the implementer's `*.test.ts` files and are out of my scope.

## Tests written

None. Every criterion observable in the browser is already pinned by the spec files the diff adds.

## Run

One `run.sh` command per batch, setup first (`link-node-modules.sh . && npm run acceptance:setup && npx playwright test ... --retries=0`):
- Batch 1: `aoe4-build-sets`, `aoe4-build-sets-compare`, `aoe4-my-builds`, `aoe4-my-builds-unreadable`, `aoe4-save-open`, `aoe4-build-order-from`. 125 passed, 0 failed, 0 skipped.
- Batch 2: `aoe4-build-order-pin-compare`, `aoe4-auto-run`, `aoe4-min-width`, `aoe4-rename-build`, `aoe4-build-sets-behavior`, `aoe4-split-tab-order`. 107 passed, 0 failed, 0 skipped.
- The harness ran (Chromium via Playwright webServer). Both batches stopped their own server. Tip unchanged, task checkout status clean after the runs.

## Skipped tests

None.

## Mutation checks

I added no test, row, claimed case or assertion, so there is nothing of mine to break. The record for the branch's own specs is `reports/SGS-225-implementer-11.md` (every item of both spec files matched to a failing break in the `mutate-SGS-225` scratch, with matching `tree-record.sh` hashes). No scratch was created in this run.

## Failures

None.

## Criteria not expressible in this harness

None.

## Lint

No files written, so nothing to lint or commit.

## Verdict
verdict: PASS
tip: abe36787967701c730109dc3da9ee8f06c30ce55
