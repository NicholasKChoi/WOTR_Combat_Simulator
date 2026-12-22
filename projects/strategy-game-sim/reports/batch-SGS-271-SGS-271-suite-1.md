# Suite report: batch SGS-271-SGS-271

Branch: `sgs-271-eco-wing-2tc` (single task SGS-271), top-of-stack SHA `e2fffd6cb8a8377fca90adcc7936c6211eedbb34`, base `origin/main`.
Scratch checkout: `suite-SGS-271-SGS-271` (created at the SHA, clean before and after the run).

## Command run

`commands.acceptanceSetup` is set, so it ran first in the same `run.sh` call as `commands.unit`, since exports do not carry between calls:

`bash link-node-modules.sh . && npm run acceptance:setup && npm test`

(`commands.codegen` is empty, so nothing ran between setup and unit.) The full unit command ran, not a subset. Output is in `$TMPDIR/suite-SGS-271-SGS-271/unit.log` (`/tmp/claude-1000/suite-SGS-271-SGS-271/unit.log`).

## Result

Summary line from vitest:

- Test Files: 141 passed, 1 skipped (142)
- Tests: 4663 passed, 2 skipped (4665)
- Duration: 48.02 s

No test failed. `lib/aoe4-build-order/search/examples.test.ts` passed in the full run, so the re-run allowed by the batch note was not needed.

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts`: 2 tests, skipped by `describe.skipIf(process.env.BLOB_LIVE !== '1')`. Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not provided by the factory. REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161), so it is a permitted, stated skip. The verdict stays PASS.

## Environment

- Runtime: Node v24.22.2, npm 11.19.1, checked through `run.sh` after `shellSetup` loaded.
- Declared: `engines.node` is `24.x` in `package.json`. No `.nvmrc`, `.node-version`, or `.tool-versions` in the repo.
- Match: `environment: ok`.
- Dependencies were linked by `link-node-modules.sh` (cache `nm-cache/4b869a6aa241d912`), as the acceptance setup does.

## Tree state

`git status --porcelain` after the run is empty. Nothing was committed or changed.

## Summary

PASS on the full `npm test` at `e2fffd6cb8a8377fca90adcc7936c6211eedbb34`. One permitted skip (the live blob store, 2 tests) is listed above.

## Verdict

verdict: PASS
sha: e2fffd6cb8a8377fca90adcc7936c6211eedbb34
environment: ok
