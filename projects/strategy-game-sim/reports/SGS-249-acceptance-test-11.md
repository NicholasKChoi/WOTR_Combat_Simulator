# SGS-249 acceptance-test report 11

Branch `sgs-249-build-search-cli`, tip before my work `59894c8`, tip after `29976ab9a9d137d6348aa017d7ad7fbdd29c2e6b`.

## Tests written

One file, `acceptance/aoe4-build-search-cli.spec.ts` (Playwright, 16 tests). It starts `scripts/build-search.ts` as a child process with `node --import tsx` on template files it writes, and for `--save` points `--site` at the acceptance dev server. The implementer's vitest tests stub `fetch`; these cover the real script and the real named-builds route, which the ticket's "unverified assumptions" name.

- A template with two unused holes on lines 1 and 2 exits 1 with exactly `line 1: ...` and `line 2: ...` (Template issues criterion).
- Usage errors through the script exit 2 and print the usage (5 rows): no positional, unknown flag, non-integer `--seed`, `--budget 0`, `--budget 20001`.
- A directory as the template exits 2 with the path in the output.
- A template where every candidate is rejected exits 3, prints no `best build:`, and tallies `invalid` (3) before `stall` (1), most common first. The less common kind is evaluated first, so a missing sort fails.
- Without `--quiet` each candidate has a log line (index, `F=n B=n`, a `rejected stall` line present) before the summary. With `--quiet` there are no log lines, and the summary still has `best build:` and `stopped by:`.
- Determinism: the same seed and budget give identical stdout. A different seed changes it. `--budget 20` gives `evaluated: 20` and `--budget 10` gives `evaluated: 10`.
- `--seed 1 --budget 20` on a template that sets `#search seed 7` and `#search budget 15` equals the output of the same template without those directives, and the template alone gives `evaluated: 15`.
- `--save` against the running site, with a `--site` trailing slash: exit 0, summary before `saved:`, and the link's id read back by GET is a valid `NamedBuild` with the template name, `durationSeconds` 180 and non-empty steps. The printed edit secret authorizes a PUT (200).
- An explicit `--save <name>` wins over the template's `#search name` (checked by GET).
- A template with no name saves under the template file's name (checked by GET).
- An unreachable `--site` exits 4 after the summary, printing `save failed:`.
- A no-best template with `--save` exits 3 and prints no `save failed`, so no save was attempted.

## Results

- The new spec ran in the factory harness (`acceptance:setup`, then `playwright test`, one `run.sh` command): 16 passed, 0 failed, 0 skipped.
- The existing `lib/aoe4-build-order/search` vitest files: 6 files, 326 tests passed.
- `npx tsc --noEmit` and `npm run lint:dup` pass (0 clones).
- Commits on the task branch: `e31dbea`, `d1484e3`, `ae8fcb4`, `d2d6f24`, `9aa7ce8`, `29976ab`. Only the spec file was added.

## Skipped tests

None.

## Mutation checks

