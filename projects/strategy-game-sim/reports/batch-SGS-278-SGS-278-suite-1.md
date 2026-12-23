# Suite report: batch SGS-278-SGS-278 (M20)

Branch: sgs-278-set-browser (base main)
Tip run: 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15
Scratch checkout: suite-SGS-278-SGS-278 (created at the tip; removal reported in the handback)
Log: /tmp/claude-1000/code-factory-scratch/suite-SGS-278-SGS-278/unit.log

## Command run

`commands.acceptanceSetup` is set and `commands.codegen` is empty, so the chain run was
`bash link-node-modules.sh . && npm run acceptance:setup && npm test`, through `run-command.py` in the scratch checkout.
`commands.unit` is `npm test` (`vitest run`), run in full.

- link-node-modules: node_modules linked from the nm-cache (lockfile hash 4b869a6aa241d912).
- acceptance:setup (`playwright install chromium`): completed with no error.
- Unit summary: `Test Files  145 passed | 1 skipped (146)`, `Tests  4848 passed | 2 skipped (4850)`.
- Duration 47.62 s.

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts`: 2 tests, the whole file's `describe.skipIf(process.env.BLOB_LIVE !== '1')`.
  Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not set. REPO.md `## Tooling gaps` names this
  as an accepted pre-existing skip (owner 2026-12-01, Q161), and the factory cannot provide that store. Permitted and stated, so it stays PASS.

## Working tree

`git status --porcelain` after the run: empty (clean). No codegen step was run, so no generated files were produced.

## Environment

- Runtime: node v24.22.2 installed, `engines.node` `24.x` declared (package.json; REPO.md `shellSetup` is `nvm use 24`). Match.
- No `.nvmrc` or `.node-version` in the checkout.
- Verdict key `environment: ok`.

## Verdict

verdict: PASS
sha: 8ecb0aa7e6f7569dc5b2d4d1d98170fe8659ee15
environment: ok
