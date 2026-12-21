# Suite report: batch SGS-259 (branch sgs-259-civ-catalog-api)

## Run

- Scratch checkout: `suite-SGS-259-SGS-260-a` at `cdc68f144149ff90b5475f9f8b1ff32ce493925f` (top branch `sgs-259-civ-catalog-api`, base `origin/main`). Created with `checkout.sh scratch`, exit 0.
- Setup and unit, one run.sh call: `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`commands.acceptanceSetup` then `commands.unit`; `commands.codegen` is empty, so it is skipped).
- Log: `/tmp/claude-1000/suite-SGS-259-SGS-260/unit.log`.
- Summary: `Test Files  133 passed | 1 skipped (134)`, `Tests  4309 passed | 2 skipped (4311)`, Duration 70.29s.
- Tree check: `git status --porcelain` in the scratch is empty (clean after the run).

## Environment

- Declared: `package.json` `engines.node` = `24.x` (no `.nvmrc`, `.node-version`, or `.tool-versions`).
- Installed through run.sh (with `commands.shellSetup`): `v24.22.2`. Matches the declared range; no mismatch.

## Skipped tests

Two tests, both in `lib/aoe4-build-order/blob-build-store.live.test.ts:9`
(`describe.skipIf(process.env.BLOB_LIVE !== '1')`, "Blob store against a real store").
Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not set; the factory cannot provide one.
This is the pre-existing skip named in REPO.md `## Tooling gaps` (owner 2026-12-01, Q161), so it is a permitted, stated skip and the verdict stays PASS.

## Failures

None.

## Verdict

verdict: PASS
sha: cdc68f144149ff90b5475f9f8b1ff32ce493925f
environment: ok
