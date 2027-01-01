# SGS-283 review

- Branch `sgs-283-guide-check-command`, tip `50fecffa1e30bba412700de222c7c2f600a52640`, base `origin/main`. First full review.
- The production code matches the contract. One blocking finding, in a test.

## Blocking findings

1. `lib/aoe4-build-order/guides/cli-run.test.ts:160` (with `:154`) - test - The assertion `expect(summaryUnder(root)).toBe(before)` is meant to prove the script leaves the repo's `data/` alone, but it compares file contents. When the repo already holds a current `summary.json`, a script that also writes into the repo writes the same text, so the assertion passes.
   - Why it matters: it can fail today only because no `summary.json` is committed. SGS-284 commits that file with a test that it equals a fresh `summarizeGuides`, so from then on the contents are always the same and this check can never fail. It is also dead in any checkout where someone has run `--write`. common.md, Tests: a test whose meaning depends on the data must not keep passing while it checks nothing.
   - Reproduced in the scratch, with `scripts/guide-check.ts:9` changed to write both the working-directory path and the repo path:
     - no `summary.json` in the repo: fails at line 160, as the implementer recorded;
     - the current `summary.json` present: 1 passed. The implementer's record notes the same survival and handled it by deleting the file.
   - Direction: compare the file's modification time instead of its contents (exact lines under Required fixes). I ran that version. With the break it fails on the assertion both with the file present and with it absent; without the break it passes in both states.

## Acceptance criteria

1. `reportLines` lines, order, labels, signs, unreached, problems: pass. `report.ts:22-28,56-63`; `report.test.ts:30` (whole text, both signs, unreached, two problems, unsorted input, slugs out of alphabetical order).
2. Guide and kind lines: pass. `report.ts:30-53`; `report.test.ts:50`. Each of the five named wrong versions has a recorded failing break.
3. Exit 0 and each single cause of exit 1: pass. `cli-run.ts:43-45,78`; `cli-run.test.ts:51-54`, with statuses and problem counts asserted first.
4. `--guide` runs, reports and judges one guide: pass. `cli-run.ts:60`; `cli-run.test.ts:68-75`.
5. Exit 2 cases: pass. `cli-run.ts:21-41,59-61`; `cli-run.test.ts:77-91`.
6. Summary file writing: pass. `cli-run.ts:70-77`; `cli-run.test.ts:95-116`.
7. `summarizeGuides`: pass. `summary.ts:18-41`; `summary.test.ts:12-29`.
8. Own civ's data, same output on a second run: pass. `cli-run.ts:64-68`; `cli-run.test.ts:124-133`.
9. Script run as a process: the behavior passes. The test's "without touching the repo's `data/`" part fails on finding 1. Status, stdout, the file under the working directory and the `package.json` script are checked.
10. Docs: pass. README.md, the library README and ARCHITECTURE.md cover every item listed in Scope.
11. Invariants: pass, below.

## Invariants touched

- A1: holds. No game number in the new code; `patch` comes from `data.source.patch` and guides run on `loadGameData(civ)`.
- A2: holds. The engine is not changed.
- A3: holds. No clock or random value; the sort by `at` is stable.
- spec-checklist (Contracts, Scope, Naming, A1 to A3): all hold. Names match design/M21.md. `compare.ts` changes only by exporting `UNITS`, so the kind-to-unit map is not copied. No `summary.json` is committed.

## Checks run

- `commands.lint` (`tsc --noEmit`, `lint:dup`): clean, 0 clones.
- `npm test`: 5145 passed, 2 skipped (the accepted live Blob skips).
- `npx next build`: passed.
- The command on the stored guide: exit 1 (Feudal 4:00 against 4:23), readable report. `--write` in the repo wrote only `summary.json`. `--guide nope` exits 2. `--write` from a directory without the data folder prints the ENOENT error.
- `mutation-items.py check`: exit 0, nothing printed. Claim rows read against the test names: each failing line is an assertion that checks its claim. The gap in finding 1 is the state the break ran in, not a missing row.
- Pre-existing test edit: `compare.test.ts` only moves helpers to `guides/test-helpers.ts`. No assertion, row or test changed.
- Doc claims: each one in the implementer's list holds against the code.

## Bot reconciliation

No review bot configured.

## Non-blocking notes

- Two unused imports come from this diff: `editGameData` at `cli-run.test.ts:11`, and `buildOrder` at `compare.test.ts:4`, left behind when `guideOf` moved. The linter does not check this, and other files on main have the same. Worth removing in the same rework.
- `cli-run.test.ts:137` takes the repo root from `process.cwd()`; the sibling `search/cli-run.test.ts:388` uses `import.meta.dirname`.

## Coverage

- All 14 changed files reviewed, with `search/cli-run.ts`, `scripts/build-search.ts`, `search/cli-run.test.ts`, `compare.ts`, `guides.ts` and `format-time.ts` as siblings or callees.
- UI inspection: not applicable, no UI changes. No acceptance tests were run.
- No REVIEW.md in the repo.

## Required fixes

- [ ] lib/aoe4-build-order/guides/cli-run.test.ts:160 - Compare the repo file's modification time, not its contents. Add `statSync` to the `node:fs` import, replace line 154 with the first two lines below, and replace line 160 with the third:
  ```ts
  const writtenAt = () => statSync(path.join(root, SUMMARY_PATH), { throwIfNoEntry: false })?.mtimeMs
  const before = writtenAt()
  expect(writtenAt()).toBe(before)
  ```
  It must fail on this break: `scripts/guide-check.ts:9` `writeFile` also writes `new URL('../' + path, import.meta.url)`. Run the break in two states. With no `summary.json` in the repo, the value goes from `undefined` to a time. With a current `summary.json` already there (run `npm run guide-check -- --write` first), it goes from the old time to a later one. Record both, and delete the file afterwards. `summaryUnder` is then called only for the temporary directory.

## Verdict
verdict: REQUEST_CHANGES
tip: 50fecffa1e30bba412700de222c7c2f600a52640
text-only: no
