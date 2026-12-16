# SGS-250: Ship the two example search templates and check them against the hand search and the guides

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M16
- **Priority**: medium
- **Risk**: standard
- **Invariants**: AoE4 Build Order Simulator: A1 (a template holds build tuning only, no game number; costs and times come from the data files), A3 (the guide checks run the seeded search, so the same template, seed and budget give the same result), A2 not touched; all three adjacent by path (`data/aoe4-build-order/**`).
- **Unverified assumptions**: none (the tests run the real parser, optimizer, `textToBuildOrder` and `simulateBuildOrder` against `ENGLISH`)
- **LOC estimate**: 0 business logic (two data templates of about 60 lines each, `examples.test.ts` about 150, data README about 30; no `lib/` code changes)
- **Depends on**: SGS-246, SGS-248
- **On merge**: none
- **Source**: design/M16.md Criteria map M16.5 (examples ship), M16.6, M16.4 (reference-template check), Defaults "Start values and guide comparison" (owner 2026-12-15) and "Example tolerances"; plans/M16-20261215.md outline E; the macromindgg english-2-tc page as read 2026-12-15 (reports/SGS-250-research-2.md)

## Context

M16's search needs two real templates to prove itself: English 1TC Council Hall (aoeivbuilds 259) and English 2TC Abbey of Kings (macromindgg english-2-tc). Each template's start values transcribe its public guide build, not the hand search's best, so the test that the search reaches at least the hand-best score through the same template is a real check. The hand-best points are literals in the test, and the guide milestones bound the result.

## Scope

Names are the design's. SGS-246 adds `skip after Ns`; SGS-247 adds `parseSearchTemplate` and `expandSearchTemplate`; SGS-248 adds `searchBuilds`, `scoreSearchResult` and `SearchCandidate`. Read their tickets for the end-state shapes (`SearchTemplate.holes[].values` and `.start`, `SearchOutcome.best.breakdown`, `ScoreBreakdown.ages`, `SearchOptions.seed` and `.budget`).

