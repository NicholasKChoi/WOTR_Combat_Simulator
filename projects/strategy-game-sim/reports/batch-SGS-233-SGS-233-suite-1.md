# Suite report: batch-SGS-233-SGS-233

Branch: sgs-233-set-switch-loses-active-upgrade-dots (base main)
SHA run: ed8bc62363eebfab05974b42330de8cec7ec9f11
Scratch: suite-SGS-233-SGS-233 (checkout.sh scratch, exit 0)

## Environment

- Declared Node: `24.x` (`engines.node` in package.json; no `.nvmrc` or `.node-version`).
- Installed through run.sh (`commands.shellSetup` loaded): Node v24.22.2, npm 11.19.1.
- Match. No mismatch.

## Commands

- Setup, then unit, in one run.sh call: `link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`commands.codegen` is empty, so no codegen step).
- `commands.acceptanceSetup` ran first (Playwright Chromium install); it printed no error.
- `commands.unit` (`npm test`, Vitest `vitest run`) is the verdict command.
- Log: `/tmp/claude-1000/suite-SGS-233-SGS-233/unit.log`. A second verbose run, used only to list skipped tests, is at `/tmp/claude-1000/suite-SGS-233-SGS-233/unit-verbose.log`.

## Result

- Test Files: 106 passed, 1 skipped (107).
- Tests: 3469 passed, 9 skipped (3478). Duration 17.98 s.
- No failures.

## Tree state

- `git status --porcelain` in the scratch after the run: empty. Clean.

## Skipped tests (9)

Two groups, both listed with their cause:

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` (whole file, 2 tests):
   - "records the error put raises for ifMatch on a missing key"
   - "reports a conflict for replaceNamed on a missing id and creates no blob"
   - Cause: `describe.skipIf(process.env.BLOB_LIVE !== '1')`, needs a real Vercel Blob store (`BLOB_LIVE=1` and `BUILDS_STORE_ID`). This is the permitted skip named in REPO.md `## Tooling gaps` (owner 2026-12-01, Q161). Verdict stays PASS.

2. `lib/aoe4-build-order/builds.test.ts` (7 tests, `it.runIf` on a per-build predicate in `CHECKS`):
   - prebuilt build ENG 1TC: "researches its blacksmith techs after the King's Palace starts"; "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out"; "runs several gold deposits dry by 3600 s"
   - prebuilt build ENG Spear/Longbow into MAA/Crossbow: "keeps its second gold deposit stocked at 3600 s"; "leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out"
   - prebuilt build ENG Knight/Longbow (King's Palace): "keeps its second gold deposit stocked at 3600 s"
   - prebuilt build ENG 1TC Council Hall: "researches its blacksmith techs after the King's Palace starts"
   - Cause: the build's steps do not match that check's predicate (for example, no King's Palace build, no sheep move-off). This is data-driven applicability, not an environment, flag, or asset. Each check still has a predicate test ("applies to at least one prebuilt build") that runs. Not caused by setup. Not listed in REPO.md as a permitted skip. I am reporting it as stated and known, with the verdict PASS. The manager may want to confirm that a data-driven `runIf` is an accepted pattern under common.md Tests.

## Verdict notes

- No failures to classify. No Required fixes.
- Not run: `commands.build` and `commands.lint` (not required, since `commands.unit` is set). `commands.acceptance` (Playwright specs) was not run; it is outside this suite step.

## Verdict

verdict: PASS
sha: ed8bc62363eebfab05974b42330de8cec7ec9f11
environment: ok
