# SGS-250 review 10

- Branch `sgs-250-example-search-templates`, tip `ae435297cb34c21d3af7e7d9718915bab6d56a68`, base `origin/main`. Full-range review after Rework 1 (review 8 bounced `0b9258f`; no gate has passed a tip).
- Scratch: `worktrees/review-sgs-250-example-search-templates`, removed after this report.
- Diff: four files. Two new templates, the new `lib/aoe4-build-order/search/examples.test.ts`, and `data/aoe4-build-order/README.md`. The rework commit `ae43529` touches only the test file (import line, `simulatedText`, one comment) and one README line.

## Blocking findings

None.

## Rework 1 Required fixes (review 8)

1. `examples.test.ts:145`: last-value claim row. **Landed.** Implementer report 9 has the row `143 NEW ... ends a list (last value)`. It is keyed at the test item's line 143, which is line 145 shifted by the two-line `simulatedText` change. The break is the one review 8 dictated, T1 `at {F+3+W-(W/24)*(F+3+W)} vils ...`. It fails line 149 with `W=24: expected false to be true`, which is the item's own parser-acceptance assertion.
2. `examples.test.ts:229`: early-side TC2 claim row, and claim rows keyed at test lines. **Landed.** The row is `227 NEW early side`. The break cuts the town-center cost in the scratch's `english.json` (wood 400 to 100, stone 300 to 0). That puts `startedAt` at about 228 s, and line 229 fails with `expected 66.6 to be less than or equal to 30`. The report also records that the reorder candidate did not move placement below 265 s. Every claim row is now keyed at its test item's line (124, 133, 137, 143, 154, 162, 169, 174, 183, 187, 205, 213, 221, 227, 232), and those match the `test` lines `mutation-items.sh` prints.
3. `examples.test.ts:89`: `inputsFor`. **Landed.** `simulatedText` passes `inputsFor(ENGLISH, { durationSeconds: 1200 })` straight to `simulateBuildOrder`. `resolveSimInputs` is no longer imported, and `inputsFor` is imported from `../test-helpers` (`test-helpers.ts:60-66`). This is the same resolve-then-throw behavior as before.
4. `examples.test.ts:26` (text). **Landed verbatim:** `    // Latest Feudal time in seconds the template's '#search age 2 by' line allows.`
5. `data/aoe4-build-order/README.md:206-207` (text). **Landed verbatim.** The kept facts are all still there: the push and attack notes, the houses, and "as in the prebuilt build". The new fact is true. `builds/english-1tc-council-hall.json:312` has `"tech": "fertilization"`, README line 178 calls it the guide's Castle tech, and neither template has a `fertilization` line.

## Acceptance criteria

1. Files exist and parse; directives, deadlines (280 and 315 s), hole names and grids. **pass**: test 124 (lines 125-130), and I read both templates against Scope 1 and 2.
2. Hand-best point is in its hole lists and accepted through the budget-1 `searchBuilds` path. **pass**: lines 138 and 140. The message carries the rejection.
3. Guide start values. **pass**: line 134. The literals are the ticket's: `{F 7, W 18, B 240, R 6, farms 4, barracks 1}` and `{F 10, S 4, D 8, B 420, W 14, R 6, farms 6, barracks 1, R2 4}`. They differ from the hand-best point in F and W (1TC) and in F, S and D (2TC).
4. 2TC stone miners per `S`. **pass**: lines 208-210 check the count `S-1`, `completed`, and a peak equal to `S`. The body has `move {S-1} sheep to stone`, and the wood rally is at `{F+3}` = F+G+1.
5. Reference check. **pass**: lines 176-180. `start.score ?? -Infinity` covers a rejected start. The `optimize.ts` budget-1 break is on record.
6. Count holes, first and last values, largest tail within the step bound. **pass**: lines 148-149 and 159. The last-value row is now on record.
7. Tail length at the hand-best point and at the search best. **pass**: lines 171 and 184, with `findLast` over non-reaction source steps.
8. Skip suffix, and the stone-to-wood line before TC2. **pass**: lines 165-166 and 217-218.
9. 1TC Feudal by 4:40. **pass**: line 188.
10. 2TC guide checks. **pass**: lines 222, 229 and 237. Both sides of both windows are on record.
11. Time bound. **pass**. My run of `examples.test.ts` alone took 26.1 s for the 1TC search test and 33.0 s for the 2TC one, both at budget 400 under a 60 s timeout. The implementer recorded 26.1 s and 31.6 s. The shipped `#search budget 1500` is unchanged.
12. README file table and per-example entries, with no measured results. **pass**. The file-table row and both entries are present. The 1TC "Not expressed" list is now accurate, and the 2TC list matches Scope 2. No score, best or measured Feudal time is stated.
13. Existing tests, tsc, lint:dup and npm test. **pass**. No pre-existing test is edited. `npx tsc --noEmit && npm run lint:dup` is clean (0 clones). `npm test` passes 120 files with 1 skipped, and 3933 tests with 2 skipped (the known `BLOB_LIVE` skip). Nothing under `lib/aoe4-build-order/search/` changes except `examples.test.ts`.
14. No INVARIANTS.md regressions. **pass** (below).

