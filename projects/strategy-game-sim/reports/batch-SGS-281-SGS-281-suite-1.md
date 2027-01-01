# Suite report: batch SGS-281-SGS-281

Branch: sgs-281-english-2tc-and-council-hall-guides (base origin/main)
Ticket: SGS-281 (english-2tc-and-council-hall-guides)
Ran at: sha eaafe771dcc1377da40f61e90cd71770953eb8b6 (scratch checkout suite-SGS-281-SGS-281)

## Command

`run-command.py <scratch> "bash .../link-node-modules.sh . && npm run acceptance:setup && npm test"`

This is `commands.acceptanceSetup` followed by `commands.unit` (`npm test`, which runs `vitest run`). `commands.codegen` is empty, so it did not run. `commands.unit` is set, so `build` and `lint` were not run in its place.

Log: /tmp/claude-0/s/195650209559/scratchpad/suite-SGS-281-SGS-281/unit.log

## Result

Summary line: `Test Files  156 passed | 1 skipped (157)`, `Tests  5168 passed | 2 skipped (5170)`.

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts` (`describe.skipIf(process.env.BLOB_LIVE !== '1')`, "Blob store against a real store"): 2 tests. Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not set. REPO.md `## Tooling gaps` names this as a pre-existing skip the factory cannot provide (owner 2026-12-01, Q161). This is a permitted, stated cause, so the verdict stays PASS.

## Tree

`git status --porcelain` after the run: empty. No codegen and no tracked or untracked changes.

## Environment

- Declared: Node `24.x` (`package.json` engines; no `.nvmrc`, `.node-version`, or `.tool-versions`).
- Installed via `run-command.py` (shellSetup loaded): v24.24.0. Match.
- Install command for reference: `source ~/.nvm/nvm.sh && nvm use 24`.

## Failures

None.

## Verdict
verdict: PASS
sha: eaafe771dcc1377da40f61e90cd71770953eb8b6
environment: ok
