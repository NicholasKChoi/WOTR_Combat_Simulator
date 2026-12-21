# Suite report: batch SGS-264-SGS-264

Branch: sgs-264-english-page-confirmed-labels (top of stack), base main.
Ran at SHA 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae in scratch checkout `suite-SGS-264-SGS-264` (removed after this report).

## Command

`commands.acceptanceSetup` is set, so the run used setup first, then the unit command (commands.codegen is empty):

`bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test` via run.sh (shellSetup loaded).

Log: `$TMPDIR/suite-SGS-264/suite-SGS-264-SGS-264/unit.log`

Summary lines:
- Test Files: 133 passed | 1 skipped (134)
- Tests: 4367 passed | 2 skipped (4369)

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts` (2 tests, `describe.skipIf(process.env.BLOB_LIVE !== '1')`): needs `BLOB_LIVE=1` and a real Vercel Blob store (`BUILDS_STORE_ID`). REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161). Permitted stated cause; verdict stays PASS.

## Failures

None.

## Environment

- Declared: `engines.node` = `24.x` (package.json); `.nvmrc` not present.
- Installed through run.sh (shellSetup `nvm use 24`): node v24.22.2, npm 11.19.1.
- Match: environment ok.

## Working tree

`git status --porcelain` after the run is empty. Nothing dirty after the run.

## Verdict

verdict: PASS
sha: 939cad773dcc3666ec82bfeef7c45b30e4b8a1ae
environment: ok
