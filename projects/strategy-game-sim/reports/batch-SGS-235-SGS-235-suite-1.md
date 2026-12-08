# Suite report: batch SGS-235-SGS-235

Branch: sgs-235-remove-unused-import-in-set-open-test (base main)
Ran at SHA: b98ffc68442e746c3474595271cb4d55c3bd8a7e
Scratch checkout: suite-SGS-235-SGS-235 (removed after this report)

## Environment

- Runtime: Node v24.22.2, npm 11.19.1 (through run.sh, so commands.shellSetup loaded).
- Declared: `engines.node` is `24.x` in package.json; `commands.shellSetup` runs `nvm use 24`. Installed version matches. Environment: ok.

## Commands run

1. `run.sh` with `commands.acceptanceSetup` first, then `commands.unit`, in one call:
   `bash .../link-node-modules.sh . && npm run acceptance:setup && npm test`
   (`commands.codegen` is empty, so it was not run.) Log: `/tmp/claude-1000/suite-SGS-235-SGS-235/unit.log`.
   Exit 0.
   Summary: `Test Files  106 passed | 1 skipped (107)`, `Tests  3513 passed | 9 skipped (3522)`.
2. Verbose re-run of `npx vitest run --reporter=verbose` through run.sh, only to list the skipped tests.
   Log: `/tmp/claude-1000/suite-SGS-235-SGS-235/unit-verbose.log`. Exit 0, same counts.
3. `git status --porcelain` after the run: clean (no output). Import check: `formatBuildOrderText` has 0 occurrences in `components/apps/aoe4-build-order/set-open.test.ts`.

The set-open tests (`components/apps/aoe4-build-order/set-open.test.ts`, the five `openBuildSet` cases) all pass.

## Skipped tests (9)

- `lib/aoe4-build-order/blob-build-store.live.test.ts` (whole file, 2 tests): `describe.skipIf(process.env.BLOB_LIVE !== '1')`.
  Cause: a real Vercel Blob store is required. REPO.md `## Tooling gaps` names this as unavailable in the factory environment, an accepted pre-existing skip (owner 2026-12-01, Q161). Permitted.
  - Blob store against a real store > records the error put raises for ifMatch on a missing key
  - Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob
- `lib/aoe4-build-order/builds.test.ts`, 7 tests across three prebuilt builds, each gated by `it.runIf(CHECKS[...](build))`:
  the build has no step matching the check (for example no King's Palace build, no move off `sheep`, no second gold deposit move). Each check is also asserted by the `build check predicates` meta-test, which requires every check to apply to at least one prebuilt build, so a build lacking the feature cannot silently drop coverage. This gate is on the build's data, not on an environment variable, flag, or asset. Accepted as a stated, data-driven applicability gate:
  - prebuilt build ENG 1TC > researches its blacksmith techs after the King's Palace starts
  - prebuilt build ENG 1TC > leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out
  - prebuilt build ENG 1TC > runs several gold deposits dry by 3600 s
  - prebuilt build ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s
  - prebuilt build ENG Spear/Longbow into MAA/Crossbow > leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out
  - prebuilt build ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s
  - prebuilt build ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts

## Verdict notes

- Full unit command exit 0, no failures. The skips are listed above; the blob live skip is the accepted gap in REPO.md, and the builds skips are data-driven applicability gates with a guarding meta-test.
- Build and lint were not run: `commands.unit` is set, so they are not required by the suite rule.

## Verdict

verdict: PASS
sha: b98ffc68442e746c3474595271cb4d55c3bd8a7e
environment: ok
