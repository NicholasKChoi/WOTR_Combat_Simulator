# SGS-258 acceptance-test 16 (delta mode)

Branch sgs-258-abbasid-data, tip b5335a5a8ced9b653585abfbb8809b17fcd5a25c. No earlier acceptance-test report of SGS-258 exists in reports/. The delta was taken against review 9's tip 8e0b77a.

## Delta checked
`git diff 8e0b77a HEAD` touches only `data/aoe4-build-order/README.md` and `docs/aoe4-build-order.md`. It rewrites the `unverified: false` rule and the rules/english.json paths.

- No test file under `lib/` or `acceptance/` reads either document. A grep for "in game", "in-game", "checked in" and "README" matched only `data.test.ts:115`, which asserts a data `source` string, and `check-freshness.test.ts:114`, which asserts a README pointer in a message. Neither asserts the old in-game-only wording.

## Tests written
None. The delta is docs-only, so no new behavior needs a test.

## Run
`npx vitest run lib/aoe4-build-order` in the task checkout, after `link-node-modules.sh`: 77 files passed, 1 skipped. 2754 tests passed and 2 skipped. This is the existing component suite, including the Abbasid data and snapshot tests. The Playwright acceptance suite was not rerun, because no code, data or UI changed since the passing tip.

## Skipped tests
`lib/aoe4-build-order/blob-build-store.live.test.ts:9` is `describe.skipIf(process.env.BLOB_LIVE !== '1')`. It needs a live Vercel Blob store, which neither `commands.acceptanceSetup` nor `commands.shellSetup` provides. It is pre-existing and unrelated to this ticket. I did not check it against `REPO.md` Tooling gaps. It is a skip for a live external service no factory config can provide, so I did not treat it as blocking.

## Mutation checks
None, since no tests were added and no assertions were changed.

## Failures
None.

## Verdict
verdict: PASS
tip: b5335a5a8ced9b653585abfbb8809b17fcd5a25c
