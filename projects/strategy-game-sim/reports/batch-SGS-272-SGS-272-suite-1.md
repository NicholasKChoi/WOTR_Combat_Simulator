# Suite report: batch SGS-272-SGS-272

Branch: sgs-272-fertile-crescent-stone-cost
Tip SHA run: 9b5a09ee52ea05c7ea160fae3cdbad36c246139f (base origin/main)
Scratch checkout: suite-SGS-272-SGS-272 (removed after this report)

## Environment

- Runtime: Node v24.22.2 (installed through run.sh with commands.shellSetup loaded). Declared: `engines.node` = `24.x` in package.json; no `.nvmrc`, `.node-version`, or `.tool-versions`. Match, no mismatch.
- Setup: `commands.acceptanceSetup` ran first in the same run.sh call as the unit command (`link-node-modules.sh` then `npm run acceptance:setup`, which installed Chromium). It completed without error.
- `commands.codegen` is empty; not run.
- `commands.unit` is set (`npm test`, Vitest), so `build` and `lint` were not run.

## Results

Command: `run.sh <scratch> "<acceptanceSetup> && npm test"`, full suite, log at `/tmp/claude-1000/suite-SGS-272-SGS-272/unit.log`.

Summary line: `Test Files 141 passed | 1 skipped (142)`, `Tests 4664 passed | 2 skipped (4666)`. Duration 45.02s. No failures.

Skipped tests (2, both in one file):
- `lib/aoe4-build-order/blob-build-store.live.test.ts` > "Blob store against a real store" > "records the error put raises for ifMatch on a missing key"
- `lib/aoe4-build-order/blob-build-store.live.test.ts` > "Blob store against a real store" > "reports a conflict for replaceNamed on a missing id and creates no blob"

Cause: the file skips unless `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are set. REPO.md `## Tooling gaps` names this as unavailable in the factory environment and accepts it as a pre-existing skip (owner 2026-12-01, Q161). This is a permitted, stated cause, so it does not change the verdict.

Git status after the run: clean (no output from `git status --porcelain`). No codegen step, so no generated files could dirty the tree.

## Failures

None.

## Verdict

verdict: PASS
sha: 9b5a09ee52ea05c7ea160fae3cdbad36c246139f
environment: ok
