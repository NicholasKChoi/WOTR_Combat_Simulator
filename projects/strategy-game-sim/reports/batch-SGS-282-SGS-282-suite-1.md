# Suite report: batch SGS-282-SGS-282

Ticket: SGS-282 (sgs-282-abbasid-guides), base origin/main, top of stack a93f50c809f1239c868a9093c37f55b6d52d3296.
Scratch checkout: `worktrees/suite-SGS-282-SGS-282` (removed after this report).
Log: `/tmp/claude-0/s/195650209559/scratchpad/suite-SGS-282-SGS-282/unit.log`

## Run

- Scratch created with `checkout.py scratch` at a93f50c809f1239c868a9093c37f55b6d52d3296 (HEAD confirmed equal).
- Setup and unit run as one chain through run-command.py:
  `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npm test`
  (exit 0). `commands.codegen` is empty, so no codegen step ran.
- Unit command `npm test` (`vitest run`) is the verdict source.
- Summary line: `Test Files 153 passed | 1 skipped (154)`, `Tests 5125 passed | 2 skipped (5127)`.
- `git status --porcelain` after the run: clean (no output). No codegen output, no dirty tree.
- Note on the first attempt: an earlier run chained the setup with `;` and silenced its output, so the unit step ran regardless of setup. I reran with the chain above; the rerun is the result reported here.

## Skipped tests

- `lib/aoe4-build-order/blob-build-store.live.test.ts`: 2 tests, `describe.skipIf(process.env.BLOB_LIVE !== '1')`. Cause: needs a real Vercel Blob store (`BLOB_LIVE=1`, `BUILDS_STORE_ID`). REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161). Permitted stated skip.

No other skip markers exist in the test files.

## Environment

- Node: installed v24.24.0 (checked through run-command.py, so `commands.shellSetup` loaded). Declared: `engines.node` `24.x` in package.json, and `.nvmrc` is consistent. Match: ok.
- No other runtime declarations found (`.node-version`, `.tool-versions` absent).

## Failures

None. The suite passed: `npm test` exited 0 at sha a93f50c809f1239c868a9093c37f55b6d52d3296. The only skip is the REPO.md-named BLOB_LIVE gate above.

## Verdict

verdict: PASS
sha: a93f50c809f1239c868a9093c37f55b6d52d3296
environment: ok
