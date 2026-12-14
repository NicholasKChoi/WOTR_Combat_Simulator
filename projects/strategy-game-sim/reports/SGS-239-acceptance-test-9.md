# SGS-239 acceptance-test 9

Harness: the ticket touches a Node script and data schema with no UI, so the boundary is the refresh function and the command. The Playwright suite has no surface here. Tests run under Vitest (`npx vitest run`), which the implementer's refresh and data tests already use. I did not run `commands.acceptance`.

Criteria 1-8 (unknownCostKeys order and allowed keys, refuse and keep file, clean write, bad arguments, strict schema rows, shipped snapshot clean, docs) are already pinned by the implementer's `refresh-snapshot.test.ts` and `data.test.ts`. I did not duplicate them. The one uncovered surface was the main guard (the real command: stderr printing, exit code, no run on import).

## Tests written

File `lib/aoe4-build-order/refresh-snapshot-cli.test.ts`, run through a real `node` child process:
- Bad arguments: usage line on stderr only, empty stdout, exit status 1.
- Importing the script runs nothing: exit 0, empty stdout and stderr (pins the `import.meta.url` main guard).

## Results

- Run: `refresh-snapshot-cli`, `refresh-snapshot`, `data` and `check-freshness` test files: 4 files, 77 tests, all pass.
- `npx tsc --noEmit && npm run lint:dup`: clean (0 clones).
- Commit: 909c50554636029009cb8e28f0ec2c3b643d8b2a (test file only).

## Skipped tests

None.

## Mutation checks

Run in scratch `mutate-sgs-239` (a scratch of the task branch with the new test file committed there). Provisioned with `link-node-modules.sh .`. Each break was reset with `git checkout -- data` and `git diff --exit-code`.
1. `data/aoe4-build-order/refresh-snapshot.mjs:54`, `process.exitCode = code` changed to `= 0`. The bad-arguments test failed on `expected +0 to be 1`.
2. `refresh-snapshot.mjs:53`, `console.error` changed to `console.log` for stderr lines. The bad-arguments test failed on `expected 'usage: ...' to be ''` (stdout).
3. `refresh-snapshot.mjs:50`, main guard replaced with `if (true)`. The import test failed on `expected 1 to be +0`.

A further assertion that the shipped `english.json` stays byte-identical had no break that could fail it (bad arguments return before any write), so I deleted it in a second commit; the other two assertions are unchanged.

Scratch removed with `checkout.sh remove`. `tree-record.sh` on the task checkout before and after the scratch: both `?? lib/aoe4-build-order/refresh-snapshot-cli.test.ts`, hash `85fdd52e71ce27d6ec7fd78577b6248d1e3638ae`; they match.

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict
verdict: PASS
tip: 909c50554636029009cb8e28f0ec2c3b643d8b2a
