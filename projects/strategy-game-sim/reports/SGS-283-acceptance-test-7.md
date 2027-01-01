# SGS-283 acceptance test (first run, full)

- Branch `sgs-283-guide-check-command`, reviewed tip `a111d687bd22c70962714a58fae1632bd1100772`, base `origin/main`.
- Commit `7c5e40aac3d9129a87985c9148874159dbe1b14b`, authored and committed as NicholasKChoi. Not pushed.
- File added: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-283-guide-check-command/acceptance/aoe4-guide-check-cli.spec.ts`. No other file changed.
- No failures. The harness ran (Playwright, `npm run acceptance`), with `commands.acceptanceSetup` run first.

## Tests written (17, all pass)

The stored guides, through the script as a process:

1. Report lists every checkpoint of every guide file; guide values, signed differences, guide lines, kind lines and exit status follow from those lines. Nothing written. PASS
2. `--write` replaces the summary under the working directory with numbers that match the report, writes no other file, leaves the repo `data/` alone, and repeats byte for byte. PASS
3-8. Exit 2, the named message plus usage, nothing written: `--bogus`, `--write --bogus`, `--write --guide`, `--guide --write`, `--guide no-such-guide`, `--guide english-1tc --write`. PASS (6 tests)
9. `npm run guide-check` runs the command and passes arguments and exit status through. PASS

A temporary copy of `lib`, `data` and `scripts` whose guide list is replaced (`guides.ts` documents that extension point), run as a process. Targets come from a probe run, so SGS-284's number changes move the guides with them:

10. Exit 0 with all enforced checkpoints within default and a far-off banked one; holdout label; banked left out of counts. PASS
11. Exit 0 for an early Feudal checkpoint within its exception; summary largest miss 40. PASS
12-14. Exit 1 with the summary still written, each for one cause: a checkpoint outside, an age never reached (`castle` largest miss `null`), a problem with all checkpoints within limits. PASS (3 tests)
15. `--guide` runs, reports and judges one guide of two; a plain run keeps the given order and fails if any fails. PASS
16. Each guide is compared on its own civ's data (an Abbasid guide beside an English one). PASS
17. A summary that cannot be written turns a passing run into exit 1, with the report and then the error. PASS

## Other runs

- `acceptance/aoe4-build-search-cli.spec.ts` (sibling command) with the new file: 33 passed (17 + 16).
- `npx vitest run lib/aoe4-build-order/guides`: 6 files, 150 passed.
- `commands.lint` (`tsc --noEmit`, `lint:dup`): clean.
- The diff adds or edits no acceptance spec of its own.
- `npm run guide-check` on the stored guide exits 1 (Feudal 4:00 against 4:23), as expected.

## Skipped tests

None in any run.

## Mutation checks

All breaks ran in the `mutate-SGS-283` scratch, never in the task checkout. Each file was reset with `git checkout` and confirmed with `git diff --exit-code` before the next break. The spec was copied in and committed in the scratch only.

- Provisioning in the scratch: `link-node-modules.sh .` and `npm run acceptance:setup`.
- `tree-record.py` on the task checkout, before and after: `?? acceptance/aoe4-guide-check-cli.spec.ts`, `hash 874185a2ea37b4138eb68d61dce17c5a22a068ad`. The two match. The scratch was removed.

Files: `cli`, `report`, `summary`, `compare` are `lib/aoe4-build-order/guides/{cli-run,report,summary,compare}.ts`; `script` is `scripts/guide-check.ts`. "Spec" is the spec line of the assertion that failed; every break failed on the line listed.

| Break at | Substitution | Test (or row) | Spec |
|---|---|---|---|
| report:20 | heading uses title instead of slug | 1 | 63 |
| report:26 | `difference` worded `diff` | 1 | 69 |
| report:59 | checkpoints ordered by id, not `at` | 1 | 106 |
| report:25 | time rows also get `at m:ss` | 1 | 110 |
| report:27 | raw seconds, not m:ss | 1 | 111 |
| report:17 | difference as guide minus simulated | 1 | 112 |
| report:32 | mean of absolute values | 1 | 117 |
| report:51 | kind mean over all kinds of the unit | 1 | 124 |
| cli:78 | always exit ok | 1 | 125 |
| cli:70 | writes without `--write` | 1 | 126 |
| script:9 | also writes a second file | 2 | 146 |
| script:9 | appends instead of replacing | 2 | 147 (unparseable file) |
| cli:66 | patch from the guide's label, not the data | 2 | 147 |
| script:9 | also writes the repo's summary | 2 | 157 |
| cli:72 | random trailing whitespace | 2 | 161 |
| cli:16 | usage exit 1 | `--bogus` | 176 |
| cli:35 | unknown argument ignored with `--write` | `--write --bogus` | 176 |
| cli:32 | missing value accepted | `--write --guide` | 177 |
| cli:32 | flag taken as the guide value | `--guide --write` | 177 |
| cli:61 | unknown slug accepted | `--guide no-such-guide` | 176 |
| cli:39 | `--write` with `--guide` accepted | `--guide english-1tc --write` | 176 |
| cli:55 | usage error writes the summary | `--bogus` | 178 |
| package.json:13 | script swallows the exit status (`\|\| true`) | 9 | 186 |
| package.json:13 | script drops the arguments | 9 | 188 |
| compare:93 | age reached in half the time | 10 (probe precondition) | 241 |
| compare:119 | banked judged as outside | 10 | 248 |
| compare:107 | banked value is the guide amount | 10 | 250 |
| report:42 | banked counted in the guide line | 10 | 251 |
| report:50 | banked kind line tallied | 10 | 252 |
| cli:44 | reported status fails the guide | 10 | 253 |
| summary:30 | banked counted as enforced | 10 | 254 |
| report:17 | negative sign dropped | 11 | 263 |
| cli:44 | within-exception fails the guide | 11 | 264 |
| summary:24 | largest miss without absolute value | 11 | 265 |
| report:27 | `outside` worded otherwise | 12 outside | 272 |
| cli:44 | outside passes | 12 outside | 297 |
| report:26 | not-reached wording changed | 13 age | 278 |
| report:38 | not-reached left out of outside | 13 age | 279 |
| compare:192 | unreached age also listed as a problem | 13 age | 280 |
| cli:44 | not-reached passes | 13 age | 297 |
| summary:24 | unreached miss 0, not `null` | 13 age | 298 |
| cli:70 | summary written only when passing | 13 age | 298 |
| report:60 | problem line not labelled | 14 problem | 287 |
| compare:119 | banked also reads outside | 14 problem | 288 |
| cli:44 | problems ignored by the exit code | 14 problem | 297 |
| cli:60 | guides sorted by slug | 15 | 305 |
| cli:78 | only the first guide judged | 15 | 306 |
| cli:72 | only the first guide summarized | 15 | 307 |
| cli:78 | `--guide` exit judges all guides | 15 | 311 |
| cli:69 | `--guide` prints no guide | 15 | 312 |
| cli:69 | `--guide` reports all guides | 15 | 313 |
| cli:70 | `--guide` run writes the summary | 15 | 314 |
| cli:65 | every guide on English data | 16 | 325 |
| compare:94 | building checkpoint never measured | 16 | 327 |
| cli:70 | writes without `--write` | 17 | 333 |
| cli:75 | failed write falls through to the guides' code | 17 | 335 |
| cli:69 | write before report, report lost on failure | 17 | 336 |
| cli:74 | error detail not printed | 17 | 337 |

## Not expressible in this harness

- Order by `at` independent of file order: the guide schema rejects an unsorted file, so no guide file can show it. The implementer's `report.test.ts` covers it.
- A writer that throws for a reason other than the file system: covered at the file-system level only (missing directory).
- Docs (README, library README, `ARCHITECTURE.md`) and the invariants criterion are review's.

## Note

`--write --guide no-such-guide` exits 2 saying `--write cannot be used with --guide`, not `unknown guide`. The ticket lists both as exit 2 cases and sets no precedence, so this is not a finding.

## Verdict
verdict: PASS
tip: 7c5e40aac3d9129a87985c9148874159dbe1b14b
