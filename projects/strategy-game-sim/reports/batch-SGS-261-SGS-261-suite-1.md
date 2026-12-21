# Suite report: batch SGS-261 (page civ picker)

Branch `sgs-261-page-civ-picker`, top-of-stack SHA `e238161019aeff8c5f3fe3ec79aed251cb7ee3da`, base `main`.

## Run

- Scratch checkout: `suite-SGS-261-SGS-261` at `e238161019aeff8c5f3fe3ec79aed251cb7ee3da` (top branch `sgs-261-page-civ-picker` listed so the SHA resolved). Created by `checkout.sh scratch`, exit 0.
- Setup and unit command, one `run.sh` call: `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test`. `commands.codegen` is empty, so there was no codegen step. `commands.acceptanceSetup` is set, so it ran first, as the rules require for the unit command.
- Command exit 0. Log: `$TMPDIR/suite-SGS-261-SGS-261/unit.log`.
- Summary line: `Test Files  134 passed | 1 skipped (135)`, `Tests  4397 passed | 2 skipped (4399)`. Duration 68.42 s.
- `git status --porcelain` after the run: empty. The tree is clean.

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts`: 2 tests (the file is the only skipped file). Cause: the test skips unless `BLOB_LIVE=1` and `BUILDS_STORE_ID` are set, and they need a real Vercel Blob store that the factory cannot provide. REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161). This is a permitted, stated skip, so the verdict stays PASS.

## Environment

- Declared: `engines.node` `24.x` in `package.json`. No `.nvmrc`, `.node-version`, or `.tool-versions`.
- Installed, checked through `run.sh` with `commands.shellSetup` loaded: `v24.22.2`. Matches the declared range.
- `environment: ok`.

## Failures

None.

## Verdict

verdict: PASS
sha: e238161019aeff8c5f3fe3ec79aed251cb7ee3da
environment: ok
