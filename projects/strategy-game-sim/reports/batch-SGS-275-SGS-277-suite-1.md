# Suite report: batch SGS-275 to SGS-277 (M20)

## Run

- Top-of-stack SHA: `0bad9f9cab0193428a0ffb6f8b2334bc894c16b4` (branch `sgs-277-search-template-storage`, base `main`).
- Scratch checkout: `suite-SGS-275-SGS-277` (created with `checkout.sh scratch`, removed after this report).
- Command: `commands.acceptanceSetup` then `commands.unit`, run as one `run-command.py` call:
  `bash .../link-node-modules.sh . && npm run acceptance:setup && npm test`.
  `commands.codegen` is empty, so it was not run.
- `commands.unit` is `npm test` (Vitest, full suite, not a subset).
- Log: `$TMPDIR/scratch/suite-SGS-275-SGS-277/unit.log`.
- Summary line: `Test Files  142 passed | 1 skipped (143)`, `Tests  4690 passed | 2 skipped (4692)`, duration 45.16 s.
- Tree status after the run: `git status --porcelain` empty (clean).

## Skipped tests

Both skips are in one file, `lib/aoe4-build-order/blob-build-store.live.test.ts`, describe block
"Blob store against a real store" (line 9, `describe.skipIf(process.env.BLOB_LIVE !== '1')`).
Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not set. The factory cannot
provide a real store. REPO.md `## Tooling gaps` names this skip as permitted (owner 2026-12-01, Q161).
This is a permitted, stated skip, so the verdict stays PASS.

## Failures

None.

## Environment

- Declared: `package.json` `engines.node` = `24.x` (`.nvmrc` is absent; no `.node-version`, `.python-version`,
  `.tool-versions`, or `go.mod` in the checkout that the run uses).
- Installed through `run-command.py` (after `commands.shellSetup`): Node `v24.22.2`. Matches the declared range.
- No runtime mismatch.

## Verdict

verdict: PASS
sha: 0bad9f9cab0193428a0ffb6f8b2334bc894c16b4
environment: ok
