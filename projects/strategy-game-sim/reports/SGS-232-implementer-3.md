# SGS-232 implementer report

- Ticket SGS-232, branch `sgs-232-eng-1tc-sheep-run-out-idle-villagers`, tip `60d3f242fa18cfc7208a80fdc6eed4401d256653`, checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-232-eng-1tc-sheep-run-out-idle-villagers` (base origin/main d8ae668). One commit.

## Files touched

- `data/aoe4-build-order/builds/english-1tc.json`: appended reaction `whenever sheep runs out move all sheep to wood` after the gold reaction (destination chosen: wood).
- `lib/aoe4-build-order/builds.test.ts`: new test `leaves no villager idle at any node run-out` (every `node-depleted` warning in a 1800 s run has `idleVillagers` 0, in the `describe.each`, no `runIf`); the idle assertion moved out of the sheep check (kept the reaction-fires-at-run-out assertion and the sheep-in-depleted assertion); the sheep check renamed `leaves no villager stuck through 1800 s and moves ...` since it no longer asserts idle at run-outs.
- `lib/aoe4-build-order/simulate-house-gate.test.ts`: repinned the four ENG 1TC rows (below).
- `lib/aoe4-build-order/simulate-triggers.test.ts`: `keeps every ENG 1TC start time` rewritten (below).
- `acceptance/aoe4-simulate-api-triggers.spec.ts`: finds the gold reaction by `from: gold` / `to: gold#2` instead of the last step.
- `acceptance/aoe4-simulate-api-spend-population.spec.ts`: `last(long.spawnedPopulation)` 406 -> 414.
- `acceptance/aoe4-population-cap-mark.spec.ts`: ENG 1TC cap time 1095 -> 1066 (`toBeCloseTo`) and label `18:15` -> `17:46` (4 places).
- `data/aoe4-build-order/README.md`, `docs/aoe4-build-order-ui.md`: doc updates.

## Tests run

- `npm test` (full unit suite) at final tip: 106 files passed, 1 skipped; 3518 passed, 8 skipped (the 2 live blob skips are the accepted pre-existing ones, plus 6 `runIf` skips), 0 failed.
- Invariants encoded: no villager idle at any depletion on every prebuilt build; ENG 1TC sheep reaction fires exactly at the sheep run-out; run-out reaction steps never start when nodes are infinite; pre-run-out start times do not depend on node amounts.
- Acceptance spec files edited, each run alone (`bash run.sh <checkout> "npm run acceptance:setup; timeout .. npx playwright test <file>"`, in the task checkout):
  - `acceptance/aoe4-simulate-api-triggers.spec.ts`: 60 passed.
  - `acceptance/aoe4-simulate-api-spend-population.spec.ts`: 7 passed (it failed before the 414 edit with 406 vs 414).
  - `acceptance/aoe4-population-cap-mark.spec.ts`: 19 passed.
- Other specs importing `english-1tc.json`, run together to look for shifted values: house-rule, research, deer-pack, population-limit, prebuilt-farms, prebuilt-plans, production-buildings, waits, markers (spend-population was the only failure, fixed above). Not run, for acceptance-test: `aoe4-build-order-m3-flow.spec.ts`, `aoe4-build-order-m4-flow.spec.ts`, `smoke-preview.spec.ts` (browser flows that select `ENG 1TC`; no pinned run values found in them by grep).

## Pre-existing tests edited (ticket Scope rule: expected values / how the gold reaction is located)

