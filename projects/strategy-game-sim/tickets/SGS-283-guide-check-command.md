# SGS-283: Add `npm run guide-check` with its report, exit codes and summary file

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M21
- **Priority**: medium
- **Risk**: standard
- **Invariants**: A1, A2, A3 (AoE4 Build Order Simulator)
- **Unverified assumptions**: none
- **LOC estimate**: 250 (new `guides/report.ts` ~110, `guides/cli-run.ts` ~70, `guides/summary.ts` ~50, `scripts/guide-check.ts` ~20; tests excluded)
- **Depends on**: SGS-280
- **On merge**: none
- **Source**: milestone criteria M21.3, M21.6; design/M21.md (Modules, Contracts, Behavior rules `report` and `--write`)

## Context

SGS-280 adds the guide files and the pure comparison, but nothing prints it: there is no way to see how far the simulator is from the guides. This command is that report, and it writes the summary numbers that the accuracy text and its freshness test will read.

## Scope

Names and rules are those of design/M21.md "Contracts" and "Behavior rules". `compareGuide`, `GuideComparison`, `Guide` and `listGuides` come from SGS-280 and do not change, and neither do the engine, the guide files, routes or the page. Follow the shape of `lib/aoe4-build-order/search/cli-run.ts` (injected io, an `EXIT` constant) and the thin `scripts/build-search.ts`. The modules under `lib/aoe4-build-order/guides/` (a directory SGS-280 adds) import no `node:*`, `fs` or `process`.

**`guides/cli-run.ts`** (new): `runGuideCheck(argv, io, guides, loadData): number`.
- Arguments: `--guide <slug>` and `--write`. Each guide is compared on `loadData(guide.build.civ)`.
- Exit 0: every enforced checkpoint of the guides run is within its tolerance (default or exception) and none has a problem. Exit 1: otherwise, or the summary file cannot be written. Exit 2, with a line naming what was wrong and nothing compared or written: an unknown argument, `--guide` without a value, an unknown slug, or `--write` with `--guide`.
- `--write` writes the `GuideSummary` of all guides as JSON to the new file `data/aoe4-build-order/guides/summary.json`, a path relative to the working directory, and writes no other file. The file is replaced whole, also when the exit code is 1. A failed write prints the error and returns 1.
- The io takes a line writer and a file writer. An error thrown by `compareGuide` is not caught.

**`guides/report.ts`** (new): `reportLines(comparisons): string[]`.
- Guides in the order given, each labeled calibration or holdout; its checkpoints by `at`, each with its id, guide value, simulated value, signed difference and status. An unreached checkpoint says it was not reached. Times read as m:ss (`formatMinSec`).
- Every `GuideComparison.problems` line appears.
- Then one line per guide and one per checkpoint kind present, with count, within default, within exception, outside and mean signed difference, over the guides run. `not-reached` counts as outside, so the three add up to the enforced count. `banked` (status `reported`) is in none of the three: its kind line has only a count and a mean, and guide lines leave it out.
- A mean is over checkpoints with a simulated value. A guide line gives the time checkpoints (seconds) and the count checkpoints (villagers) separate means, since the two units cannot be averaged together.

**`guides/summary.ts`** (new): `GuideSummary` and `summarizeGuides(comparisons, patch)`.
- `checkpoints`, `withinDefault` and `withinException` count enforced checkpoints only, from their statuses.
- `feudal` and `castle` cover the `age` 2 and `age` 3 checkpoints: `guides` is how many guides carry one, and `largestMissSeconds` is the largest absolute difference among them, `null` when any of them is not reached. With no such guide it is 0, because `null` means not reached.
- `patch` is `data.source.patch` of the data the guides ran on (one snapshot refresh writes every civ at one patch).

**`scripts/guide-check.ts`** (new): wires `runGuideCheck` to `process.argv`, stdout, the file system, `listGuides()` and `loadGameData`, and exits with the returned code. **`package.json`**: script `guide-check`, run with `tsx` as `build-search` is.

**The new `summary.json` is not committed** by this ticket; the ticket that corrects the numbers adds it.

