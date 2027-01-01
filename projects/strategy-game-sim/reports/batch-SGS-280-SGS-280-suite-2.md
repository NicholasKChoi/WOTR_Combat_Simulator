# Suite report: batch SGS-280-SGS-280

Branch: sgs-280-guide-format-and-comparison (top of stack)
Tip SHA: 1894782a42d336676189b62d3ac2e40882b1f8ed
Base: origin/main
Scratch: /home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/suite-SGS-280-SGS-280 (removed after this report)

## Run

1. Scratch checkout created with `checkout.py scratch` at 1894782a42d336676189b62d3ac2e40882b1f8ed, top branch sgs-280-guide-format-and-comparison. Exit 0. HEAD confirmed at the tip.
2. Environment check through `run-command.py` (shellSetup loaded): `node --version` gives v24.24.0. Declared `engines.node` is `24.x`. Match.
3. `commands.codegen` is empty. `commands.acceptanceSetup` is set, so setup ran first in the same call as unit:
   `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
   Setup (link-node-modules and `playwright install chromium`) exited 0.
4. `commands.unit` (`npm test`, vitest run) run in full. Output teed to `/tmp/claude-0/s/195650209559/scratchpad/suite-SGS-280-SGS-280/unit.log`.
5. `git status --porcelain` after the run: empty. The tree is clean; no codegen output and no dirty files.

Summary line from the full run:
`Test Files  153 passed | 1 skipped (154)`
`Tests  5114 passed | 2 skipped (5116)`
Duration 86.08s.

## PASS

Command: `npm test` (commands.unit), run after the acceptanceSetup setup in one run-command.py call.
Summary: 5114 passed, 0 failed, 2 skipped.
SHA: 1894782a42d336676189b62d3ac2e40882b1f8ed

Skipped tests (all listed; a permitted, stated skip):
- `lib/aoe4-build-order/blob-build-store.live.test.ts`, `describe.skipIf(process.env.BLOB_LIVE !== '1')('Blob store against a real store')`, 2 tests. Cause: `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not provided by the factory. REPO.md `## Tooling gaps` names this as unavailable in the factory environment, with the condition stated, so the skip is permitted and the verdict stays PASS.

No other skips were found by a search of lib, components, pages, utils, acceptance, and scripts for `skip`/`skipIf` test helpers.

## Failures

None.

## Environment

Node runtime: installed v24.24.0, declared `24.x` (package.json `engines.node`). Match: `environment: ok`.
Install command used for the lockfile-linked dependencies: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .` (via the acceptanceSetup call).

## Memory use

None. No memory notes were used for this run.

## Verdict

verdict: PASS
sha: 1894782a42d336676189b62d3ac2e40882b1f8ed
environment: ok
