# Suite report: batch-SGS-224-SGS-224 (SGS-224, Browser set client and My sets storage)

Branch `sgs-224-build-set-client`, top-of-stack SHA `4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd`, base `main`.
Scratch checkout `suite-SGS-224-SGS-224` at that SHA, created by `checkout.sh scratch`; removed after this report.

## Environment

- Declared runtime: `engines.node` = `24.x` in `package.json` (`.nvmrc` not present).
- Installed runtime, checked through `run.sh` (shellSetup loaded): node v24.22.2, npm 11.19.1. Matches the declared range. No mismatch.

## Commands run

- `commands.acceptanceSetup` then `commands.unit`, in one `run.sh` call (`commands.codegen` is empty, so no codegen step):
  `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (acceptanceSetup = link-node-modules plus `playwright install chromium`; unit = `npm test`, Vitest `vitest run`).
- Log: `/tmp/claude-1000/suite-SGS-224-SGS-224/unit.log`.
- Summary line: `Test Files  104 passed | 1 skipped (105)`, `Tests  3407 passed | 15 skipped (3422)`. Exit 0. No failed tests.
- A second run with `npx vitest run --reporter=verbose` (same setup, via `run.sh`) gave the same totals and was used to list the skipped tests: `/tmp/claude-1000/suite-SGS-224-SGS-224/unit-verbose.log`.
- `git status --porcelain` in the scratch after the run: empty (clean tree).

## Skipped tests (15)

- `lib/aoe4-build-order/blob-build-store.live.test.ts` (2 tests, in `describe.skipIf(process.env.BLOB_LIVE !== '1')`):
  - "Blob store against a real store > records the error put raises for ifMatch on a missing key"
  - "Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob"
  - Cause: `BLOB_LIVE` unset and no real Vercel Blob store. REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161). Permitted, stated skip.
- `lib/aoe4-build-order/builds.test.ts` (13 tests, `it.runIf(build.name.includes(...))` per prebuilt build):
  - Cause: name-based applicability, not an environment dependency. "1TC" tests run only on the 1TC builds; "King" tests run only on the King's Palace builds. Each test is skipped on the builds it does not apply to:
    - ENG 1TC: "researches its blacksmith techs after the King's Palace starts", "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out", "runs several gold deposits dry by 3600 s"
    - ENG Spear/Longbow into MAA/Crossbow: "prints its gold reaction as a whenever line" (1TC-only), "runs its first gold deposit dry by 3600 s and moves off it at that instant" (1TC-only), "researches its blacksmith techs after the King's Palace starts", "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out", "runs several gold deposits dry by 3600 s"
    - ENG Knight/Longbow (King's Palace): "prints its gold reaction as a whenever line" (1TC-only), "runs its first gold deposit dry by 3600 s and moves off it at that instant" (1TC-only)
    - ENG 1TC Council Hall: "researches its blacksmith techs after the King's Palace starts", "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out", "runs several gold deposits dry by 3600 s"
  - Counted as a stated, structural skip (no setup export is involved), so the verdict stays PASS. Noted for the manager, not a finding against this task.

## Failures

None.

## Verdict
verdict: PASS
sha: 4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd
environment: ok
