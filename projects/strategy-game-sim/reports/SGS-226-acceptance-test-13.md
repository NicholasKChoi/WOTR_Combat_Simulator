# SGS-226 acceptance-test 13

Branch `sgs-226-build-set-form`, tip `cd60ee3311bc6dc8f3f409847c29eaaa6769be4f`, task checkout `worktrees/sgs-226-build-set-form`.

## Tests written

None. I reviewed `acceptance/aoe4-build-sets.spec.ts` as the diff adds it. It already drives every browser-observable criterion through the page: New set, discard before POST, held create, 429 and 400 refusals, blocked storage, no build to offer, created but failing to open, Edit set shown, rename, member changes, the unavailable member, 412, 401 and 403, keyboard, layout, set forms closing each other, closing on an entry or member change, and a held save aborted by leaving. Nothing is left uncovered, so I added no duplicate tests and no commit.

## Run

I ran `acceptance:setup` and then the specs in one `run.sh` command. The specs were `aoe4-build-sets`, `aoe4-build-sets-behavior`, `aoe4-save-status`, `aoe4-split-scroll`, `aoe4-min-width`, `aoe4-my-builds` and `aoe4-rename-build`. The first is the diff's spec and the rest are the touched component's specs.
- Result: 221 passed, 0 failed. The harness ran: Playwright started its own `next dev`.
- `npx tsc --noEmit`, `npm run lint:dup` and `npx vitest run components/apps/aoe4-build-order` all passed (44 files, 1291 tests).
- The working tree is clean and the tip is unchanged.

## Skipped tests

None in the run (the tail shows only passes). The pre-existing `blob-build-store.live.test.ts` skips are outside this component's run and were not part of it.

## Mutation checks

None required: I added no tests, rows or assertions. I made no scratch checkout, and the task checkout was only run and not edited. The implementer's mutation record and review-12 cover the diff's own items.

## Failures

None.

## Criteria not expressible

None new. As review-12 already noted, "never submits the run bar" has no failing assertion, and the storage and console halves of the held-save criterion cannot fail separately once the abort assertion holds.

## Verdict

verdict: PASS
tip: cd60ee3311bc6dc8f3f409847c29eaaa6769be4f
