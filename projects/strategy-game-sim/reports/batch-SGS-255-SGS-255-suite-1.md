# Suite report: batch SGS-255-SGS-255

Branch: sgs-255-search-view (base main, standalone no, milestone M17)
Tip run: 7a563e2f4e0699e3f89fcf24c26343d9611b5fb3
Scratch: suite-SGS-255-SGS-255 (removed after this report)

## Commands run

- Setup and unit, one run.sh call:
  `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (commands.acceptanceSetup, then commands.unit; commands.codegen is empty, so it was skipped)
- Log: /tmp/claude-1000/suite-SGS-255-SGS-255/unit.log

## Result

- Summary: `Test Files  128 passed | 1 skipped (129)`, `Tests  4203 passed | 2 skipped (4205)`
- Duration 66.15 s, no failures.
- Tree after the run: `git status --porcelain` empty, so no codegen or build output dirtied the checkout.

## Skipped tests

Both skips are in one file, `lib/aoe4-build-order/blob-build-store.live.test.ts`
(`describe.skipIf(process.env.BLOB_LIVE !== '1')`, 2 tests). The cause is the permitted, stated skip in
REPO.md `## Tooling gaps`: the live tests need `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob
store), which the factory cannot provide. Accepted as a pre-existing skip (owner 2026-12-01, Q161).
Listed here; the verdict stays PASS.

## Environment

- Declared: `engines.node` = `24.x` in package.json (REPO.md shellSetup: nvm use 24).
- Installed through run.sh: Node v24.22.2, npm 11.19.1. Matches the declared version.
- No mismatch.

## Verdict

verdict: PASS
sha: 7a563e2f4e0699e3f89fcf24c26343d9611b5fb3
environment: ok
