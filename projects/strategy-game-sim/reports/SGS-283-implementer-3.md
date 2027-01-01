# SGS-283 implementer report

- Ticket: SGS-283, `npm run guide-check` with its report, exit codes and summary file
- Branch: `sgs-283-guide-check-command`, base `origin/main` (8c3cc32)
- Tip: `50fecffa1e30bba412700de222c7c2f600a52640` (one commit, authored and committed as NicholasKChoi <choinickolas@gmail.com>; not pushed)
- Checkout: `/home/user/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-283-guide-check-command`

## Files

- `lib/aoe4-build-order/guides/cli-run.ts` (new): `runGuideCheck`, `GuideCheckIo`, `EXIT`, `SUMMARY_PATH`.
- `lib/aoe4-build-order/guides/report.ts` (new): `reportLines`.
- `lib/aoe4-build-order/guides/summary.ts` (new): `GuideSummary`, `summarizeGuides`.
- `scripts/guide-check.ts` (new): process and file system wiring.
- `package.json`: `guide-check` script.
- `lib/aoe4-build-order/guides/compare.ts`: `UNITS` is now exported so the report reads the same kind-to-unit map; no rule changed.
- `lib/aoe4-build-order/guides/test-helpers.ts` (new): `guideOf`, `house`, `FEUDAL`, `Step`, `Of` (moved from `compare.test.ts`), plus `resultOf` and `comparisonOf`.
- `lib/aoe4-build-order/guides/compare.test.ts`: imports the moved helpers.
- `cli-run.test.ts`, `report.test.ts`, `summary.test.ts` (new, in `guides/`).
- `README.md`, `lib/aoe4-build-order/README.md`, `ARCHITECTURE.md`: docs.

## Choices the ticket left open

- The script sets `process.exitCode` instead of calling `process.exit`, so a piped report is not cut off. The exit status is the same.
- A repeated `--guide` takes the last value; the ticket does not name this case.
- A usage error prints the line naming the problem, then a usage line.
- `report.test.ts` and `summary.test.ts` use inline guides with hand-set checkpoint values (the run result comes from real English data), so the means and misses are exact. `cli-run.test.ts` runs inline guides on real game data.

## Tests

- `npm test` at the tip: 156 files passed, 1 skipped; 5145 tests passed, 0 failed, 2 skipped. The 2 skips are `blob-build-store.live.test.ts` (`BLOB_LIVE` unset; listed in REPO.md Tooling gaps).
- `npx vitest run lib/aoe4-build-order/guides`: 6 files, 150 passed.
- Invariants encoded: the same guides and data give the same report and summary text (A3); each guide runs on its own civ's data (A1).
- No acceptance spec added or edited.
- Script run on the stored guide: exit 1, because `english-1tc` Feudal is 4:23 against 4:00 (`outside`). This is today's numbers, which this ticket does not change. No `summary.json` is committed.

## Pre-existing tests edited

- `lib/aoe4-build-order/guides/compare.test.ts` (whole file): `guideOf`, `house`, `FEUDAL`, `Step`, `Of` moved to `guides/test-helpers.ts` and imported. No test, row or assertion changed. The ticket has no rule for this; the move avoids a copied helper (REPO.md review checklist, AoE4 build order).

## Doc claims

- README.md: "Runs the stored published guides, or the one `--guide` names, through the AoE4 simulator and prints each checkpoint's guide value, simulated value, signed difference and status, then counts and mean differences per guide and per checkpoint kind." `scripts/guide-check.ts` (`listGuides`), `cli-run.ts:runGuideCheck`, `report.ts:reportLines`. An unreached checkpoint prints "not reached" and no difference (`report.ts:checkpointLine`).
- README.md: "`--write` also writes the summary of all guides to `data/aoe4-build-order/guides/summary.json` under the working directory, also when a guide fails; it cannot be used with `--guide`." `cli-run.ts:runGuideCheck`, `parseArguments`, `SUMMARY_PATH`.
- README.md: "Exit status 0: every guide run is within its tolerances and has no problem. 1: one is not, or the summary cannot be written. 2: an unknown argument or guide, `--guide` without a value, or `--write` with `--guide`." `cli-run.ts:passes`, `EXIT`, `parseArguments`. An error thrown by `compareGuide` is not caught and also ends the process non-zero; the row does not mention it.
- README.md, needs column: "Node." `package.json` runs it with `tsx`; no network call.
- lib README: "The command-line entry points are `scripts/build-search.ts` (`npm run build-search`), which runs the build search below, and `scripts/guide-check.ts` (`npm run guide-check`), which reports the simulator against the published guides." `package.json` scripts.
- lib README: "`guides/report.ts`: `reportLines`, the command's report: each guide's checkpoints and problems, then counts and mean differences per guide and per checkpoint kind." `report.ts:reportLines`.
- lib README: "`guides/summary.ts`: `summarizeGuides` and `GuideSummary`, the checkpoint counts by status and the largest Feudal and Castle miss." `summary.ts:summarizeGuides`.
- lib README: "`guides/cli-run.ts`: `runGuideCheck`, the whole command with its line writer, file writer, guides and game data injected: arguments, comparison, report, `--write` and the exit code." `cli-run.ts:runGuideCheck`.
- lib README: "`scripts/guide-check.ts` is the command's entry point (`npm run guide-check`); it wires `runGuideCheck` to the process, the file system, `listGuides` and `loadGameData`." `scripts/guide-check.ts`.
- ARCHITECTURE.md: "`report.ts` is the report text, `summary.ts` the summary numbers of all guides, and `cli-run.ts` the whole `npm run guide-check` command with its output and game data injected; `scripts/guide-check.ts` wires it to the process and the file system." Same symbols.