## Invariants touched

- A1 (game numbers only from versioned data): holds. The templates hold hand-tuned triggers and counts, not engine costs or rates, and the README row says so. The rework changes no template.
- A3 (determinism): holds. The search runs at seed 1. The test uses no clock and no RNG.
- A2: not touched. No engine code changes.

## Mutation record check

- `mutation-items.sh <scratch> origin/main` gives `at ae435297cb34c21d3af7e7d9718915bab6d56a68 dc8904cf60bc6724`, the same hash implementer report 9 quotes. No acceptance-test report exists for this ticket.
- Every assertion item the script prints (125-130, 134, 140, 148, 159, 165, 171, 176, 178, 180, 184, 188, 208-210, 217, 218, 222, 229, 237) has a row in report 9 whose failing line is its own. The loop assertions the script does not print (138, 149, 166) also have rows.
- Each test item's name claims have claim rows with matching failing assertions. Both window sides are covered for 221 and 227, and all of zero, first and last values for 143.

## Bot reconciliation

No `reviewBot` CLI or rules file is configured, so there is nothing to reconcile.

## Non-blocking notes

- `examples.test.ts:236-237` (carried from review 8): if no sample falls at or after `placed + 30`, `peak([])` is `-Infinity` and the check passes vacuously. Today line 229 pins `placed` near 295 s in a 1200 s run, so samples exist. A guard `expect(after.length).toBeGreaterThan(0)` would make the test stand alone.
- `examples.test.ts:60, 222, 229` (carried): the guide-times citation sits above `start:`, while the 285 and 295 literals live in the 2TC-only describe. A row field such as `guide: { feudal: 285, townCenter: 295 }` would sit them next to their citation, as Scope 3 suggests.
- `examples.test.ts:89`: the test's own simulations use `durationSeconds: 1200`, not `template.durationSeconds`. Those are equal today, and line 126 asserts it.
- README file-table row: "the runner ... read" refers to the CLI from the parallel runner ticket, which is not on `main` yet. Scope 4 dictated that text.

## Coverage

- Files reviewed: all four, in full, at the tip. I also read the rework delta `0b9258f..ae43529`. Siblings and helpers checked: `lib/aoe4-build-order/test-helpers.ts:60-66` (`inputsFor`), `lib/aoe4-build-order/builds.test.ts` (the `node:fs` data-dir pattern) and `lib/aoe4-build-order/search/optimize.test.ts` (layout). Review 8's full-range reading of the templates and grammar stands; the rework changed neither template.
- Commands run: lint (`tsc` plus `lint:dup`), `examples.test.ts` alone (verbose, for the durations), and the full `npm test`. I ran no mutations.
- UI inspection: not run, because the diff changes no UI. REPO.md "Every diff" asks for `next build` and for touched pages to be loaded. No page is touched. The rework changes only a test file and one README line, and `tsc` covers the test file. I did not run `next build`.
- REPO.md Review checklist: I applied "Every diff" and "AoE4 build order". No copied helper remains: the `inputsFor` copy is gone. No other section's paths are touched.
- Not verifiable here: the guide pages themselves. I checked the README against the ticket's guide facts and the prebuilt build JSON.

## Verdict

verdict: APPROVE
tip: ae435297cb34c21d3af7e7d9718915bab6d56a68
