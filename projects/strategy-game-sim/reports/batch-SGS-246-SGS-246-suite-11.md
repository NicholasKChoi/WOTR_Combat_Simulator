# Suite report: batch SGS-246-SGS-246

Branch: sgs-246-skip-after-step-marker (base main, risk high)
Top-of-stack SHA run: 5117aabd7dc843881f1f2430f33b2bbc452431b4
Scratch checkout: suite-SGS-246-SGS-246 (removed after this report)

## Command run

Single `run.sh` call in the scratch checkout, setup first:

`commands.acceptanceSetup && commands.unit`, i.e.
`bash .../link-node-modules.sh . && npm run acceptance:setup && npm test`

`commands.codegen` is empty, so it was not run. `commands.unit` is `npm test` (`vitest run`), so `build` and `lint` were not substituted.

Log: `/tmp/claude-1000/suite-SGS-246-SGS-246/unit.log`

Summary line: `Test Files  115 passed | 1 skipped (116)`, `Tests  3683 passed | 2 skipped (3685)`.

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts`: 2 tests, skipped by `describe.skipIf(process.env.BLOB_LIVE !== '1')`. Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not provided by the factory. REPO.md `## Tooling gaps` names this as an accepted pre-existing skip (owner 2026-12-01, Q161). Permitted stated cause; verdict stays PASS.

## Git status after run

`git status --porcelain` on the scratch checkout: clean (no output). No codegen was run, so no generated files could dirty the tree.

## Environment

- Declared: `engines.node` = `24.x` in `package.json` (no `.nvmrc`, `.node-version`, or `.tool-versions`).
- Installed (through `run.sh`, which loads `commands.shellSetup`): `v24.22.2`.
- Match: ok.

## Verdict

verdict: PASS
sha: 5117aabd7dc843881f1f2430f33b2bbc452431b4
environment: ok
