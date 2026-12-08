# Suite report: batch SGS-228-SGS-228

Branch: sgs-228-set-upgrade-dot-specs (top of stack), base main.
Scratch checkout: suite-SGS-228-SGS-228 at 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b (created by checkout.sh scratch, removed after this report).

## Command run

`bash run.sh <scratch> "bash .../link-node-modules.sh . && npm run acceptance:setup && npm test"`
(commands.acceptanceSetup, then commands.unit; commands.codegen is empty, so it was not run.)
Full log: `/tmp/claude-1000/scratchpad/suite-SGS-228-SGS-228/unit.log`

Summary line: `Test Files  107 passed | 1 skipped (108)`, `Tests  3498 passed | 9 skipped (3507)`.
No failing tests.

## Working tree

`git status --porcelain` after the run: clean (empty output). No codegen step, so nothing generated.

## Skipped tests (9)

Every skip is listed with its cause. None is an environment skip except the live Blob tests.

- `lib/aoe4-build-order/blob-build-store.live.test.ts` (file-level `describe.skipIf(process.env.BLOB_LIVE !== '1')`):
  - "Blob store against a real store > records the error put raises for ifMatch on a missing key"
  - "Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob"
  - Cause: `BLOB_LIVE` and `BUILDS_STORE_ID` not set. REPO.md `## Tooling gaps` names this as an accepted pre-existing skip (owner 2026-12-01).
- `lib/aoe4-build-order/builds.test.ts`, `it.runIf(CHECKS[...](build))` cases, skipped because the prebuilt build does not match the check predicate (data-driven, not environment). The `build check predicates` block asserts each predicate applies to at least one build, so the predicate set is not silently empty.
  - "prebuilt build ENG 1TC > researches its blacksmith techs after the King's Palace starts" (predicate: blacksmith techs after the palace)
  - "prebuilt build ENG 1TC > leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out" (predicate: sheep gatherers move off at run-out)
  - "prebuilt build ENG 1TC > runs several gold deposits dry by 3600 s" (predicate: several gold deposits run dry)
  - "prebuilt build ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s" (predicate: second gold deposit stays stocked)
  - "prebuilt build ENG Spear/Longbow into MAA/Crossbow > leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out" (predicate: sheep gatherers move off at run-out)
  - "prebuilt build ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s" (predicate: second gold deposit stays stocked)
  - "prebuilt build ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts" (predicate: blacksmith techs after the palace)

The `builds.test.ts` skips are the file's own predicate gating, not a missing setup export or env var. Flagged for the manager: the common.md Tests rule does not name data-predicate `runIf` skips as a permitted cause explicitly. I judged them stated in code and not environmental, so the verdict is PASS.

## Environment

- Declared: `engines.node` = `24.x` in package.json (REPO.md `commands.shellSetup` = `source ~/.nvm/nvm.sh && nvm use 24`).
- Installed through run.sh: `v24.22.2`. Matches.
- environment: ok

## Verdict notes

- Failures: none.
- Required fixes: none (no stale-test or impl-defect failures).
- Spec gaps: none.

## Verdict

verdict: PASS
sha: 6ff46af8a8a7c200b435b24aa0e3d6d3d256f33b
environment: ok
