# Suite report: batch SGS-240 to SGS-240

Branch sgs-240-snapshot-refresh-17-1 (task SGS-240), tip d738c9853c9e33e684399b314bdfc30c6e6cdeb3.
Scratch checkout: suite-SGS-240-SGS-240 (created at the tip, clean tree after the run).

## Commands run

- Setup and unit, in one run.sh call: `bash link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`commands.acceptanceSetup` is set, so it runs first; `commands.codegen` is empty and runs nothing).
  The full `commands.unit` command (`npm test`, vitest run) was the verdict source.
- Log: `/tmp/claude-1000/suite-SGS-240-SGS-240/unit.log`
- Extra run, for the skip list only: `npx vitest run --reporter=verbose` (full suite) and
  `npx vitest run --reporter=verbose lib/aoe4-build-order/blob-build-store.live.test.ts`.

## Result

Summary line: `Test Files 109 passed | 1 skipped (110)`, `Tests 3544 passed | 8 skipped (3552)`. No failures.

## Skipped tests (8)

Two groups, with different causes.

1. Permitted, stated cause (REPO.md `## Tooling gaps`, owner 2026-12-01, Q161). File
   `lib/aoe4-build-order/blob-build-store.live.test.ts` (`describe.skipIf(process.env.BLOB_LIVE !== '1')`), 2 tests:
   - records the error put raises for ifMatch on a missing key
   - reports a conflict for replaceNamed on a missing id and creates no blob

   The factory cannot provide a real Vercel Blob store.

2. No permitted cause. File `lib/aoe4-build-order/builds.test.ts`, 6 tests skipped by `it.runIf(CHECKS[...](build))`:
   - prebuilt build ENG 1TC > researches its blacksmith techs after the King's Palace starts (line 135)
   - prebuilt build ENG 1TC > runs several gold deposits dry by 3600 s (line 164)
   - prebuilt build ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s (line 130)
   - prebuilt build ENG Spear/Longbow into MAA/Crossbow > leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out (line 147)
   - prebuilt build ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s (line 130)
   - prebuilt build ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts (line 135)

   The cause is in the test file: the `CHECKS` predicate table (builds.test.ts lines 24-31) returns false for
   these builds, because the build's steps lack the feature the check names (a King's Palace build, several
   gold-to-gold moves, a sheep move-off, a second gold deposit kept stocked). The skip depends on the build
   data, not on an environment variable, flag, or asset. common.md (Tests) permits a skip only for a cause
   no factory config can provide, or a `## Tooling gaps` entry; neither applies, and REPO.md names no
   such gap. The runner cannot tell whether the feature should be present in these builds or whether the
   predicate is too broad. So the skips are an unstated, unpermitted cause.

   Whether these six tests should run for every build, or the predicates should assert the builds they
   apply to, is a question for the manager and the ticket owner. No code was changed.

## Environment

- Node: installed v24.22.2, npm 11.19.1 (through run.sh with shellSetup). Declared `engines.node` is `24.x`
  (package.json); `.nvmrc` is absent. Match: `environment: ok`.

## Tree status

`git status --porcelain` after the run is empty. No codegen was configured, so there was nothing to dirty the tree.

## Verdict

verdict: BLOCKER
sha: d738c9853c9e33e684399b314bdfc30c6e6cdeb3
environment: ok
