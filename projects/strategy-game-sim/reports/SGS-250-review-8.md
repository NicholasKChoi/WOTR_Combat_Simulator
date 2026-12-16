# SGS-250 review 8

- Branch `sgs-250-example-search-templates`, tip `0b9258fbeea18026080e7f6bd8c5697821985b84`, base `origin/main`. First review (full range).
- Scratch: `worktrees/review-sgs-250-example-search-templates` (removed after this report).
- Diff: four files (two new templates, `lib/aoe4-build-order/search/examples.test.ts` new, `data/aoe4-build-order/README.md`). No other file under `lib/aoe4-build-order/search/` changes.

## Blocking findings

1. `lib/aoe4-build-order/search/examples.test.ts:145`, `:229` - test - the implementer's mutation record has no claim row for two name claims. (a) Line 145 "expands to text the parser accepts at every hole value that writes a count or ends a list": the record has rows for the zero value and the first value (both at 151), but none for the last value, which the test and criterion 6 ("at its first and at its last value") check. (b) Line 229 "places the second town center within 30 s of 4:55": the only row is `@8:00 build town-center` (the late side). Criterion 10 says "within 30 s ... on both sides", and the record does give the Feudal window two rows (224 upper and lower side), but gives the TC2 window none for the early side, so a one-sided `placed - 295 <= 30` would pass every recorded break. Also, the record keys every claim row by an assertion line (127, 140, 151, 210 and so on). None is keyed by its test item's own line (126, 139, 145, 207 and so on), which is how `mutation-items.sh` prints them. Why it matters: a name claim with no failing break is unverified coverage. Direction: add the two claim rows, keyed at the test lines. For (a), one break that fails only at a hole's last value: T1 `at {F+3+W-(W/24)*(F+3+W)} vils build farm from wood then farm x8`. It writes `at 0 vils` only at `W=24`. The start value `W 18` and the hand-best value `W 16` are unaffected, so the paste check passes. It should fail line 151 with `W=24`. For (b), use a break that places TC2 more than 30 s before 4:55 in the search best and fails line 231. Candidates: a lower town-center cost in the scratch's game data, or the `build town-center` line moved ahead of `build lumber-camp` and the stone-to-wood move. If no break can move placement below 265 s, record that and the reason.

2. `lib/aoe4-build-order/search/examples.test.ts:89-90` - convention - `simulatedText` copies `inputsFor` from `lib/aoe4-build-order/test-helpers.ts:60-66` (`resolveSimInputs`, then throw on `ok === false`, then `.inputs`). The file already imports `ENGLISH` from that module. Why it matters: REPO.md's AoE4 review checklist makes a helper copied from another `lib/aoe4-build-order/` module blocking, because past copies drifted. Direction: in `simulatedText`, replace the two `resolved` lines with `inputsFor(ENGLISH, { durationSeconds: 1200 })`, passed straight to `simulateBuildOrder`. Import `inputsFor` from `../test-helpers` and drop the `resolveSimInputs` import.

3. `lib/aoe4-build-order/search/examples.test.ts:26` - contract (text) - the comment says the deadline is "the guide's, plus its tolerance when the guide gives one". For 1TC that is false. The 280 s comes from the template's `#search age 2 by 4:40` (the design's header example and the hand search's limit). The aoeivbuilds 259 guide has the landmark producing longbowmen at 4:29 (data README, `english-1tc-council-hall` entry), so its Feudal is not 4:40. Facts kept: latest Feudal time, in seconds, the template allows. Fact dropped (the defect): that the value is the guide's. Replacement, verbatim:
   `    // Latest Feudal time in seconds the template's '#search age 2 by' line allows.`

