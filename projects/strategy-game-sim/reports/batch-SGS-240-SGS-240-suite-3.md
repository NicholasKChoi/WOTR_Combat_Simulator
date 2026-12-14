# Suite report: batch SGS-240-SGS-240 (SGS-240)

Ticket: tickets/SGS-240-snapshot-refresh-17-1.md
Branch: sgs-240-snapshot-refresh-17-1
Tip SHA run: 25017e02faaabbd76256b9c0b03e6a3c1242a02f (rebased onto origin/main 1ca0beb)
Base: main
Scratch: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/suite-SGS-240-SGS-240

## Command run

`commands.acceptanceSetup` then `commands.unit`, in one run.sh call:

`bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm test`

`commands.codegen` is empty, so no codegen step ran. The log is at `$TMPDIR/suite-SGS-240-SGS-240/unit.log`.

Summary line:

    Test Files  109 passed | 1 skipped (110)
    Tests  3520 passed | 2 skipped (3522)

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts`: `describe.skipIf(process.env.BLOB_LIVE !== '1')`, 2 tests. The cause is the accepted pre-existing skip in REPO.md `## Tooling gaps` (a real Vercel Blob store, owner 2026-12-01, Q161). This is a permitted, stated cause, so the verdict stays PASS.

No other skips. The previous BLOCKER on the conditionally skipped builds.test.ts tests is resolved: those tests are gone on the rebased tip.

## Environment

Runtime: Node v24.22.2 through run.sh (`commands.shellSetup`). Declared in package.json `engines.node` as `24.x`. Match, so `environment: ok`.

## Tree check

`git status --porcelain` on the scratch after the run: empty. The tree is clean.

## Failures

None.

## Verdict

verdict: PASS
sha: 25017e02faaabbd76256b9c0b03e6a3c1242a02f
environment: ok
