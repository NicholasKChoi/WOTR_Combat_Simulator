# Suite report: batch SGS-226 (suite-1)

Scratch checkout: `suite-SGS-226-SGS-226` at `cd60ee3311bc6dc8f3f409847c29eaaa6769be4f`
(top branch `sgs-226-build-set-form`, base `main`).

## Run

- Setup and unit, in one `run.sh` call: `link-node-modules.sh .` then `npm run acceptance:setup`, then `npm test` (`vitest run`). `commands.codegen` is empty, so it was not run.
- Log: `/tmp/claude-1000/suite-SGS-226-SGS-226/unit.log` (exit 0).
- Summary line: `Test Files  107 passed | 1 skipped (108)`, `Tests  3498 passed | 9 skipped (3507)`.
- A verbose rerun (`npx vitest run --reporter=verbose`) confirmed the skip list below: `/tmp/claude-1000/suite-SGS-226-SGS-226/unit-verbose.log` (same counts).
- `git status --porcelain` after the run: clean. No codegen output, no dirty tree.

## Skipped tests

Nine tests in two sources. Neither skip depends on an environment variable that setup could provide, and neither is a missing setup export.

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` (whole file, 2 tests): `describe.skipIf(process.env.BLOB_LIVE !== '1')`. Cause: needs a real Vercel Blob store. REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161), so it is a permitted, stated skip.
   - `records the error put raises for ifMatch on a missing key`
   - `reports a conflict for replaceNamed on a missing id and creates no blob`
2. `lib/aoe4-build-order/builds.test.ts`, `it.runIf(CHECKS[...](build))`: data-conditional. Each check is a predicate over a prebuilt build's steps (for example, "build has a gold reaction that moves all gold to gold#2"). A build the predicate rejects skips that one check. Each predicate has a coverage test (`build check predicates > ... applies to at least one prebuilt build`) that passes, so every check runs for at least one build. The skip cause is stated in the source; it is not env or setup. Skipped instances (7):
   - `prebuilt build ENG 1TC` > `researches its blacksmith techs after the King's Palace starts` (blacksmith check)
   - `prebuilt build ENG 1TC` > `leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out` (sheep check)
   - `prebuilt build ENG 1TC` > `runs several gold deposits dry by 3600 s` (several-deposits check)
   - `prebuilt build ENG Spear/Longbow into MAA/Crossbow` > `keeps its second gold deposit stocked at 3600 s` (second-deposit check)
   - `prebuilt build ENG Spear/Longbow into MAA/Crossbow` > `leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out` (sheep check)
   - `prebuilt build ENG Knight/Longbow (King's Palace)` > `keeps its second gold deposit stocked at 3600 s` (second-deposit check)
   - `prebuilt build ENG 1TC Council Hall` > `researches its blacksmith techs after the King's Palace starts` (blacksmith check)

   Note: the skip cause is data-driven and stated in code, not environmental. Whether a data-conditional `runIf` is an acceptable skip under common.md Tests is a test-design question for the owner, not a failure of SGS-226; it is recorded here so the manager can decide.

No test failed.

## Environment

- Declared: `engines.node` = `24.x` (`package.json`); `commands.shellSetup` is `nvm use 24`.
- Installed under `run.sh`: `v24.22.2`. Match. `environment: ok`.

## Result

Suite passed on the full `commands.unit` command with no failures. Skips are listed above with their causes.

## Verdict

verdict: PASS
sha: cd60ee3311bc6dc8f3f409847c29eaaa6769be4f
environment: ok
