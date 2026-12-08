# Suite report: batch-SGS-234-SGS-234 (SGS-234, docs only)

## Run

- Branch: sgs-234-ui-doc-chart-pin-mentions, base main
- SHA run: 9f1781e89855c6a7c3b0df869a42593d1c7d4ed0 (scratch checkout `suite-SGS-234-SGS-234`, HEAD matched)
- Command: `commands.acceptanceSetup` then `commands.unit`, in one run.sh call:
  `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`commands.codegen` is empty, so it was not run. `commands.unit` is `npm test`, the full Vitest suite, not a subset.)
- Log: `$TMPDIR/code-factory-scratch/suite-SGS-234-SGS-234/unit.log` (`/tmp/claude-1000/code-factory-scratch/suite-SGS-234-SGS-234/unit.log`)
- Summary line: `Test Files  106 passed | 1 skipped (107)`, `Tests  3517 passed | 8 skipped (3525)`
- A second verbose run (`npx vitest run --reporter=verbose`, same SHA) gave the same result and was used to list the skips.

## Skipped tests

Eight skips, all pre-existing and accepted (owner decision Q169, 2026-12-08, and REPO.md Tooling gaps). Not counted as failures.

- `lib/aoe4-build-order/builds.test.ts` (6, `it.runIf` data-predicate skips, accepted by Q169):
  - prebuilt build ENG 1TC > researches its blacksmith techs after the King's Palace starts
  - prebuilt build ENG 1TC > runs several gold deposits dry by 3600 s
  - prebuilt build ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s
  - prebuilt build ENG Spear/Longbow into MAA/Crossbow > leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out
  - prebuilt build ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s
  - prebuilt build ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts
- `lib/aoe4-build-order/blob-build-store.live.test.ts` (2, need `BLOB_LIVE=1` and a real Vercel Blob store; REPO.md Tooling gaps, accepted by Q161):
  - Blob store against a real store > records the error put raises for ifMatch on a missing key
  - Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob

## Environment

- Node: installed v24.22.2 (via run.sh with `commands.shellSetup`); declared `engines.node` `24.x` in package.json, no `.nvmrc`. Match, `environment: ok`.

## Tree state

- `git status --porcelain` after the run: empty. Clean, no codegen output, nothing to commit.

## Verdict
verdict: PASS
sha: 9f1781e89855c6a7c3b0df869a42593d1c7d4ed0
environment: ok
