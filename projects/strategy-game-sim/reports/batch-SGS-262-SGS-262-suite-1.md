# Suite report: batch SGS-262-SGS-262

## Run

- Command: `npm test` (`vitest run`), commands.unit, run through run.sh.
- Setup before the unit command (commands.acceptanceSetup, since it is set): `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm test`. The acceptance setup installs Chromium; no failures there.
- Scratch checkout: `suite-SGS-262-SGS-262` at SHA `19eb2b5172c74a4daa2aa00185d85fa8cbb871e4` (branch `sgs-262-abbasid-dark-age-build`, base origin/main).
- Log: `/tmp/claude-1000/suite-SGS-262-SGS-262/unit.log`.
- commands.codegen is empty, so no codegen step ran.
- Summary line: `Test Files  135 passed | 1 skipped (136)`, `Tests  4423 passed | 2 skipped (4425)`.

## Skipped tests

Two tests in `lib/aoe4-build-order/blob-build-store.live.test.ts:9` (`describe.skipIf(process.env.BLOB_LIVE !== '1')`, "Blob store against a real store"). The cause is the missing `BLOB_LIVE=1` and `BUILDS_STORE_ID` for a real Vercel Blob store. REPO.md `## Tooling gaps` names this as unavailable in the factory environment and accepts it as a pre-existing skip (owner 2026-12-01, Q161). This is a permitted, stated skip, so it does not change the verdict.

## Failures

None.

## Working tree

`git status --porcelain` on the scratch after the run: empty. The tree is clean.

## Environment

- Node installed: v24.22.2 (npm 11.19.1), checked through run.sh so commands.shellSetup loaded.
- Declared: `engines.node` = `24.x` in package.json. REPO.md also says Node 24.x.
- Match: yes, `environment: ok`.
- Dependencies: the scratch had no `node_modules`; it was provisioned with `bin/link-node-modules.sh` (cache `nm-cache/4b869a6aa241d912`).

## Verdict

verdict: PASS
sha: 19eb2b5172c74a4daa2aa00185d85fa8cbb871e4
environment: ok
