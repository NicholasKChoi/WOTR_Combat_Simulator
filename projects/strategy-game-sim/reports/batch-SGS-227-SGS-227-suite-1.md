# Suite report: batch SGS-227-SGS-227 (branch sgs-227-compare-runs-pin-removal)

## Run

- Scratch checkout: `suite-SGS-227-SGS-227` at `b2c917b3d830bef968a566aa78f815d5263761ba` (top branch `sgs-227-compare-runs-pin-removal`, base `main`).
- Setup and unit command, one run.sh call (`commands.acceptanceSetup` set, `commands.codegen` empty):
  `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`npm test` = `vitest run`). `commands.unit` is `npm test`, so `build` and `lint` were not run.
- Log: `$TMPDIR/suite-SGS-227-SGS-227/unit.log` (`/tmp/claude-1000/suite-SGS-227-SGS-227/unit.log`).
- Summary line: `Test Files  106 passed | 1 skipped (107)`, `Tests  3513 passed | 9 skipped (3522)`. Exit 0.
- A second run with `--reporter=verbose` (log `/tmp/claude-1000/suite-SGS-227-SGS-227/verbose.log`) gave the same counts and was used to list the skipped tests.
- Tree after codegen and tests: `git status --porcelain` is empty. No dirty tree.

## Environment

- Declared: `package.json` `engines.node` = `24.x`. No `.nvmrc`, `.node-version`, or `.tool-versions` in the repo.
- Installed (through run.sh, after `commands.shellSetup`): Node `v24.22.2`. Matches the declared range.
- Environment: ok.

## Skipped tests (9)

Each skip is listed with its cause. No skip depends on a missing setup export.

1. `lib/aoe4-build-order/blob-build-store.live.test.ts > Blob store against a real store > records the error put raises for ifMatch on a missing key`
2. `lib/aoe4-build-order/blob-build-store.live.test.ts > Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob`
   - Cause: `describe.skipIf(process.env.BLOB_LIVE !== '1')`, needs a real Vercel Blob store. This is the stated tooling gap in REPO.md `## Tooling gaps` (owner 2026-12-01, Q161). Permitted skip.
3. `lib/aoe4-build-order/builds.test.ts > prebuilt build ENG 1TC > researches its blacksmith techs after the King's Palace starts`
4. `lib/aoe4-build-order/builds.test.ts > prebuilt build ENG 1TC > leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out`
5. `lib/aoe4-build-order/builds.test.ts > prebuilt build ENG 1TC > runs several gold deposits dry by 3600 s`
6. `lib/aoe4-build-order/builds.test.ts > prebuilt build ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s`
7. `lib/aoe4-build-order/builds.test.ts > prebuilt build ENG Spear/Longbow into MAA/Crossbow > leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out`
8. `lib/aoe4-build-order/builds.test.ts > prebuilt build ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s`
9. `lib/aoe4-build-order/builds.test.ts > prebuilt build ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts`
   - Cause: `it.runIf(CHECKS[...](build))` in `builds.test.ts` (lines 73-161). Each check is a predicate over the build's own steps, so the test is skipped for a prebuilt build that does not have the feature it checks. Not an environment variable and not an asset. The predicates are pre-existing and not in this ticket's diff. Each check still applies to at least one build (the `build check predicates` tests pass). This is a data-applicability skip, not a setup skip; the manager should decide whether it counts as a permitted skip under common.md Tests, since that list names only unsupported OS and REPO.md tooling gaps.

## Failures

None. No test failed.

## Verdict notes

- The suite ran at the stated SHA, all 3513 runnable tests pass, and the tree is clean.
- The only skips with an environment cause are the 2 Blob live tests, which are the documented tooling gap. The 7 `builds.test.ts` skips are data-applicability skips described above.

## Verdict

verdict: PASS
sha: b2c917b3d830bef968a566aa78f815d5263761ba
environment: ok
