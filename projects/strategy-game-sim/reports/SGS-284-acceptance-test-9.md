# SGS-284 acceptance-test report

- Branch `sgs-284-fit-gather-and-walk-numbers`, reviewed tip `91b85546793540670dc05bbf9ead019d8575fe96`, new tip `6c0100a78391584ccd815f21a722d9b5fd3d1472` (one test commit, not pushed). First, full run.
- Base: `origin/main` and merge base `e73a9828ccbe31f5f2154f09c9885438bf96774a`.
- Result: PASS. Three acceptance tests added and passing. 11 existing page and spec-file tests fail, none traced to this ticket (nine are the filed `main` failures, two more also fail at the merge base).
- The acceptance suite is therefore not fully green, so the "acceptance suites pass" part of criterion 11 holds only apart from failures `main` already has.

## Tests written

All in `acceptance/aoe4-guide-check-cli.spec.ts`, through `scripts/guide-check.ts`, reusing the spec's helpers.

- `every one of the five guides passes: none is outside or unreached, none has a problem, and the command exits 0` (criteria 5, 7 slugs and roles, 9 exit status).
- `each stored tolerance exception is its reported miss, seconds rounded up to a multiple of 5 and villagers whole` (criterion 6). It first requires both a seconds and a villager exception to exist.
- `the committed summary is the one --write produces for the stored guides` (criterion 8).

All three passed.

No existing spec expected exit 1 or an `outside` line from the stored guides (`aoe4-guide-check-cli` derives the exit status from the report, `aoe4-english-guides` does not check it), so none needed an updated expectation.

## Criteria not expressible in this harness

- 1 to 4 (fit source format, sums, evidence, frozen `build` and `inputs`): rules over data values, with no page, route or command that shows them. `guides.test.ts` covers them. No number is fitted, so 2 and 3 add no test.
- 7, the guide URLs and the Castle checkpoint: not in the command's output in a way worth a second test; unit-covered. The existing CLI spec checks every stored checkpoint against the report.
- 10 (production floors and cap) and the `builds.test.ts` part of 11: library constants and unit bars.
- 12 (docs) and 13 (invariants): review checks. The simulate API's documented examples (criterion 11) are covered by the existing `aoe4-simulate-api-contract.spec.ts`, which passed.

## Harness run

The harness ran on Chromium (Playwright 1.64.1). Each command was one `run-command.py` call: `link-node-modules.sh . && npm run acceptance:setup && npx playwright test ...`.

- Targeted: `aoe4-guide-check-cli aoe4-english-guides aoe4-simulate-api`: 549 passed.
- Whole suite, all apps, including the three new tests:

| Shard | Passed | Failed |
|---|---|---|
| 1/4 | 439 | 7 |
| 3/8 | 228 | 1 |
| 4/8 | 227 | 0 |
| 3/4 | 437 | 0 |
| 4/4 | 440 | 3 |
| Total | 1771 | 11 |

Shards 3/8 and 4/8 together are shard 2/4, whose first single run hit my 595 s `timeout` and was rerun split. The timeout left that run's `next dev` running on port 3839; I stopped its five processes by PID before the rerun. Nothing is running now.

- Skipped tests: none.

## Failures

Nine are on the filed list (BACKLOG.md, `[follow-up SGS-282]`) and fail as recorded there, so they were not repeated at the base: `aoe4-auto-run.spec.ts:141`, `aoe4-build-order-step-band.spec.ts:140`, `aoe4-build-sets.spec.ts:329`, `aoe4-chart-views.spec.ts:280` (1200 px and 1800 px), `aoe4-civ.spec.ts:138`, `aoe4-marker-labels.spec.ts:77`, `aoe4-units-chart-upgrade-dots.spec.ts:460` and `:737`. The tenth on that list, `aoe4-set-browser.spec.ts:124`, passed this time.

Two are not on the list. Both were run at the merge base `e73a982` in the mutation scratch with `--repeat-each=3` and failed 3 of 3, so they are not classified against this ticket, which changes nothing either one exercises.

| Test | Observed |
|---|---|
| `acceptance/fight-api-spec-surface.spec.ts:100` has exactly the pinned fight and AoE4 schema names | `docs/api/openapi.json` has `BuildSetListResponse` and `BuildSetSummary`, which the pinned list lacks. This branch does not touch either file. |
| `acceptance/aoe4-build-order-step-band.spec.ts:116` moving focus between controls of one row | the recorded band list differs from the expected one (30 lines expected and not received, 5 unexpected). |

## Mutation checks

Run in the `mutate-SGS-284` scratch (`checkout.py scratch`, with the edited spec copied in and committed there), provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`. Each break was reset with `git checkout -- <file>` and confirmed with `git diff --exit-code` (exit 0) before the next. The scratch is removed.

| Break | Item | Assertion that failed |
|---|---|---|
| `lib/aoe4-build-order/guides/guides.ts:10`, `abbasid34tc` dropped from the list | test 1, five guides and roles | headings `toEqual` (line 132): `abbasid-3-4-tc (holdout)` missing |
| `data/aoe4-build-order/guides/abbasid-eco-wing-2tc.json:31`, Feudal exception 20 to 15 | test 1, none outside | outside/unreached lines (line 139): `feudal ... outside` |
| `data/aoe4-build-order/guides/abbasid-3-4-tc.json:92`, Culture Wing research given a trigger that never fires | test 1, none unreached | same assertion: `culture-wing` and `castle` `not-reached` |
| `data/aoe4-build-order/guides/english-1tc.json:40`, exception added to a checkpoint within default | test 1, no problem | problem lines (line 140) |
| `lib/aoe4-build-order/guides/cli-run.ts:75`, always returns exit 1 | test 1, exits 0 | `status` `toBe(0)` (line 141) |
| `abbasid-eco-wing-2tc.json:35`, value 35 to 33 (alternative: the exact miss, not rounded) | test 2, seconds rounded to 5 | `stored` `toEqual(needed)` (line 164) |
| `english-1tc.json:44`, value 25 to 30 (oversized) | test 2, no larger than the miss | same assertion |
| `abbasid-3-4-tc.json:123`, villager value 4 to 5 (alternative: villagers also rounded to 5) | test 2, villagers whole | same assertion |
| `abbasid-3-4-tc.json` and `english-2tc.json`, villager exceptions removed | test 2, both units present | `units` `toEqual` (line 163) |
| `lib/aoe4-build-order/guides/summary.ts:20`, reported checkpoints counted too | test 3 | written summary `toEqual` committed (line 171) |

The first attempt at the problem-line break edited a step trigger with the same text instead of the checkpoint, so the test passed; the break was reset and redone on the checkpoint, as listed.

`tree-record.py` on the task checkout before the scratch and after its removal gave the same listing (` M acceptance/aoe4-guide-check-cli.spec.ts`) and the same `hash 72b080f7f5858da150400bca77bdea440fcd6029`.

## Lint and commit

`npx tsc --noEmit && npm run lint:dup` passed with 0 clones. Committed `6c0100a78391584ccd815f21a722d9b5fd3d1472`, authored and committed as NicholasKChoi. Not pushed.

## Out of scope

- `acceptance/fight-api-spec-surface.spec.ts:100` fails on `main` and is not in BACKLOG.md.
- `acceptance/aoe4-build-order-step-band.spec.ts:116` fails on `main` and is not in BACKLOG.md.

## Verdict
verdict: PASS
tip: 6c0100a78391584ccd815f21a722d9b5fd3d1472
