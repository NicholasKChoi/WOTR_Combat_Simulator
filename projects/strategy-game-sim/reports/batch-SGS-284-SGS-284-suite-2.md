# Suite report: batch SGS-284-SGS-284

Branch `sgs-284-fit-gather-and-walk-numbers` (base `origin/main`), tip `6c0100a78391584ccd815f21a722d9b5fd3d1472`.
Scratch checkout `suite-SGS-284-SGS-284` created at that SHA; HEAD matches.

## Commands run

- Setup plus unit, one `run-command.py` call (`commands.acceptanceSetup` is set, `commands.codegen` is empty):
  `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`npm test` is `vitest run`, the `commands.unit` value). Log: `/tmp/claude-0/s/195650209559/scratchpad/suite-SGS-284-SGS-284/unit.log`. Exit 0.
- Verbose re-run to identify the skipped tests: `npx vitest run --reporter=verbose` through `run-command.py`. Log: `/tmp/claude-0/s/195650209559/scratchpad/suite-SGS-284-SGS-284/unit-verbose.log`. Exit 0.

Summary line: `Test Files  156 passed | 1 skipped (157)`, `Tests  5210 passed | 2 skipped (5212)`.

## Skipped tests

Both skips are in `lib/aoe4-build-order/blob-build-store.live.test.ts` (file-level: 1 skipped file; test-level: 2 skipped tests):

- `Blob store against a real store > records the error put raises for ifMatch on a missing key`
- `Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob`

Cause: these need `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store). REPO.md `## Tooling gaps` names this as unavailable in the factory environment and accepts it as a pre-existing skip (owner 2026-12-01, Q161). This is a permitted, stated skip, so the verdict stays PASS.

## Environment

- Node: installed `v24.24.0` (via `commands.shellSetup`); declared `engines.node` `24.x` in `package.json`. Match, `environment: ok`.
- No `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod` was checked beyond `package.json`. No Go toolchain is present (REPO.md notes `golang/` is out of scope).

## Tree state

`git status --porcelain` after the run: clean (no output). No codegen, no dirty tree.

## FAIL

None.

## Verdict

verdict: PASS
sha: 6c0100a78391584ccd815f21a722d9b5fd3d1472
environment: ok
