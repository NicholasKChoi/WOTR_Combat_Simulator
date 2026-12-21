# Suite report: batch SGS-258-SGS-258

Branch: sgs-258-abbasid-data (task SGS-258, base main)
Tip run: b5335a5a8ced9b653585abfbb8809b17fcd5a25c
Scratch checkout: suite-SGS-258-SGS-258 (removed after this report)

## Run

- Setup and unit, one run.sh call: `bash link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`commands.acceptanceSetup` is set, so setup ran first; `commands.codegen` is empty, so none ran).
- Output: `$TMPDIR/suite-SGS-258-SGS-258/unit.log`, exit 0.
- Summary line: `Test Files  132 passed | 1 skipped (133)`; `Tests  4270 passed | 2 skipped (4272)`.
- `git status --porcelain` in the scratch checkout after the run: clean.

## Skipped tests

Two tests in one file, skipped with a permitted stated cause:

- `lib/aoe4-build-order/blob-build-store.live.test.ts:9` (`describe.skipIf(process.env.BLOB_LIVE !== '1')`,
  "Blob store against a real store"): 2 tests. Cause: needs `BLOB_LIVE=1` and `BUILDS_STORE_ID`, a real
  Vercel Blob store the factory cannot provide. REPO.md `## Tooling gaps` names this as an accepted
  pre-existing skip (owner 2026-12-01, Q161).

No other skip guard exists in lib, components, pages, utils, or acceptance.

## Environment

- Declared: `engines.node` = `24.x` (package.json). No `.nvmrc`, `.node-version`, or `.tool-versions` in the checkout.
- Installed through run.sh (`commands.shellSetup`): Node v24.22.2, npm 11.19.1.
- Match. No mismatch.

## Failures

None.

## Verdict

verdict: PASS
sha: b5335a5a8ced9b653585abfbb8809b17fcd5a25c
environment: ok