4. `data/aoe4-build-order/README.md:206-207` - contract (text) - "Not expressed: ... and the guide steps after 7:30." The same README (line 167) says the guide "covers the first 7:30", so the guide has no steps after 7:30, and this sentence lists nothing real. One guide step the template really does not express: the guide's Castle tech `fertilization` (README line 178, "the guide's Castle tech `fertilization` is kept"). The 1TC template researches only `wheelbarrow`, `double-broadax` and `horticulture`. Facts kept: the push and attack notes, the houses, "as in the prebuilt build". Fact dropped (the defect): "the guide steps after 7:30". Replacement for the text `Not expressed: the guide's push and attack notes and houses (as in\n  the prebuilt build), and the guide steps after 7:30.`, verbatim:
   ```
   Not expressed: the guide's push and attack notes and houses (as in
     the prebuilt build), and the guide's Castle tech `fertilization`.
   ```

## Acceptance criteria

1. Files exist and parse; directives, deadlines, hole names and grids. **pass**: test 126/132 passes, and I read both files against Scope 1 and 2.
2. Hand-best in the lists and accepted through the budget-1 path. **pass** (lines 140, 142; the message carries the rejection).
3. Guide start values. **pass**: line 136 equals the literals, which are the ticket's and differ from the hand-best in F, W (1TC) and F, S, D (2TC).
4. 2TC stone miners per `S`. **pass** (lines 207-212; count `S-1`, `completed`, peak equals `S`). The body has `move {S-1} sheep to stone` and the wood rally at `{F+3}` = F+G+1.
5. Reference check (start below hand-best, then best >= hand-best). **pass** (lines 176-183; `start.score ?? -Infinity` covers the rejected-start case; the `optimize.ts` budget-1 break is on record).
6. Count holes, first and last values, largest tail. **pass** on the code. `textToBuildOrder` enforces `SIM_INPUT_BOUNDS.steps.max` through `stepsSchema` (`schema.ts:475-479`), so parse acceptance at farms 6 and barracks 3 checks the bound, and the record's `#repeat 80` break failed line 161. The last-value claim lacks a record row (finding 1).
7. Tail length at hand-best and at search best. **pass** (`findLast` over steps whose source is not a reaction; lines 173, 186).
8. Skip suffix and the stone-to-wood line before TC2. **pass** (lines 164-169, 215-221).
9. 1TC Feudal by 4:40. **pass** (line 190).
10. 2TC guide checks. **pass** on the run (lines 224, 231, 239). The early side of the TC2 window lacks a record row (finding 1).
11. Time bound. **pass**. My run of `examples.test.ts` alone: 1TC search test 27.0 s, 2TC 31.5 s, both at budget 400 under a 60 s timeout. The implementer recorded 27.8 s and 33.4 s. The shipped `#search budget 1500` is unchanged.
12. README file table and per-example entries, no measured results. **fail**: the 1TC entry's unexpressed-steps list is wrong (finding 4). The 2TC entry matches the ticket's Scope 2 list and the template.
13. Existing tests, tsc, lint:dup, npm test. **pass**: no pre-existing test edited; `npx tsc --noEmit && npm run lint:dup` clean (0 clones); `npm test` 120 files passed, 1 skipped, 3933 tests passed, 2 skipped.
14. No INVARIANTS.md regressions. **pass** (below).

## Invariants touched

- A1 (game numbers only from versioned data): holds. The templates hold hand-tuned triggers and counts copied from the hand search (`farms*37`, `wood >= 150`, `food >= 400`, `stone >= 300`). They are build text, not engine costs or rates, and the README file-table row says so.
- A3 (determinism): holds. The search runs at seed 1 through `searchBuilds`. The test uses no clock or RNG.
- A2: not touched. No engine code changes.

## Mutation record check

- `mutation-items.sh <scratch> origin/main` on the full range gives `at 0b9258fbeea18026080e7f6bd8c5697821985b84 beb4cb0ca9aa86ad`, the same as the hash in implementer report 7. No acceptance-test report exists for this ticket.
- Every assertion item the script prints (127-132, 136, 142, 150, 161, 167, 173, 178, 180, 182, 186, 190, 210-212, 219, 220, 224, 231, 239) has a row whose failing line is its own.
- Claim gaps and row keying: finding 1.

## Bot reconciliation

No `reviewBot` CLI or rules file is configured. Nothing to reconcile.

## Non-blocking notes

