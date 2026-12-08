# Suite report: batch SGS-236-SGS-236

Task: SGS-236 (standalone), branch `sgs-236-key-results-table-fits-1200-1280`, base `main`.
Ticket: `tickets/SGS-236-key-results-table-fits-1200-1280.md`.

## Run

- Scratch checkout: `suite-SGS-236-SGS-236` at `8345d508b98fb2fd0f0a602c9fd3d43a203716b7` (top branch listed so the SHA resolved).
- Command (setup first, since `commands.acceptanceSetup` is set; `commands.codegen` is empty and skipped):
  `bash .../link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`npm test` is `vitest run`, the `commands.unit` value.)
- Log: `$TMPDIR/scratchpad/suite-SGS-236-SGS-236/unit.log`. A second verbose run (`npx vitest run --reporter=verbose`) went to `unit-verbose.log` in the same directory, used only to name the skipped tests.
- Summary line: `Test Files  106 passed | 1 skipped (107)`, `Tests  3513 passed | 9 skipped (3522)`.
- Full acceptance (Playwright) suite was not run; it is not part of the `commands.unit` verdict.
- Tree after run: `git status --porcelain` is empty. No codegen output, no dirty tree.

## Environment

- Runtime (checked through run.sh with `commands.shellSetup` loaded): node `v24.22.2`.
- Declared: `engines.node` `24.x` (`package.json`); `REPO.md` `shellSetup` uses nvm `nvm use 24`.
- Match. `environment: ok`.

## Skipped tests

9 skipped, none failing. Two causes:

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` (2 tests: "records the error put raises for ifMatch on a missing key", "reports a conflict for replaceNamed on a missing id and creates no blob"). Whole describe is `describe.skipIf(process.env.BLOB_LIVE !== '1')`. Permitted cause: REPO.md `## Tooling gaps` names it (needs a real Vercel Blob store, owner 2026-12-01, Q161).
2. `lib/aoe4-build-order/builds.test.ts` (7 tests across the prebuilt-build describes: ENG 1TC x3, ENG Spear/Longbow into MAA/Crossbow x2, ENG Knight/Longbow (King's Palace) x1, ENG 1TC Council Hall x1). Each is `it.runIf(CHECKS[...](build))`, a data predicate on the build's steps, not an environment variable, flag, or asset. The build has no step of the feature the test checks (for example no gold-deposit move, no King's Palace build). Not an environment-gated skip; these are not in the blob-store tooling gap. Noted for the manager to confirm this reading. Verdict stays PASS on it.

## Verdict notes

- No failures. No `## Required fixes`, no `## Spec gaps`.
- Nothing in the suite touches the SGS-236 fix's test file yet; this run verifies the branch tip as-is.

## Verdict

verdict: PASS
sha: 8345d508b98fb2fd0f0a602c9fd3d43a203716b7
environment: ok
