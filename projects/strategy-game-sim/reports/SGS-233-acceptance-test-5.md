# SGS-233 acceptance-test report (5)

Branch `sgs-233-set-switch-loses-active-upgrade-dots`, tip `ed8bc62363eebfab05974b42330de8cec7ec9f11`.

## Tests written

None added. The implementer's spec `acceptance/aoe4-set-active-member-upgrade-dots.spec.ts` already covers every ticket criterion observable through the browser: filled dot and tier text on the active member's bare/own line, a ring and run tier text for each other member, positions on their lines (within 1.5 px), a filled dot above every ring in document order, ring order by position, switching to member 2 and back (two members) and through every pair of three members. No uncovered criterion remained, so no commit was made.

## Run

One `run.sh` command in the task checkout: link-node-modules, `npm run acceptance:setup`, then
`npx playwright test` over `aoe4-set-active-member-upgrade-dots.spec.ts`, `aoe4-units-chart-upgrade-dots.spec.ts` and `aoe4-build-sets.spec.ts`.
Result: 33 passed, 0 failed, 0 skipped. The harness ran (Chromium, per-checkout next dev).

- Two-member switch and back: pass.
- Three-member switch sequence: pass.
- Existing units-chart upgrade-dot specs (15) and build-set specs: pass.

## Skipped tests

None.

## Mutation checks

Run in the `mutate-sgs-233` scratch (branch checkout, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`); every break reset with `git checkout -- components` and `git diff --exit-code`, scratch removed.

- `components/apps/aoe4-build-order/line-chart.tsx` reverted to `origin/main` (the base behavior, the fix reverted): both tests fail with "member N of M active: one filled dot, a ring for each other member" (poll predicate false, Expected true / Received false).
- `line-chart.tsx:350` `return ring ? (` changed to `return true ? (` (the active member's dots drawn as rings): both tests fail on the same poll assertion (member 1 of 2, member 1 of 3).
- `line-chart.tsx:376` filled `zIndex={DOT_Z_INDEX + position}` changed to `DOT_Z_INDEX - 100 - position` (filled below rings, working alternative layering): both tests fail on the `ring.order < filled.order` part of the poll.
- `line-chart.tsx:356` ring `zIndex={RING_Z_INDEX - position}` changed to `RING_Z_INDEX + position - 10` (rings ordered lowest position first, the rejected alternative): the three-member test fails (member 1 of 3 poll); the two-member test passes, as expected since one ring has no order to get wrong.

tree-record.sh on the task checkout before and after: status listing empty both times, hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times; they match.

## Failures

None.

## Criteria not expressible in this harness

None. The "implementer runs the spec at the base and records the failure" criterion was reproduced here by the first break above.

## Verdict
verdict: PASS
tip: ed8bc62363eebfab05974b42330de8cec7ec9f11
