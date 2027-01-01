# SGS-283 implementer report (rework 1)

- Ticket: SGS-283, `npm run guide-check` with its report, exit codes and summary file
- Branch: `sgs-283-guide-check-command`, base `origin/main` (8c3cc32)
- Tip: `a111d687bd22c70962714a58fae1632bd1100772` (one new commit on 50fecff, `test:` prefix, authored and committed as NicholasKChoi <choinickolas@gmail.com>; not pushed)
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-283-guide-check-command`

## Files

- `lib/aoe4-build-order/guides/cli-run.test.ts`: the process test compares the repo `summary.json` modification time, not its contents; `statSync` imported; unused `editGameData` import removed.
- `lib/aoe4-build-order/guides/compare.test.ts`: unused `buildOrder` import removed.

The Required-fixes item in the ticket's `## Rework 1` is done as written. I did not edit the ticket file, so its box is still unticked.

## Tests

- `npm test` at the tip: 156 files passed, 1 skipped; 5145 tests passed, 0 failed, 2 skipped (`blob-build-store.live.test.ts`, `BLOB_LIVE` unset; listed in REPO.md Tooling gaps).
- Invariants encoded are unchanged: same guides and data give the same report and summary text (A3); each guide runs on its own civ's data (A1). The changed assertion checks that the script does not write the repo's `data/`.
- No acceptance spec added or edited.

## Required fix: the break in two states

Break: `scripts/guide-check.ts:9` `writeFile` also writes `new URL(`../${path}`, import.meta.url)`. Run in the scratch, test `reports the stored guides ...`.

| state of the repo `summary.json` before | unbroken | with the break |
|---|---|---|
| absent | passes, still absent afterwards | fails at `cli-run.test.ts:161`: `expected 1798824329279.6677 to be undefined` |
| current (written by `npm run guide-check -- --write`) | passes, mtime unchanged | fails at `cli-run.test.ts:161`: `expected 1798824332203.668 to be 1798824330439.668` |

The `summary.json` was deleted after each state. `summaryUnder` is now called only for the temporary directory.

## Pre-existing tests edited

- `lib/aoe4-build-order/guides/compare.test.ts` (import line): removed the unused `buildOrder` import, as the launch instruction asked. No test, row or assertion changed.

## Doc claims

None added or changed.

## Pinned outputs

None.

## Mutation checks

at a111d687bd22c70962714a58fae1632bd1100772 a3b536663c638001

This table holds the items whose line or text changed (`cli-run.test.ts` from line 153 on); the rows for the unchanged lines are in `SGS-283-implementer-3.md`. The breaks ran in the `mutate-SGS-283` scratch, not in the task checkout, and each file was reset and checked with `git diff --exit-code` before the next. Provisioning there: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .` through `run-command.py`. `tree-record.py` on the task checkout before: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after removing the scratch: the same.

| item | break | failing assertion |
|---|---|---|
| lib/aoe4-build-order/guides/cli-run.test.ts:153 | `scripts/guide-check.ts:8` write `\r\n` instead of `\n` | `lib/aoe4-build-order/guides/cli-run.test.ts:158` |
| lib/aoe4-build-order/guides/cli-run.test.ts:158 | `scripts/guide-check.ts:8` `process.stdout.write` -> `process.stderr.write` | `lib/aoe4-build-order/guides/cli-run.test.ts:158` |
| lib/aoe4-build-order/guides/cli-run.test.ts:159 | `scripts/guide-check.ts:13` drop the returned code and set `process.exitCode = 0` | `lib/aoe4-build-order/guides/cli-run.test.ts:159` |
| lib/aoe4-build-order/guides/cli-run.test.ts:160 | `scripts/guide-check.ts:9` write `${text}\n` instead of `text` | `lib/aoe4-build-order/guides/cli-run.test.ts:160` |
| lib/aoe4-build-order/guides/cli-run.test.ts:161 | `scripts/guide-check.ts:9` `writeFile` also writes `new URL(`../${path}`, import.meta.url)` (both states above) | `lib/aoe4-build-order/guides/cli-run.test.ts:161` |
| lib/aoe4-build-order/guides/cli-run.test.ts:164 | `scripts/guide-check.ts:13` exit code becomes `=== 0 ? 0 : 1` | `lib/aoe4-build-order/guides/cli-run.test.ts:167` |
| lib/aoe4-build-order/guides/cli-run.test.ts:166 | `scripts/guide-check.ts:13` add `if (process.exitCode === 2) io.write('see the README');` | `lib/aoe4-build-order/guides/cli-run.test.ts:166` |
| lib/aoe4-build-order/guides/cli-run.test.ts:167 | `scripts/guide-check.ts:13` exit code becomes `=== 0 ? 0 : 1` | `lib/aoe4-build-order/guides/cli-run.test.ts:167` |
| lib/aoe4-build-order/guides/cli-run.test.ts:170 | `package.json` `"guide-check": "node scripts/guide-check.ts"` | `lib/aoe4-build-order/guides/cli-run.test.ts:172` |
| lib/aoe4-build-order/guides/cli-run.test.ts:172 | `package.json` `"guide-check": "node scripts/guide-check.ts"` | `lib/aoe4-build-order/guides/cli-run.test.ts:172` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:153 "reports the stored guides on stdout" | `scripts/guide-check.ts:8` `process.stdout.write` -> `process.stderr.write` | `lib/aoe4-build-order/guides/cli-run.test.ts:158` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:153 "exits with their code" | `scripts/guide-check.ts:13` drop the returned code and set `process.exitCode = 0` | `lib/aoe4-build-order/guides/cli-run.test.ts:159` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:153 "writes the summary under the working directory" | `scripts/guide-check.ts:9` write only to `new URL(`../${path}`, import.meta.url)` (the script's own repo instead of the working directory) | `lib/aoe4-build-order/guides/cli-run.test.ts:160` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:164 "exits 2 for an unknown argument" | `scripts/guide-check.ts:13` exit code becomes `=== 0 ? 0 : 1` | `lib/aoe4-build-order/guides/cli-run.test.ts:167` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:170 "is what npm run guide-check runs" | `package.json` `"guide-check": "node scripts/guide-check.ts"` | `lib/aoe4-build-order/guides/cli-run.test.ts:172` |

## Codegen, build, lint

- `commands.codegen` is empty.
- `npx next build`: passed.
- `npx tsc --noEmit` and `npm run lint:dup`: clean, 0 clones.

## Invariant check

- A1, A3: upheld; only test files changed.
- A2: not touched.

## Unverified assumptions

None added.

## Defects fixed in code this ticket adds or changes

- `lib/aoe4-build-order/guides/cli-run.test.ts`: the "repo `data/` untouched" assertion could not fail once the repo held a current `summary.json`; it now compares modification times.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: a111d687bd22c70962714a58fae1632bd1100772
