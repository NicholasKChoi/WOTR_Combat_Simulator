# SGS-254 acceptance-test report 7

Branch sgs-254-search-worker, tip 939de52437000d3857b992b07cf03a19381fb5c8 (task checkout clean).

## Tests written

None. The diff adds no page, API route, or CLI path. It adds a pure message handler, a protocol types file and a worker entry that nothing mounts or references (`new Worker(...)` is out of scope and absent). The ticket also puts acceptance specs out of scope. The Playwright harness (`acceptance/`) drives pages, API routes and the CLI, and none of them reaches this code. The handler's behavior (all nine criteria) is covered by the implementer's Vitest file, `components/apps/aoe4-build-order/search-worker-handler.test.ts`, which is at the same boundary the ticket names. Writing a Playwright spec would need a page that mounts the worker, and that page is a later ticket's work.

## Run

Harness not provisioned for Playwright, since no spec applies. I ran the touched tests through `run.sh` after `link-node-modules.sh`:

- `npx vitest run components/apps/aoe4-build-order/search-worker-handler.test.ts lib/aoe4-build-order/search/cli-format.test.ts`: 2 files, 72 tests, all passed.
- `npx tsc --noEmit`: passed (TSC_OK). This covers the worker entry's `self.postMessage` and `self.onmessage`.

No commit; the tip is unchanged.

## Skipped tests

None in this run.

## Mutation checks

None. I added no tests, rows, or assertions, so there is nothing to break. No `mutate-<id>` scratch was created, and the task checkout was not edited.

## Criteria not expressible in this harness

All handler criteria (issues-only message, progress and done ordering, throttle, best and rejected ordering, snapshot immutability, error on throw, clock independence). They have no Playwright-reachable boundary until the page ticket mounts the worker. The implementer's Vitest tests cover them. I did not re-judge those tests' mutation strength, because that is review's gate. The `tsc` criterion and the unchanged `cli-format.test.ts` `rejectionTally` assertions passed above.

## Verdict
verdict: PASS
tip: 939de52437000d3857b992b07cf03a19381fb5c8
