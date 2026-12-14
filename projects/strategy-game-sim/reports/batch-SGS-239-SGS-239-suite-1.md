# Suite report: batch SGS-239 (branch sgs-239-snapshot-cost-key-guard)

## Run

- Scratch checkout: `suite-SGS-239-SGS-239` at `909c50554636029009cb8e28f0ec2c3b643d8b2a` (detached, top of stack; base `main`).
- Setup and unit command, one run.sh call: `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`commands.acceptanceSetup` then `commands.unit`; `commands.codegen` is empty, so none ran).
- Log: `$TMPDIR/suite-SGS-239-SGS-239/unit.log`.
- Summary: Test Files 108 passed, 1 skipped (109). Tests 3541 passed, 8 skipped (3549). Exit 0.
- Scratch tree after the run: `git status --porcelain` empty (no dirty tree).

## Environment

- Installed: Node v24.22.2, npm 11.19.1 (through run.sh with `commands.shellSetup`).
- Declared: `engines.node` `24.x` in `package.json` (`.nvmrc` not present). Match. `environment: ok`.

## Skipped tests

Eight tests skipped. None is caused by a missing setup export.

Permitted, stated cause (REPO.md `## Tooling gaps`, owner 2026-12-01):
- `lib/aoe4-build-order/blob-build-store.live.test.ts` > "Blob store against a real store" > "records the error put raises for ifMatch on a missing key"
- same file > "reports a conflict for replaceNamed on a missing id and creates no blob"
  Cause: `describe.skipIf(BLOB_LIVE !== '1')`; needs a real Vercel Blob store (`BUILDS_STORE_ID`), which the factory cannot provide.

Not on this ticket's diff, pre-existing (`lib/aoe4-build-order/builds.test.ts`, `it.runIf` per prebuilt build):
- "prebuilt build ENG 1TC" > "researches its blacksmith techs after the King's Palace starts"
- "prebuilt build ENG 1TC" > "runs several gold deposits dry by 3600 s"
- "prebuilt build ENG Spear/Longbow into MAA/Crossbow" > "keeps its second gold deposit stocked at 3600 s"
- "prebuilt build ENG Spear/Longbow into MAA/Crossbow" > "leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out"
- "prebuilt build ENG Knight/Longbow (King's Palace)" > "keeps its second gold deposit stocked at 3600 s"
- "prebuilt build ENG 1TC Council Hall" > "researches its blacksmith techs after the King's Palace starts"
  Cause as stated in code: the test runs only for builds whose steps exhibit the behavior (`CHECKS` predicates). This is data selection, not an environment condition. The `build check predicates` block asserts each predicate selects at least one prebuilt build, and all six checks pass that assertion, so the selection is not silently empty. The verdict stays PASS on this basis. The cause is not one common.md lists as permitted, so the manager may want to confirm it. Nothing on this branch touches that file.

## Verdict

verdict: PASS
sha: 909c50554636029009cb8e28f0ec2c3b643d8b2a
environment: ok
