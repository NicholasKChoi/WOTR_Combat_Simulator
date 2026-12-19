# Suite report: batch SGS-253-SGS-253

Top branch: sgs-253-search-form-model (base origin/main). Tasks: SGS-253 only (risk standard).
Scratch checkout: suite-SGS-253-SGS-253 at 727b5ca085bdce035072a0644db3f7f911c5f990.

## Environment

- Declared runtime: `engines.node` is `24.x` in package.json; `commands.shellSetup` is `source ~/.nvm/nvm.sh && nvm use 24`; REPO.md `acceptanceHarness` says Node 24.x.
- Installed (checked through run.sh, shellSetup loaded): node v24.22.2, npm 11.19.1. Matches. No mismatch.

## Commands run

- Setup, codegen, unit, in one run.sh call: `link-node-modules.sh .` && `npm run acceptance:setup` && `npm test` (commands.codegen is empty, so no codegen step). The setup ran because commands.acceptanceSetup is set, and it ran with the unit command as the step 3 rule requires.
- Log: `$TMPDIR/suite-SGS-253-SGS-253/unit.log` (`/tmp/claude-1000/suite-SGS-253-SGS-253/unit.log`).
- Summary line: `Test Files  124 passed | 1 skipped (125)`, `Tests  4129 passed | 2 skipped (4131)`.
- The new test files ran and passed: `lib/aoe4-build-order/search/template-form.test.ts`, and the extended `template.test.ts`.
- Verbose re-run of the search tests and the blob store file confirmed the skipped tests (below). Its summary: 68 passed, 2 skipped in `blob-build-store` tests.

## Skipped tests

Two tests, both in `lib/aoe4-build-order/blob-build-store.live.test.ts`:
- `Blob store against a real store > records the error put raises for ifMatch on a missing key`
- `Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob`

Cause: they need `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store). REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161), so the skip is a permitted, stated skip.

## Working tree

`git status --porcelain` after the run is empty. Tree clean. HEAD is 727b5ca085bdce035072a0644db3f7f911c5f990.

## Result

The unit suite passes on the tip. No failures, no unexplained skips. `npx tsc --noEmit` from `lint` was not part of this suite's command (commands.unit only), so it is not covered by this verdict.

## Verdict

verdict: PASS
sha: 727b5ca085bdce035072a0644db3f7f911c5f990
environment: ok
