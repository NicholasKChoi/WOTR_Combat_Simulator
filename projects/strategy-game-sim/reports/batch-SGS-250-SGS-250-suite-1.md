# Suite report: batch SGS-250 (suite-SGS-250-SGS-250)

## Run

- Scratch checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/suite-SGS-250-SGS-250`
- Tested SHA: `ae435297cb34c21d3af7e7d9718915bab6d56a68` (top of stack; branch `sgs-250-example-search-templates`, base `main`)
- Scratch `git status --porcelain` after the run: empty (clean tree).
- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup` set: ran as setup before unit, in the same `run.sh` call:
  `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 500 npm test`
  (node_modules linked from the nm-cache; Playwright Chromium install step completed).
- `commands.unit` (`npm test`, `vitest run`) run in full. Log: `/tmp/claude-1000/suite-SGS-250-SGS-250/unit.log`.

## Environment

- Declared: `engines.node` = `24.x` (package.json); `commands.shellSetup` = `source ~/.nvm/nvm.sh && nvm use 24`.
- Installed (via run.sh): Node v24.22.2. Matches the declared range. No mismatch.

## Results

Summary (from the unit log):

- Test Files: 120 passed, 1 skipped (121)
- Tests: 3933 passed, 2 skipped (3935)
- Duration: 64.99 s

### Skipped tests

Both skipped tests are in `lib/aoe4-build-order/blob-build-store.live.test.ts` (line 9,
`describe.skipIf(process.env.BLOB_LIVE !== '1')('Blob store against a real store', ...)`).
Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not set. This is the
accepted pre-existing skip recorded in REPO.md `## Tooling gaps` (owner 2026-12-01, Q161): the
factory cannot provide a live store. This is a permitted, stated cause, so the verdict stays PASS.

No other skips, `.skip`, or `.todo` markers were found in the unit tests.

## Failures

None.

## Verdict

verdict: PASS
sha: ae435297cb34c21d3af7e7d9718915bab6d56a68
environment: ok
