# Suite report: batch SGS-283-SGS-283

Member: SGS-283, branch `sgs-283-guide-check-command`, base `origin/main`.
Scratch checkout: `suite-SGS-283-SGS-283` at `7c5e40aac3d9129a87985c9148874159dbe1b14b`.

## Run

- Command: `run-command.py <scratch> "bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup && npm test"`
  (`commands.acceptanceSetup` then `commands.unit`; `commands.codegen` is empty and was not run).
- Log: `/tmp/claude-0/s/195650209559/scratchpad/suite-SGS-283-SGS-283/unit.log`
- Summary line: `Test Files  156 passed | 1 skipped (157)`, `Tests  5145 passed | 2 skipped (5147)`.
- Tree after the run: `git status --porcelain` empty (clean).

## Environment

- Declared: `package.json` engines `node: 24.x` (no `.nvmrc`, `.node-version`, or `.tool-versions`).
- Installed via `run-command.py` (shellSetup loaded): `v24.24.0`. Match.

## Skipped tests

Two skipped, both in `lib/aoe4-build-order/blob-build-store.live.test.ts` under `Blob store against a real store`:
- records the error put raises for ifMatch on a missing key
- reports a conflict for replaceNamed on a missing id and creates no blob

Cause: the tests need `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store). The factory cannot provide one.
This is the permitted skip in `REPO.md` `## Tooling gaps` (owner 2026-12-01, Q161), so the verdict stays PASS.

## Diagnostic note (not the verdict)

After the full run passed, I ran the suite again with `--reporter=verbose` to identify the skips. That second run
failed one test: `lib/aoe4-build-order/search/examples.test.ts` > `1TC Council Hall template` > `starts below the hand-best point and searches to at least its score`
(`examples.test.ts:173`), at 79697 ms against a 60000 ms per-test timeout (`SEARCH_TIMEOUT_MS`). Run alone, the same file passed 27/27 (60.56 s).
The first full run passed this test. Classification: **environmental** (a load-dependent timeout in a long search test, not an assertion failure). The owner may want the timeout or search budget revisited; this is not a blocker for the batch.

## FAIL

None in the verdict run.

## Verdict

verdict: PASS
sha: 7c5e40aac3d9129a87985c9148874159dbe1b14b
environment: ok
