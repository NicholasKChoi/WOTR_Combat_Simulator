# SGS-263 acceptance-test 4

Tip: 955c97bfb706255a374d7c114267da7874876fb4 (task checkout `worktrees/sgs-263-civ-playwright`, clean).

## Tests written

None. The diff already adds `acceptance/aoe4-civ.spec.ts` (6 cases) and 3 cases in `acceptance/aoe4-build-order-from.spec.ts`. Reading them against the ticket's acceptance criteria, they cover every criterion observable through the browser or the helper boundary:

- pick and run, and choosing English again: `aoe4-civ.spec.ts:66`
- validation follows the civ: `:83`
- `?n=` reopen: `:97`; `?b=` reopen: `:111`
- mixed set (legend count, both civs posted, select disabled, shown value on member switch): `:122`
- keyboard (label `Civ`, Tab after the Build select, ArrowDown rewrites and runs): `:138`
- helper follows the text's civ (Abbasid order, no civ line throws, English order): `aoe4-build-order-from.spec.ts:21,25,29`

No gap remained, so I added no duplicate tests. I made no commit, and the tip is unchanged.

## Run

One `run.sh` command in the task checkout: `link-node-modules.sh . && npm run acceptance:setup && npx playwright test` over these files:

- `aoe4-civ.spec.ts`
- `aoe4-build-order-from.spec.ts`
- `aoe4-civ-select.spec.ts`
- `aoe4-save-open.spec.ts`
- `aoe4-set-member-dropdown.spec.ts`
- `aoe4-build-order-client-check.spec.ts`

Result: 41 passed, 0 failed, 0 skipped (37.4 s). Playwright started its own `next dev` and exited, and I started no other process. The harness ran (Chromium, real server).

## Skipped tests

None.

## Mutation checks

I added no passing test, row, case or assertion, so I ran no new breaks. The implementer's mutation record for the existing cases is in `SGS-263-implementer-2.md`. Review 3 verified it with `mutation-items.sh` (rc 0, every item has a failing line). I created no scratch and made no `tree-record.sh` call, since nothing was edited. The task checkout `git status` was clean before and after.

## Failures

None.

## Criteria not expressible in this harness

- The `ARCHITECTURE.md` row is a doc criterion, checked by review against the code.
- The mixed-set "no issue shown" and switch-back assertions were dropped by the implementer because no break could fail them (accepted in review 3).

## Verdict

verdict: PASS
tip: 955c97bfb706255a374d7c114267da7874876fb4