## Pinned outputs

None. Values that depend on the engine (report lines, summary text, exit codes) are computed in the test from `compareGuide`, `reportLines` and `summarizeGuides`, not written as literals.

## Mutation checks

at 50fecffa1e30bba412700de222c7c2f600a52640 2674f3de3e99c346

The breaks ran in the `mutate-SGS-283` scratch, not in the task checkout. Provisioning there: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .` through `run-command.py`. `tree-record.py` on the task checkout before: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after removing the scratch: the same.

Two notes on the record:

- For "compares each guide on its own civ's data", loading one civ's data for every guide was also run. It fails the test by throwing `guide "abbasid": civ: unknown civ "abbasid"` rather than on the assertion, so the row uses a working break that compares only guides of the first guide's civ.
- The first run of the "writes both paths" break at line 160 survived, because an earlier break had left a `summary.json` in the scratch's `data/`. It was removed and the break rerun; it then failed on line 160.

| item | break | failing assertion |
|---|---|---|
| lib/aoe4-build-order/guides/cli-run.test.ts:50 | `lib/aoe4-build-order/guides/cli-run.ts:44` delete `status !== 'outside' &&` | `lib/aoe4-build-order/guides/cli-run.test.ts:58` |
| lib/aoe4-build-order/guides/cli-run.test.ts:51 | `lib/aoe4-build-order/guides/cli-run.ts:44` `status !== 'outside' && status !== 'not-reached'` -> `status === 'within-default' \|\| status === 'within-exception'` | `lib/aoe4-build-order/guides/cli-run.test.ts:58` |
| lib/aoe4-build-order/guides/cli-run.test.ts:52 | `lib/aoe4-build-order/guides/cli-run.ts:44` delete `status !== 'outside' &&` | `lib/aoe4-build-order/guides/cli-run.test.ts:58` |
| lib/aoe4-build-order/guides/cli-run.test.ts:53 | `lib/aoe4-build-order/guides/cli-run.ts:44` delete `&& status !== 'not-reached'` | `lib/aoe4-build-order/guides/cli-run.test.ts:58` |
| lib/aoe4-build-order/guides/cli-run.test.ts:54 | `lib/aoe4-build-order/guides/cli-run.ts:44` `problems.length === 0 && checkpoints` -> `checkpoints` | `lib/aoe4-build-order/guides/cli-run.test.ts:58` |
| lib/aoe4-build-order/guides/cli-run.test.ts:57 | `lib/aoe4-build-order/guides/compare.ts:172` `return excepted && status === 'within-default' ?` -> `return excepted && status === 'outside' ?` | `lib/aoe4-build-order/guides/cli-run.test.ts:57` |
| lib/aoe4-build-order/guides/cli-run.test.ts:58 | `lib/aoe4-build-order/guides/cli-run.ts:44` `problems.length === 0 && checkpoints` -> `checkpoints` | `lib/aoe4-build-order/guides/cli-run.test.ts:58` |
| lib/aoe4-build-order/guides/cli-run.test.ts:61 | `lib/aoe4-build-order/guides/cli-run.ts:78` `return comparisons.every(passes) ? EXIT.ok : EXIT.failed;` -> `return passes(comparisons[0]) ? EXIT.ok : EXIT.failed;` | `lib/aoe4-build-order/guides/cli-run.test.ts:62` |
| lib/aoe4-build-order/guides/cli-run.test.ts:62 | `lib/aoe4-build-order/guides/cli-run.ts:78` `return comparisons.every(passes) ? EXIT.ok : EXIT.failed;` -> `return passes(comparisons[0]) ? EXIT.ok : EXIT.failed;` | `lib/aoe4-build-order/guides/cli-run.test.ts:62` |
| lib/aoe4-build-order/guides/cli-run.test.ts:63 | `lib/aoe4-build-order/guides/cli-run.ts:78` `return comparisons.every(passes) ? EXIT.ok : EXIT.failed;` -> `return passes(comparisons.at(-1)!) ? EXIT.ok : EXIT.failed;` | `lib/aoe4-build-order/guides/cli-run.test.ts:63` |
| lib/aoe4-build-order/guides/cli-run.test.ts:68 | `lib/aoe4-build-order/guides/cli-run.ts:60` `const selected = options.slug === null ? guides : guides.filter(({ slug }) => slug === options.slug);` -> `const selected = guides;` | `lib/aoe4-build-order/guides/cli-run.test.ts:73` |
| lib/aoe4-build-order/guides/cli-run.test.ts:69 | `lib/aoe4-build-order/guides/cli-run.ts:78` `return comparisons.every(passes) ? EXIT.ok : EXIT.failed;` -> `return guides.every((guide) => passes(compareGuide(guide, loadData(guide.build.civ)))) ? EXIT.ok : EXIT.failed;` | `lib/aoe4-build-order/guides/cli-run.test.ts:74` |
| lib/aoe4-build-order/guides/cli-run.test.ts:70 | `lib/aoe4-build-order/guides/cli-run.ts:69` `for (const line of reportLines(comparisons)) io.write(line);` -> `for (const line of reportLines(guides.map((guide) => compareGuide(guide, loadData(guide.build.civ))))) io.write(line);` | `lib/aoe4-build-order/guides/cli-run.test.ts:73` |
| lib/aoe4-build-order/guides/cli-run.test.ts:73 | `lib/aoe4-build-order/guides/cli-run.ts:60` `const selected = options.slug === null ? guides : guides.filter(({ slug }) => slug === options.slug);` -> `const selected = guides;` | `lib/aoe4-build-order/guides/cli-run.test.ts:73` |
| lib/aoe4-build-order/guides/cli-run.test.ts:74 | `lib/aoe4-build-order/guides/cli-run.ts:78` `return comparisons.every(passes) ? EXIT.ok : EXIT.failed;` -> `return guides.every((guide) => passes(compareGuide(guide, loadData(guide.build.civ)))) ? EXIT.ok : EXIT.failed;` | `lib/aoe4-build-order/guides/cli-run.test.ts:74` |
| lib/aoe4-build-order/guides/cli-run.test.ts:77 | `lib/aoe4-build-order/guides/cli-run.ts:34` `} else { /       return { ok: false, message: `unknown argument ${token}` };` -> `} else if (token.startsWith('--')) { /       continue; /     } else { /       return { ok: false, message: `unknown argument ${token}` };` | `lib/aoe4-build-order/guides/cli-run.test.ts:87` |
| lib/aoe4-build-order/guides/cli-run.test.ts:78 | `lib/aoe4-build-order/guides/cli-run.ts:34` `} else { /       return { ok: false, message: `unknown argument ${token}` };` -> `} else if (token.startsWith('--')) { /       continue; /     } else { /       return { ok: false, message: `unknown argument ${token}` };` | `lib/aoe4-build-order/guides/cli-run.test.ts:87` |
| lib/aoe4-build-order/guides/cli-run.test.ts:79 | `lib/aoe4-build-order/guides/cli-run.ts:34` `} else { /       return { ok: false, message: `unknown argument ${token}` };` -> `} else if (token.startsWith('--')) { /       return { ok: false, message: `unknown argument ${token}` };` | `lib/aoe4-build-order/guides/cli-run.test.ts:87` |
| lib/aoe4-build-order/guides/cli-run.test.ts:80 | `lib/aoe4-build-order/guides/cli-run.ts:32` `if (value === undefined \|\| value.startsWith('--'))` -> `if (value !== undefined && value.startsWith('--'))` | `lib/aoe4-build-order/guides/cli-run.test.ts:88` |
| lib/aoe4-build-order/guides/cli-run.test.ts:81 | `lib/aoe4-build-order/guides/cli-run.ts:32` `if (value === undefined \|\| value.startsWith('--'))` -> `if (value === undefined)` | `lib/aoe4-build-order/guides/cli-run.test.ts:88` |
| lib/aoe4-build-order/guides/cli-run.test.ts:82 | `lib/aoe4-build-order/guides/cli-run.ts:61` delete `if (options.slug !== null && selected.length === 0) return usageError(`unknown guide ${options.slug}`); /` | `lib/aoe4-build-order/guides/cli-run.test.ts:87` |
| lib/aoe4-build-order/guides/cli-run.test.ts:83 | `lib/aoe4-build-order/guides/cli-run.ts:39` delete `if (write && slug !== null) return { ok: false, message: '--write cannot be used with --guide' }; /` | `lib/aoe4-build-order/guides/cli-run.test.ts:87` |
| lib/aoe4-build-order/guides/cli-run.test.ts:87 | `lib/aoe4-build-order/guides/cli-run.ts:34` `} else { /       return { ok: false, message: `unknown argument ${token}` };` -> `} else if (token.startsWith('--')) { /       continue; /     } else { /       return { ok: false, message: `unknown argument ${token}` };` | `lib/aoe4-build-order/guides/cli-run.test.ts:87` |
| lib/aoe4-build-order/guides/cli-run.test.ts:88 | `lib/aoe4-build-order/guides/cli-run.ts:32` `if (value === undefined \|\| value.startsWith('--'))` -> `if (value !== undefined && value.startsWith('--'))` | `lib/aoe4-build-order/guides/cli-run.test.ts:88` |
| lib/aoe4-build-order/guides/cli-run.test.ts:89 | `lib/aoe4-build-order/guides/cli-run.ts:55` `io.write(USAGE); /` -> `io.write(USAGE); /     io.writeFile(SUMMARY_PATH, ''); /` | `lib/aoe4-build-order/guides/cli-run.test.ts:89` |
| lib/aoe4-build-order/guides/cli-run.test.ts:90 | `lib/aoe4-build-order/guides/cli-run.ts:58` `const options = parseArguments(argv); /` -> `const options = parseArguments(argv); /   loadData(guides[0].build.civ); /` | `lib/aoe4-build-order/guides/cli-run.test.ts:90` |
| lib/aoe4-build-order/guides/cli-run.test.ts:95 | `lib/aoe4-build-order/guides/cli-run.ts:70` `if (options.write) { /` -> `if (true) { /` | `lib/aoe4-build-order/guides/cli-run.test.ts:96` |
| lib/aoe4-build-order/guides/cli-run.test.ts:96 | `lib/aoe4-build-order/guides/cli-run.ts:70` `if (options.write) { /` -> `if (true) { /` | `lib/aoe4-build-order/guides/cli-run.test.ts:96` |
| lib/aoe4-build-order/guides/cli-run.test.ts:99 | `lib/aoe4-build-order/guides/cli-run.ts:72` `summarizeGuides(comparisons, patch)` -> `summarizeGuides(comparisons.slice(0, 1), patch)` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| lib/aoe4-build-order/guides/cli-run.test.ts:100 | `lib/aoe4-build-order/guides/cli-run.ts:70` `if (options.write) { /` -> `if (options.write && !comparisons.every(passes)) { /` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| lib/aoe4-build-order/guides/cli-run.test.ts:101 | `lib/aoe4-build-order/guides/cli-run.ts:70` `if (options.write) { /` -> `if (options.write && comparisons.every(passes)) { /` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| lib/aoe4-build-order/guides/cli-run.test.ts:104 | `lib/aoe4-build-order/guides/cli-run.ts:72` `summarizeGuides(comparisons, patch)` -> `summarizeGuides(comparisons.slice(0, 1), patch)` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| lib/aoe4-build-order/guides/cli-run.test.ts:105 | `lib/aoe4-build-order/guides/cli-run.ts:72` `summarizeGuides(comparisons, patch), null, 2)}\n`);` -> `summarizeGuides(comparisons, patch), null, 2)}\n`); /       return EXIT.ok;` | `lib/aoe4-build-order/guides/cli-run.test.ts:105` |
| lib/aoe4-build-order/guides/cli-run.test.ts:108 | `lib/aoe4-build-order/guides/cli-run.ts:75` `return EXIT.failed; /` -> `return EXIT.ok; /` | `lib/aoe4-build-order/guides/cli-run.test.ts:114` |
| lib/aoe4-build-order/guides/cli-run.test.ts:114 | `lib/aoe4-build-order/guides/cli-run.ts:75` `return EXIT.failed; /` -> `return EXIT.ok; /` | `lib/aoe4-build-order/guides/cli-run.test.ts:114` |
| lib/aoe4-build-order/guides/cli-run.test.ts:115 | `lib/aoe4-build-order/guides/cli-run.ts:74` `io.write(`cannot write ${SUMMARY_PATH}: ${error instanceof Error ? error.message : String(error)}`);` -> `io.write(`cannot write ${SUMMARY_PATH}`);` | `lib/aoe4-build-order/guides/cli-run.test.ts:115` |
| lib/aoe4-build-order/guides/cli-run.test.ts:124 | `lib/aoe4-build-order/guides/cli-run.ts:64` `const comparisons = selected.map(` -> `const comparisons = selected.filter(({ build }) => build.civ === selected[0].build.civ).map(` | `lib/aoe4-build-order/guides/cli-run.test.ts:125` |
| lib/aoe4-build-order/guides/cli-run.test.ts:125 | `lib/aoe4-build-order/guides/cli-run.ts:64` `const comparisons = selected.map(` -> `const comparisons = selected.filter(({ build }) => build.civ === selected[0].build.civ).map(` | `lib/aoe4-build-order/guides/cli-run.test.ts:125` |
| lib/aoe4-build-order/guides/cli-run.test.ts:128 | `lib/aoe4-build-order/guides/cli-run.ts:72` `summarizeGuides(comparisons, patch), null, 2)}\n`);` -> `summarizeGuides(comparisons, patch), null, 2)}\n${performance.now()}`);` | `lib/aoe4-build-order/guides/cli-run.test.ts:132` |
| lib/aoe4-build-order/guides/cli-run.test.ts:131 | `lib/aoe4-build-order/guides/report.ts:63` `return [...guides, 'By guide',` -> `return [...guides, `run ${performance.now()}`, 'By guide',` | `lib/aoe4-build-order/guides/cli-run.test.ts:131` |
| lib/aoe4-build-order/guides/cli-run.test.ts:132 | `lib/aoe4-build-order/guides/cli-run.ts:72` `summarizeGuides(comparisons, patch), null, 2)}\n`);` -> `summarizeGuides(comparisons, patch), null, 2)}\n${performance.now()}`);` | `lib/aoe4-build-order/guides/cli-run.test.ts:132` |
| lib/aoe4-build-order/guides/cli-run.test.ts:153 | `scripts/guide-check.ts:8` `write: (line: string) => void process.stdout.write(`${line}\n`),` -> `write: (line: string) => void process.stdout.write(`${line}\r\n`),` | `lib/aoe4-build-order/guides/cli-run.test.ts:157` |
| lib/aoe4-build-order/guides/cli-run.test.ts:157 | `scripts/guide-check.ts:8` `write: (line: string) => void process.stdout.write(`${line}\n`),` -> `write: (line: string) => void process.stderr.write(`${line}\n`),` | `lib/aoe4-build-order/guides/cli-run.test.ts:157` |
| lib/aoe4-build-order/guides/cli-run.test.ts:158 | `scripts/guide-check.ts:13` `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData);` -> `runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData); / process.exitCode = 0;` | `lib/aoe4-build-order/guides/cli-run.test.ts:158` |
| lib/aoe4-build-order/guides/cli-run.test.ts:159 | `scripts/guide-check.ts:9` `writeFile: (path: string, text: string) => writeFileSync(path, text),` -> `writeFile: (path: string, text: string) => writeFileSync(path, `${text}\n`),` | `lib/aoe4-build-order/guides/cli-run.test.ts:159` |
| lib/aoe4-build-order/guides/cli-run.test.ts:160 | `scripts/guide-check.ts:9` `writeFile: (path: string, text: string) => writeFileSync(path, text),` -> `writeFile: (path: string, text: string) => { /     writeFileSync(path, text); /     writeFileSync(new URL(`../${path}`, import.meta.url), text); /   },` | `lib/aoe4-build-order/guides/cli-run.test.ts:160` |
| lib/aoe4-build-order/guides/cli-run.test.ts:163 | `scripts/guide-check.ts:13` `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData);` -> `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData) === 0 ? 0 : 1;` | `lib/aoe4-build-order/guides/cli-run.test.ts:166` |
| lib/aoe4-build-order/guides/cli-run.test.ts:165 | `scripts/guide-check.ts:13` `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData);` -> `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData); / if (process.exitCode === 2) io.write('see the README');` | `lib/aoe4-build-order/guides/cli-run.test.ts:165` |
| lib/aoe4-build-order/guides/cli-run.test.ts:166 | `scripts/guide-check.ts:13` `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData);` -> `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData) === 0 ? 0 : 1;` | `lib/aoe4-build-order/guides/cli-run.test.ts:166` |
| lib/aoe4-build-order/guides/cli-run.test.ts:169 | `package.json:13` `"guide-check": "tsx scripts/guide-check.ts"` -> `"guide-check": "node scripts/guide-check.ts"` | `lib/aoe4-build-order/guides/cli-run.test.ts:171` |
| lib/aoe4-build-order/guides/cli-run.test.ts:171 | `package.json:13` `"guide-check": "tsx scripts/guide-check.ts"` -> `"guide-check": "node scripts/guide-check.ts"` | `lib/aoe4-build-order/guides/cli-run.test.ts:171` |
| lib/aoe4-build-order/guides/report.test.ts:29 | `lib/aoe4-build-order/guides/report.ts:59` `comparison.checkpoints.toSorted((a, b) => a.checkpoint.at - b.checkpoint.at)` -> `comparison.checkpoints` | `lib/aoe4-build-order/guides/report.test.ts:30` |
| lib/aoe4-build-order/guides/report.test.ts:30 | `lib/aoe4-build-order/guides/report.ts:59` `comparison.checkpoints.toSorted((a, b) => a.checkpoint.at - b.checkpoint.at)` -> `comparison.checkpoints` | `lib/aoe4-build-order/guides/report.test.ts:30` |
| lib/aoe4-build-order/guides/report.test.ts:49 | `lib/aoe4-build-order/guides/report.ts:38` `count('outside', 'not-reached')` -> `count('outside')` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| lib/aoe4-build-order/guides/report.test.ts:50 | `lib/aoe4-build-order/guides/report.ts:38` `count('outside', 'not-reached')` -> `count('outside')` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| lib/aoe4-build-order/guides/report.test.ts:66 | `lib/aoe4-build-order/guides/report.ts:49` delete `if (ofKind.length === 0) return []; /` | `lib/aoe4-build-order/guides/report.test.ts:68` |
| lib/aoe4-build-order/guides/report.test.ts:68 | `lib/aoe4-build-order/guides/report.ts:49` delete `if (ofKind.length === 0) return []; /` | `lib/aoe4-build-order/guides/report.test.ts:68` |
| lib/aoe4-build-order/guides/summary.test.ts:12 | `lib/aoe4-build-order/guides/summary.ts:34` `guide.role === 'holdout'` -> `guide.role === 'calibration'` | `lib/aoe4-build-order/guides/summary.test.ts:18` |
| lib/aoe4-build-order/guides/summary.test.ts:18 | `lib/aoe4-build-order/guides/summary.ts:34` `guide.role === 'holdout'` -> `guide.role === 'calibration'` | `lib/aoe4-build-order/guides/summary.test.ts:18` |
| lib/aoe4-build-order/guides/summary.test.ts:21 | `lib/aoe4-build-order/guides/summary.ts:24` `...differences.map(Math.abs))` -> `...differences)` | `lib/aoe4-build-order/guides/summary.test.ts:28` |
| lib/aoe4-build-order/guides/summary.test.ts:22 | `lib/aoe4-build-order/guides/summary.ts:24` `...differences.map(Math.abs))` -> `...differences)` | `lib/aoe4-build-order/guides/summary.test.ts:28` |
| lib/aoe4-build-order/guides/summary.test.ts:23 | `lib/aoe4-build-order/guides/summary.ts:24` `...differences.map(Math.abs))` -> `...differences)` | `lib/aoe4-build-order/guides/summary.test.ts:28` |
| lib/aoe4-build-order/guides/summary.test.ts:24 | `lib/aoe4-build-order/guides/summary.ts:24` delete `differences.length < results.length ? null :` | `lib/aoe4-build-order/guides/summary.test.ts:28` |
| lib/aoe4-build-order/guides/summary.test.ts:25 | `lib/aoe4-build-order/guides/summary.ts:24` `differences.length < results.length ? null` -> `results.length === 0 \|\| differences.length < results.length ? null` | `lib/aoe4-build-order/guides/summary.test.ts:28` |
| lib/aoe4-build-order/guides/summary.test.ts:26 | `lib/aoe4-build-order/guides/summary.ts:23` `guides: comparisons.filter(({ checkpoints }) => checkpoints.some(ofAge)).length,` -> `guides: results.length,` | `lib/aoe4-build-order/guides/summary.test.ts:28` |
| lib/aoe4-build-order/guides/summary.test.ts:28 | `lib/aoe4-build-order/guides/summary.ts:24` `...differences.map(Math.abs))` -> `...differences)` | `lib/aoe4-build-order/guides/summary.test.ts:28` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:50 "exit code is right" | `lib/aoe4-build-order/guides/cli-run.ts:44` delete `&& status !== 'not-reached'` | `lib/aoe4-build-order/guides/cli-run.test.ts:58` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:61 "is 1" | `lib/aoe4-build-order/guides/cli-run.ts:78` `return comparisons.every(passes) ? EXIT.ok : EXIT.failed;` -> `return passes(comparisons[0]) ? EXIT.ok : EXIT.failed;` | `lib/aoe4-build-order/guides/cli-run.test.ts:62` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:61 "any guide, not only the first or last" | `lib/aoe4-build-order/guides/cli-run.ts:78` `return comparisons.every(passes) ? EXIT.ok : EXIT.failed;` -> `return passes(comparisons.at(-1)!) ? EXIT.ok : EXIT.failed;` | `lib/aoe4-build-order/guides/cli-run.test.ts:63` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:68 "runs the one guide --guide names" | `lib/aoe4-build-order/guides/cli-run.ts:60` `const selected = options.slug === null ? guides : guides.filter(({ slug }) => slug === options.slug);` -> `const selected = guides;` | `lib/aoe4-build-order/guides/cli-run.test.ts:73` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:68 "reports that guide" | `lib/aoe4-build-order/guides/cli-run.ts:69` `for (const line of reportLines(comparisons)) io.write(line);` -> `for (const line of reportLines(guides.map((guide) => compareGuide(guide, loadData(guide.build.civ))))) io.write(line);` | `lib/aoe4-build-order/guides/cli-run.test.ts:73` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:68 "judges that guide" | `lib/aoe4-build-order/guides/cli-run.ts:78` `return comparisons.every(passes) ? EXIT.ok : EXIT.failed;` -> `return guides.every((guide) => passes(compareGuide(guide, loadData(guide.build.civ)))) ? EXIT.ok : EXIT.failed;` | `lib/aoe4-build-order/guides/cli-run.test.ts:74` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:77 "refuses" | `lib/aoe4-build-order/guides/cli-run.ts:39` delete `if (write && slug !== null) return { ok: false, message: '--write cannot be used with --guide' }; /` | `lib/aoe4-build-order/guides/cli-run.test.ts:87` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:77 "comparing nothing" | `lib/aoe4-build-order/guides/cli-run.ts:58` `const options = parseArguments(argv); /` -> `const options = parseArguments(argv); /   loadData(guides[0].build.civ); /` | `lib/aoe4-build-order/guides/cli-run.test.ts:90` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:77 "writing nothing" | `lib/aoe4-build-order/guides/cli-run.ts:55` `io.write(USAGE); /` -> `io.write(USAGE); /     io.writeFile(SUMMARY_PATH, ''); /` | `lib/aoe4-build-order/guides/cli-run.test.ts:89` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:95 "not written without --write" | `lib/aoe4-build-order/guides/cli-run.ts:70` `if (options.write) { /` -> `if (true) { /` | `lib/aoe4-build-order/guides/cli-run.test.ts:96` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:99 "the one file" | `lib/aoe4-build-order/guides/cli-run.ts:72` `summarizeGuides(comparisons, patch), null, 2)}\n`);` -> `summarizeGuides(comparisons, patch), null, 2)}\n`); /       io.writeFile(`${SUMMARY_PATH}.bak`, '');` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:99 "--write writes" | `lib/aoe4-build-order/guides/cli-run.ts:70` `if (options.write) { /` -> `if (options.write && !comparisons.every(passes)) { /` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:99 "for all guides" | `lib/aoe4-build-order/guides/cli-run.ts:72` `summarizeGuides(comparisons, patch)` -> `summarizeGuides(comparisons.slice(0, 1), patch)` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:99 "when a guide fails" | `lib/aoe4-build-order/guides/cli-run.ts:70` `if (options.write) { /` -> `if (options.write && comparisons.every(passes)) { /` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:99 "when every guide passes" | `lib/aoe4-build-order/guides/cli-run.ts:70` `if (options.write) { /` -> `if (options.write && !comparisons.every(passes)) { /` | `lib/aoe4-build-order/guides/cli-run.test.ts:104` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:108 "prints the error" | `lib/aoe4-build-order/guides/cli-run.ts:74` `io.write(`cannot write ${SUMMARY_PATH}: ${error instanceof Error ? error.message : String(error)}`);` -> `io.write(`cannot write ${SUMMARY_PATH}`);` | `lib/aoe4-build-order/guides/cli-run.test.ts:115` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:108 "returns 1" | `lib/aoe4-build-order/guides/cli-run.ts:75` `return EXIT.failed; /` -> `return EXIT.usage; /` | `lib/aoe4-build-order/guides/cli-run.test.ts:114` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:108 "when it cannot be written" | `lib/aoe4-build-order/guides/cli-run.ts:75` delete `return EXIT.failed; /` | `lib/aoe4-build-order/guides/cli-run.test.ts:114` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:124 "each guide on its own civ's data" | `lib/aoe4-build-order/guides/cli-run.ts:64` `const comparisons = selected.map(` -> `const comparisons = selected.filter(({ build }) => build.civ === selected[0].build.civ).map(` | `lib/aoe4-build-order/guides/cli-run.test.ts:125` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:128 "same report on a second run" | `lib/aoe4-build-order/guides/report.ts:63` `return [...guides, 'By guide',` -> `return [...guides, `run ${performance.now()}`, 'By guide',` | `lib/aoe4-build-order/guides/cli-run.test.ts:131` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:128 "same summary text on a second run" | `lib/aoe4-build-order/guides/cli-run.ts:72` `summarizeGuides(comparisons, patch), null, 2)}\n`);` -> `summarizeGuides(comparisons, patch), null, 2)}\n${performance.now()}`);` | `lib/aoe4-build-order/guides/cli-run.test.ts:132` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:153 "reports the stored guides on stdout" | `scripts/guide-check.ts:8` `write: (line: string) => void process.stdout.write(`${line}\n`),` -> `write: (line: string) => void process.stderr.write(`${line}\n`),` | `lib/aoe4-build-order/guides/cli-run.test.ts:157` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:153 "exits with their code" | `scripts/guide-check.ts:13` `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData);` -> `runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData); / process.exitCode = 0;` | `lib/aoe4-build-order/guides/cli-run.test.ts:158` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:153 "writes the summary under the working directory" | `scripts/guide-check.ts:9` `writeFile: (path: string, text: string) => writeFileSync(path, text),` -> `writeFile: (path: string, text: string) => writeFileSync(new URL(`../${path}`, import.meta.url), text),` | `lib/aoe4-build-order/guides/cli-run.test.ts:159` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:163 "exits 2 for an unknown argument" | `scripts/guide-check.ts:13` `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData);` -> `process.exitCode = runGuideCheck(process.argv.slice(2), io, listGuides(), loadGameData) === 0 ? 0 : 1;` | `lib/aoe4-build-order/guides/cli-run.test.ts:166` |
| claim lib/aoe4-build-order/guides/cli-run.test.ts:169 "is what npm run guide-check runs" | `package.json:13` `"guide-check": "tsx scripts/guide-check.ts"` -> `"guide-check": "node scripts/guide-check.ts"` | `lib/aoe4-build-order/guides/cli-run.test.ts:171` |
| claim lib/aoe4-build-order/guides/report.test.ts:29 "guides as given" | `lib/aoe4-build-order/guides/report.ts:57` `const guides = comparisons.flatMap(` -> `const guides = comparisons.toSorted((a, b) => a.guide.slug.localeCompare(b.guide.slug)).flatMap(` | `lib/aoe4-build-order/guides/report.test.ts:30` |
| claim lib/aoe4-build-order/guides/report.test.ts:29 "with their role" | `lib/aoe4-build-order/guides/report.ts:20` ``${guide.slug} (${guide.role})`` -> `guide.slug` | `lib/aoe4-build-order/guides/report.test.ts:30` |
| claim lib/aoe4-build-order/guides/report.test.ts:29 "checkpoints by time" | `lib/aoe4-build-order/guides/report.ts:59` `comparison.checkpoints.toSorted((a, b) => a.checkpoint.at - b.checkpoint.at)` -> `comparison.checkpoints` | `lib/aoe4-build-order/guides/report.test.ts:30` |
| claim lib/aoe4-build-order/guides/report.test.ts:29 "and their problems (every line)" | `lib/aoe4-build-order/guides/report.ts:60` `...comparison.problems.map(` -> `...comparison.problems.slice(0, 1).map(` | `lib/aoe4-build-order/guides/report.test.ts:30` |
| claim lib/aoe4-build-order/guides/report.test.ts:49 "counts per guide, not-reached as outside" | `lib/aoe4-build-order/guides/report.ts:38` `count('outside', 'not-reached')` -> `count('outside')` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| claim lib/aoe4-build-order/guides/report.test.ts:49 "counts per guide, banked left out" | `lib/aoe4-build-order/guides/report.ts:42` `const enforced = comparison.checkpoints.filter(({ status }) => status !== 'reported');` -> `const enforced = comparison.checkpoints;` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| claim lib/aoe4-build-order/guides/report.test.ts:49 "per guide lines present" | `lib/aoe4-build-order/guides/report.ts:63` delete `...comparisons.map(guideSummaryLine),` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| claim lib/aoe4-build-order/guides/report.test.ts:49 "per checkpoint kind lines present" | `lib/aoe4-build-order/guides/report.ts:63` `, ...kindLines(comparisons.flatMap(({ checkpoints }) => checkpoints))]` -> `]` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| claim lib/aoe4-build-order/guides/report.test.ts:49 "mean differences skip unreached" | `lib/aoe4-build-order/guides/report.ts:31` `(UNITS[checkpoint.kind] === unit && difference !== null ? [difference] : [])` -> `(UNITS[checkpoint.kind] === unit ? [difference ?? 0] : [])` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| claim lib/aoe4-build-order/guides/report.test.ts:49 "mean differences are signed" | `lib/aoe4-build-order/guides/report.ts:32` `signed(differences.reduce((sum, difference) => sum + difference, 0) / differences.length, unit)` -> `signed(differences.reduce((sum, difference) => sum + Math.abs(difference), 0) / differences.length, unit)` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| claim lib/aoe4-build-order/guides/report.test.ts:49 "mean differences keep seconds and villagers apart" | `lib/aoe4-build-order/guides/report.ts:31` `UNITS[checkpoint.kind] === unit && difference` -> `UNITS[checkpoint.kind] !== null && difference` | `lib/aoe4-build-order/guides/report.test.ts:50` |
| claim lib/aoe4-build-order/guides/report.test.ts:66 "no line for a kind no guide has" | `lib/aoe4-build-order/guides/report.ts:49` delete `if (ofKind.length === 0) return []; /` | `lib/aoe4-build-order/guides/report.test.ts:68` |
| claim lib/aoe4-build-order/guides/summary.test.ts:12 "counts guides" | `lib/aoe4-build-order/guides/summary.ts:33` `guides: comparisons.length,` -> `guides: statuses.length,` | `lib/aoe4-build-order/guides/summary.test.ts:18` |
| claim lib/aoe4-build-order/guides/summary.test.ts:12 "counts holdouts" | `lib/aoe4-build-order/guides/summary.ts:34` `guide.role === 'holdout'` -> `guide.role === 'calibration'` | `lib/aoe4-build-order/guides/summary.test.ts:18` |
| claim lib/aoe4-build-order/guides/summary.test.ts:12 "enforced checkpoints only" | `lib/aoe4-build-order/guides/summary.ts:30` `.filter((status) => status !== 'reported');` -> `;` | `lib/aoe4-build-order/guides/summary.test.ts:18` |
| claim lib/aoe4-build-order/guides/summary.test.ts:12 "by status" | `lib/aoe4-build-order/guides/summary.ts:36` `withinDefault: statuses.filter((status) => status === 'within-default').length,` -> `withinDefault: statuses.filter((status) => status === 'within-default' \|\| status === 'within-exception').length,` | `lib/aoe4-build-order/guides/summary.test.ts:18` |
| claim lib/aoe4-build-order/guides/summary.test.ts:12 "at the given patch" | `lib/aoe4-build-order/guides/summary.ts:32` `patch, /` -> `patch: '', /` | `lib/aoe4-build-order/guides/summary.test.ts:18` |
| claim lib/aoe4-build-order/guides/summary.test.ts:21 "gives the stated miss (largest by size)" | `lib/aoe4-build-order/guides/summary.ts:24` `...differences.map(Math.abs))` -> `...differences)` | `lib/aoe4-build-order/guides/summary.test.ts:28` |

## Codegen, build, lint

- `commands.codegen` is empty.
- `npx next build`: passed.
- `npx tsc --noEmit` and `npm run lint:dup`: clean at the tip, 0 clones.
- Node v24.24.0 through `shellSetup`, matching `engines.node` 24.x.

## Invariant check

- A1: upheld. No game number added; the guides run on `loadGameData`.
- A2: not touched; the engine is unchanged.
- A3: upheld. Report and summary are pure functions of the comparisons; a test runs the command twice and compares.

## Unverified assumptions

None added.

## Defects fixed in code this ticket adds or changes

None found after the first implementation.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 50fecffa1e30bba412700de222c7c2f600a52640
