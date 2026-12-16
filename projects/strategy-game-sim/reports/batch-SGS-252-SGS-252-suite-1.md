# Suite report: batch-SGS-252-SGS-252

Tip: sgs-252-share-search-test-helper at 56293d0c11829dc7689033798908316469ca0695 (base main).
Scratch checkout: suite-SGS-252-SGS-252 (created at the tip, clean before the run).

## Environment

- Runtime (through run.sh, after commands.shellSetup): Node v24.22.2. Declared engines.node is `24.x`. Match.
- Install: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .` (run as part of commands.acceptanceSetup).

## Commands run

- `commands.codegen`: empty, not run.
- `commands.acceptanceSetup` then `commands.unit`, one run.sh call:
  `link-node-modules.sh . && npm run acceptance:setup && npm test`
  Log: `$TMPDIR/suite-SGS-252-SGS-252/unit.log`
- Summary line: `Test Files  123 passed | 1 skipped (124)`, `Tests  4038 passed | 2 skipped (4040)`. Zero failures.

## Skipped tests

2 tests in 1 file, both skipped by design:

- `lib/aoe4-build-order/blob-build-store.live.test.ts` (describe.skipIf `BLOB_LIVE !== '1'`): 2 tests.
  Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not provided by the factory.
  This is the permitted, stated skip in REPO.md `## Tooling gaps` (owner 2026-12-01, Q161).

## Tree state

`git status --porcelain` in the scratch after the run: empty (clean). No codegen, no dirty tree.

## Failures

None.

## Verdict

verdict: PASS
sha: 56293d0c11829dc7689033798908316469ca0695
environment: ok
