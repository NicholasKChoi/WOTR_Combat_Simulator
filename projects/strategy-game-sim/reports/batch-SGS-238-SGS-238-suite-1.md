# Suite report: batch SGS-238 (batch-SGS-238-SGS-238)

Top-of-stack SHA run: 64b6c8cc9313d86b8556a92c197c0ea040f1d518
Branch: sgs-238-poll-key-only-member-series-reads (standalone, base main)
Scratch checkout: suite-SGS-238-SGS-238 (removed after this report)

## Commands run

- Setup, codegen (empty, skipped), and unit in one run.sh call:
  `bash link-node-modules.sh . && npm run acceptance:setup && npm test`
  (commands.acceptanceSetup runs first because it is set; commands.codegen is empty.)
- Log: `/tmp/claude-1000/suite-SGS-238-SGS-238/unit.log` (`$TMPDIR/suite-SGS-238-SGS-238/unit.log`).
- Verbose rerun to identify skipped tests: `npx vitest run --reporter=verbose`, log at
  `/tmp/claude-1000/suite-SGS-238-SGS-238/unit-verbose.log`.

## Result

`Test Files  106 passed | 1 skipped (107)`
`Tests  3520 passed | 8 skipped (3528)`

No failures.

## Tree check

`git status --porcelain` on the scratch after the run: clean (empty).

## Skipped tests

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` (whole file, `describe.skipIf(process.env.BLOB_LIVE !== '1')`), 2 tests:
   - Blob store against a real store > records the error put raises for ifMatch on a missing key
   - Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob

   Cause: needs `BLOB_LIVE=1` and a real Vercel Blob store (`BUILDS_STORE_ID`). This is the pre-existing skip named in REPO.md `## Tooling gaps` (owner 2026-12-01, Q161). Permitted, stated cause.

2. `lib/aoe4-build-order/builds.test.ts`, 6 tests in `it.runIf` blocks gated by a data predicate on each prebuilt build (the `CHECKS` table at lines 23-30). A build whose data lacks the feature is skipped for that check. Each predicate is also asserted to match at least one build by the `applies to at least one prebuilt build` test (line 52), which passes. This is not an environment, flag, or asset skip, so it is not a BLOCKER. Listed for the record:
   - ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s (predicate: moves all gold off `gold` to `gold#2` and does not move off `gold#2`)
   - ENG Spear/Longbow into MAA/Crossbow > leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out (predicate: a reaction moves off `sheep`)
   - ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s (same gold predicate as above)
   - ENG 1TC > researches its blacksmith techs after the King's Palace starts (predicate: a build step builds `kings-palace`)
   - ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts (same predicate)
   - ENG 1TC > runs several gold deposits dry by 3600 s (predicate: more than one move-all from gold to gold)

   Note for the manager: these per-build data skips are the test author's design, not a factory-config gap. If the owner wants them run for every build, that is a spec question, not a suite fix.

## Environment

Declared runtime: `engines.node` = `24.x` in package.json (no `.nvmrc` or `.node-version`).
Installed through run.sh (commands.shellSetup, `nvm use 24`): node v24.22.2, npm 11.19.1. Matches.
Environment: ok.

## Verdict

verdict: PASS
sha: 64b6c8cc9313d86b8556a92c197c0ea040f1d518
environment: ok
