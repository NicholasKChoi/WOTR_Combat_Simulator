# SGS-283 review (after rework 1)

- Branch `sgs-283-guide-check-command`, tip `a111d687bd22c70962714a58fae1632bd1100772`, base `origin/main` (`8c3cc32`, still the tip of main). Full review of the whole branch.
- The code matches the contract and the one finding of the previous review is fixed.

## Blocking findings

None.

## Required fix from the previous review

Landed as directed. `cli-run.test.ts:154-155` reads the repo `summary.json` modification time, `:161` compares it, `statSync` is imported, and `summaryUnder` is called only for the temporary directory. The implementer records the break failing at `:161` in both states (file absent, and a current file present). I ran the unbroken test file with a current `summary.json` in the repo and it passes. The rework changes nothing else except removing two unused imports the previous review noted.

## Acceptance criteria

1. `reportLines` lines, order, labels, both signs, unreached, every problem line: pass. `report.ts:22-28,56-63`; `report.test.ts:29-47`.
2. Guide and kind lines: pass. `report.ts:30-53`; `report.test.ts:49-69`. Each of the five named wrong versions has a recorded failing break.
3. Exit 0, and each single cause of exit 1: pass. `cli-run.ts:43-45,78`; `cli-run.test.ts:50-64`, which first asserts the statuses and problem count of each guide.
4. `--guide` runs, reports and judges one guide: pass. `cli-run.ts:60`; `cli-run.test.ts:68-75`.
5. Exit 2 cases: pass. `cli-run.ts:22-41,59-61`; `cli-run.test.ts:77-91`. Also seen on the real command with `--guide nope`.
6. Summary file writing: pass. `cli-run.ts:70-77`; `cli-run.test.ts:94-117`.
7. `summarizeGuides`: pass. `summary.ts:18-41`; `summary.test.ts:12-29`.
8. Own civ's data, same output on a second run: pass. `cli-run.ts:64-68`; `cli-run.test.ts:124-133`.
9. Script run as a process: pass. `scripts/guide-check.ts`; `cli-run.test.ts:153-173`. Status, stdout, the file under the working directory, the repo's `data/` left alone, and the `package.json` script are all checked.
10. Docs: pass. `README.md`, `lib/aoe4-build-order/README.md` and `ARCHITECTURE.md` cover every item listed in Scope, and each added sentence holds against the code.
11. Invariants: pass, below.

## Invariants touched

- A1: holds. No game number in the new code; guides run on `loadGameData(civ)` and `patch` is `data.source.patch`.
- A2: holds. The engine is not changed.
- A3: holds. No clock or random value in the command; the sort by `at` is stable.
- spec-checklist (Contracts, Scope, Naming, A1 to A3): all hold. Names match design/M21.md. `compare.ts` only exports `UNITS`, so the kind-to-unit map is not copied. No `summary.json` is committed.

## Checks run

- `commands.lint` (`tsc --noEmit`, `lint:dup`): clean, 0 clones.
- `npm test`: 5145 passed, 2 skipped (the accepted live Blob skips).
- `npx next build`: passed.
- The command on the stored guide: exit 1 (Feudal 4:00 against 4:23), readable report. `--guide nope`: exit 2. `--write`: exit 1, wrote only `summary.json` with the expected fields; I deleted it from the scratch.
- `mutation-items.py check` over the full range with both implementer reports: exit 0, nothing printed. The claim rows were read against the test names; each failing line is an assertion that checks its claim. The rework shifted lines only from `cli-run.test.ts:153` on, and report 5 has fresh rows for those.
- Pre-existing test edits: `compare.test.ts` only moves helpers to `guides/test-helpers.ts` and drops an unused import. No assertion, row or test changed.

## Bot reconciliation

No review bot configured.

## Non-blocking notes

- `lib/aoe4-build-order/README.md`, "Test support", lists the test-only helper files but not the new `guides/test-helpers.ts`. The sentence there is not made false, and the ticket's Docs list does not name it.
- `cli-run.test.ts:137` takes the repo root from `process.cwd()`; the sibling `search/cli-run.test.ts` uses `import.meta.dirname`. Vitest runs from the root, so it works.

## Coverage

- All 14 changed files reviewed, with `search/cli-run.ts`, `scripts/build-search.ts`, `search/cli-run.test.ts`, `guides.ts` and `format-time.ts` as siblings or callees.
- UI inspection: not applicable, no UI changes. No acceptance tests were run. I ran no mutations; the break results are the implementer's record.
- The repo has no REVIEW.md. The `LSP` tool was not available.

## Verdict
verdict: APPROVE
tip: a111d687bd22c70962714a58fae1632bd1100772
