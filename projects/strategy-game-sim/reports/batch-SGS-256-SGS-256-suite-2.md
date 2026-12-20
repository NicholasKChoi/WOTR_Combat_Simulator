# Suite report: batch-SGS-256-SGS-256

## Run

- Scratch checkout: `suite-SGS-256-SGS-256` at `e4b09ed94cce457681d1a2960885b7835f586322` (branch `sgs-256-page-search`, base `main`). Scratch `git status --porcelain` was empty after the run.
- Setup and unit command, one `run.sh` call: `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test`. `commands.codegen` is empty, so it was skipped. `commands.acceptanceSetup` is set, so the setup ran first, as the rule requires.
- Log: `/tmp/claude-1000/scratchpad/suite-SGS-256-SGS-256/unit.log` (no scratchpad env var was set; the directory was created under `$TMPDIR`).
- Summary line: `Test Files  130 passed | 1 skipped (131)`, `Tests  4224 passed | 2 skipped (4226)`, Duration 82.22s.
- The verdict comes from the full `commands.unit` command (`npm test`, Vitest), not a partial package run.

## Skipped tests

Two tests, both in `lib/aoe4-build-order/blob-build-store.live.test.ts` (`describe.skipIf(process.env.BLOB_LIVE !== '1')`, line 9). Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` are not set in the factory environment. `REPO.md` `## Tooling gaps` names this as an accepted pre-existing skip (owner 2026-12-01, Q161), so it is a permitted, stated cause and the verdict stays PASS.

## Environment

- Runtime: Node `v24.22.2`, npm `11.19.1`, checked through `run.sh` (so `commands.shellSetup` loaded).
- Declared: `package.json` `engines.node` is `24.x`. No `.nvmrc` or other version file found at the repo root.
- Match: yes. `environment: ok`.

## Working tree

Clean after the run (`git status --porcelain` empty). Nothing committed or changed.

## Verdict

verdict: PASS
sha: e4b09ed94cce457681d1a2960885b7835f586322
environment: ok
