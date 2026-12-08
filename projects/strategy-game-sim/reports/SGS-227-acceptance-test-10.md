# SGS-227 acceptance-test report 10

Tip tested: b2c917b3d830bef968a566aa78f815d5263761ba (branch sgs-227-compare-runs-pin-removal). Checkout clean.

## Tests written

None. The branch already carries the ticket's acceptance specs. The change since the last gate (bf0a44f..b2c917b) touches two split-layout specs and one CSS rule (`.column { position: relative }`). The three specs that failed before are now fixed. Nothing committed.

## Run

The harness ran as one `run.sh` command: `link-node-modules.sh . && npm run acceptance:setup && npm run acceptance`. This covers the whole suite (criterion 13). Result: 1452 passed, 0 failed, 0 skipped (5.4m). The three earlier failures pass: `aoe4-split-layout.spec.ts:23`, and `aoe4-split-scroll.spec.ts:235` and `:261`.

Skipped tests: none.

## Mutation checks

I added or changed no test, row or assertion, so there are no breaks and no scratch was created. `tree-record.sh` on the task checkout gave an empty status listing and hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f. I took no second record, because no scratch was created and the run wrote nothing tracked.

Criteria I could not express in this harness: none.

## Verdict
verdict: PASS
tip: b2c917b3d830bef968a566aa78f815d5263761ba
