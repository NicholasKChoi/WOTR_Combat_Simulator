# SGS-268 acceptance-test 9

Branch `sgs-268-wing-gating-grants`, reviewed tip a7824008; tip after my work c3c036881201315babdb3fb8d1be4495326ce3aa (one test commit).

## Tests written

`acceptance/aoe4-abbasid-wing-gating.spec.ts` (criterion 14, the route body; the OpenAPI part is pinned by existing contract spec):
1. `boot-camp in the Feudal Age without the Military Wing waits on a research detail naming the wing for the whole horizon`: real Abbasid build over `POST /api/aoe4-build-order/simulate` answers 200, the body validates as `SimulationResult` (`expectValid`), the boot-camp step is `waiting`, `startedAt` null, `waitingOn: prerequisite`, `waitingFor` the `research` detail naming Military Wing, `waitDetails` holds one `research` entry of horizon minus the economic wing's completion, and `waitBreakdown.prerequisite` equals the sum of its waitDetails.
2. `boot-camp behind a Military Wing in research waits on the wing only until it completes, then starts`: the `research` wait lasts exactly the wing's research time and boot-camp then completes.

## Results

- Harness ran: `commands.acceptanceSetup` then Playwright, one `run.sh` command. My spec, plus `aoe4-abbasid-wing-age-up`, `aoe4-simulate-api-contract`, `aoe4-simulate-api-research`, `aoe4-simulate-api-waits`: 129 passed, 0 failed.
- Lint `npx tsc --noEmit && npm run lint:dup`: clean (a first jscpd hit on the opening shared with the wing-age-up spec was fixed by building the moves from a table).
- No acceptance spec in the diff other than the contract spec edits; the implementer's tests are unit tests, reviewed in review 8.

## Skipped tests

None in the run.

## Mutation checks

Ran in scratch `mutate-268` (provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`); each break was reset with `git checkout -- lib` plus `git diff --exit-code` before the next.
tree-record of the task checkout before and after (listing `?? acceptance/aoe4-abbasid-wing-gating.spec.ts`, hash a7700c3abb4ed94ee3155d8e5be460d425956165): identical, MATCH. The spec was finalized before this record; a later table refactor of the opening only changed the setup the breaks do not touch.

| Break | Item failed | Failing assertion |
|---|---|---|
| `research.ts:81` `required` forced `undefined` (gate skipped) | test 1 and test 2 | test 1 `toMatchObject` (status waiting, waitingFor); test 2 research waitDetails `toEqual` |
| `wait-detail.ts:70` `techWait` names `economic-wing` instead of the requirement | test 1 | `waitingFor` toMatchObject; test 2 waitDetails `toEqual` |
| `simulate.ts:1001` `entry.seconds` keeps the last interval for `research` (accrual alternative) | test 1 waits `toEqual`; test 2 waitDetails `toEqual` | seconds assertions |
| `simulate.ts:1014` breakdown skips `research`-kind waits | test 1 | `waitBreakdown.prerequisite` equals sum of waitDetails (test 2 still passes) |
| `research.ts:~79` `unmetRequirement` releases when the wing is merely in research (rejected alternative: released at start, not completion) | test 2 | research waitDetails seconds `toEqual` |
| `research.ts:~79` `unmetRequirement` always returns the requirement (never released) | test 2 | `bootCamp.status` `toBe('completed')` |

`research.ts:~79` is `unmetRequirement`'s return line. A break of `waitReasonOf` did nothing: it is unused outside tests, so it is not on the route path. I deleted two assertions no break could fail: `startedAt` equals the wing completion (the busy House of Wisdom forces that start with or without the gate) and the `step-stuck` warning. The remaining unbroken assertions are data preconditions that make the test meaningful (`economic.status` completed and `completedAt` > 0, `wing.status` completed).

## Criteria not expressible

None. Criterion 14's OpenAPI half (closed `research` variant, `info.version` 2.13.0) is pinned by `aoe4-simulate-api-contract.spec.ts:121` and `:552` per review 8 and passed in this run.

## Verdict
verdict: PASS
tip: c3c036881201315babdb3fb8d1be4495326ce3aa
