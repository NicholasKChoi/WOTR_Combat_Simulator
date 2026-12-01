# SGS-222 acceptance-test report 7

Branch sgs-222-use-set-runs, tip a696d2150395197f4079847d70ebd28dd2e6a1ac (unchanged; no commit made).

## Tests written

None. The diff adds `components/apps/aoe4-build-order/use-set-runs.ts` and its unit test, and exports `Outcome` and `readOutcome` from `auto-run.ts`. `useSetRuns` is imported by no page or component, so no API server, HTTP handler or browser page reaches it. Every ticket criterion is a unit-level contract on the controller or on `renderToStaticMarkup`, and the implementer's `use-set-runs.test.ts` covers them. An acceptance test would have had to import the module directly, which is a unit test and out of scope here.

## Run

The harness ran in the task checkout, with `link-node-modules.sh` and `npm run acceptance:setup` first in the same `run.sh` command.

- Playwright, the existing specs for the touched component (auto-run, which `auto-run.ts` feeds): `aoe4-auto-run.spec.ts`, `aoe4-auto-run-contract.spec.ts`, `aoe4-build-order-run-errors.spec.ts`. 27 passed, 0 failed.
- Vitest: `use-set-runs.test.ts` and `auto-run.test.ts`. 2 files, 122 tests passed.

## Skipped tests

None.

## Mutation checks

None. I added no test, row or assertion, so there is nothing to mutate. No scratch checkout was created. The task checkout's `git status` was clean before and after, and HEAD is unchanged.

## Failures

None.

## Criteria not expressible in this harness

All criteria of this ticket are unit-level, so none apply to a browser boundary. The hook is not wired into the page, which the ticket states is out of scope. The open-set ticket's acceptance tests should cover its behavior through the page.

## Verdict
verdict: PASS
tip: a696d2150395197f4079847d70ebd28dd2e6a1ac
