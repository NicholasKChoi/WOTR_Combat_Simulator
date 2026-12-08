# Suite report: batch SGS-230-SGS-230 (SGS-230, milestone M14)

## Run

- Branch: sgs-230-set-lines-legend-specs, top-of-stack SHA 95cd26603e29b0349f44a01ac369d506b77eaa00 (base main).
- Scratch checkout: `suite-SGS-230-SGS-230` at the SHA above, created by `checkout.sh scratch`.
- Command: `bash run.sh <scratch> "<commands.acceptanceSetup> && npm test"`. `commands.codegen` is empty, so it was not run. The setup ran first, as `commands.acceptanceSetup` is set (`link-node-modules.sh . && npm run acceptance:setup`).
- `commands.unit` is `npm test` (vitest run). It was run in full. Log: `/tmp/claude-1000/suite-SGS-230-SGS-230/unit.log`.
- Summary line: `Test Files 106 passed | 1 skipped (107)`, `Tests 3513 passed | 9 skipped (3522)`.
- Tree after the run: `git status --porcelain` is empty (clean).

## Skipped tests

Nine tests skipped, none failed. Each skip is listed with its cause.

- `lib/aoe4-build-order/blob-build-store.live.test.ts`, 2 tests ("records the error put raises for ifMatch on a missing key", "reports a conflict for replaceNamed on a missing id and creates no blob"). Cause: gated on `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store). REPO.md `## Tooling gaps` names this as accepted and unavailable in the factory environment (owner 2026-12-01, Q161). Permitted.
- `lib/aoe4-build-order/builds.test.ts`, 7 tests, all `it.runIf(CHECKS[...](build))` rows in the `prebuilt build %s` table. Cause: the build's data does not meet the check's precondition (for example, a build with no King's Palace step, or no movement off the sheep node). These are conditions on build content, not on environment or assets, and no `commands.*` setup changes them. The skipped rows were:
  - ENG 1TC: "researches its blacksmith techs after the King's Palace starts"; "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out"; "runs several gold deposits dry by 3600 s".
  - ENG Spear/Longbow into MAA/Crossbow: "keeps its second gold deposit stocked at 3600 s"; "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out".
  - ENG Knight/Longbow (King's Palace): "keeps its second gold deposit stocked at 3600 s".
  - ENG 1TC Council Hall: "researches its blacksmith techs after the King's Palace starts".

  The predicates are deterministic over build data, and the suite's `listBuilds().some(applies)` check in the same file confirms each check selects at least one build. Treated as a stated, data-defined applicability skip, not an environmental one. Flagged for the owner's awareness: the file-level skip count depends on which prebuilt builds exist.

## Environment

- Declared: `engines.node` is `24.x` in `package.json`; `commands.shellSetup` is `source ~/.nvm/nvm.sh && nvm use 24`. No `.nvmrc` or other version file was checked beyond that.
- Installed through run.sh: Node v24.22.2, npm 11.19.1. Matches the declared version.
- `environment: ok`

## Failures

None.

## Verdict

verdict: PASS
sha: 95cd26603e29b0349f44a01ac369d506b77eaa00
environment: ok
