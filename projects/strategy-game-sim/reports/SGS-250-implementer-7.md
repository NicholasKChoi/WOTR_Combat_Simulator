# SGS-250 implementer report 7

- Ticket: SGS-250 (example search templates)
- Branch: `sgs-250-example-search-templates`, base `origin/main` (994c6eb)
- Tip: `0b9258fbeea18026080e7f6bd8c5697821985b84` (one commit, not pushed)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-250-example-search-templates`

## Files touched

- `data/aoe4-build-order/search/english-1tc-council-hall.search.txt` (new): 1TC template; start `{F 7, W 18, B 240, R 6, farms 4, barracks 1}`, tail `#repeat 60`.
- `data/aoe4-build-order/search/english-2tc-abbey.search.txt` (new): 2TC template; start `{F 10, S 4, D 8, B 420, W 14, R 6, farms 6, barracks 1, R2 4}`, stone miners as one rallied plus `move {S-1} sheep to stone`, wood rally at `{F+3}`, tail `#repeat 60`.
- `lib/aoe4-build-order/search/examples.test.ts` (new): `describe.each` over both examples plus a 2TC-only describe.
- `data/aoe4-build-order/README.md`: file-table row for `search/<slug>.search.txt` and a "Search templates" section with one entry per example (guide, start values, unexpressed guide steps). No measured results.

No file under `lib/aoe4-build-order/search/` other than `examples.test.ts` changed. No pre-existing test edited.

## Tests

- `examples.test.ts`: 27 pass (13 per example, plus 3 stone-miner rows, the stone-to-wood move test, and the three 2TC guide-check tests).
- Full `npm test`: 120 files passed, 1 skipped (the known live-blob skip); 3933 tests passed, 2 skipped.
- Invariants encoded: A1 (the template holds build tuning only; the data README says so), A3 (the guide checks run `searchBuilds` at seed 1, which is deterministic).
- Time bound (criterion): each example's search test sets `{ timeout: 60_000 }` and `budget: 400`, below the shipped `#search budget 1500`, which a 1500 run exceeded: about 90 s for 1TC and 115 s for 2TC.

| example | budget | measured duration (search test, includes the hand-best and start scoring) |
|---------|--------|---|
| 1TC Council Hall | 400 | 27.8 s |
| 2TC Abbey of Kings | 400 | 33.4 s |

