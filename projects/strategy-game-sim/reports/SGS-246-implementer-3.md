# SGS-246 implementer report

- Ticket: SGS-246, add the `skip after Ns` step marker
- Branch: `sgs-246-skip-after-step-marker`, base `origin/main` (27aa0bb)
- Tip: `0dd08e2011507a88edb3efdf7bd054e70c4c3457`
- Commits: 0999b99 "Add the skip after Ns step marker", 0dd08e2 "Make the skip marker tests fail on their own assertions"
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-246-skip-after-step-marker`

## Files touched

Production:
- `lib/aoe4-build-order/schema.ts`: adds the `skipAfterSeconds` bound (1..3600) and the optional common step field. Raises `textChars` from 100000 to 120000 so the longest valid order still fits (S3).
- `lib/aoe4-build-order/parse-text.ts`: parses `skip after Ns` as the last suffix of any action line. Rejects it on a `start` line. `formatBuildStep` prints it last.
- `lib/aoe4-build-order/model.ts`: adds `skipped` to `StepTiming.status`, a `skippedAt` field and the `step-skipped` SimWarning variant.
- `lib/aoe4-build-order/depletion.ts`: `tieRank` puts `step-skipped` in the same group as `step-stuck`, ordered by step.
- `lib/aoe4-build-order/simulate.ts`: adds `skipDueAt`. The skip is decided only in an instant's last `offerSteps` pass. `nextWake` wakes at `armedAt + N`, and a skipped step stops waiting. Adds the `step-skipped` warning, the `skipped` final status and the shared `stepLabel`.
- `lib/aoe4-build-order/cap-test-helpers.ts`: `worstCaseStep` sets `skipAfterSeconds` to its widest value.
- `components/apps/aoe4-build-order/step-annotations.ts`: adds `StepRun.skippedAt` and the skipped cause text. Adds `ADVANCE.skipped` and `isDone`. `combineRuns` handles skipped copies.
- `components/apps/aoe4-build-order/step-annotation.tsx`: a skipped run never gets the warning tone. The done count includes skipped copies.
- `components/apps/aoe4-build-order/step-table-model.ts`: `changeAction` keeps `skipAfterSeconds`.
- `components/apps/aoe4-build-order/page-help.tsx`: help text for skipped steps.

Docs:
- `docs/api/openapi.json`: version 2.11.0. Adds `skipAfterSeconds` on every BuildStep variant, the `skipped` status, the required nullable `skippedAt`, the `step-skipped` warning variant, and `skippedAt: null` in the examples.
- `docs/aoe4-build-order-format.md`: the field, paste grammar, StepTiming fields, warning, state diagram and status table.
- `docs/aoe4-build-order.md`: the 120,000 cap, the bounds row, the skip rule in Ordering and triggers, Priority release, Queues, sort order and Severity.
- `docs/aoe4-build-order-ui.md`: how the run cell and popover show a skipped step and how copies combine.
- `lib/aoe4-build-order/README.md`: the event loop bullets.

Tests:
- `lib/aoe4-build-order/simulate-skip.test.ts` (new): engine behaviour of the skip.
- `lib/aoe4-build-order/schema.test.ts`, `parse-text.test.ts`, `depletion.test.ts`, `cap-test-helpers.test.ts`, `simulate.test.ts`, `simulate-house-gate.test.ts`: new or changed cases (details below).
- `components/apps/aoe4-build-order/step-annotation.test.ts`, `step-annotations.test.ts`, `step-table-model.test.ts`: new cases plus `skippedAt: null` in fixtures.
- `acceptance/helpers.ts`: the Timing type gets `skipped` and `skippedAt`.
- `acceptance/aoe4-simulate-api-contract.spec.ts`: covers the variant, field locations and keys, and adds a real 200 with a skipped step.
- `acceptance/aoe4-builds-api-contract.spec.ts`, `aoe4-gathered-resources.spec.ts`, `aoe4-named-builds-api-contract.spec.ts`, `aoe4-simulate-api-issue-shape.spec.ts`: version bump from 2.10.0 to 2.11.0.

## Tests

- Full unit suite (`commands.unit`, via run.sh): 115 files passed, 1 skipped; 3680 tests passed, 2 skipped, 0 failed.
- `simulate-skip.test.ts` alone: 19 passed.

Invariants the tests encode:
- **A1.** `skipAfterSeconds` is a request field with schema bounds.
- **A2.** A skipped step spends nothing and releases its reserve at the skip instant. Tested by the reserve test, with `noneNegative`.
- **A3.** Timing is deterministic: `armedAt + N` exactly. Starting beats skipping at the same instant. A timer past the run end leaves the presets unchanged.
- **S3.** The bounds 1..3600 hold, and the worst-case order fits the caps.

Acceptance spec files I edited. Each ran alone with `bash /home/choin/git/code-factory/scripts/run.sh . "bash $FACTORY_DIR/bin/link-node-modules.sh . && npm run acceptance:setup && npx playwright test <file>"` from the task checkout:

| Spec file | Result |
|---|---|
| `acceptance/aoe4-simulate-api-contract.spec.ts` | 76 passed |
| `acceptance/aoe4-gathered-resources.spec.ts` | 6 passed |
| `acceptance/aoe4-builds-api-contract.spec.ts` | 22 passed |
| `acceptance/aoe4-named-builds-api-contract.spec.ts` | 15 passed |
| `acceptance/aoe4-simulate-api-issue-shape.spec.ts` | 3 passed |

None skipped.

## Pre-existing tests edited

The ticket's Scope covers the contract, version and StepTiming shape changes. Each edit only follows the new field, status or version and keeps the existing assertions.
- `lib/aoe4-build-order/simulate.test.ts`: "completes a rally step the instant it arms" (line 400) and "pauses at once, lets the paid villager spawn and pays no more" (line 435). The exact StepTiming objects gain `skippedAt: null`, which the new required field forces.
- `lib/aoe4-build-order/simulate-house-gate.test.ts`: `digestTimeline` now strips `skippedAt` too, so the pinned digests stay the same. Those pins are a digest of the timings, and this change adds no timing.
- `components/apps/aoe4-build-order/step-annotation.test.ts` and `step-annotations.test.ts`: StepRun fixtures gain `skippedAt: null`, which the new required field forces.
- `lib/aoe4-build-order/schema.test.ts`, bound table:
  - The `textChars` row changes from `0 100000` to `0 120000`, the S3 cap raise.
  - New row: `skipAfterSeconds 1 3600 int`.
- `lib/aoe4-build-order/cap-test-helpers.test.ts`: the `everyAction` expectation adds `skipAfterSeconds`, which the worst-case step now carries.
- Four acceptance specs:
  - `aoe4-builds-api-contract.spec.ts:27-28`
  - `aoe4-gathered-resources.spec.ts:67-69`
  - `aoe4-named-builds-api-contract.spec.ts:30-31`
  - `aoe4-simulate-api-issue-shape.spec.ts:13-16`

  Each changes the document version from 2.10.0 to 2.11.0, the minor bump the ticket's contract change needs.
- `acceptance/aoe4-simulate-api-contract.spec.ts`:
  - The variant list (line 112) adds `step-skipped`.
  - The field-location list adds `skipAfterSeconds` on the six BuildStep variants.
  - The warning key tuple and the stepTiming key list add `skippedAt`.
  - These are the new contract.

## Doc claims

Each sentence was reread against the code it cites.

### Paste grammar and validation

**"an optional `skipAfterSeconds` (an integer 1..3600) on every action, reactions included" / table row "`skipAfterSeconds` (every action) | int | 1..3600 | never skips"**
- `schema.ts` `common.skipAfterSeconds: count('skipAfterSeconds').optional()` and `LIMITS.skipAfterSeconds: bound(1, 3600)`. `count` is an integer check.
- `simulate.ts` `skipDueAt` returns null when the field is absent.

**"Any action line may end with `[skip after Ns]`"**
- `parse-text.ts` `parseAction` reads `skip`, `after` and SECONDS after every action's suffixes.

**"`skip after Ns` is the words `skip after`, a space, an integer, and `s` with no space"**
- SECONDS is `/^(\d+)s$/`, checked by the parse-text rows `skip after 30` and `skip after 1.5s`.

**The rest of that bullet (malformed forms, `0s`/`3601s` out-of-range, and the `start` error `'start' takes no 'skip after'`), plus the produce suffix order "`[xN]`, `[-> node]`, `[walk Ns]`, `[skip after Ns]`"**
- `parse-text.ts` `parseAction`/`parseStart`, and the parse-text test rows at lines 575-594.

**"`skipAfterSeconds` prints as `skip after Ns` at the end of the line" / comment "Formats one step as its paste line, trigger first and any `skip after` last"**
- `formatBuildStep` returns `words(formatTrigger, formatAction, skip)`.

**"textToBuildOrder: 120,000-char cap" / "caps it at 120,000" / table "120,000 chars"**
- `schema.ts` `LIMITS.textChars: bound(0, 120000)`.

### StepTiming fields

**"`status` is one of `completed`, `in-progress`, `waiting`, `not-reached` or `skipped`; ... `skippedAt` is when it was skipped (`armedAt + skipAfterSeconds`), `null` for every other status"**
- `model.ts` StepTiming.
- `simulate.ts` `offerStep` sets `skippedAt = engine.time` only when `engine.time >= skipDueAt`. `nextWake` wakes at that same sum, so the two times are equal.
- `finalStatus` returns `skipped` only when `skippedAt !== null`.

**"`waitSeconds` is ... `skippedAt - armedAt` for a skipped one"**
- `offerStep`: `timing.waitSeconds = timing.skippedAt - timing.armedAt`.

**"the reason of its last failed check before the skip for a `skipped` step"**
- `offerStep` sets `waitingOn` before the skip test and never clears it on skip.

**"(a skipped step accrues nothing after `skippedAt`)"**
- `accrueWait` and `waitingSteps` both exclude `skippedAt !== null`.

**"`waitingFor` ... at the horizon a `waiting` or `skipped` step has the detail of its last failed offer"**
- `offerStep` sets `waitingFor` before the skip and does not clear it.
- Model comment: "A skipped step keeps the detail it had when it was skipped".

### Warnings and sort order

**"A skipped step gets no `step-stuck` warning; it gets one `step-skipped` warning (severity `info`, with `step` and `waitingOn` ...), whose `at` is its `skippedAt` and whose message reads `step 4 (move, copy 1 of 3) was skipped at 0:40 while waiting on villagers, from 0:10.`"**
- `simulate.ts` result assembly: stuck filters `status === 'waiting'`, skipped filters `status === 'skipped'`.
- `stepSkippedWarning` (severity 'info', `at: skippedAt`) and `stepLabel`.

**"`farm-idle`, then `step-stuck` and `step-skipped` together by step index" (format doc, model doc, depletion comments)**
- `depletion.ts` `tieRank` returns `[1, step, 0]` for both codes.

**"| `step-skipped` | `info` |"**
- `stepSkippedWarning`.

### Ordering and triggers paragraph (`aoe4-build-order.md`)

**"skipped when it has not started N seconds after its `armedAt`"**
- `offerStep`.

**"a step that never arms is never skipped and stays `not-reached`"**
- `skipDueAt` returns null while `armedAt` is null.

**"a started step ... never skips"**
- The skip branch runs only when `outcome.started === false`, and the steps loop does not offer started steps again.

**"The engine wakes at exactly `armedAt + N`"**
- `nextWake` pushes `skipDueAt` for each waiting step.

**"the first offer only tries to start the step, and the skip is decided in the instant's last offer ... starts: starting wins"**
- `runInstant` passes `lastPass=false`, then `applyDueEvents`, then `true`.

**"the next step is offered in the same instant"**
- The `offerSteps` loop continues on `'skipped'`.

**"A skipped step spends nothing"**
- The skip branch sets no reserve or hold, and no handler started it.

**"`waitBreakdown` and `waitDetails` sum to it"**
- `accrueWait` up to the skip instant, tested at `simulate-skip.test.ts:128-129`.

**"A reaction with the field is skipped the same way; ... a skipped reaction is not offered again"**
- `offerReactions` passes over `skippedAt !== null`.

**"Each copy of a repeated step has its own `armedAt` and timer"**
- `skipDueAt` uses the copy's own timing.

### Other engine docs

**"A skipped step stops reserving and holding at its skip instant, so a producer order its reserve held back pays at that instant."**
- `offerSteps` resets `engine.reserve`/`held` each pass and sets them only for a non-skipped unstarted step.
- Tested by the reserve test (starts `[0, 42]`).

**"unless its `skipAfterSeconds` runs out first" (Queues)**
- Same skip branch.

**"started or been skipped; a step without a trigger arms as soon as those steps have started or been skipped"**
- The cursor advances past skipped steps in `offerSteps`.

**"a step that was skipped is `skipped`"**
- `finalStatus`.

**"apart from ... the `step-stuck` and `step-skipped` messages"**
- `stepLabel` uses `source`, `copy` and the copy count.

### README event loop

**"the skip instant (`armedAt + skipAfterSeconds`) of each waiting step with `skipAfterSeconds`" / "In the instant's last `offerSteps` only (the one after `applyDueEvents`), `offerStep` skips a step ... sets no reserve or hold for it, and the cursor moves on in the same pass; a skipped reaction is not offered again"**
- `nextWake`, `runInstant`, `offerStep`, `offerSteps` and `offerReactions` as above.

**"each step gets its final status (`skipped` when it has a `skippedAt`), then the depletion results, the step-stuck warnings, the step-skipped warnings and the farm idle warnings are sorted"**
- `simulateBuildOrder` result assembly.

### UI docs and help (`aoe4-build-order-ui.md`, `page-help.tsx`)

**"A `skipped` step ... has an en dash for Finished, its wait as Waited, and ends with `skipped at <m:ss> (<cause>)`"**
- `finishedText`, `waitedText` and `causeText` in `step-annotations.ts`.

**"except a `skipped` step, which never has one, however long it waited" / help "A skipped step is never yellow, however long it waited."**
- `annotationToneClass` (`run.status !== 'skipped' && ...`).

**"shows skipped at, the time, and what it last waited on"**
- `causeText`.

**"Finished the latest completed copy's finish once every copy has completed or been skipped and at least one completed ... or when every copy was skipped"**
- `combineRuns`: `completedAt: isDone({status}) && completed.length > 0 ? Math.max(...completed) : null`.
- The status is the least-advanced copy status, with skipped ranked equal to completed in `ADVANCE`.

### Code comments

- **"A skipped step gave up on purpose, so its wait, however long, is not a warning."**: `annotationToneClass`.
- **"A skipped copy counts as passed, the same as a completed one." / "Whether a copy counts as done: completed or skipped."**: `ADVANCE.skipped = 3` and `isDone`.
- **"every step carries skipAfterSeconds, which any action takes" / "each with skipAfterSeconds at its widest"**: `worstCaseStep` (`widestNumber('skipAfterSeconds')`).
- **"Non-null only when the status is skipped."**: `finalStatus`.
- **"A step with skipAfterSeconds that has not started that many seconds after it armed is skipped."**: `offerStep`.
- **"The wait details, the copy fields and skippedAt are left out, so the pins stay a digest of the timings alone."**: `digestTimeline`.
- **"Nobody gathers gold at the start, so a move off gold waits on villagers until someone is sent there."**: the test fixture `offGold`. The starting game has no gold gatherers, and test line 18 asserts `waitingOn: 'villagers'`.
- **"First non-reaction step not yet started or skipped; ..."**: the `offerSteps` loop.
- **"The instant a step with skipAfterSeconds is skipped if it has not started; nextWake wakes at this same sum."**: `skipDueAt` is used by both `offerStep` and `nextWake`.
- **"Only the instant's last offer pass skips a step that did not start, so an event due at the skip instant can still let it start."**: `lastPass`.
- **"A skipped step sets no reserve or hold, so what it held is free in the same instant."**: `offerSteps`.
- **"... including the skip instant of each waiting step with skipAfterSeconds."**: `nextWake`.
- **"The armed cursor step and every armed reaction not yet started; a skipped step no longer waits."**: `waitingSteps`.
- **"The submitted step number and action, with the copy for a step with two or more copies."**: `stepLabel`.

### Measured lengths (S3)

| Item | Size | Cap |
|---|---|---|
| Worst-case paste line | 112 chars | none |
| Worst-case text | 113,137 chars | new 120,000 cap |
| Saved record | 205,927 bytes | `SAVED_BUILD_MAX_BYTES` 262,144, unchanged |
| Request body | 205,868 bytes | 512 kB route limits, unchanged |

## Pinned outputs

The ticket did not tell me to pin any value the engine returns. The `simulate-house-gate` pins are unchanged.

## Mutation checks

The items list was built from: `at 0dd08e2011507a88edb3efdf7bd054e70c4c3457 8e387a90d77b4dd3`. Re-run at the final tip (same commit) and the line is identical, so no rebuild was needed.

How the checks ran:
- All breaks ran in the `mutate-SGS-246` scratch (`checkout.sh scratch "$PROJECT_DIR" mutate-SGS-246 sgs-246-skip-after-step-marker sgs-246-skip-after-step-marker`), at 0dd08e2, never in the task checkout.
- The scratch was removed and then recreated once at the same commit for two more breaks (SIM-clear-waitingOn unrestricted, SIM-msg-action), then removed again.
- After each break the file was reset with `git checkout --`, and `git diff --exit-code` was clean.
- Provisioning in the scratch: `bash $FACTORY_DIR/bin/link-node-modules.sh .` and `npm run acceptance:setup`, via run.sh.
- Unit breaks ran with `npx vitest run <file> [-t <name>]`. Acceptance breaks ran with `npx playwright test <file> --retries=0`.

`tree-record.sh` on the task checkout:
- Before the first scratch: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After the last scratch was removed: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- The two match.

Notes on some breaks:
- SIM-hold-past-skip was applied by hand, as two edits in `simulate.ts`:
  1. The skip branch at line 580 records `{ until: time + 1, cost: outcome.reserve }`.
  2. `payOrder` at line 644 adds that cost to `heldNeed` until then.

  It replaced an earlier keep-the-reserve break, which crashed `nextWake` (cursor past the end). It does not stand in for a test.
- SIM-clamp-duration and SIM-default-duration stand in for "the timer is cut at the run end" and "the default horizon is long". They use the literals 120 and 3600 the tests run with.

| Item (file:line) | Break (file:line: change) | Alternative substituted | Failing assertion |
|---|---|---|---|
| acceptance/aoe4-builds-api-contract.spec.ts:27 test | docs/api/openapi.json info.version: 2.11.0 -> 2.10.0 | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim row, aoe4-builds-api-contract.spec.ts:27 "is version 2.11.0" | openapi info.version -> 2.10.0 | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim row, aoe4-builds-api-contract.spec.ts:27 "documents exactly the route files" | openapi paths: rename /api/fight to /api/fights | | acceptance/aoe4-builds-api-contract.spec.ts:29 |
| acceptance/aoe4-builds-api-contract.spec.ts:28 | openapi info.version -> 2.10.0 | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-gathered-resources.spec.ts:67 test | openapi info.version -> 2.10.0 | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| claim row, aoe4-gathered-resources.spec.ts:67 "a documented ... property" | openapi SimulationResult.properties.gathered: delete stone | | acceptance/aoe4-gathered-resources.spec.ts:72 |
| claim row, aoe4-gathered-resources.spec.ts:67 "required" | openapi SimulationResult.required: remove gathered | | acceptance/aoe4-gathered-resources.spec.ts:71 |
| claim row, aoe4-gathered-resources.spec.ts:67 "of the closed SimulationResult" | openapi SimulationResult.additionalProperties = true | | acceptance/aoe4-gathered-resources.spec.ts:70 |
| claim row, aoe4-gathered-resources.spec.ts:67 "at version 2.11.0" | openapi info.version -> 2.10.0 | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-gathered-resources.spec.ts:69 | openapi info.version -> 2.10.0 | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:30 test | openapi info.version -> 2.10.0 | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim row, aoe4-named-builds-api-contract.spec.ts:30 "is version 2.11.0" | openapi info.version -> 2.10.0 | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim row, aoe4-named-builds-api-contract.spec.ts:30 "has both named-builds paths" | openapi path named-builds/{id} -> named-builds/{key} | | acceptance/aoe4-named-builds-api-contract.spec.ts:33 |
| claim row, aoe4-named-builds-api-contract.spec.ts:30 "every operationId is non-empty" | openapi named-builds/{id} patch operationId = '' | | acceptance/aoe4-named-builds-api-contract.spec.ts:35 |
| claim row, aoe4-named-builds-api-contract.spec.ts:30 "and unique" | openapi named-builds/{id} patch operationId = 'updateNamedBuild' (duplicate) | | acceptance/aoe4-named-builds-api-contract.spec.ts:36 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:31 | openapi info.version -> 2.10.0 | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| acceptance/aoe4-simulate-api-contract.spec.ts:112 | openapi SimWarning.oneOf: pop the step-skipped variant | | acceptance/aoe4-simulate-api-contract.spec.ts:112 |
| acceptance/aoe4-simulate-api-contract.spec.ts:351 test | openapi StepTiming.status.enum: remove 'skipped' | | acceptance/aoe4-simulate-api-contract.spec.ts:353 (expectValid; its assertion at line 60) |
| claim row, aoe4-simulate-api-contract.spec.ts:351 "a real 200 with a skipped step validates" | openapi StepTiming.status.enum: remove 'skipped' | | acceptance/aoe4-simulate-api-contract.spec.ts:353 |
| claim row, aoe4-simulate-api-contract.spec.ts:351 "a skipped status without skippedAt does not" | openapi StepTiming.required: remove skippedAt | | acceptance/aoe4-simulate-api-contract.spec.ts:359 |
| acceptance/aoe4-simulate-api-contract.spec.ts:354 | lib/aoe4-build-order/simulate.ts:559: `armedAt + skipAfterSeconds` -> `+ 1` | | acceptance/aoe4-simulate-api-contract.spec.ts:354 |
| acceptance/aoe4-simulate-api-contract.spec.ts:355 | simulate.ts:1145: skipped warning filter -> `() => false` | | acceptance/aoe4-simulate-api-contract.spec.ts:355 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 test | openapi info.version -> 2.10.0 | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| claim row, aoe4-simulate-api-issue-shape.spec.ts:13 "suggestion is an optional" | openapi BuildOrderIssue.required: append suggestion | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:15 |
| claim row, aoe4-simulate-api-issue-shape.spec.ts:13 "string property" | openapi BuildOrderIssue.suggestion.type = integer | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:14 |
| claim row, aoe4-simulate-api-issue-shape.spec.ts:13 "the document version is 2.11.0" | openapi info.version -> 2.10.0 | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 | openapi info.version -> 2.10.0 | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| components/apps/aoe4-build-order/step-annotation.test.ts:135 test | step-annotation.tsx:41: drop `run.status !== 'skipped' &&` | | step-annotation.test.ts:139 |
| claim row, step-annotation.test.ts:135 "with its wait" | step-annotations.ts:48: skipped reads as STILL_WAITING | | step-annotation.test.ts:138 |
| claim row, step-annotation.test.ts:135 "and skip text" | step-annotation.tsx:104: blank step-blocked-by for skipped | | step-annotation.test.ts:138 |
| claim row, step-annotation.test.ts:135 "and no warning background" | step-annotation.tsx:41: drop `run.status !== 'skipped' &&` | the warning tone as for any long wait | step-annotation.test.ts:139 |
| claim row, step-annotation.test.ts:135 "however long it waited" (fixture waits 75 s, longWait) | step-annotation.tsx:41: drop the skipped exclusion | | step-annotation.test.ts:139 |
| components/apps/aoe4-build-order/step-annotation.test.ts:138 | step-annotations.ts:43: Finished shows skippedAt for a skipped run | skippedAt as Finished instead of an en dash | step-annotation.test.ts:138 |
| components/apps/aoe4-build-order/step-annotation.test.ts:139 | step-annotation.tsx:41: drop the skipped exclusion | | step-annotation.test.ts:139 |
| components/apps/aoe4-build-order/step-annotation.test.ts:140 | step-annotation.tsx:41: exclude on `run.skippedAt === null` instead of status | key the exclusion on skippedAt | step-annotation.test.ts:140 |
| components/apps/aoe4-build-order/step-annotations.test.ts:576 test | step-annotations.ts:48: skipped reads as STILL_WAITING | | step-annotations.test.ts:578 |
| claim row, step-annotations.test.ts:576 "reads its wait" | step-annotations.ts:48: skipped -> STILL_WAITING | | step-annotations.test.ts:578 |
| claim row, step-annotations.test.ts:576 "an en dash for Finished" | step-annotations.ts:43: Finished = skippedAt | skippedAt shown as Finished | step-annotations.test.ts:578 |
| claim row, step-annotations.test.ts:576 "shows a popover with no wait" | step-annotations.ts:50: no popover for skipped with 0 wait | | step-annotations.test.ts:578 |
| components/apps/aoe4-build-order/step-annotations.test.ts:578 | step-annotations.ts:43: Finished = skippedAt | | step-annotations.test.ts:578 |
| components/apps/aoe4-build-order/step-annotations.test.ts:579 | step-annotations.ts:54: skipped detail reads 'Still waiting' | | step-annotations.test.ts:579 |
| components/apps/aoe4-build-order/step-annotations.test.ts:588 | step-annotations.ts:99: `skipped: 3` -> `skipped: 4` | skipped ranked above completed | step-annotations.test.ts:588 |
| claim row, step-annotations.test.ts:588 (it.each name) "ranks with completed when copies combine" | step-annotations.ts:99: `skipped: 3` -> `skipped: 2` | skipped ranked below completed | step-annotations.test.ts:588 |
| components/apps/aoe4-build-order/step-annotations.test.ts:591 test | step-annotations.ts:112: all-skipped copies combine as completed | | step-annotations.test.ts:594 |
| claim row, step-annotations.test.ts:591 "combines all-skipped copies as skipped" | step-annotations.ts:112: all-skipped -> 'completed' | combined as completed | step-annotations.test.ts:594 |
| claim row, step-annotations.test.ts:591 "with no finish" | step-annotations.ts:123: completedAt = first copy's skippedAt when all skipped | | step-annotations.test.ts:594 |
| claim row, step-annotations.test.ts:591 "ending blockedBy" | step-annotations.ts:62: cause text `skipped (cause)` without the time | | step-annotations.test.ts:595 |
| claim row, step-annotations.test.ts:591 "with the first skipped copy" | step-annotations.ts:117: cause = last copy with the status | the last copy as cause | step-annotations.test.ts:594 |
| components/apps/aoe4-build-order/step-annotations.test.ts:594 | step-annotations.ts:117: cause = last matching copy | | step-annotations.test.ts:594 |
| components/apps/aoe4-build-order/step-annotations.test.ts:595 | step-annotations.ts:62: drop the time from the cause text | | step-annotations.test.ts:595 |
| components/apps/aoe4-build-order/step-annotations.test.ts:598 test | step-annotations.ts:123: `Math.max(...completed)` -> last completed | | step-annotations.test.ts:600 |
| claim row, step-annotations.test.ts:598 "takes the latest completed finish" | step-annotations.ts:123: last completed instead of max | the last copy's finish | step-annotations.test.ts:600 |
| claim row, step-annotations.test.ts:598 "when every copy is completed or skipped" | step-annotations.ts:123: `isDone({status})` -> `status === 'completed'` | finish only when the combined status is completed | step-annotations.test.ts:602 |
| components/apps/aoe4-build-order/step-annotations.test.ts:600 | step-annotations.ts:123: last completed instead of max | | step-annotations.test.ts:600 |
| components/apps/aoe4-build-order/step-annotations.test.ts:602 | step-annotations.ts:123: finish only when status is completed | | step-annotations.test.ts:602 |
| components/apps/aoe4-build-order/step-table-model.test.ts:113 test | step-table-model.ts:74: drop the skipAfterSeconds copy | | step-table-model.test.ts:115 |
| claim row, step-table-model.test.ts:113 "keeps skipAfterSeconds on a change to %s" | step-table-model.ts:74: drop the copy | | step-table-model.test.ts:115 |
| claim row, step-table-model.test.ts:113 "drops the fields that action does not take" | step-table-model.ts:71: `{ ...step, ...defaultStep() }` | keep every old field | step-table-model.test.ts:115 |
| components/apps/aoe4-build-order/step-table-model.test.ts:115 | step-table-model.ts:74: drop the copy | | step-table-model.test.ts:115 |
| lib/aoe4-build-order/cap-test-helpers.test.ts:99 test | cap-test-helpers.ts:64: `widestNumber('repeat')` | | cap-test-helpers.test.ts:101 |
| claim row, cap-test-helpers.test.ts:99 "carries skipAfterSeconds at its widest" | cap-test-helpers.ts:64: widest of repeat instead | | cap-test-helpers.test.ts:101 |
| claim row, cap-test-helpers.test.ts:99 "written last on its paste line" | parse-text.ts:412: skip printed before the action | | cap-test-helpers.test.ts:102 |
| lib/aoe4-build-order/cap-test-helpers.test.ts:101 | cap-test-helpers.ts:64: widest of repeat | | cap-test-helpers.test.ts:101 |
| lib/aoe4-build-order/cap-test-helpers.test.ts:102 | parse-text.ts:412: skip before the action | | cap-test-helpers.test.ts:102 |
| lib/aoe4-build-order/depletion.test.ts:223 test | depletion.ts:196: step-skipped rank 2 (after step-stuck) | | depletion.test.ts:226 |
| claim row, depletion.test.ts:223 "sorts step-skipped by at" | depletion.ts:205: ignore `at` when a step-skipped is compared | | depletion.test.ts:226 |
| claim row, depletion.test.ts:223 "after farm-idle" | depletion.ts:196: step-skipped rank 0 | ranked with node warnings | depletion.test.ts:226 |
| claim row, depletion.test.ts:223 "with step-stuck by step" | depletion.ts:196: step-skipped rank 2 | a group after step-stuck | depletion.test.ts:226 |
| lib/aoe4-build-order/depletion.test.ts:226 | depletion.ts:196: step-skipped rank 2 | | depletion.test.ts:226 |
| lib/aoe4-build-order/parse-text.test.ts:570 | parse-text.ts:241: keep the seconds as a string | | parse-text.test.ts:570 |
| lib/aoe4-build-order/parse-text.test.ts:571 | parse-text.ts:412: print skip before the action | | parse-text.test.ts:571 |
| lib/aoe4-build-order/parse-text.test.ts:574 test | parse-text.ts:241: swallow every token after the seconds | | parse-text.test.ts:584 |
| claim row, parse-text.test.ts:574 "rejects %s" | parse-text.ts:241: swallow trailing tokens | accept the line | parse-text.test.ts:584 |
| claim row, parse-text.test.ts:574 "on its line" | parse-text.ts:317: issue line = line + 1 | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:575 row (`skip after 30s walk 4s`) | parse-text.ts:151: accept skip before walk on move | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:576 row (`build farm ... skip after 30s x3`) | parse-text.ts:235: accept skip before the repeat | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:577 row (`produce ... skip after 30s x3`) | parse-text.ts:241: accept a produce count after skip | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:578 row (`... skip after 30s now`) | parse-text.ts:241: swallow trailing tokens | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:579 row (`skip after` at end) | parse-text.ts:241: seconds optional, default 0 | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:580 row (`skip after 30`) | parse-text.ts:241: SECONDS -> `/^(\d+)s?$/` | `s` optional | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:581 row (`skip after 1.5s`) | parse-text.ts:241: SECONDS allows a decimal | decimal seconds accepted | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:582 row (`skip 30s`) | parse-text.ts:239: `t.keyword('after')` -> `t.accept('after')` | `after` optional | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:584 | parse-text.ts:317: issue line + 1 | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:587 test | parse-text.ts:241: clamp the seconds into 1..3600 | | parse-text.test.ts:589 |
| claim row, parse-text.test.ts:587 "parses skip after %is" | parse-text.ts:241: clamp to 1..3600 | parser clamps instead of validation | parse-text.test.ts:589 |
| claim row, parse-text.test.ts:587 "validation reports out-of-range" | schema.ts:44: bound(0, 3601) | | parse-text.test.ts:590 |
| lib/aoe4-build-order/parse-text.test.ts:589 | parse-text.ts:241: clamp | | parse-text.test.ts:589 |
| lib/aoe4-build-order/parse-text.test.ts:590 | schema.ts:44: bound(0, 3601) | | parse-text.test.ts:590 |
| lib/aoe4-build-order/parse-text.test.ts:593 test | parse-text.ts:300: drop the start-line check | | parse-text.test.ts:594 |
| claim row, parse-text.test.ts:593 "rejects it on a start line" | parse-text.ts:300: drop the check | | parse-text.test.ts:594 |
| lib/aoe4-build-order/parse-text.test.ts:594 | parse-text.ts:300: drop the check | | parse-text.test.ts:594 |
| lib/aoe4-build-order/schema.test.ts:632 | schema.ts:417: drop the field from `common` (stripped) | | schema.test.ts:632 |
| lib/aoe4-build-order/schema.test.ts:635 | schema.ts:44: bound(0, 3600) | 0 allowed | schema.test.ts:635 |
| lib/aoe4-build-order/schema.test.ts:644 | schema.ts:44: bound(1, 3600, false) (non-integer allowed) | | schema.test.ts:644 |
| lib/aoe4-build-order/simulate-skip.test.ts:16 test | simulate.ts:579: `>=` -> `>` | | simulate-skip.test.ts:18 |
| claim row, simulate-skip.test.ts:16 "skips a move off a node" | simulate.ts:867: drop the skip candidate from nextWake | | simulate-skip.test.ts:18 |
| claim row, simulate-skip.test.ts:16 "with too few villagers" | simulate.ts:580: clear waitingOn on skip | | simulate-skip.test.ts:18 |
| claim row, simulate-skip.test.ts:16 "at exactly armedAt + N" | simulate.ts:579: `>=` -> `>` | skip one instant later | simulate-skip.test.ts:18 |
| claim row, simulate-skip.test.ts:16 "starts the next step in that instant" | simulate.ts:621: return after a skip (next step waits a wake) | | simulate-skip.test.ts:19 |
| lib/aoe4-build-order/simulate-skip.test.ts:18 | simulate.ts:867: drop the skip wake | | simulate-skip.test.ts:18 |
| lib/aoe4-build-order/simulate-skip.test.ts:19 | simulate.ts:621: return after a skip | | simulate-skip.test.ts:19 |
| lib/aoe4-build-order/simulate-skip.test.ts:22 test | simulate.ts:579: skip in the first pass too (drop `lastPass &&`) | | simulate-skip.test.ts:25 |
| claim row, simulate-skip.test.ts:22 "an event due at the skip instant makes startable" | simulate.ts:546: move walk ignores the step's walkSeconds | | simulate-skip.test.ts:24 |
| claim row, simulate-skip.test.ts:22 "start rather than skip" | simulate.ts:579: drop `lastPass &&` | skip wins over start | simulate-skip.test.ts:25 |
| lib/aoe4-build-order/simulate-skip.test.ts:24 | simulate.ts:546: walk ignores walkSeconds | | simulate-skip.test.ts:24 |
| lib/aoe4-build-order/simulate-skip.test.ts:25 | simulate.ts:579: drop `lastPass &&` | | simulate-skip.test.ts:25 |
| lib/aoe4-build-order/simulate-skip.test.ts:33 | simulate.ts:559: `Math.min(armedAt + N, 120)` | | simulate-skip.test.ts:33 |
| claim row, simulate-skip.test.ts:31 "skips one step" | simulate.ts:559: `armedAt + Math.min(N, 100)` (row a larger N) | | simulate-skip.test.ts:33 |
| claim row, simulate-skip.test.ts:31 "while the next, with %s, keeps waiting to the end" (row no N) | simulate.ts:559: absent N defaults to 10 | | simulate-skip.test.ts:33 |
| claim row, simulate-skip.test.ts:31 "with a step-stuck warning" | simulate.ts:1144: stuck only for steps without the field | | simulate-skip.test.ts:37 |
| lib/aoe4-build-order/simulate-skip.test.ts:37 | simulate.ts:1144: skipped steps also get step-stuck | | simulate-skip.test.ts:37 |
| lib/aoe4-build-order/simulate-skip.test.ts:38 | simulate.ts:1145: no step-skipped warnings | | simulate-skip.test.ts:38 |
| lib/aoe4-build-order/simulate-skip.test.ts:41 test | simulate.ts:559: `Math.min(armedAt + N, 120)` | skip at the run end | simulate-skip.test.ts:43 |
| claim row, simulate-skip.test.ts:41 "leaves a step waiting when the run ends before armedAt + N" | simulate.ts:559: cut the timer at the run end | | simulate-skip.test.ts:43 |
| lib/aoe4-build-order/simulate-skip.test.ts:43 | simulate.ts:559: cut at the run end | | simulate-skip.test.ts:43 |
| lib/aoe4-build-order/simulate-skip.test.ts:44 | simulate.ts:1144: stuck only for steps without the field | | simulate-skip.test.ts:44 |
| lib/aoe4-build-order/simulate-skip.test.ts:45 | simulate.ts:1145: step-skipped also for waiting steps with the field | | simulate-skip.test.ts:45 |
| lib/aoe4-build-order/simulate-skip.test.ts:50 test | simulate.ts:578: time every copy from the first copy's armedAt | | simulate-skip.test.ts:53 |
| claim row, simulate-skip.test.ts:50 "times each copy from its own armedAt" | simulate.ts:578: shared timer from the first copy | one timer per step | simulate-skip.test.ts:53 |
| claim row, simulate-skip.test.ts:50 "one copy is skipped while the next starts" | simulate.ts:621: return after a skip | | simulate-skip.test.ts:53 |
| lib/aoe4-build-order/simulate-skip.test.ts:52 | simulate.ts:546: walk ignores walkSeconds | | simulate-skip.test.ts:52 |
| lib/aoe4-build-order/simulate-skip.test.ts:53 | simulate.ts:578: shared timer | | simulate-skip.test.ts:53 |
| lib/aoe4-build-order/simulate-skip.test.ts:60 test | simulate.ts:568: arm a step with the field even if its trigger fails | | simulate-skip.test.ts:62 |
| claim row, simulate-skip.test.ts:60 "never arms" | simulate.ts:568: arm regardless of trigger | timer from the offer | simulate-skip.test.ts:62 (armedAt) |
| claim row, simulate-skip.test.ts:60 "or skips" | simulate.ts:568: arm regardless of trigger (then skipped at 1 s) | | simulate-skip.test.ts:62 (status, skippedAt) |
| claim row, simulate-skip.test.ts:60 "a step whose trigger never holds" | simulate.ts:568: same | | simulate-skip.test.ts:62 |
| lib/aoe4-build-order/simulate-skip.test.ts:62 | simulate.ts:568: same | | simulate-skip.test.ts:62 |
| lib/aoe4-build-order/simulate-skip.test.ts:70 | simulate.ts:1138: mark a step skipped when it ran longer than N | timeout on finish | simulate-skip.test.ts:70 |
| lib/aoe4-build-order/simulate-skip.test.ts:71 | simulate.ts:1145: step-skipped for started steps with the field | | simulate-skip.test.ts:71 |
| lib/aoe4-build-order/simulate-skip.test.ts:81 test | simulate.ts:579: reactions never skip | | simulate-skip.test.ts:82 |
| claim row, simulate-skip.test.ts:81 "is skipped N s after it armed" | simulate.ts:579: `!isReaction(step) &&` | | simulate-skip.test.ts:82 |
| claim row, simulate-skip.test.ts:81 "is not started by a villager that reaches its node later" | simulate.ts:597: offer skipped reactions again | | simulate-skip.test.ts:82 |
| lib/aoe4-build-order/simulate-skip.test.ts:82 | simulate.ts:597: offer skipped reactions again | | simulate-skip.test.ts:82 |
| lib/aoe4-build-order/simulate-skip.test.ts:83 | simulate.ts:610: an unstarted armed reaction blocks the steps loop until its skip | | simulate-skip.test.ts:83 |
| lib/aoe4-build-order/simulate-skip.test.ts:86 test | simulate.ts:610: a waiting reaction blocks later steps before its skip | | simulate-skip.test.ts:87 |
| claim row, simulate-skip.test.ts:86 "delays no later step before ... its skip" | simulate.ts:610: block before the skip | | simulate-skip.test.ts:87 |
| claim row, simulate-skip.test.ts:86 "or after its skip" | simulate.ts:610: block after the skip | | simulate-skip.test.ts:87 |
| lib/aoe4-build-order/simulate-skip.test.ts:87 | simulate.ts:610: block before the skip | | simulate-skip.test.ts:87 |
| lib/aoe4-build-order/simulate-skip.test.ts:92 test | SIM-hold-past-skip: simulate.ts:580 and :644 hold the skipped reserve 1 s longer | | simulate-skip.test.ts:114 |
| claim row, simulate-skip.test.ts:92 "is released at the skip instant" | SIM-hold-past-skip | release one second later | simulate-skip.test.ts:114 (got [0, 45]) |
| claim row, simulate-skip.test.ts:92 "so a held producer order pays then" | SIM-hold-past-skip | | simulate-skip.test.ts:114 |
| claim row, simulate-skip.test.ts:92 "and nothing goes negative" | simulate.ts:580: schedule `stone -= 50` 60 s after the skip | | simulate-skip.test.ts:115 (noneNegative, assertion at lib/aoe4-build-order/test-helpers.ts:78) |
| lib/aoe4-build-order/simulate-skip.test.ts:112 | simulate.ts:655: production time x5 | | simulate-skip.test.ts:112 |
| lib/aoe4-build-order/simulate-skip.test.ts:113 | simulate.ts:579: `>=` -> `>` | | simulate-skip.test.ts:113 |
| lib/aoe4-build-order/simulate-skip.test.ts:114 | SIM-hold-past-skip | | simulate-skip.test.ts:114 |
| lib/aoe4-build-order/simulate-skip.test.ts:123 test | simulate.ts:581: drop the waitSeconds assignment on skip | | simulate-skip.test.ts:127 |
| claim row, simulate-skip.test.ts:123 "counts the wait from armedAt to skippedAt only, in waitSeconds" | simulate.ts:581: drop the assignment | | simulate-skip.test.ts:127 |
| claim row, simulate-skip.test.ts:123 "waitBreakdown" | simulate.ts:1017: accrue after the skip too | | simulate-skip.test.ts:128 |
| claim row, simulate-skip.test.ts:123 "and waitDetails" | simulate.ts:1134: accrue details for skipped steps after the skip | | simulate-skip.test.ts:129 |
| lib/aoe4-build-order/simulate-skip.test.ts:124 | simulate.ts:546: walk ignores walkSeconds | | simulate-skip.test.ts:124 |
| lib/aoe4-build-order/simulate-skip.test.ts:127 | simulate.ts:581: drop the assignment | | simulate-skip.test.ts:127 |
| lib/aoe4-build-order/simulate-skip.test.ts:128 | simulate.ts:1017: accrue after the skip | | simulate-skip.test.ts:128 |
| lib/aoe4-build-order/simulate-skip.test.ts:129 | simulate.ts:1134: details after the skip | | simulate-skip.test.ts:129 |
| lib/aoe4-build-order/simulate-skip.test.ts:130 | simulate.ts:580: `waitingOn = null` on skip | clear the reason | simulate-skip.test.ts:130 |
| lib/aoe4-build-order/simulate-skip.test.ts:131 | simulate.ts:580: `waitingFor = null` on skip | | simulate-skip.test.ts:131 |
| lib/aoe4-build-order/simulate-skip.test.ts:135 test | simulate.ts:1042: severity 'warning' | | simulate-skip.test.ts:136 |
| claim row, simulate-skip.test.ts:135 "gives one ... warning per skipped step" | simulate.ts:1145: no step-skipped warnings | | simulate-skip.test.ts:136 |
| claim row, simulate-skip.test.ts:135 "info" | simulate.ts:1042: severity 'warning' | warning severity | simulate-skip.test.ts:136 |
| claim row, simulate-skip.test.ts:135 "at its skippedAt" | simulate.ts:1047: `at: armedAt` | at the arm time | simulate-skip.test.ts:136 |
| claim row, simulate-skip.test.ts:135 "and no step-stuck warning for it" | simulate.ts:1144: skipped steps also stuck | | simulate-skip.test.ts:137 |
| lib/aoe4-build-order/simulate-skip.test.ts:136 | simulate.ts:1047: at armedAt | | simulate-skip.test.ts:136 |
| lib/aoe4-build-order/simulate-skip.test.ts:137 | simulate.ts:1144: skipped steps also stuck | | simulate-skip.test.ts:137 |
| lib/aoe4-build-order/simulate-skip.test.ts:140 test | simulate.ts:1024: `timing.source + 1` -> `timing.step + 1` | | simulate-skip.test.ts:141 |
| claim row, simulate-skip.test.ts:140 "names the submitted step" | simulate.ts:1024: expanded step index | expanded index | simulate-skip.test.ts:141 |
| claim row, simulate-skip.test.ts:140 "its action" | simulate.ts:1024: single-copy label prints 'step' instead of the action | | simulate-skip.test.ts:141 |
| claim row, simulate-skip.test.ts:140 "and copy" | simulate.ts:1024: `copies > 1` -> `copies > 3` | | simulate-skip.test.ts:141 |
| claim row, simulate-skip.test.ts:140 "the skip time" | simulate.ts:1044: print the run end instead of skippedAt | | simulate-skip.test.ts:141 |
| claim row, simulate-skip.test.ts:140 "the reason" | simulate.ts:1044: drop `on ${waitingOn}` | | simulate-skip.test.ts:141 |
| claim row, simulate-skip.test.ts:140 "and the arm time" | simulate.ts:1044: `formatMinSec(0)` for armedAt | | simulate-skip.test.ts:141 |
| lib/aoe4-build-order/simulate-skip.test.ts:141 | simulate.ts:1044: drop the reason | | simulate-skip.test.ts:141 |
| lib/aoe4-build-order/simulate-skip.test.ts:152 test | simulate.ts:948: initial `skippedAt: 0` | | simulate-skip.test.ts:155 |
| claim row, simulate-skip.test.ts:152 "%s runs with no skip" | simulate.ts:948: initial `skippedAt: 0` | | simulate-skip.test.ts:155 |
| claim row, simulate-skip.test.ts:152 "a timer past the run end changes nothing" | simulate.ts:575: a step with the field sets no reserve | | simulate-skip.test.ts:159 |
| lib/aoe4-build-order/simulate-skip.test.ts:154 | data/aoe4-build-order/builds/english-1tc.json: steps = [] | | simulate-skip.test.ts:154 |
| lib/aoe4-build-order/simulate-skip.test.ts:155 | simulate.ts:948: initial `skippedAt: 0` | | simulate-skip.test.ts:155 |
| lib/aoe4-build-order/simulate-skip.test.ts:156 | simulate.ts:1145: step-skipped for every armed non-skipped step | | simulate-skip.test.ts:156 |
| lib/aoe4-build-order/simulate-skip.test.ts:157 | schema.ts:62: default durationSeconds 1200 -> 3600 | | simulate-skip.test.ts:157 |
| lib/aoe4-build-order/simulate-skip.test.ts:159 | simulate.ts:575: a step with the field sets no reserve | | simulate-skip.test.ts:159 |
| lib/aoe4-build-order/simulate.test.ts:400 | simulate.ts:948: initial `skippedAt: 0` | | simulate.test.ts:400 |
| lib/aoe4-build-order/simulate.test.ts:435 | simulate.ts:948: initial `skippedAt: 0` | | simulate.test.ts:435 |

How the failing cells were read: each one is the first failing line vitest or Playwright reported inside that item's own test. When a break failed other tests too, those are listed in the run log, not here. Every break was reset, and the scratch was clean after each one.

## Codegen, build, lint

- Codegen: no `codegen` command is configured.
- Build: `next build` succeeded.
- Lint (`commands.lint`, which includes the type check): zero issues, test files included. `tsc` was clean and jscpd found 0 clones.
- Every acceptance spec I edited ran alone and passed. None was blocked.

## Invariant check

- **A1 upheld.** `skipAfterSeconds` is a request field on the build order. No game data or catalog number changes.
- **A2 upheld.** A skipped step sets no reserve or hold and calls no handler, so it spends nothing. Its reserve is free in the same instant (reserve test, `noneNegative`).
- **A3 upheld.** The skip time is `armedAt + N` from simulated time only. No clock and no randomness. The presets give the same result with a timer past the run end.
- **S3 upheld.**
  - The field is bounded 1..3600.
  - The paste-text cap was raised from 100,000 to 120,000 so that the worst-case valid order, at 113,137 chars, parses.
  - The saved record (205,927 bytes, cap 262,144) and the request body (205,868 bytes, 512 kB limit) still fit, with their caps unchanged.

## Unverified assumptions added

None. The ticket's field stays `none`.

## Defects fixed in code this ticket changes

None beyond the feature. The house-gate digest was adjusted only so it ignores the new key.

## Out-of-scope findings

- The depletion "Results" warnings table in `docs/aoe4-build-order.md` lists node warnings only. I did not add a `step-skipped` row there. Step-skipped is covered by the Severity table, the sort sentence and the skip paragraph.
- When this session started, the main repo checkout (not the task checkout) showed ` M data/aoe4-build-order/README.md` and untracked sandbox placeholder files (`.bash_profile`, `.bashrc`, `.claude/`, `.gitconfig`, `.gitmodules`, `.idea`, `.mcp.json`, `.profile`, `.ripgreprc`, `.zprofile`, `.zshrc`). I did not touch or stage any of them.

## Verdict

verdict: needs_review
tip: 0dd08e2011507a88edb3efdf7bd054e70c4c3457
