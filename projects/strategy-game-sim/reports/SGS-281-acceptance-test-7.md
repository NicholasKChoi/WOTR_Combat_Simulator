# SGS-281 acceptance-test report

- Branch `sgs-281-english-2tc-and-council-hall-guides`. Reviewed tip `4d9c56a5e7ab4f3a16a130ea5d7a1ad9fc67b289`, new tip `eaafe771dcc1377da40f61e90cd71770953eb8b6` (one test-only commit, not pushed). First, full run.
- Base: `origin/main` `c3ac2b181c7acb2c09a1f6a2d25a1c1f70a89cb7`, unmoved when fetched during this run.
- Result: no failure traced to this branch. The 4 new tests pass. 9 existing page tests failed, all on the known main failure list and failing the same way.

## Tests written

`acceptance/aoe4-english-guides.spec.ts`:

1. `guide-check compares english-2tc as a calibration guide ...`: the guide is listed with its role; `npm run guide-check -- --guide english-2tc` prints the design row's times and values and the count of checkpoints per kind; every age and building is reached, Castle included; no problem line (criteria 1, 2, 4).
2. `guide-check compares english-1tc-council-hall as a holdout guide ...`: the same for the holdout guide (criteria 1, 2, 4).
3. `guide-check gives english-2tc at least the 50 villagers of the page at 11:00 ...` (criterion 3).
4. `the stored english-2tc build starts its White Tower through the simulate API with at most 44 villagers`: posts the stored build and inputs to `/api/aoe4-build-order/simulate` (criterion 5).

The existing `acceptance/aoe4-guide-check-cli.spec.ts` checks the report against whatever the guide files say. It does not pin these two guides to the design rows, so it does not cover the tests above.

## Pass/fail

All 4 new tests pass. The harness ran (Chromium, each command through `run-command.py` with `link-node-modules.sh . && npm run acceptance:setup` first). Lint (`npx tsc --noEmit && npm run lint:dup`) passed with the new file. Commit `eaafe771dcc1377da40f61e90cd71770953eb8b6`, authored and committed as NicholasKChoi <choinickolas@gmail.com>.

| Filters | Tests | Passed | Failed |
|---|---|---|---|
| `aoe4-english-guides aoe4-guide-check-cli` | 21 | 21 | 0 |
| `aoe4-simulate` | 526 | 526 | 0 |
| `aoe4-abbasid aoe4-build aoe4-named aoe4-request aoe4-record aoe4-repeat aoe4-save aoe4-data aoe4-auto aoe4-chart aoe4-civ aoe4-compact aoe4-compare` | 595 | 589 | 6 |
| `aoe4-editor aoe4-gathered aoe4-help aoe4-key aoe4-legend aoe4-marker aoe4-min aoe4-my aoe4-opened` | 158 | 157 | 1 |
| `aoe4-page aoe4-population aoe4-rename aoe4-results aoe4-set aoe4-split aoe4-step aoe4-units` | 239 | 237 | 2 |
| Total | 1539 | 1530 | 9 |

Specs for the other apps were not run.

## Skipped tests

None reported.

## Failures (all on the known main list, not classified against this ticket)

The list is in `SGS-282-acceptance-test-9.md` and was measured on main at `8c3cc32`. No new merge-base repeats were run.

- `acceptance/aoe4-auto-run.spec.ts:141`: timeout waiting for the simulate response.
- `acceptance/aoe4-build-order-step-band.spec.ts:140`: expected 0 bands and 0 active, got 5 and 1.
- `acceptance/aoe4-build-sets.spec.ts:329`: `barShare` expected true, got false.
- `acceptance/aoe4-chart-views.spec.ts:280` at 1200 px and at 1800 px: `chart-units-produced` "0:00" overlaps "0".
- `acceptance/aoe4-civ.spec.ts:138`: `getByLabel('Civ')` matches two elements.
- `acceptance/aoe4-marker-labels.spec.ts:77`: expected false, got true.
- `acceptance/aoe4-units-chart-upgrade-dots.spec.ts:460` and `:737`: tier texts overlap.

The tenth listed test, `acceptance/aoe4-set-browser.spec.ts:124` (intermittent), passed this time.

## Mutation checks

The checks ran in the `mutate-SGS-281` scratch, with the spec committed there. Provisioning: `link-node-modules.sh .` and `npm run acceptance:setup`. Each break was reset with `git checkout -- <file>` and confirmed by `git diff --exit-code` before the next. All 18 failed the named assertion. "2tc" is `data/aoe4-build-order/guides/english-2tc.json`, "ch" is `english-1tc-council-hall.json` beside it, and "list" is `lib/aoe4-build-order/guides/guides.ts`. Assertion lines are in the spec.

| Break (file:line, symbol) | Run against | Assertion that failed |
|---|---|---|
| list:10 `GUIDES`, `english2tc` removed | test 1 | :53 heading (`unknown guide english-2tc`) |
| list:10 `GUIDES`, `english1tcCouncilHall` removed | test 2 | :53 heading |
| 2tc:7 `role` set to `holdout` (the other role) | test 1 | :53 heading |
| ch:7 `role` set to `calibration` (the other role) | test 2 | :53 heading |
| 2tc:65 `feudal.at` 285 to 280 | test 1 | :55 timed values |
| ch:42 `council-hall.at` 150 to 145 | test 2 | :55 timed values |
| 2tc:69 `villagers-24.count` 24 to 23 | test 1 | :56 counted values |
| ch:47 `villagers-25.count` 25 to 24 | test 2 | :56 counted values |
| 2tc:71 `gold-gatherers` recorded as `banked` (same time and value) | test 1 | :58 counts per kind |
| ch:46 `gold-gatherers` recorded as `banked` | test 2 | :58 counts per kind |
| 2tc:47 White Tower trigger 43 to 200 villagers | test 1 | :59 unreached (White Tower, Castle) |
| ch:21 Council Hall trigger 13 to 200 villagers | test 2 | :59 unreached (Council Hall, Feudal) |
| 2tc:19 Abbey of Kings on a guide time (135 s) instead of a villager count | test 1 | :60 problem lines |
| ch:21 Council Hall on a guide time (150 s) instead of a villager count | test 2 | :60 problem lines |
| 2tc:40,45 the two late `build house` steps removed (only the guide's dated houses) | test 3 | :68 villagers, got 39 |
| 2tc:47 White Tower trigger 43 to 200 villagers | test 4 | :81 `startedAt` is a number, got null |
| 2tc:46 deer-to-sheep `move` step removed (builders wait, as before the rework) | test 4 | :84 at most 44, got 45 |
| 2tc:19 unknown building id `abbey-of-king` | test 4 | :76 status 200, got 400 |

`tree-record.py` on the task checkout, before the scratch was created and after it was removed, gave the same output both times: status `?? acceptance/aoe4-english-guides.spec.ts`, `hash 1215a9c5054f0f0e347e7d734cc92792c4c3d798`. The commit was made after that.

## Criteria not fully expressible in this harness

- Criterion 1: `guide-check` shows each checkpoint's time, value and kind, not its `building`, `resource`, `event` or `age` fields. Those exact fields are pinned by `lib/aoe4-build-order/guides/guides.test.ts`.
- Criterion 4: file name equals `slug`, `build.source` equals `url`, and `checkBuildOrder` returns the build unchanged have no output at a boundary. The same unit file covers them.
- Criterion 6 (no invariant regressions): no test of its own; the runs above are the regression check.

## Verdict
verdict: PASS
tip: eaafe771dcc1377da40f61e90cd71770953eb8b6