- `simulate-house-gate.test.ts`, `prebuilt builds at 1800 s > ENG 1TC timeline matches the pinned digest`: `97bf145f743ff06b` -> `f10549a2d8e3d9b1`.
- `... before the population cap > ENG 1TC at 1060 s`: `bc6d3b97d709cf02` -> `fd4fa90abe985d4c`.
- `... ENG 1TC at 1090 s` row became `ENG 1TC at 1064 s`, digest `8cdc9dac19376b0f` -> `3d6ac04b3f040000`, and the comment `By 1090 s` -> `By 1064 s`. Deviation from "expected values only": the cap is now reached at 1065.78 s, so a 1090 s run reaches the cap and the row's own `populationCapReachedAt` toBeNull assertion cannot hold; the duration moved to 1064 s, the nearest whole second short of the cap. The old 1090 s digest has no counterpart to compare.
- `... ENG 1TC matches the timeline ... up to its cap instant`: cap instant `1094.9413171060362` -> `1065.776980373077`, digest `75c39cbfd688e42a` -> `6b3fdf97658b4d28`.
- Delta is the reaction alone: with the sheep reaction removed (mutation run below), the 1800 s run returns `97bf145f743ff06b`, the 1060 s run `bc6d3b97d709cf02`, and the cap instant `1094.9413171060362`, the old values.
- `simulate-triggers.test.ts`, `keeps every ENG 1TC start time` (now `keeps every ENG 1TC start time before the sheep run-out, and leaves both reactions unstarted when the nodes are infinite`): step count 42 -> 43; the infinite-nodes comparison now covers only steps that start before the sheep run-out (infinite sheep never run out, so later start times differ by design) and the last two steps (both reactions) stay unstarted. The test changes how the comparison is bounded, not only values, because the old whole-list equality cannot hold once the sheep reaction shifts later gathering in the finite run.
- `acceptance/aoe4-simulate-api-triggers.spec.ts` `runs gold deposit 1 out at 3305.17 s ...`: locates the gold reaction by what it moves; the 3305.17 pin still holds unchanged.
- `acceptance/aoe4-simulate-api-spend-population.spec.ts` `is the spawn instant of the 200th population ...`: 406 -> 414 (final spawned population at 1800 s).
- `acceptance/aoe4-population-cap-mark.spec.ts` (setup + 3 label assertions): cap 1094.94 s (18:15) -> 1065.78 s (17:46; `formatMinSec` rounds).

## Per-build sheep check run/skip (builds.test.ts, `sheep gatherers move off at run-out`)