1. **`data/aoe4-build-order/search/english-1tc-council-hall.search.txt`** (new). Directives as in the design's header example, with these decisions:
   - `#search name English 1TC Council Hall (aoeivbuilds 259)`; duration 20:00; score `military at 15:00 20:00`; float weight 4 from 8:00 to 16:00; `age 2 by 4:40`; stall 120 s; budget 1500.
   - Holes (names fixed): `F`, `W`, `B`, `R`, `farms`, `barracks`. Value lists are the hand search's grids (Reference below): `F 5..10`, `W 4..24 step 2`, `B 0,240,300,360,420,480`, `R 0,2,4,6`, `farms 2..6`, `barracks 1..3`.
   - **Start values (`= v`)** transcribe the guide as `data/aoe4-build-order/builds/english-1tc-council-hall.json` does: the guide rallies to gold after 7 villagers, builds the mining camp at 8 and rallies to wood at 10, which the hand body writes as `at {F} vils`, `at {F+1} vils`, `at {F+3} vils`, so `F = 7`. The guide has no villager-count trigger for the farm batch, the barracks, the rebalance or the tail loops, so `W`, `B`, `R`, `farms`, `barracks` start at the hand search's documented start: `W 18`, `B 240`, `R 6`, `farms 4`, `barracks 1`. The start is therefore `{F 7, W 18, B 240, R 6, farms 4, barracks 1}`, which differs from the hand-best point in `F` and `W`.
   - **Body** is the hand template `oneTC` rewritten in template syntax: each `${...}` of the hand template becomes the `{...}` hole expression with the same arithmetic (`at {F+3+W} vils build farm ... x8`, `wood >= {farms*37}`, `x{farms}`, `@{B}` for the barracks time). The design's header example fixes the directive layout only; the body keeps the hand template's `archery-range` and `longbowman` lines, its `whenever` reactions and its research lines. The tail is `#repeat <N>` around a `#repeat barracks` block, the archery-range pair and the farm line (the hand `tail`), with `N` chosen by the ticket under the Acceptance rules on tail length.
   - A count-writing hole whose list includes 0 sits inside `#if <hole> > 0`: `R` (`move {R} sheep`) and `B` (the early barracks pair). Without it, `move 0` is a syntax error (`count 1..200`) and every such candidate is `invalid`.
   - The rebalance move carries `skip after 30s` (the design's header example), because a move off a node that has run dry otherwise waits to the end of the run and the stall rule rejects the whole candidate.
2. **`data/aoe4-build-order/search/english-2tc-abbey.search.txt`** (new). Same shape, with these differences:
   - `#search name English 2TC Abbey of Kings (macromindgg english-2-tc)`; no `age 2 by` later than 5:15 (the guide's Feudal 4:45 plus the 30 s tolerance); the other directives as in 1TC.
   - Holes: `F`, `W`, `B`, `R`, `farms`, `barracks`, `D`, `S`, `R2`. Grids are the hand search's: `F 6..14`, `W 4,6,8,10,12,14,16,18,20,24`, `B 0,240,300,360,420,480`, `R 0..10 step 2`, `farms 2..6`, `barracks 1..3`, `D 4..8`, `S 3..5`, `R2 0,2,4,6,8`.
   - **Guide facts** (https://macromindgg.com/build-orders/english-2-tc, Patch 17.0, updated 30 Nov 2026, read 2026-12-15; full opening in the factory research report SGS-250-research-2, not in the code repo). `at N vils rally` routes villager N+1 onward (`docs/aoe4-build-order.md` "Ordering and triggers"), so a guide villager number vK maps to a rally `at K-1 vils`.
     - 6 start on sheep; v7 builds the gold camp and v7, v8 mine gold; v9 to v12 go to sheep (10 on food).
     - 2:15: the 2 gold villagers build the Abbey of Kings alone.
     - 2:20: v13 builds the stone mining camp and mines; 2:35: the camp builder and 3 sheep villagers mine stone (4 on stone), until 4:50, when all 4 go to wood.
     - 2:40: v14 builds the lumber camp; v15 onward go to wood; 3:00: 3 sheep villagers also go to wood.
     - Feudal at 4:45 (20 villagers). TC2 is placed at **4:55** (20 villagers) by 8 wood villagers on the deer, completes at 6:00, and its 8 builders hunt the deer under it.
     - 7:15: 1 wood villager builds a barracks. The guide names no mill.
   - **Body change from `twoTC` (stone miners).** The hand body makes `S` stone miners by rallying `S` new villagers to stone (`at {F+G} vils` to stone, `at {F+G+S} vils` to wood). The guide rallies one villager to stone and moves 3 sheep villagers there, which no existing line expresses. The shipped body therefore makes `S` stone miners as the guide does: the stone rally covers one villager (the wood rally becomes `at {F+G+1} vils`), and a `move {S-1} sheep to stone` step follows the stone mining-camp build step. `S-1` is at least 2 over the grid, so it needs no `#if`, and every grid point has at least `S-1` villagers on sheep at that point (`F` ≥ 6 > 4), so the move can always start. The hole lists stay as below and the hand-best point keeps its values; under this body its `S 5` means one rallied and four moved miners, and the test scores it through this body.
   - **Start values (`= v`)**, mapped from the guide onto the holes (`G` = 2 gold villagers is fixed in the body, as in `twoTC`):

     | hole | body line it sets | guide step | start |
     |------|-------------------|------------|-------|
     | `F` | `at {F+G} vils rally capital-town-center -> stone` | v13 is the first stone villager, so the rally is at 12 vils: `F + 2 = 12` (10 on food) | 10 |
     | `S` | one rallied stone villager plus `move {S-1} sheep to stone` | the camp builder and 3 sheep villagers | 4 |
     | `D` | `build town-center with {D} from wood then deer` | 8 wood villagers place TC2 on the deer and hunt it | 8 |
     | `B` | `@{B} build barracks from wood then wood` | barracks at 7:15 (435 s), not in the list; 420 is the nearest list value | 420 |
     | `W` | `at {F+G+D+W} vils build mill with 8 from wood then wood` | the guide names no mill; hand-best value | 14 |
     | `R`, `farms`, `barracks`, `R2` | rebalance moves and the tail | not in the guide; hand-best values | 6, 6, 1, 4 |

     The start is `{F 10, S 4, D 8, B 420, W 14, R 6, farms 6, barracks 1, R2 4}`, which differs from the hand-best point in `F`, `S` and `D`.
   - **Guide steps the template does not express** (listed in the README entry, Scope 4): the 3 sheep villagers moved to wood at 3:00 (a fixed count of 3 on top of `S-1` would leave too few sheep villagers at low-`F` grid points, so that move would wait to the end and the stall rule would reject the candidate); the Abbey builders going to wood at 4:45 instead of back to gold (the body has no later step that puts villagers on gold, and the tail's longbowmen need gold); the stone miners leaving at 4:50 rather than at 300 banked stone (the body's stone move, kept below); v21 to v24 to food and the 8 villagers sent to gold from 6:10; the farm ring when the deer runs out; The White Tower and Castle Age.
   - Body is otherwise the hand template `twoTC`, same rewriting rules. Two count-writing holes include 0 (`R`, `R2`) and sit in `#if`. The two rebalance moves (`deer`, `farm`) carry `skip after 30s`. The body keeps `when stone >= 300 move all stone to wood` in front of the `town-center` build step: without it four stone miners stay on stone until TC2 is placed and float 262 stone all game (findings report).
3. **`lib/aoe4-build-order/search/examples.test.ts`** (new). Reads each template file with `node:fs` (as `lib/aoe4-build-order/builds.test.ts` reads `builds/`; the `search/*` modules themselves stay free of `node:*`), parses it with `parseSearchTemplate(text, ENGLISH)`, and runs the checks of the Acceptance criteria. The two examples are rows of one `describe.each` or `it.each` table, with the hand-best point, the start point, the Feudal deadline and the guide checks as row data (the 2TC row's guide times, Feudal 4:45 and TC2 placement 4:55, carry a comment citing the macromindgg english-2-tc page and its 30 Nov 2026 update), so the two examples do not repeat test bodies (the repo's `jscpd` check covers test files). Each search test sets a vitest per-test timeout of 60 s and a `budget` option the implementer sizes so it finishes in 60 s or less on the factory machine and still meets the criteria; the implementer records each test's duration and budget in the report. The start values are the guide's and the tolerances the design's: when the start-below-hand-best precondition or a guide check fails at them, the implementer reports it as a blocker instead of changing a start value or loosening a tolerance.
4. **`data/aoe4-build-order/README.md`**. Add the `search/*.search.txt` files to the file table (what they are: build-search templates the runner and tests read; hand-tuned build parameters, not game data, so the "every game number comes from `aoe4world/` and `rules/`" statement stays true), and a short per-example entry beside the prebuilt-build entries: which guide each transcribes, what its start values are and which guide steps the template does not express. Measured results (a search best, a score, a Feudal time) are not written there; they change whenever the engine or a template is tuned.

### Reference: the hand search (copied here because `.claude/aoe4-build-search/` is untracked)

Parameters (`P`): `F` villagers on food, `W` wood villagers before the farm batch, `B` first barracks time in seconds (0 = none), `R` villagers moved food to wood once 400 food is banked, `farms` and `barracks` per tail loop; 2TC only `D` deer hunters, `S` stone miners, `R2` second move farm to wood.

```ts
// helpers (zz-search-common.ts)
function tail(p: P, used: number): string {            // STEP_LIMIT = 200: the template's #repeat count replaces it
  const per = 2 * p.barracks + 2 + p.farms
  const loops = Math.floor((STEP_LIMIT - used) / per)
  return Array.from({ length: loops }, () => [
    ...Array.from({ length: p.barracks }, () => `when wood >= 150 build barracks from wood then wood\nproduce spearman from barracks`),
    `when wood >= 150 build archery-range from wood then wood`, `produce longbowman from archery-range`,
    `when wood >= ${p.farms * 37} build farm from wood then farm x${p.farms}`,
  ].join('\n')).join('\n')
}
const early = (p: P) => (p.B ? `@${Math.floor(p.B / 60)}:${String(p.B % 60).padStart(2, '0')} build barracks from wood then wood\nproduce spearman from barracks\n` : '')
const rebalance = (p: P, node: string) => (p.R ? `when food >= 400 move ${p.R} ${node} to wood\n` : '')

// 1TC (zz-search-1tc.test.ts): aoeivbuilds 259, 2 sheep farms, gold from F, Council Hall at 2:30, early mill, longbows from 4:29.
function oneTC(p: P): string {
  const head = `start -> sheep
produce villager from capital-town-center
build farm from sheep then farm
build farm from sheep then farm
at ${p.F} vils rally capital-town-center -> gold
at ${p.F + 1} vils build mining-camp from gold then gold
at ${p.F + 3} vils rally capital-town-center -> wood
@2:30 build council-hall with 3 from sheep then sheep
build lumber-camp from wood then wood
build mill from sheep then sheep
build farm from wood then farm
research wheelbarrow
@4:29 produce longbowman from council-hall
${early(p)}at ${p.F + 3 + p.W} vils build farm from wood then farm x8
research double-broadax
research horticulture
move all gold to wood
${rebalance(p, 'sheep')}`
  const foot = `whenever sheep runs out move all sheep to farm\nwhenever gold runs out move all gold to gold#2`
  return head + tail(p, stepsUsed(head + foot)) + '\n' + foot
}
// 1TC search grid: F [5..10], W [4..24 step 2], B [0,240,300,360,420,480], R [0,2,4,6], farms [2..6], barracks [1,2,3]; Feudal must be <= 280 s.

// 2TC (zz-search-2tc.test.ts): macromindgg English 2 TC; 2 on gold build the Abbey, S on stone (leave at 300), D wood villagers build TC2 on the deer and hunt it.
function twoTC(p: P): string {
  const G = 2, S = p.S ?? 4, DEER = p.D ?? 8
  const head = `start -> sheep
produce villager from capital-town-center
at 6 vils rally capital-town-center -> gold
build mining-camp from gold then gold
at 8 vils rally capital-town-center -> sheep
at ${p.F + G} vils rally capital-town-center -> stone
build abbey-of-kings with 2 from gold then gold
build mining-camp from stone then stone
at ${p.F + G + S} vils rally capital-town-center -> wood
build lumber-camp from wood then wood
when stone >= 300 move all stone to wood
build town-center with ${DEER} from wood then deer
produce villager from town-center#1 -> wood
${early(p)}at ${p.F + G + DEER + p.W} vils build mill with 8 from wood then wood
build farm from wood then farm x8
research double-broadax
research horticulture
move all gold to wood
${rebalance(p, 'deer')}${p.R2 ? `when food >= 400 move ${p.R2} farm to wood\n` : ''}`
  const foot = `whenever sheep runs out move all sheep to wood\nwhenever deer runs out move all deer to wood\nwhenever gold runs out move all gold to gold#2`
  return head + tail(p, stepsUsed(head + foot)) + '\n' + foot
}
// The shipped 2TC body makes the S stone miners as the guide does (one rallied, S-1 moved from sheep); see Scope 2.
// 2TC search grid: S [3,4,5], D [4..8], R2 [0,2,4,6,8], F [6..14], W [4,6,8,10,12,14,16,18,20,24], B [0,240,300,360,420,480], R [0,2,4,6,8,10], farms [2..6], barracks [1,2,3]; no Feudal limit in the hand search.
```

Hand-best points (the search's best on 27aa0bb, from the untracked hand-search output files best-1tc.txt and best-2tc.txt, copied into the test as literals; each value is in its hole's grid above):

| example | F | W | B | R | farms | barracks | D | S | R2 |
|---------|---|---|---|---|-------|----------|---|---|----|
| 1TC | 8 | 16 | 240 | 6 | 4 | 1 | - | - | - |
| 2TC | 7 | 14 | 420 | 6 | 6 | 1 | 7 | 5 | 4 |

The hand search's own printed scores (1TC 29472, 2TC 31692) were measured with different scoring rules (any waiting step rejects, a 200-step tail) and are not the baseline; the test scores each hand-best point through its template on the current engine.

### Searches run

- Tests: no existing test enumerates `data/aoe4-build-order/` beyond `builds/` (`builds.test.ts` filters `.json` in `builds/`); `check-freshness.mjs` and `refresh-snapshot.mjs` read `aoe4world/` only. So a new `search/` directory breaks no existing assertion and no test needs a changed expected value.
- Docs and comments: the data README (Scope 4) is the only doc that lists the directory's files, and no test reads it (the freshness check's test only checks a pointer to its "Refreshing the snapshot" heading, which stays). Docs that describe the directory generally stay true. The search doc, the scripts rule and the module-map rows for the search modules belong to the runner ticket (SGS-249), which leaves the data README and the examples to this ticket, so the two run in parallel.
- No rule exception is introduced.

**Out of scope:** any change to `lib/aoe4-build-order/search/*` modules, the engine or the grammar (a template that needs a missing feature is reported, not worked around in code); the CLI and its doc; importing start values from the guide sites (a later milestone, owner 2026-12-15); the saved sets and the hand scripts; a `skip after` on lines other than the rebalance moves.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] Both example files exist at the paths in Scope and parse with `parseSearchTemplate(text, ENGLISH)` to `ok: true` (which includes the `paste` check at the start point, so the `skip after` lines need SGS-246's grammar). Each parsed template has the design's `#search name`, a 20:00 duration, the `military at 15:00 20:00` score, float weight 4 from 8:00 to 16:00 and the stall default. The 1TC template's age constraint is 2 by at most 4:40, and the 2TC's is 2 by at most 5:15 (4:45 plus 30 s). Its hole names are exactly the ones Scope lists, and each hole's value list is the hand search's grid (unit, `examples.test.ts`).
- [ ] Hand-best point (the table above, written as literals in the test): every value is in its hole's list, and the point is valid under the template, meaning scoring it through the template (through `searchBuilds` with a template whose hole `start` values are the hand-best point and `budget: 1`, so the scoring path is the optimizer's own) gives a breakdown with `rejection: null` and a numeric score. The check runs before the comparison, so a rejected hand-best point fails with its rejection reason and not as a score comparison against `null` (unit).
- [ ] Guide start (respec 1): the template's start point (each hole's `start`) is not the hand-best point. For 1TC it equals `{F 7, W 18, B 240, R 6, farms 4, barracks 1}`; for 2TC it equals `{F 10, S 4, D 8, B 420, W 14, R 6, farms 6, barracks 1, R2 4}` (Scope 2's guide mapping). A test fails if a template starts at its hand-best point, since then "best at least the hand-best score" holds after the first simulation (unit).
- [ ] 2TC stone miners (respec 1): for each value of `S` in its list, with the other holes at their start values, the run's step that moves villagers from sheep to stone moves `S-1` villagers and is `completed`, and the peak of `gatherers.stone` over the run equals `S`. A test fails if the body rallies all `S` miners as `twoTC` did (no such move), writes a fixed move count, or leaves the wood rally at `{F+G+S}` vils (the peak then exceeds `S`) (unit).
- [ ] Reference check (M16.4) (respec 2): for each example, the test first asserts, before the comparison, that the template's start point is worse than its hand-best point: scored through the same budget-1 path as the hand-best point (the start-phase candidate's breakdown, since `best` is null when the start is rejected), the start either has a numeric score strictly below the hand-best score or is rejected while the hand-best point is accepted. Then `searchBuilds` at seed 1 and the test's budget returns a non-null `best` whose score is at least the hand-best point's score from the criterion above. The precondition makes "at least the hand-best score" unreachable by the first simulation alone, so a mutation that returns the start point as the best fails the test for each example (unit, 60 s per-test timeout; the report records each test's duration).
- [ ] Count holes: for every hole whose list contains 0, expanding the template at that hole's 0 with the others at their start values gives text that `textToBuildOrder` accepts (no `invalid`), so a count-writing hole outside an `#if` fails. For every hole, expanding at its first and at its last value, others at start, is accepted, and the written-out step count at the point with `farms` and `barracks` at their largest values stays within `SIM_INPUT_BOUNDS.steps.max` (unit).
- [ ] Tail length (respec 2): at the hand-best point and at each search best, the run does not run out of steps before the duration ends: the last non-reaction step of the written-out order (the highest `result.steps` index whose source step is not a `whenever` reaction, so neither a trailing reaction nor an earlier copy of a step repeat) has a status other than `completed` at the end of the run (unit). A tail too short to outlast the run fails here.
- [ ] Rebalance moves carry the skip suffix: in the expansion at the start point, every `when food >= 400 move` line ends with a `skip after Ns` suffix, and the 2TC expansion keeps the line `when stone >= 300 move all stone to wood` before its `town-center` build step. A test fails if either is removed (unit).
- [ ] 1TC guide check: the search best's Feudal (`ages` of its breakdown) is no later than 4:40, the deadline the template states (unit).
- [ ] 2TC guide checks (M16.6) (respec 1): the search best's Feudal is within 30 s of 4:45 on both sides (`|reachedAt - 285| <= 30`); the `town-center` build step's `startedAt` is within 30 s of the guide's TC2 placement at 4:55 on both sides (`|startedAt - 295| <= 30`); and `floating.stone` stays at or below 50 at every sample from 30 s after that step's `startedAt` to the end of the run. A test fails if the best over-mines stone or places TC2 off the guide (unit).
- [ ] Time bound: each example's search test finishes within its 60 s per-test timeout on the factory machine, and the report records the budget and measured duration per example. A budget below the template's default 1500 is allowed in the test; the shipped file's `#search budget` stays as the design gives it.
- [ ] `data/aoe4-build-order/README.md` lists the two `search/*.search.txt` files in its file table and has one entry per example naming the guide it transcribes, its start values and the guide steps it does not express; no entry states a measured result (review reads it against the templates).
- [ ] Existing tests keep their assertions; `npx tsc --noEmit`, `npm run lint:dup` and `npm test` pass, and no file under `lib/aoe4-build-order/search/` other than `examples.test.ts` changes.
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Re-spec 1 - 2026-12-15

- Underspecified: the 2TC start values and the TC2 placement time waited on the macromindgg page, which the first pass could not read; both open questions are now answered from the page (`reports/SGS-250-research-2.md`).
- Changed: Scope 2 records the guide facts, maps them onto the holes (start `{F 10, S 4, D 8, B 420, W 14, R 6, farms 6, barracks 1, R2 4}`), changes the 2TC body so `S` stone miners are one rallied villager plus `S-1` moved from sheep as the guide does, and lists the guide steps left unexpressed; the guide-start and 2TC guide-check criteria now carry the values (TC2 at 4:55 ± 30 s), and a stone-miner criterion is added.
- Branch work: none; the ticket is still `draft` with no branch.

## Re-spec 2 - 2026-12-15

- Underspecified: the tail-length criterion's "last step of the final tail copy" did not say which step, with `whenever` reactions and `x{farms}` copies after it; the reference check could pass on the first simulation when the start already scored at or above the hand-best point.
- Changed: the tail-length criterion names the last non-reaction step of the written-out order; the reference check first asserts the start point scores strictly below the hand-best point (or is rejected while hand-best is accepted); Scope 3 says a failing precondition or guide check is a blocker, not a reason to change start values or tolerances.
- Branch work: none; the ticket is still `needs_spec` with no branch.

## Rework 1 - 2026-12-15 (review)

Source: reports/SGS-250-review-8.md; passed tips: none; bounced tip: 0b9258fbeea18026080e7f6bd8c5697821985b84

### Required fixes

- [ ] lib/aoe4-build-order/search/examples.test.ts:145 - Add a claim row, keyed at 145, for the "ends a list" last-value case. Example break: T1 `at {F+3+W-(W/24)*(F+3+W)} vils build farm from wood then farm x8` (writes `at 0 vils` only at `W=24`), failing line 151.
- [ ] lib/aoe4-build-order/search/examples.test.ts:229 - Add a claim row, keyed at 229, for the early side of the 30 s TC2 window: a break that puts the search best's TC2 `startedAt` below 265 s, failing line 231. Candidates: a lower town-center cost in the scratch's game data, or `build town-center` moved ahead of `build lumber-camp` and the stone-to-wood move. Also key each existing claim row at its test item's line.
- [ ] lib/aoe4-build-order/search/examples.test.ts:89 - Replace the `resolveSimInputs` call and its `ok === false` throw with `inputsFor(ENGLISH, { durationSeconds: 1200 })` from `../test-helpers`, and drop the `resolveSimInputs` import.
- [ ] lib/aoe4-build-order/search/examples.test.ts:26 - (text) Replace the comment line with, verbatim:
  `    // Latest Feudal time in seconds the template's '#search age 2 by' line allows.`
- [ ] data/aoe4-build-order/README.md:206 - (text) Replace `Not expressed: the guide's push and attack notes and houses (as in` / `  the prebuilt build), and the guide steps after 7:30.` with, verbatim:
  `Not expressed: the guide's push and attack notes and houses (as in`
  `  the prebuilt build), and the guide's Castle tech `fertilization`.`