At budget 400, seed 1, the results met every criterion. In the earlier exploration (budget 900): 1TC first reached the hand-best score at candidate 12, with the hand-best score 29472.99 (the hand search's own printed 29472); 2TC first reached it at candidate 2, and its best (score 33595.7, Feudal 299.16 s) was found at candidate 702. The 400-budget 2TC best still passed the Feudal, TC2 and stone guide checks, so no start value or tolerance was changed and nothing is a blocker.

Test outline (each `it` is per example row unless noted):
- directives and grids, literal start values, hand-best inside each template list and accepted (the failure message carries the rejection), expansion accepted at every hole's 0, first and last value, largest tail accepted by `textToBuildOrder`, skip suffix on every `when food >= 400 move` line, tail not exhausted at the hand-best point and at the search best, start strictly below hand-best (or rejected) and search best at least the hand-best score, Feudal at or before the template deadline.
- 2TC only: stone miners per `S` (move count `S-1`, `completed`, peak `gatherers.stone` equals `S`), stone-to-wood move before the town-center step, Feudal within 30 s of 4:45, TC2 `startedAt` within 30 s of 4:55, `floating.stone` at most 50 from 30 s after TC2. The 2TC guide times carry a comment citing macromindgg english-2-tc, Patch 17.0, updated 30 Nov 2026.

## Doc claims

- README "Search templates" section: "Each file in `search/` is a build-search template. Its `= v` start values transcribe a public guide build ... the start values are not the best point a hand search found." Source: `#search hole ... = v` lines in the two files, and the ticket's Start values section.
- README "`F 10` puts the first stone villager at the guide's 13th": `at {F+2} vils rally ... -> stone` in `english-2tc-abbey.search.txt`; rallying at 12 vils routes villager 13.
- README file-table row: "hand-tuned build parameters (villager counts, times, loop counts), not game data": the holes are `F W B R farms barracks D S R2`.
- README "the template moves them to wood at 300 banked stone": `when stone >= 300 move all stone to wood` in the 2TC file.
- README list of unexpressed guide steps: copied from the ticket's Scope 2; the 1TC "guide steps after 7:30" comes from the existing `english-1tc-council-hall` entry ("covers the first 7:30").
- Test comment: "macromindgg english-2-tc (Patch 17.0, updated 30 Nov 2026): Feudal at 4:45, TC2 placed at 4:55, both +-30 s." Source: the ticket's Scope 2 guide facts.
- Test comment "Grid of every hole in declaration order": the `holes` field of `EXAMPLES`.

## Pinned outputs

- None pinned from engine output. The hand-best points are the ticket's literals.

## Mutation checks

`mutation-items.sh` run the table was built from: `at 0b9258fbeea18026080e7f6bd8c5697821985b84 beb4cb0ca9aa86ad`. An earlier table pass was at `8ac364ae375bedd5`. Between the two only the assertion at line 140 changed, and I re-ran its breaks at the final text. Items whose line numbers shifted only were re-run on the final tip.

Ran in the `mutate-sgs-250` scratch (created with `checkout.sh scratch ... mutate-sgs-250 sgs-250-example-search-templates sgs-250-example-search-templates`, provisioned by `link-node-modules.sh .` through `run.sh`; no codegen is set). The scratch was removed. `tree-record.sh` on the task checkout before and after gave `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times, with an empty status listing (clean tree), so they match.

In "T1/T2" below, T1 is the 1TC template file and T2 the 2TC one. Failing lines are in `examples.test.ts`.

| item (file:line) | break | failing line |
|---|---|---|
| 127 name | T1 name text changed | 127 |
| 127 name | T2 name text changed | 127 |
| 128 duration | T1 `duration 21:00` | 128 |
| 129 score | T1 `score research` | 129 |
| 129 float | T1 `float weight 3` | 129 |
| 130 age | T1 `age 2 by 4:50` | 130 |
| 130 age | T2 `age 2 by 4:40` | 130 |
| 130 stall | T1 `stall 100s` | 130 |
| 131 budget | T1 `budget 1400` | 131 |
| 132 grids | T1 `W 4..22 step 2` | 132 |
| 132 grids | T2 `R2 0,2,4,6` | 132 |
| 136 start | T1 `F ... = 8` | 136 |
| 136 start | T2 `D 4..8 = 7` | 136 |
| 140 hand-best inside lists (claim) | T1 `W` list without 16 | 140 |
| 140 | T2 `D 4,5,6,8` | 140 |
| 142 hand-best accepted (claim; also 178 for the same break) | T1 `age 2 by 4:20` | 142 |
| 142 | T2 `age 2 by 4:50` | 142 |
| 150 expansion ok | T1 farm trigger `+F/(F-5)` (divide by zero at F=5) | 150 |
| 150 | T2 mill trigger `+F/(F-6)` | 150 |
| 151 zero value (claim) | T1 `#if R >= 0` (writes `move 0`) | 151 |
| 151 zero value | T2 `#if R2 >= 0` | 151 |
| 151 zero value | T2 `#if R >= 0` | 151 |
| 151 first value (claim) | T1 `at {F-5} vils rally` (`at 0 vils` at F=5) | 151 |
| 151 first value | T2 `move {S-3} sheep` (count 0 at S=3) | 151 |
| 161 largest tail | T1 `#repeat 80` (over 1000 steps at farms 6, barracks 3) | 161 |
| 161 | T2 `#repeat 80` | 161 |
| 167 skip lines exist | T1 `when food >= 401` | 167 |
| 167 | T2 `when food >= 401` | 167 |
| 168 skip suffix | T1 suffix removed from every line | 168 |
| 168 | T2 suffix removed from every line | 168 |
| 168 | T2 suffix removed from the R2 line only | 168 |
| 173 tail at hand-best | T1 `#repeat 1` | 173 |
| 173 | T2 `#repeat 1` | 173 |
| 178 hand-best accepted | T1 `age 2 by 4:20` | 178 |
| 180 start below hand-best (claim) | T1 farm trigger `+(F-7)*(F-7)*60` (hand F=8 delayed) | 180 |
| 180 | T2 mill trigger `+(F-10)*(F-10)*6` (hand F=7 delayed) | 180 |
| 182 search reaches hand-best (claim; the rejected alternative is "the start is the best") | `optimize.ts` `options.budget ?? template.budget` replaced by `1`, so the search returns the start point | 182 for both examples |
| 186 tail at search best | T1 `#repeat 3` | 186 |
| 186 | T2 `#repeat 3` | 186 |
| 190 Feudal by deadline | T1 `age 2 by 6:00` | 190 |
| 190 | T2 `age 2 by 7:00` plus `abbey-of-kings with 1` (later Feudal) | 190 |
| 210 moved count `S-1` (claim) | T2 `move {S}`, all three rows | 210 |
| 210 rows | T2 `move {S-1-(5-S)/2}` (row S=3 only) | 210 |
| 210 | T2 `move {S-1-(S-3)*(5-S)}` (row S=4 only) | 210 |
| 210 | T2 `move {S-1-(S-3)/2}` (row S=5 only) | 210 |
| 211 move completed | T2 `at 150 vils move ...` (never armed) | 211 |
| 212 peak = S (claim: one rallied) | T2 wood rally at `{F+2+S}` vils (the `twoTC` form) | 212 |
| 219 move line present | T2 line deleted | 219 |
| 220 move before the town-center step | T2 line moved after `produce villager from town-center#1` | 220 |
| 224 Feudal within 30 s of 4:45 (upper side) | T2 `age 2 by 7:00` plus `abbey-of-kings with 1` | 224 |
| 224 (lower side) | `construction.ts` `constructionSeconds` divided by 4 (Feudal about 170 s) | 224 |
| 231 TC2 placement | T2 `@8:00 build town-center ...` | 231 |
| 239 stone float | T2 `when stone >= 300 move all stone to wood` deleted | 239 |

Mutation-driven changes to the test: removed an `expect(example.start).not.toEqual(example.handBest)` (it compared two test literals, no production break could fail it); removed a separate score-is-numeric assertion after the rejection check (redundant) and kept one assertion that carries the rejection reason; removed the written-step-count assertion (`textToBuildOrder` already rejects more than 1000 steps, so it could not fail on its own) and kept the parse acceptance; replaced the test's own-list check at line 140 with a read of the template's hole lists (the first form compared test literals); removed a `placed + 30` sample-count guard and the combined Feudal-window assertion; split TC2 placement and the stone-float check into separate tests.

## Codegen, build, lint

- codegen: none set.
- `npx tsc --noEmit && npm run lint:dup`: pass, 0 clones.
- `npx next build`: pass.
- `npm test`: pass as above.
- Working tree clean after the commit. The diff vs base touches only the four files listed.
- No acceptance spec added or edited, so no single-file acceptance run.

## Invariant check

- A1: the templates hold hole lists and body steps only; no game number is added to `data/`. The README says so.
- A3: the tests use seed 1 and the deterministic optimizer; `examples.test.ts` imports no clock or RNG.
- A2: not touched.

## Unverified assumptions

None added. The tests run the real parser, optimizer, `textToBuildOrder` and `simulateBuildOrder` against `ENGLISH`.

## Defects fixed in code this ticket adds or changes

- While building the tests, the first draft of the "hand-best inside lists" assertion read the test's own literal grid, so a template edit could not fail it. It now reads `template.holes` (mutation T1/T2 rows at line 140).

## Out-of-scope findings

- None in code the diff does not touch. Observation only: at the shipped `#search budget 1500` the 1TC and 2TC searches take about 90 s and 115 s on this machine, so the CLI default is slower than the test budget of 400.

## Verdict

verdict: needs_review
tip: 0b9258fbeea18026080e7f6bd8c5697821985b84
