# Suite report: batch-SGS-232-SGS-232 (SGS-232)

Branch: sgs-232-eng-1tc-sheep-run-out-idle-villagers, base main.
Scratch checkout: suite-SGS-232-SGS-232 at 4e7bfd2eaba8f972562515102d76f537f4b7b473 (top of stack; the scratch HEAD matches).

## Environment

- Runtime: Node v24.22.2, npm 11.19.1, checked through run.sh (commands.shellSetup loaded).
- Declared: `engines.node` = `24.x` in package.json. Installed version satisfies it. No mismatch.

## Command run

- `commands.acceptanceSetup` is set, so it ran first, then `commands.codegen` (empty, skipped), then `commands.unit`, in one run.sh call:
  `bash bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
- Full log: `$TMPDIR/suite-SGS-232-SGS-232/unit.log`. A verbose re-run for skip listing: `$TMPDIR/suite-SGS-232-SGS-232/unit-verbose.log`.
- Summary line: `Test Files  106 passed | 1 skipped (107)`, `Tests  3517 passed | 8 skipped (3525)`.
- Failures: none.

## Skipped tests (8)

Six are the owner-accepted skips (board Q169, 2026-12-08). They are `it.runIf` data-predicate skips in `lib/aoe4-build-order/builds.test.ts`, and they predate this diff and exist on main:

- prebuilt build ENG 1TC > researches its blacksmith techs after the King's Palace starts
- prebuilt build ENG 1TC > runs several gold deposits dry by 3600 s
- prebuilt build ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s
- prebuilt build ENG Spear/Longbow into MAA/Crossbow > leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out
- prebuilt build ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s
- prebuilt build ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts

Note for the owner: the sheep-run-out test for Spear/Longbow into MAA/Crossbow is the one skipped test that targets this ticket's behavior. It is skipped by the accepted data predicate, so this ticket's sheep run-out behavior for that build is not exercised by a running test.

Two are the documented skips in `lib/aoe4-build-order/blob-build-store.live.test.ts` (`describe.skipIf(process.env.BLOB_LIVE !== '1')`). REPO.md `## Tooling gaps` names them as accepted (owner 2026-12-01, Q161): the factory cannot provide a real Vercel Blob store.

- Blob store against a real store > records the error put raises for ifMatch on a missing key
- Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob

## Tree state

`git status --porcelain` after the run is empty. Codegen was empty, and the tree is clean.

## Verdict

verdict: PASS
sha: 4e7bfd2eaba8f972562515102d76f537f4b7b473
environment: ok
