# Suite report: batch SGS-229-SGS-229

Scratch checkout: `suite-SGS-229-SGS-229` at `8f67d6e14a6c5c28adcf116773754d2d95ba7b1a` (branch `sgs-229-set-marker-zoom-specs`, base `main`).

## Environment

- Runtime checked through `run.sh` (with `commands.shellSetup` loaded): Node v24.22.2, npm 11.19.1.
- Declared: `engines.node` is `24.x` in `package.json`; no `.nvmrc` present. Match.

## Setup and commands

- `commands.acceptanceSetup` is set, so it ran first, in one `run.sh` call with the unit command:
  `bash .../link-node-modules.sh . && npm run acceptance:setup && timeout 600 npm test`.
- `commands.codegen` is empty; no codegen step ran.
- `commands.unit` (`npm test`, Vitest `vitest run`) was the verdict command. Log: `$TMPDIR/suite-SGS-229-SGS-229/unit.log`.
- Summary line: `Test Files  106 passed | 1 skipped (107)`, `Tests  3469 passed | 9 skipped (3478)`.
- A second run with `--reporter=verbose` was used only to list the skipped tests. It was not the verdict run.

## Skipped tests (9)

Each skip is listed with its cause.

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` (whole file, `describe.skipIf(process.env.BLOB_LIVE !== '1')`):
   - `Blob store against a real store > records the error put raises for ifMatch on a missing key`
   - `Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob`
   - Cause: needs `BLOB_LIVE=1` and a real Vercel Blob store (`BUILDS_STORE_ID`). REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161). Permitted, stated cause.
2. `lib/aoe4-build-order/builds.test.ts`, `describe.each` over prebuilt builds, `it.runIf(CHECKS[...](build))` (per-build applicability). The `CHECKS` predicate decides whether a check applies to that build. These are not environment-driven, and each check is covered by at least one build (`build check predicates`, which passes):
   - `prebuilt build ENG 1TC > researches its blacksmith techs after the King's Palace starts`
   - `prebuilt build ENG 1TC > leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out`
   - `prebuilt build ENG 1TC > runs several gold deposits dry by 3600 s`
   - `prebuilt build ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s`
   - `prebuilt build ENG Spear/Longbow into MAA/Crossbow > leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out`
   - `prebuilt build ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s`
   - `prebuilt build ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts`
   - Cause: the build does not have that check (the `CHECKS` predicate is false for it). Stated in the test source. No environment variable or asset involved. I judged this a stated, data-driven applicability skip, not an unknown cause, so it does not change the verdict. Flagged here so the manager can object.

## Failures

None.

## Working tree

`git status --porcelain` after the run: empty (clean). `git rev-parse HEAD`: `8f67d6e14a6c5c28adcf116773754d2d95ba7b1a`.

## Verdict

verdict: PASS
sha: 8f67d6e14a6c5c28adcf116773754d2d95ba7b1a
environment: ok
