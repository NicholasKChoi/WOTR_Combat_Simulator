# Suite report: batch-SGS-241-SGS-241

Branch: `sgs-241-record-data-patch` (base `main`), top-of-stack SHA `92dd8908c7133e3c6088bc0dec99df579793f937`.
Scratch checkout: `suite-SGS-241-SGS-241`, created at the SHA above (HEAD verified equal).

## Environment

- Declared runtime: `engines.node` = `24.x` in `package.json` (no `.nvmrc`).
- Installed through `run.sh` (after `commands.shellSetup`): node `v24.22.2`, npm `11.19.1`. Match.
- No runtime mismatch.

## Commands run

- Command (one `run.sh` call, setup first, codegen empty): `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm test`.
  - `commands.acceptanceSetup` ran first (`link-node-modules.sh`, then `playwright install chromium`, which completed).
  - `commands.codegen` is empty, so no codegen step.
  - `commands.unit` (`npm test`, which is `vitest run`) is the verdict command.
- Log: `/tmp/claude-1000/suite-SGS-241-SGS-241/unit.log`.
- Summary line: `Test Files  109 passed | 1 skipped (110)`, `Tests  3561 passed | 2 skipped (3563)`.
- No failures.

## Skipped tests

Both skipped tests are in `lib/aoe4-build-order/blob-build-store.live.test.ts`:

1. `Blob store against a real store > records the error put raises for ifMatch on a missing key`
2. `Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob`

Cause: the file skips unless `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are set. `REPO.md` `## Tooling gaps` names this as an accepted pre-existing skip (owner 2026-12-01, Q161) and states that the factory cannot provide that store. The skip is therefore permitted and stated, and the verdict stays PASS.

## Working tree

`git status --porcelain` in the scratch after the run: empty. The tree is clean after codegen and tests.

## Result

PASS. The full unit command passed with 3561 tests passing. The only skips are the two permitted, stated skips listed above. The scratch checkout is removed after this report is written.

## Verdict

verdict: PASS
sha: 92dd8908c7133e3c6088bc0dec99df579793f937
environment: ok
