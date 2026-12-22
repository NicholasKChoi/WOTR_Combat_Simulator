# Suite report: batch SGS-265 (standalone docs change)

Scratch checkout: `suite-SGS-265-SGS-265` at `8c9c33ddc72707c2fb0e464938dcea0dfc4654a9`
(top branch `sgs-265-readme-production-floors-english-only`, base `origin/main`). The checkout
resolved to the tip; `git log -1` reads `8c9c33d docs: Say the production floor checks cover the English prebuilt builds`.

## Command run

`commands.acceptanceSetup` then `commands.unit`, in one `run.sh` call (`commands.codegen` is empty, so it was skipped):

`bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm test`

`commands.acceptanceSetup` ran first so the test environment matches the factory's setup; `npm run acceptance:setup` (Chromium install) completed without error.
`commands.unit` is set, so `build` and `lint` were not run.

Log: `/tmp/claude-1000/suite-SGS-265-SGS-265/unit.log`

Summary lines from `vitest run`:

- Test Files  135 passed | 1 skipped (136)
- Tests  4423 passed | 2 skipped (4425)

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts`, 2 tests ("records the error put raises for ifMatch on a missing key"; "reports a conflict for replaceNamed on a missing id and creates no blob"). Cause: `describe.skipIf(process.env.BLOB_LIVE !== '1')`; the factory cannot provide a real Vercel Blob store (`BUILDS_STORE_ID`). `REPO.md` `## Tooling gaps` names this as an accepted pre-existing skip (owner 2026-12-01, Q161). Permitted stated cause, so the verdict stays PASS.

## Failures

None.

## Environment

Runtime check through `run.sh`: node v24.22.2, npm 11.19.1. Declared: `engines.node` = `24.x` in `package.json` (`commands.shellSetup` loads nvm and `nvm use 24`). Match, so `environment: ok`.

## Working tree

`git status --porcelain` after the run: empty. The tree is clean.

## Verdict

verdict: PASS
sha: 8c9c33ddc72707c2fb0e464938dcea0dfc4654a9
environment: ok