- `examples.test.ts:238-239`: if no sample falls at or after `placed + 30`, `peak([])` is `-Infinity` and the stone check passes without checking anything. Today the TC2 placement test pins `placed` near 295 s, so samples exist. A `expect(after.length).toBeGreaterThan(0)` guard would make the test stand alone. The implementer removed such a guard as unbreakable, but a T2 `@19:45 build town-center` break would fail it.
- `examples.test.ts:60, 224, 231`: Scope 3 asks for the 2TC guide times as row data next to their citation. The citation sits on the row above `start:`, while the `285` and `295` literals are in the 2TC-only describe at lines 224 and 231, so the comment reads as if it described the start values. Suggest a row field such as `guide: { feudal: 285, townCenter: 295 }` beside the comment.
- `examples.test.ts:89`: the test's own simulations use `durationSeconds: 1200`, not `template.durationSeconds`. That is equal today (asserted at line 128). Passing the template's value would keep them tied to the optimizer's runs (`optimize.ts:90`).
- `data/aoe4-build-order/README.md` file-table row: "the runner ... read" refers to the CLI from the parallel ticket, which is not on `main` yet. Scope 4 dictated the text, so it becomes true once that ticket merges.

## Coverage

- I read all four files in full. Siblings compared: `lib/aoe4-build-order/builds.test.ts:13` (the `node:fs` / `new URL` data-dir pattern, which the diff matches), `lib/aoe4-build-order/search/optimize.test.ts` (4-space indent, the `parsed` helper pattern, matched), and `lib/aoe4-build-order/test-helpers.ts` (finding 2).
- Checked the template grammar for `@{B}`: `template.ts:283, 519` writes m:ss for a hole after `@`. Also checked the optimizer's start-first evaluation (`optimize.ts:97`) and its sim inputs (`optimize.ts:90`).
- Ran lint, `examples.test.ts`, and the full `npm test`. I ran no mutations, per the instructions.
- UI inspection: not run, because the diff changes no UI. REPO.md "Every diff" asks for `next build` and touched pages. No page is touched, and the implementer recorded `npx next build` passing. I did not run the build.
- REPO.md Review checklist: I applied "Every diff" and "AoE4 build order". No other section's paths are touched.
- Not verifiable here: the guide pages themselves. I checked the README against the ticket's guide facts and the existing prebuilt-build entry.

## Required fixes

- [ ] lib/aoe4-build-order/search/examples.test.ts:145 - Add a claim row, keyed at 145, for the "ends a list" last-value case. Example break: T1 `at {F+3+W-(W/24)*(F+3+W)} vils build farm from wood then farm x8` (writes `at 0 vils` only at `W=24`), failing line 151.
- [ ] lib/aoe4-build-order/search/examples.test.ts:229 - Add a claim row, keyed at 229, for the early side of the 30 s TC2 window: a break that puts the search best's TC2 `startedAt` below 265 s, failing line 231. Candidates: a lower town-center cost in the scratch's game data, or `build town-center` moved ahead of `build lumber-camp` and the stone-to-wood move. Also key each existing claim row at its test item's line.
- [ ] lib/aoe4-build-order/search/examples.test.ts:89 - Replace the `resolveSimInputs` call and its `ok === false` throw with `inputsFor(ENGLISH, { durationSeconds: 1200 })` from `../test-helpers`, and drop the `resolveSimInputs` import.
- [ ] lib/aoe4-build-order/search/examples.test.ts:26 - (text) Replace the comment line with, verbatim:
  `    // Latest Feudal time in seconds the template's '#search age 2 by' line allows.`
- [ ] data/aoe4-build-order/README.md:206 - (text) Replace `Not expressed: the guide's push and attack notes and houses (as in` / `  the prebuilt build), and the guide steps after 7:30.` with, verbatim:
  `Not expressed: the guide's push and attack notes and houses (as in`
  `  the prebuilt build), and the guide's Castle tech `fertilization`.`

## Verdict

verdict: REQUEST_CHANGES
tip: 0b9258fbeea18026080e7f6bd8c5697821985b84
text-only: no
