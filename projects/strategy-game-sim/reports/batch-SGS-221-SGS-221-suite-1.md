# Suite report: SGS-221 (batch-SGS-221-SGS-221)

Branch `sgs-221-build-set-api`, tip `636e34ce621379774616bac6c62fd9252fff079a`, base `origin/main`. Single task, not stacked.

## Run

- Scratch checkout: `suite-SGS-221-SGS-221` at the tip SHA (created by `checkout.sh scratch`, exit 0). HEAD verified equal to the tip.
- Setup and unit, one `run.sh` call: `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test` (`commands.acceptanceSetup` then `commands.unit`; `commands.codegen` is empty, so no codegen step). node_modules linked from the nm-cache. The Chromium install step (`playwright install chromium`) completed without error.
- Log: `/tmp/claude-1000/suite-SGS-221-SGS-221/unit.log` (a verbose re-run for the skip listing: `/tmp/claude-1000/suite-SGS-221-SGS-221/verbose.log`).
- Result: `Test Files  99 passed | 1 skipped (100)`, `Tests  3278 passed | 15 skipped (3293)`. Exit 0.
- `git status --porcelain` after the run: empty (clean tree, no codegen output, no dirty files).

## Environment

- `package.json` `engines.node` is `24.x`; the repo has no `.nvmrc`, `.node-version`, `.python-version`, or `.tool-versions`.
- Installed through `run.sh` (shellSetup loaded): Node `v24.22.2`. Matches the declared range. Install command if it ever drifts: `nvm install 24` (shellSetup is `nvm use 24`).
- Environment: ok.

## Skipped tests (15)

Each skip is listed with its cause. None is unexplained.

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` (whole file, 2 tests):
   - `Blob store against a real store > records the error put raises for ifMatch on a missing key`
   - `Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob`
   - Cause: `describe.skipIf(process.env.BLOB_LIVE !== '1')`. The opt-in live check needs a real Vercel Blob store (`BUILDS_STORE_ID` from `vercel env pull .env.local`). Neither `commands.acceptanceSetup` nor `commands.shellSetup` provides a Blob store or its credentials, and REPO.md `## Tooling gaps` does not name it. This is a judgment call: I read it as a permitted skip, because no factory config can provide a live store. Setting `BLOB_LIVE=1` alone would make the file fail in `beforeAll` (no store id), so the skip is not hiding a setup export. Caveat for the manager: the ticket's Unverified assumptions (`put` with `ifMatch`, `del` of an absent key, `put` with `allowOverwrite: false`) are exercised only by this file, and this run did not exercise them. Those behaviors rest on the fake in unit tests.
2. `lib/aoe4-build-order/builds.test.ts`, 13 tests, each gated by `it.runIf(build.name.includes(...))` on `'1TC'` or `'King'`. Cause: each such test applies only to the build whose name matches, so the non-matching builds skip it by design. This is data selection, not an environment or setup gap. Breakdown by prebuilt build:
   - ENG 1TC: 3 skipped (King-named tests)
   - ENG Spear/Longbow into MAA/Crossbow: 5 skipped (2 1TC-named, 3 King-named)
   - ENG Knight/Longbow (King's Palace): 2 skipped (1TC-named)
   - ENG 1TC Council Hall: 3 skipped (King-named)

   The matching 1TC-named and King-named tests run and pass.

Total: 2 + 13 = 15 skipped tests.

## FAIL

None.

## BLOCKER

None.

## Verdict

verdict: PASS
sha: 636e34ce621379774616bac6c62fd9252fff079a
environment: ok
