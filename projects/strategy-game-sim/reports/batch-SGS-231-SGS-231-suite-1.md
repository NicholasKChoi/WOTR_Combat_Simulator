# Suite report: batch SGS-231 (standalone)

Branch: `sgs-231-builds-test-run-gold-and-blacksmith-checks` (base `main`)
Tip SHA run: `1a62e8321de43b4c13249b2d582380fd30063ba0`
Scratch checkout: `suite-SGS-231-SGS-231` (removed after this report)

## Command run

`commands.unit` = `npm test` (`vitest run`), run after `commands.acceptanceSetup`
(`link-node-modules.sh . && npm run acceptance:setup`) in one `run.sh` call. `commands.codegen` is empty and was not run. Log: `$TMPDIR/suite-SGS-231-SGS-231/unit.log` (outside the checkout).

Summary line: `Test Files  104 passed | 1 skipped (105)`, `Tests  3423 passed | 9 skipped (3432)`, exit 0.

## Tree state

`git status --porcelain` after the run: empty (clean). Codegen did not run, so no generated-file dirtiness is possible from it.

## Skipped tests

All 9 skips are listed with their cause.

Permitted, stated cause (REPO.md `## Tooling gaps`, owner Q161): `lib/aoe4-build-order/blob-build-store.live.test.ts` (whole `describe.skipIf(BLOB_LIVE !== '1')`, 2 tests)
- records the error put raises for ifMatch on a missing key
- reports a conflict for replaceNamed on a missing id and creates no blob

Data-gated skips in `lib/aoe4-build-order/builds.test.ts` (`it.runIf` on each build's own steps, per the SGS-231 ticket Scope and criterion 2; not an environment skip). Each check is selected on at least one build by the guard test, so no check is skipped everywhere:
- `prebuilt build ENG 1TC`: "researches its blacksmith techs after the King's Palace starts" (no `kings-palace` build step)
- `prebuilt build ENG 1TC`: "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out" (no reaction moving gatherers from `sheep`)
- `prebuilt build ENG 1TC`: "runs several gold deposits dry by 3600 s" (only one gold-to-gold `move all` reaction)
- `prebuilt build ENG Spear/Longbow into MAA/Crossbow`: "keeps its second gold deposit stocked at 3600 s" (has a `move all` gold-to-`gold#2` reaction and a reaction moving gatherers off `gold#2`)
- `prebuilt build ENG Spear/Longbow into MAA/Crossbow`: "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out" (no sheep reaction)
- `prebuilt build ENG Knight/Longbow (King's Palace)`: "keeps its second gold deposit stocked at 3600 s" (has a reaction moving gatherers off `gold#2`)
- `prebuilt build ENG 1TC Council Hall`: "researches its blacksmith techs after the King's Palace starts" (no `kings-palace` build step)

The Spear/Longbow row matches ticket criterion 2: the print, first-gold-deposit, blacksmith-after-palace and several-gold-deposits checks run; only the sheep and second-deposit checks skip.

Note for the manager: the data-gated skips are a deliberate design in the ticket, not an environment skip. The common.md Tests rule forbids skips on environment, flag, or asset; these are none of those. If the owner reads the Tests rule as also covering data-gated skips, this run would need a re-check, but the ticket states them explicitly.

## Environment

Declared: `package.json` `engines.node` = `24.x`. No `.nvmrc`, `.node-version`, or `.tool-versions` present.
Installed through `run.sh` (`commands.shellSetup`): node `v24.22.2`, npm `11.19.1`. Matches the declared version: `environment: ok`.

## Failures

None.

## Verdict notes

PASS: the full `commands.unit` run passed with 0 failures. The skips above are listed with causes; the blob-live skips are REPO.md-permitted and the builds.test.ts skips are the data-gated design the ticket states.

## Verdict
verdict: PASS
sha: 1a62e8321de43b4c13249b2d582380fd30063ba0
environment: ok
