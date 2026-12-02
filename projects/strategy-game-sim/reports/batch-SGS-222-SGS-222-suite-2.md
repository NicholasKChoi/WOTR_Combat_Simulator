# Suite report: batch SGS-222-SGS-222 (branch sgs-222-use-set-runs), run 2

- Ticket: SGS-222, Add useSetRuns, the runs of the non-active set members
- Branch: sgs-222-use-set-runs, single task, base main
- Ran at: a696d2150395197f4079847d70ebd28dd2e6a1ac
- Scratch checkout: suite-SGS-222-SGS-222 (removed after this report)
- Prior run: batch-SGS-222-SGS-222-suite-1.md (BLOCKER over pre-existing skips). The owner accepted those skips (Q161, 2026-12-01); this run judges only failures and new skips from this branch.

## Environment

- Declared runtime: `engines.node` = `24.x` in package.json (no `.nvmrc`, `.node-version`, or `.tool-versions`).
- Installed through run.sh (`commands.shellSetup`): node v24.22.2, npm 11.19.1. Matches the declared version.
- No runtime mismatch.

## Commands run

- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup` ran first, then `commands.unit`, in one run.sh call:
  `bash link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`npm test` = `vitest run`). Exit 0. Output teed to `/tmp/claude-1000/suite-SGS-222-SGS-222/unit.log`.
- Summary line: `Test Files  97 passed | 1 skipped (98)`, `Tests  3190 passed | 15 skipped (3205)`.
- No failures.
- `git status --porcelain` in the scratch after the run: clean, no output.
- `commands.build` and `commands.lint` were not run; `commands.unit` is set, so the verdict comes from it.
- A second, verbose-reporter run of `npx vitest run --reporter=verbose` was used only to name the skipped tests. It shows the same 15 skips as the main run.

## Skipped tests (15, same set as run 1)

The branch changes only `components/apps/aoe4-build-order/auto-run.ts`, `use-set-runs.ts`, and `use-set-runs.test.ts`. None of the skipped files is among them, so every skip is pre-existing and not introduced by this branch.

1. **`lib/aoe4-build-order/blob-build-store.live.test.ts`** (2 tests, owner-accepted pre-existing skip, REPO.md Tooling gaps, Q161):
   - records the error put raises for ifMatch on a missing key
   - reports a conflict for replaceNamed on a missing id and creates no blob

   Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` not set (a real Vercel Blob store is not provisioned in the factory).

2. **`lib/aoe4-build-order/builds.test.ts`** (13 tests, owner-accepted pre-existing skip, being fixed by a separate chore). Cause for all: `it.runIf(build.name.includes(...))` predicates in builds.test.ts.
   - ENG 1TC (3): researches its blacksmith techs after the King's Palace starts; leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out; runs several gold deposits dry by 3600 s.
   - ENG Spear/Longbow into MAA/Crossbow (5): prints its gold reaction as a whenever line; runs its first gold deposit dry by 3600 s and moves off it at that instant; researches its blacksmith techs after the King's Palace starts; leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out; runs several gold deposits dry by 3600 s.
   - ENG Knight/Longbow (King's Palace) (2): prints its gold reaction as a whenever line; runs its first gold deposit dry by 3600 s and moves off it at that instant.
   - ENG 1TC Council Hall (3): researches its blacksmith techs after the King's Palace starts; leaves no villager idle through 1800 s and moves the sheep gatherers off at the sheep run-out; runs several gold deposits dry by 3600 s.

## Failures

None.

## Out-of-scope findings

- None introduced by this branch. The builds.test.ts runIf predicates and the live Blob skips are the accepted pre-existing skips noted above.

## Verdict

verdict: PASS
sha: a696d2150395197f4079847d70ebd28dd2e6a1ac
environment: ok
