# CI-parity suite: batch SGS-248-SGS-248

Branch: sgs-248-search-score-optimizer (only task; base main)
Top-of-stack SHA run: dfdf337a3b8798fcc4338693f54864bbc6aa2c26
Scratch checkout: suite-SGS-248-SGS-248 (removed after this report)

## Environment

- Runtime: Node v24.22.2, npm 11.19.1 (through run.sh, after commands.shellSetup). Declared: `engines.node` = `24.x` in package.json; no .nvmrc or other version file. Match.

## Commands run

1. `commands.acceptanceSetup` plus `commands.unit` in one run.sh call (`commands.codegen` is empty; the setup ran first with the unit command):
   `link-node-modules.sh . && npm run acceptance:setup && npm test`
   Log: `$TMPDIR/scratchpad/suite-SGS-248-SGS-248/unit.log`
2. `git status --porcelain` after the run: empty (clean tree).

## Result

Command exit 0.

Summary line: `Test Files  119 passed | 1 skipped (120)`, `Tests  3906 passed | 2 skipped (3908)`.

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts`: 2 tests, `describe.skipIf(process.env.BLOB_LIVE !== '1')`. Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` are not set. REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161), so it is a permitted, stated skip. Verdict stays PASS.

No other skips.

## Failures

None.

## Verdict

verdict: PASS
sha: dfdf337a3b8798fcc4338693f54864bbc6aa2c26
environment: ok