All checks ran in the `mutate-sgs-249` scratch, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`. The scratch was removed afterwards. `tree-record.sh` on the task checkout, taken after the first commit and again after the checks, gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. The record was taken after my first commit, so it covers the tree for the later spec edits only through their commits. Each break was reset with `git checkout -- lib` and `git diff --exit-code` (RESET-OK every time).

Items that first survived and were fixed:
- The tally sort-removal break survived because the default point was the more common kind. I reordered the template so the less common kind is evaluated first; it now fails.
- The no-best `--save` check survived because my break discarded the save output. I rewrote the break to print it, and it fails.
- "flags beat the template" had no template seed or budget set. I added the separate override test above and renamed the first determinism test.
- The `DELETE` check of the secret survived `secret-wrong`, because acceptance does not enforce DELETE auth. It now uses PUT, and the break fails.
- I deleted these assertions because no break could fail them: the secret length, a second run giving a different id, `not.toContain('best build:')` on template issues, and `not.toContain('saved:')` on a failed save.

The tests fail on their own check under each break (`lib/aoe4-build-order/search/` files):

| Break | File and symbol | Test and assertion that failed |
|---|---|---|
| first issue only | `cli-run.ts` issue loop | issues test, `toEqual` of the two lines |
| issues exit 0 | `cli-run.ts` `EXIT.templateIssues` | issues test, exit 1 |
| issue line number off by one | `cli-run.ts` issue line | issues test, `toEqual` |
| usage text dropped | `cli-run.ts` `io.write(USAGE)` | all 5 usage rows, `toContain('usage: ...')` |
| unknown flag ignored | `cli-format.ts` unknown-flag branch | row `an unknown flag` |
| no positional allowed | `cli-format.ts` `.length(1` | row `no positional` |
| any text accepted as `--seed` | `cli-format.ts` integer refine | row `a non-integer --seed` |
| budget upper bound opened (max+1) | `cli-format.ts` `.max` | row `--budget 20001` |
| budget lower bound opened (min-1) | `cli-format.ts` `.min` | row `--budget 0` |
| unreadable file exits 1 | `cli-run.ts` | directory test, exit 2 |
| message without the path | `cli-run.ts` `readTemplateText` | directory test, `toContain(directory)` |
| no-best exits 0 | `cli-run.ts` `EXIT.noBest` | no-best test and the no-best `--save` test, exit 3 |
| no-best prints best text | `cli-format.ts` `noBestLines` | no-best test, `not.toContain('best build:')` |
| tally ascending (rejected alternative) | `cli-format.ts` `rejectionTally` sort | no-best test, tally `toEqual` |
| tally in first-seen order (sort removed) | same | no-best test, tally `toEqual` |
| no-best saves anyway | `cli-run.ts` | no-best `--save` test, `not.toContain('save failed')` |
| log lines never written | `cli-run.ts` `onCandidate` | log test and determinism test |
| `--quiet` ignored | `cli-run.ts` | log test, quiet part |
| log lines written after the summary | `cli-run.ts` | log test, ordering `toBeLessThan` |
| hole values hidden | `cli-format.ts` `pointText` | log test, `F=\d B=\d` |
| stall kind hidden | `cli-format.ts` `rejectionText` | log test, `rejected stall` present |
| stop reason hidden | `cli-format.ts` `endLines` | log test, `stopped by:` |
| seed ignored | `cli-run.ts` `seed:` | determinism test (different seed) and override test |
| budget ignored | `cli-run.ts` `budget:` | determinism test (`evaluated: 20`) and override test |
| nondeterministic output | `cli-run.ts` | determinism test, same-text `toBe` |
| explicit `--save` name ignored | `cli-format.ts` `saveName` | explicit-name test, name `toBe` |
| template name skipped in the fallback | `cli-format.ts` `saveName` | first save test, name `toBe('cli small')` |
| file name taken as the full path (rejected alternative) | `cli-format.ts` `saveName` | unnamed test, name `toBe` |
| `--save` always takes no name | `cli-format.ts` | explicit-name test |
| duration 300 instead of the template's | `cli-run.ts` | first save test, `durationSeconds` 180 |
| trailing slash kept on `--site` | `cli-format.ts` site transform | first save test (the run does not save) |
| save failure exits 0 | `cli-run.ts` | unreachable-site test, exit 4 |
| save failure lines hidden | `cli-format.ts` `saveNamedBuild` | unreachable-site test, `toContain('save failed:')` |
| summary skipped when saving | `cli-run.ts` | first save test (`best build:` index above -1) and unreachable-site test |
| steps dropped from the posted order | `cli-run.ts` | first save test, steps non-empty |
| wrong edit secret printed | `cli-format.ts` `saveNamedBuild` | first save test, PUT status 200 (observed 401) |

## Criteria not expressed in this harness

- The live-site save (the owner's check).
- Running through the installed `tsx` binary (the owner's check; the sandbox refuses its socket).
- A 413, 429, 503 or malformed-201 reply from a real server cannot be provoked on demand. The implementer's stubbed unit rows cover them.
- The docs criterion has no boundary to drive.

## Verdict

verdict: PASS
tip: 29976ab9a9d137d6348aa017d7ad7fbdd29c2e6b