- ENG 1TC: runs, passes (was skipped at base).
- ENG Knight/Longbow (King's Palace): runs, passes.
- ENG 1TC Council Hall: runs, passes.
- ENG Spear/Longbow into MAA/Crossbow: skipped (no sheep move step; out of scope).
- New idle test runs and passes on all four.

## Doc claims

- `data/aoe4-build-order/README.md` english-1tc: "The gold reaction stays the first reaction step, followed by one for the starting sheep: `whenever sheep runs out move all sheep to wood` moves the sheep gatherers to wood, so no villager is idle at the sheep run-out and none waits for a farm." True by `english-1tc.json` last step; `builds.test.ts:157` (idle 0) and `builds.test.ts` `leaves no villager waiting for a farm by %i s` for ENG 1TC.
- `docs/aoe4-build-order-ui.md` prebuilt builds bar: "...; and every `node-depleted` warning through 1800 s has `idleVillagers` 0." True by `builds.test.ts:157-160` on all four builds. (Also changed the preceding "and no `farm-idle`" to "no `farm-idle`" to join the clauses.)

## Pinned outputs

Pinned from what the engine returns at default inputs: ENG 1TC digests and cap instant above (`simulate-house-gate.test.ts` rows at 1800, 1060, 1064 s and the cap instant); `spawnedPopulation` final 414 at 1800 s; cap label `17:46` at 1065.78 s.

## Bug regression

- Regression test: `lib/aoe4-build-order/builds.test.ts` `prebuilt build ENG 1TC > leaves no villager idle at any node run-out`.
- Base `d8ae668df6d23873350bed6158cf40ed54d3e3b3`, scratch `regress-232` (removed), command `npx vitest run lib/aoe4-build-order/builds.test.ts` with the new test file copied in: 1 failed, 76 passed, 7 skipped; failing assertion `builds.test.ts:160`: `AssertionError: sheep at 616.8327935623546: expected 8 to be +0`.

## Mutation checks

Quoted: `at 60d3f242fa18cfc7208a80fdc6eed4401d256653 4a26139d9eeccf62` (final run of `mutation-items.sh` shows the same hash, so the table is current).

Ran in scratch `mutate-232` (a checkout of the task branch; removed afterward). Provisioned with `link-node-modules.sh .`, and for acceptance rows `npm run acceptance:setup` before each `npx playwright test`. `tree-record.sh` on the task checkout before creating the scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after removing the scratch: empty listing, same hash (match). Each break was reset with `git checkout -- <file>` and `git diff --exit-code`.

Breaks: NSR = delete the sheep reaction from `english-1tc.json` (base behavior); SBIG = sheep amount 3000 -> 30000 in `rules/base.json`; SONE = sheep amount 1; BERRY = sheep reaction trigger node `berry`; GOLD100 = first 4000 amount -> 100 in `rules/base.json` (gold deposit runs dry early); DT3000 = `simulate.ts` `case 'depleted'` returns `isDepleted(...) || state.time >= 3000`; FLOOR = `format-time.ts` `Math.round` -> `Math.floor`; NOFLAG = drop `"reaction": true` from the gold reaction; LATE = `simulate.ts` `timing.startedAt = engine.time + 0.5`.

| Item | Break | Failing assertion |
|------|-------|-------------------|
| builds.test.ts:151 (sheep in depleted) | SBIG | builds.test.ts:151 (`expected [] to include 'sheep'`) |
| builds.test.ts:157 test / claim "every node-depleted warning, on every build" (claim row) | SONE (Spear/Longbow, a build with no sheep reaction, gets idle sheep warning at 0.27 s) | builds.test.ts:160 |
| builds.test.ts:157 claim "leaves no villager idle" (claim row) | NSR (ENG 1TC, the rejected alternative: base behavior) | builds.test.ts:160 (`sheep at 616.83: expected 8 to be +0`) |
| builds.test.ts:160 | NSR / BERRY (ENG 1TC) | builds.test.ts:160 |
| simulate-house-gate.test.ts:117 | NSR | simulate-house-gate.test.ts:122 (digest back to `97bf145f743ff06b`) |
| simulate-house-gate.test.ts:132 | NSR | simulate-house-gate.test.ts:137 (`bc6d3b97d709cf02`) |
| simulate-house-gate.test.ts:133 | NSR | simulate-house-gate.test.ts:137 (1064 s row, `224e4c710002e26e`) |
| simulate-house-gate.test.ts:142 | NSR | simulate-house-gate.test.ts:146 (cap 1094.94) |
| simulate-triggers.test.ts:278 test, claim "keeps start times before the sheep run-out" (claim row) | GOLD100 | simulate-triggers.test.ts:287 |
| simulate-triggers.test.ts:278 claim "leaves both reactions unstarted when infinite" (claim row) | DT3000 | simulate-triggers.test.ts:289 (`[3000, 3000]` vs `[null, null]`) |
| simulate-triggers.test.ts:283 | NSR | simulate-triggers.test.ts:283 (42 vs 43) |
| simulate-triggers.test.ts:284 | SBIG | simulate-triggers.test.ts:284 |
| simulate-triggers.test.ts:286 | SONE | simulate-triggers.test.ts:286 (`1 to be greater than 1`) |
| simulate-triggers.test.ts:287 | GOLD100 | simulate-triggers.test.ts:287 |
| simulate-triggers.test.ts:288 | BERRY | simulate-triggers.test.ts:288 |
| simulate-triggers.test.ts:289 | DT3000 | simulate-triggers.test.ts:289 |
| acceptance/aoe4-population-cap-mark.spec.ts:28 | NSR | spec:28 (`Expected 1066, Received 1094.94`, reported at the call site in the first test) |
| acceptance/aoe4-population-cap-mark.spec.ts:81 | FLOOR | spec:81 (`17:46` vs `17:45`) |
| acceptance/aoe4-population-cap-mark.spec.ts:105 | FLOOR | spec:105 |
| acceptance/aoe4-population-cap-mark.spec.ts:123 | FLOOR | spec:123 (both `chart-units-produced` and `chart-population` rows) |
| acceptance/aoe4-simulate-api-spend-population.spec.ts:142 | NSR | spec:142 (`Expected 414, Received 406`) |
| acceptance/aoe4-simulate-api-triggers.spec.ts:454 | NOFLAG | spec:454 (`-1`) |
| acceptance/aoe4-simulate-api-triggers.spec.ts:455 | LATE | spec:455 (`3305.17 vs 3305.67`) |

The test name at builds.test.ts:157 no longer states a horizon: the claim "through 1800 s" was dropped from the name because no production break distinguishes the horizon (the 1800 s run is the test's own parameter).

## Codegen, build, lint

- Codegen: not configured. Build: `npx next build` succeeded. Lint (`npx tsc --noEmit && npm run lint:dup`): clean, 0 clones.
- No stage skipped. Node version from `shellSetup` (24) used.

## Invariant check

- A1: only a data file gained a step; no number outside data files changed. A2: untouched engine; the only engine edits were mutation breaks in the scratch. A3: no randomness added; the pinned digests are deterministic.
- Floors/cap: `builds.test.ts` floors/cap test and `farm-idle` tests for ENG 1TC pass unchanged; gold reaction is still the first reaction step (`aoe4-simulate-api-prebuilt-plans.spec.ts` passes) and the paste round-trip test passes.

## Unverified assumptions added

None.

## Defects fixed in code this ticket changes

The ticket's defect (8 idle at the sheep run-out) is fixed by the data change; covered by `builds.test.ts:157`.

## Out-of-scope findings

- `docs/aoe4-build-order-ui.md` still says `Population cap 18:15` as an example label for the population mark; it is only an example, left unchanged.

## Verdict

verdict: needs_review
tip: 60d3f242fa18cfc7208a80fdc6eed4401d256653
