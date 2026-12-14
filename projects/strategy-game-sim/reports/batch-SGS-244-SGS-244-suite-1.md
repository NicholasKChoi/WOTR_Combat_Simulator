# Suite report: batch SGS-244-SGS-244

Task SGS-244 (branch `sgs-244-delete-conditional-builds-tests`), base `main`.
Scratch checkout `suite-SGS-244-SGS-244` at `954d7f4aa9cceba6fa39b5fa68a9664fe7b810bb`.
The diff against `origin/main` is one file: `lib/aoe4-build-order/builds.test.ts` (1 insertion, 66 deletions).

## Command run

`commands.acceptanceSetup` is set, so setup ran first, in one `run.sh` call with the unit command:

`bash link-node-modules.sh . && npm run acceptance:setup && npm test`

`commands.codegen` is empty. `commands.unit` is `npm test` (`vitest run`). The full command was run, not a subset.
Log: `$TMPDIR/suite-SGS-244-SGS-244/unit.log` (`$TMPDIR` = `/tmp/claude-1000`).
A second verbose run (`npx vitest run --reporter=verbose`) was used only to list the skipped tests. Its log is at `$TMPDIR/suite-SGS-244-SGS-244/verbose.log`.

Summary line: `Test Files  108 passed | 1 skipped (109)`, `Tests  3517 passed | 2 skipped (3519)`.

## Skipped tests

Both skips are in `lib/aoe4-build-order/blob-build-store.live.test.ts` (`describe.skipIf(process.env.BLOB_LIVE !== '1')`):

- `Blob store against a real store > records the error put raises for ifMatch on a missing key`
- `Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob`

Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not set. This is the permitted skip in REPO.md `## Tooling gaps` (owner 2026-12-01, Q161), so it does not block the verdict.

## Checks

- Runtime: Node `v24.22.2` installed. `.nvmrc` and `engines` declare `24.x`. Match.
- Working tree after the run: `git status --porcelain` is empty. No codegen dirt.
- Processes: the run started none that persist (`npm test` and Playwright install only).

## Environment

Node v24.22.2 installed; declared `24.x`. Match, `environment: ok`.

## Result

PASS: the full unit command passed with the permitted skips only. Branch SHA `954d7f4aa9cceba6fa39b5fa68a9664fe7b810bb`.

## Verdict

verdict: PASS
sha: 954d7f4aa9cceba6fa39b5fa68a9664fe7b810bb
environment: ok
