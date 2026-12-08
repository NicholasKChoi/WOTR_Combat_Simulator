# Suite report: batch-SGS-232-SGS-232 (SGS-232)

Task SGS-232, ENG 1TC build idles 8 villagers at sheep run-out. Branch `sgs-232-eng-1tc-sheep-run-out-idle-villagers`, base `main`, top-of-stack SHA `4e7bfd2eaba8f972562515102d76f537f4b7b473`.

## Run

- Scratch checkout: `suite-SGS-232-SGS-232` at `4e7bfd2eaba8f972562515102d76f537f4b7b473` (checkout.sh scratch, created cleanly).
- Command (setup first, since `commands.acceptanceSetup` is set; `commands.codegen` is empty):
  `bash link-node-modules.sh . && npm run acceptance:setup && npm test`, run through `run.sh`.
- Log: `/tmp/claude-1000/suite-SGS-232-SGS-232/unit.log`.
- Summary line: `Test Files  106 passed | 1 skipped (107)`, `Tests  3517 passed | 8 skipped (3525)`.
- Zero failed tests, zero failed files.
- `git status --porcelain` after the run: clean (no output). Codegen dirtied nothing.

## Skipped tests (8), with causes

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` > "Blob store against a real store" > "records the error put raises for ifMatch on a missing key"
2. Same file > "reports a conflict for replaceNamed on a missing id and creates no blob"
   - Cause: `describe.skipIf(process.env.BLOB_LIVE !== '1')`; needs a real Vercel Blob store. REPO.md `## Tooling gaps` names this and states the condition (owner 2026-12-01, Q161). Permitted, stated cause.
3. `lib/aoe4-build-order/builds.test.ts` > "prebuilt build ENG 1TC" > "researches its blacksmith techs after the King's Palace starts"
4. Same > "prebuilt build ENG 1TC" > "runs several gold deposits dry by 3600 s"
5. `builds.test.ts` > "prebuilt build ENG Spear/Longbow into MAA/Crossbow" > "keeps its second gold deposit stocked at 3600 s"
6. Same > "prebuilt build ENG Spear/Longbow into MAA/Crossbow" > "leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out"
7. `builds.test.ts` > "prebuilt build ENG Knight/Longbow (King's Palace)" > "keeps its second gold deposit stocked at 3600 s"
8. `builds.test.ts` > "prebuilt build ENG 1TC Council Hall" > "researches its blacksmith techs after the King's Palace starts"
   - Cause for 3-8: `it.runIf(CHECKS[...](build))` in `builds.test.ts`. The predicate reads build data (the build has or lacks a step such as a `move` reaction from `sheep`, a `whenever gold` reaction, a `kings-palace` build, or two gold-to-gold moves). It is not an environment variable, flag, or asset that setup provides, and it is not a Tooling-gaps entry. The skip predates this ticket's diff (the `CHECKS` selection mechanism is in the base's test design; the ticket's own text describes the sheep check skipping ENG 1TC under it).
   - These six are not the permitted causes listed in common.md Tests. They are stated in code, so they are not an unknown cause, but they are not a permitted one either. Per common.md, a skipped test is not a pass, and the verdict below reflects that. Whether they should become asserted-applicability checks (or be accepted) is a call for the manager, not for this suite.

## Ticket-relevant checks

- The new test the ticket asks for (no `runIf`, every prebuilt build, no `node-depleted` warning with idle villagers through 1800 s) is not in the skip list. It ran on all builds, including ENG 1TC, and passed.
- The sheep check's `runIf` no longer skips ENG 1TC's sheep assertion. ENG 1TC is not in the skip list for "sheep gatherers move off at run-out" and passed.
- Skips 5 and 6 are the Spear/Longbow build, which the ticket's text does not claim as the target.

## Build and lint

- `commands.unit` is set, so `build` and `lint` were not run in this suite.

## Environment

- Node runtime through run.sh: `v24.22.2`. Declared in `package.json` `engines.node` as `24.x`. Match.
- No `.nvmrc`, `.node-version`, `.python-version`, `.tool-versions`, or `go.mod` in the scratch checkout that needed checking.

## Verdict note

The suite ran to completion with no failing test. The verdict is BLOCKER, not PASS, for one reason only: six skipped tests (rows 3-8) are skipped by a build-data predicate (`it.runIf`). Their cause is stated in code but is not among the permitted causes in common.md Tests, and I cannot classify them as permitted. The two live Blob skips are permitted (REPO.md Tooling gaps) and do not change the verdict on their own. No `fail:` line is written, since no test failed.

## Verdict
verdict: BLOCKER
sha: 4e7bfd2eaba8f972562515102d76f537f4b7b473
environment: ok
