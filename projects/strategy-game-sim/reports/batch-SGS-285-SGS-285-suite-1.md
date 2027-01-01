# Suite report: batch SGS-285-SGS-285

Branch: sgs-285-help-accuracy-section (top of stack, base origin/main)
Tip SHA run: 3d5d074b842cb880fbbf75441d63bdabadaf08d9
Scratch checkout: suite-SGS-285-SGS-285 (removed after this report)

## Run

- `checkout.py scratch` created the scratch at 3d5d074b842cb880fbbf75441d63bdabadaf08d9.
- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup` is set, so the command run was
  `bash .../link-node-modules.sh . && npm run acceptance:setup && npm test`
  through `run-command.py` with `commands.shellSetup` loaded. Setup succeeded (Chromium install step ran).
- `commands.unit` (`npm test`, Vitest `vitest run`): completed.
- Log: `/tmp/claude-0/s/195650209559/scratchpad/suite-SGS-285-SGS-285/unit.log`
- `git status --porcelain` after the run: clean (no output). No codegen output to dirty the tree.

Summary line: `Test Files  156 passed | 1 skipped (157)`, `Tests  5220 passed | 2 skipped (5222)`.

## Skipped tests

Both skips are in one file, `lib/aoe4-build-order/blob-build-store.live.test.ts` (line 9,
`describe.skipIf(process.env.BLOB_LIVE !== '1')('Blob store against a real store', ...)`).
Cause: `BLOB_LIVE` is not set and the factory cannot provide a real Vercel Blob store
(`BUILDS_STORE_ID`). This is the pre-existing skip named in REPO.md `## Tooling gaps`
(owner 2026-12-01, Q161), which is a permitted, stated cause. Verdict stays PASS.

## Environment

- Declared runtime: `engines.node` = `24.x` in package.json (`.nvmrc` absent).
- Installed (via `commands.shellSetup`): Node v24.24.0.
- Match. `environment: ok`.

## Verdict

verdict: PASS
sha: 3d5d074b842cb880fbbf75441d63bdabadaf08d9
environment: ok
