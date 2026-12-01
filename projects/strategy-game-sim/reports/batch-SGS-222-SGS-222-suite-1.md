# Suite report: batch SGS-222-SGS-222 (branch sgs-222-use-set-runs)

- Ticket: SGS-222, Add useSetRuns, the runs of the non-active set members
- Branch: sgs-222-use-set-runs, single task, base origin/main
- Ran at: a696d2150395197f4079847d70ebd28dd2e6a1ac
- Scratch checkout: suite-SGS-222-SGS-222 (removed after this report)

## Environment

- Declared runtime: `engines.node` = `24.x` in package.json (no `.nvmrc`, `.node-version`, or `.tool-versions`).
- Installed through run.sh (`commands.shellSetup`): node v24.22.2, npm 11.19.1. Matches the declared version.
- No runtime mismatch.

## Commands run

- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup` ran first, then `commands.unit`, in one run.sh call:
  `bash link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`npm test` = `vitest run`). Setup and unit both exited 0. Unit output at
  `/tmp/claude-1000/suite-SGS-222-SGS-222/unit.log`.
- Summary line: `Test Files  97 passed | 1 skipped (98)`, `Tests  3190 passed | 15 skipped (3205)`.
- The new hook tests all pass: `components/apps/aoe4-build-order/use-set-runs.test.ts` 22 of 22.
  `auto-run.test.ts` 100 of 100 and `auto-run-status.test.ts` 47 of 47 pass with the branch's changes.
- `git status --porcelain` in the scratch after the run: clean, no output.
- `commands.lint` was not in the run instructions and was not run.

## Skipped tests (15)

1. **`lib/aoe4-build-order/blob-build-store.live.test.ts`** (2 tests, "Blob store against a real store"):
   - records the error put raises for ifMatch on a missing key
   - reports a conflict for replaceNamed on a missing id and creates no blob

   Cause: `describe.skipIf(process.env.BLOB_LIVE !== '1')`; the live path also reads `BUILDS_STORE_ID`.
   Neither variable is set by `commands.acceptanceSetup` or `commands.shellSetup` in REPO.md, so the
   live store harness is not provisioned in this run. This is the missing-setup-export case, not a permitted skip.

2. **`lib/aoe4-build-order/builds.test.ts`** (13 tests across the ENG 1TC, ENG Spear/Longbow into MAA/Crossbow,
   ENG Knight/Longbow (King's Palace), and ENG 1TC Council Hall builds). Cause: `it.runIf(build.name.includes('1TC'))`
   at lines 52 and 101, and `it.runIf(build.name.includes('King'))` at lines 111, 123 and 137. These are build-name
   predicates in the test code, not environment gates, and common.md Tests does not list them as a permitted skip.
   The Spear/Longbow build's name contains neither `1TC` nor `King`, so its gold-deposit, gold-reaction, and
   blacksmith tests are skipped on every run. The branch does not touch `builds.test.ts` (diff vs origin/main is
   three files: `auto-run.ts`, `use-set-runs.ts`, `use-set-runs.test.ts`).

## Failures

None.

## Out-of-scope findings

- `builds.test.ts` runIf predicates (above): the Spear/Longbow build's gold and blacksmith checks never run. Owner or
  manager to decide whether those tests need a different predicate. Not caused by SGS-222.
- The two live Blob tests are skipped because `BLOB_LIVE` and `BUILDS_STORE_ID` are not set in the factory
  environment. A `commands.acceptanceSetup` export providing them would make them run.

## Verdict

verdict: BLOCKER
sha: a696d2150395197f4079847d70ebd28dd2e6a1ac
environment: ok
