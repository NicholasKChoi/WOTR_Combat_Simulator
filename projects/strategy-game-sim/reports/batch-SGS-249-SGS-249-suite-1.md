# Suite report: batch SGS-249-SGS-249

## Run

- Scratch checkout: `suite-SGS-249-SGS-249` at `29976ab9a9d137d6348aa017d7ad7fbdd29c2e6b` (branch `sgs-249-build-search-cli`, base `main`), created by `checkout.sh scratch`.
- Command (through `run.sh`, after `commands.shellSetup` loaded): `commands.acceptanceSetup && commands.unit`, i.e. `bash link-node-modules.sh . && npm run acceptance:setup && npm test`. `commands.codegen` is empty, so it was not run.
- `commands.unit` is `npm test` (`vitest run`). It was run in full, not only touched packages.
- Log: `$TMPDIR/scratchpad/suite-SGS-249-SGS-249/unit.log`, outside the scratch checkout.
- Summary line: `Test Files 121 passed | 1 skipped (122)`, `Tests 4009 passed | 2 skipped (4011)`.
- Post-run `git status --porcelain` in the scratch: clean.

## Environment

- Declared runtime: `engines.node` `24.x` in `package.json` (no `.nvmrc` or other version file).
- Installed through `run.sh`: Node `v24.22.2`. Match, `environment: ok`.

## Skipped tests

Both skips are in one file and have one cause:

- `lib/aoe4-build-order/blob-build-store.live.test.ts` > "Blob store against a real store" > "records the error put raises for ifMatch on a missing key"
- `lib/aoe4-build-order/blob-build-store.live.test.ts` > "Blob store against a real store" > "reports a conflict for replaceNamed on a missing id and creates no blob"

Cause: `describe.skipIf(process.env.BLOB_LIVE !== '1')` at line 9. The tests need `BLOB_LIVE=1` and `BUILDS_STORE_ID`, a real Vercel Blob store that the factory cannot provide. REPO.md `## Tooling gaps` names this as an accepted pre-existing skip (owner 2026-12-01, Q161). This is a permitted, stated cause, so the verdict stays PASS.

## Failures

None.

## Verdict

verdict: PASS
sha: 29976ab9a9d137d6348aa017d7ad7fbdd29c2e6b
environment: ok
