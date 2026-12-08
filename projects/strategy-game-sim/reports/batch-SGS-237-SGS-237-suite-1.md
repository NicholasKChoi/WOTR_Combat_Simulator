# Suite report: batch SGS-237-SGS-237 (task SGS-237)

Branch: `sgs-237-set-member-dropdown` (top of stack), base `main`.
Tip run: `be1a8c648ac2bfad49dbee9af3683f54da256444`.
Scratch: `suite-SGS-237-SGS-237` (created at the tip SHA, removed after this report).

## Commands run

- `commands.acceptanceSetup` then `commands.unit`, in one `run.sh` call:
  `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (`commands.codegen` is empty, so no codegen step ran.)
- Log: `$TMPDIR/scratchpad/suite-SGS-237-SGS-237/unit.log` (`/tmp/claude-1000/scratchpad/suite-SGS-237-SGS-237/unit.log`).
- Verbose rerun for the skip list: same setup-free `npx vitest run --reporter=verbose` through `run.sh`, log at `/tmp/claude-1000/scratchpad/suite-SGS-237-SGS-237/unit-verbose.log`.

Summary line (from `unit.log`):

    Test Files  106 passed | 1 skipped (107)
    Tests  3520 passed | 8 skipped (3528)

Exit status of the verbose rerun: 0. No test failed in either run.

## Tree state

`git status --porcelain` in the scratch after the run: empty. HEAD is still `be1a8c648ac2bfad49dbee9af3683f54da256444`. No codegen output, no dirty tree.

## Environment

Runtime check through `run.sh`: `node --version` = `v24.22.2`. The repo declares `engines.node` = `24.x` in `package.json`, and `commands.shellSetup` (`nvm use 24`) loads it. No `.nvmrc`, `.node-version`, or `.tool-versions` in the repo. Match, no mismatch.

## Skipped tests (8, all listed)

Not a fail. Each cause is stated below.

1. `lib/aoe4-build-order/blob-build-store.live.test.ts` > Blob store against a real store > records the error put raises for ifMatch on a missing key
2. `lib/aoe4-build-order/blob-build-store.live.test.ts` > Blob store against a real store > reports a conflict for replaceNamed on a missing id and creates no blob

   Cause: the whole describe is `describe.skipIf(process.env.BLOB_LIVE !== '1')`, needs a real Vercel Blob store. Listed in REPO.md `## Tooling gaps` as accepted (owner 2026-12-01, Q161). Permitted.

3. `lib/aoe4-build-order/builds.test.ts` > prebuilt build ENG 1TC > researches its blacksmith techs after the King's Palace starts
4. `lib/aoe4-build-order/builds.test.ts` > prebuilt build ENG 1TC > runs several gold deposits dry by 3600 s
5. `lib/aoe4-build-order/builds.test.ts` > prebuilt build ENG Spear/Longbow into MAA/Crossbow > keeps its second gold deposit stocked at 3600 s
6. `lib/aoe4-build-order/builds.test.ts` > prebuilt build ENG Spear/Longbow into MAA/Crossbow > leaves no villager stuck through 1800 s and moves the sheep gatherers off at the sheep run-out
7. `lib/aoe4-build-order/builds.test.ts` > prebuilt build ENG Knight/Longbow (King's Palace) > keeps its second gold deposit stocked at 3600 s
8. `lib/aoe4-build-order/builds.test.ts` > prebuilt build ENG 1TC Council Hall > researches its blacksmith techs after the King's Palace starts

   Cause: `it.runIf(CHECKS[<name>](build))` in `builds.test.ts` (lines 73, 122, 130, 135, 147, 164). Each check is a data predicate on the prebuilt build's steps or reactions (for example `kings-palace` built, a sheep move-off reaction, more than one gold-to-gold move). The build in question lacks that feature, so the case does not apply. No environment variable, flag, or asset is involved. The file's own guard (`it.each(Object.entries(CHECKS))` at line 52) asserts every check applies to at least one prebuilt build. This is a data-applicability skip, not an environment skip. Verdict stays PASS on that reading. If the manager reads the rule as narrower than that, items 3-8 need a ruling; they are the only ones at issue.

## Failures

None.

## Classification

No failures, so no task class.

## Verdict

verdict: PASS
sha: be1a8c648ac2bfad49dbee9af3683f54da256444
environment: ok
