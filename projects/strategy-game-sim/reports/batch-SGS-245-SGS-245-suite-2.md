# Suite report: batch SGS-245 (SGS-245)

Task list: SGS-245 -> sgs-245-council-hall-unit-discount -> main
Ticket: tickets/SGS-245-council-hall-unit-discount.md
Scratch: suite-SGS-245-SGS-245 at 6248f0a68cf4cfe60110c55995bbd887877623e2 (top branch sgs-245-council-hall-unit-discount)

## Command run

`commands.acceptanceSetup` is set, so setup ran first in the same `run.sh` call, followed by `commands.unit`. `commands.codegen` is empty, so it was skipped.

```
bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup && npm test
```

Full output: `$TMPDIR/suite-SGS-245-SGS-245/unit.log`

Summary line: `Test Files  114 passed | 1 skipped (115)`, `Tests  3613 passed | 2 skipped (3615)`.

## Results

- Unit suite (`npm test`, Vitest): PASS on the full command. No failing tests.
- Working tree after the run: `git status --porcelain` is empty. No codegen, no dirty tree.

## Skipped tests

Two tests skipped, both in one file:

- `lib/aoe4-build-order/blob-build-store.live.test.ts` (`describe.skipIf(process.env.BLOB_LIVE !== '1')`, "Blob store against a real store"): 2 tests skipped because `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not set. REPO.md `## Tooling gaps` names this as unavailable in the factory environment and accepts it as a pre-existing skip (owner 2026-12-01, Q161). This is a permitted, stated cause, so the verdict stays PASS.

## Environment

- Runtime: Node v24.22.2 (via `commands.shellSetup`, `source ~/.nvm/nvm.sh && nvm use 24`).
- Declared: `engines.node` is `24.x` in `package.json`. No `.nvmrc`, `.node-version`, or `.tool-versions` in the checkout.
- Match: yes. Environment ok.

## Verdict

verdict: PASS
sha: 6248f0a68cf4cfe60110c55995bbd887877623e2
environment: ok