**Tests** use small inline guides on real game data, so they do not depend on which guides are stored or on how close today's numbers are. Existing tests are unaffected: the search found none that pins the `package.json` scripts or a module list this adds to.

**Docs**:
- `README.md` "npm scripts" table: no row for `guide-check` (arguments, exit codes, what `--write` writes).
- `lib/aoe4-build-order/README.md`: the intro's statement that `scripts/build-search.ts` is the one command-line entry point becomes untrue, and "Module map" lacks the new `cli-run.ts`, `report.ts`, `summary.ts` and `scripts/guide-check.ts`.
- `ARCHITECTURE.md` module table: the guide comparison row SGS-280 adds lacks the command, report and summary.

**Out of scope:** the strict tolerance test, the set-level rules, committing `summary.json` and its freshness test; any change to game numbers, guide files or `compare.ts` rules; the data README's refresh step and the calibration text in `docs/aoe4-build-order.md`; the accuracy section on the page.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `reportLines` shows, for each checkpoint, the guide value, the simulated value, the signed difference and the status, with guides in the order given, labeled calibration or holdout, and checkpoints by `at`; a test covers an early and a late difference (both signs), an unreached checkpoint and every problem line.
- [ ] The guide lines and kind lines give the counts and means described under `report.ts`. A test with more than one guide and mixed kinds and statuses fails if `not-reached` is left out of outside, `banked` is counted as enforced, an unreached checkpoint enters a mean, the mean uses absolute values, or a guide line averages seconds with villagers.
- [ ] `runGuideCheck` returns 0 when all enforced checkpoints are within their default or exception limit with no problems, even with a far-off `banked` checkpoint, and 1 for each of these alone: a checkpoint `outside`, one `not-reached`, and a guide with a problem whose checkpoints are all within limits.
- [ ] `--guide <slug>` runs and reports that guide only, and its exit code ignores the other guides.
- [ ] Each exit 2 case in Scope returns 2, prints a line naming the bad argument or slug, and writes no file.
- [ ] Without `--write` no file is written. With it, exactly one file is written, at the summary path, holding the `summarizeGuides` result for all guides; it is also written when the exit code is 1, and a writer that throws gives exit 1 with the error printed.
- [ ] `summarizeGuides` returns the fields as defined under `summary.ts`; tests cover calibration and holdout guides, each status, `banked` left out of `checkpoints`, a Feudal or Castle miss that is largest in the early (negative) direction, an unreached age giving `null`, and no Castle guide.
- [ ] Each guide is compared on its own civ's data, and the same guides and data give the same report lines and the same summary file text on a second run.
- [ ] A test runs the script as a process: its exit status is what `runGuideCheck` returns for the same arguments on the stored guides, its report is on stdout, and `--write` leaves the summary file under the working directory without touching the repo's `data/`. `package.json` has the `guide-check` script for it.
- [ ] The root README, the library README and `ARCHITECTURE.md` describe the command as listed under Docs in Scope.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2027-01-01 (review)
Source: reports/SGS-283-review-4.md; passed tips: none; bounced tip: 50fecffa1e30bba412700de222c7c2f600a52640

### Required fixes
- [ ] lib/aoe4-build-order/guides/cli-run.test.ts:160 - Compare the repo file's modification time, not its contents. Add `statSync` to the `node:fs` import, replace line 154 with the first two lines below, and replace line 160 with the third:
  ```ts
  const writtenAt = () => statSync(path.join(root, SUMMARY_PATH), { throwIfNoEntry: false })?.mtimeMs
  const before = writtenAt()
  expect(writtenAt()).toBe(before)
  ```
  It must fail on this break: `scripts/guide-check.ts:9` `writeFile` also writes `new URL('../' + path, import.meta.url)`. Run the break in two states. With no `summary.json` in the repo, the value goes from `undefined` to a time. With a current `summary.json` already there (run `npm run guide-check -- --write` first), it goes from the old time to a later one. Record both, and delete the file afterwards. `summaryUnder` is then called only for the temporary directory.
