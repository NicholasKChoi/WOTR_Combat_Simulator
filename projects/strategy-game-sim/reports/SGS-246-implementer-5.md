# SGS-246 implementer 5 (rework 1)

- Ticket: SGS-246, Add the `skip after Ns` step marker. This pass is the corrective pass for `## Rework 1` (review 4).
- Branch: `sgs-246-skip-after-step-marker`
- Tip: `848aa9fdf44b0fe0e0e071c79f3d640dc553674b` (one new commit on top of 0dd08e2)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-246-skip-after-step-marker`
- Base: `origin/main`. The merge-base is still 27aa0bb. This is not a rebase rework, so origin/main was not merged in.
- `checkout.sh task` reused the checkout at 0dd08e2. The checkout had no `origin/sgs-246-skip-after-step-marker` ref, so the own-commit check was skipped (common.md Skips). The tip did not change.

## Required fixes (Rework 1), all ticked in the ticket

- [x] Skips are now decided only once the instant has no event left due at `engine.time`, and the next step is still offered in that same instant.
  - `runInstant(engine, decideSkips)` offers steps twice, as before. Only the second offer can skip, and only when `decideSkips` is true.
  - The main loop in `simulateBuildOrder` first runs `runInstant(engine, false)`. Then, when no event is due now (`eventDueNow`) and some waiting step has reached its `armedAt + skipAfterSeconds` (`skipDueNow`), it runs `runInstant(engine, true)`.
  - If either run leaves an event due now (for example a `walk 0s` arrival), the loop `continue`s and runs the instant again with skips off.
  - A build without the field never makes `skipDueNow` true, so it takes exactly the old path.
- [x] Added the unit test the review asked for: `simulate-skip.test.ts:28`, "lets a reaction start through a zero-second walk that arrives within the skip instant". It uses the review's steps with `durationSeconds: 120` and `nodeAmounts: { sheep: 0 }`.
  - Precondition (line 35): without the field, the reaction has `armedAt: 0, startedAt: 10`.
  - Line 36: with `skipAfterSeconds: 10`, `steps[0]` is `{ status: 'completed', startedAt: 10, skippedAt: null }`.
  - At the bounced tip's behavior (break N1 below) line 36 fails.
- [x] Updated the three doc sites to state the rule as implemented (quoted under Doc claims): the `docs/aoe4-build-order.md` sentence, the `lib/aoe4-build-order/README.md` bullet, and the OpenAPI `skipAfterSeconds` description (all six step variants).

## Files touched (this pass)

- `lib/aoe4-build-order/simulate.ts`: renamed the `lastPass` parameter to `decideSkips` and gave `runInstant` that flag; added `eventDueNow` and `skipDueNow`; the main loop runs a skip run only when no event is due now; the `offerStep` comment is updated.
- `lib/aoe4-build-order/simulate-skip.test.ts`: the new zero-second-walk test.
- `docs/aoe4-build-order.md`: the starting-wins sentence in Ordering and triggers.
- `lib/aoe4-build-order/README.md`: the `offerSteps` skip bullet in The event loop.
- `docs/api/openapi.json`: the `skipAfterSeconds` description on the six step variants. The version stays 2.11.0.

## Tests

- `npx vitest run lib/aoe4-build-order/simulate-skip.test.ts`: 20 passed.
- `commands.unit` (`npm test`): 115 files passed and 1 skipped; 3681 tests passed and 2 skipped. The 2 skips are the accepted `blob-build-store.live.test.ts` skips (REPO.md Tooling gaps, Q161).
- Invariant the new test encodes: starting wins over skipping, even when what lets the step start is an event scheduled within the skip instant itself. The test also pins that the field changes nothing when the step can start at exactly `armedAt + N`.
- No acceptance spec was added or edited in this pass. The OpenAPI edit changes only description strings, which no spec pins (grep for "Starting wins" in `*.ts` finds nothing).

## Pre-existing tests edited

None in this pass. The edits from the first pass stand as reported in `SGS-246-implementer-3.md`.

## Doc claims

- `docs/aoe4-build-order.md` (Ordering and triggers): "An instant offers the steps twice, around the events due then, and runs again while one of its runs schedules an event due at that same time (a `walk 0s` move); those offers only try to start steps. Only once no event is left due at that time does the engine run the instant once more, this time skipping each step whose `armedAt + N` has come and that still cannot start. So a step that can start at exactly `armedAt + N`, even through an event due then (a villager arriving at its `from` node, a zero-second walk started in that instant, a house completing), starts: starting wins."
  - Backed by `simulate.ts:runInstant` (two `offerSteps`, around `applyDueEvents`) and by `simulateBuildOrder`'s loop (lines 1119-1127): `runInstant(engine, false)`; then `runInstant(engine, true)` only if `!eventDueNow && skipDueNow`; then `continue` while `eventDueNow`.
  - "those offers only try to start steps" is true because `offerStep` skips only when `decideSkips` is true.
  - "each step whose `armedAt + N` has come" is `skipDueNow`/`offerStep`, which skip at `engine.time >= skipDueAt`.
  - Caveat: inside the skip run itself, the first `offerSteps` (before `applyDueEvents`) still only starts steps, and the second one skips. "once more" describes the run, not one offer.
- `lib/aoe4-build-order/README.md` (The event loop, `offerSteps` bullet): "Once `runInstant` has left no event due at the current time and a waiting step's `armedAt + skipAfterSeconds` has come, the loop runs `runInstant` once more with skips on; in that run's second `offerSteps` (the one after `applyDueEvents`), `offerStep` skips a step that did not start: it sets `skippedAt`, sets no reserve or hold for it, and the cursor moves on in the same pass; a skipped reaction is not offered again."
  - Backed by: `simulateBuildOrder` loop, `skipDueNow` (uses `waitingSteps` plus `skipDueAt`), `runInstant` calling `offerSteps(engine, decideSkips)` after `applyDueEvents`, `offerStep` (the `decideSkips && ... engine.time >= skipAt` branch), `offerSteps` (sets no reserve or hold on `'skipped'`), and `offerReactions` (filters `timing.skippedAt !== null`).
- `docs/api/openapi.json` `skipAfterSeconds` description (six variants): "Starting wins: the skip is decided only once no event is left due at armedAt + skipAfterSeconds, so a step that can start then, even through such an event (a zero-second walk started in that instant), starts."
  - Backed by the same loop and by the test at `simulate-skip.test.ts:28`.
- `simulate.ts` comment on `offerStep`: "Only a pass with decideSkips skips a step that did not start; the caller sets it once no event is left due this instant, so an event due at the skip instant, even one scheduled within it, can still let the step start."
  - Backed by the `decideSkips &&` guard at line 580, `runInstant`'s `offerSteps(engine, decideSkips)`, and the loop's `!eventDueNow(engine) && skipDueNow(engine)`.
- `simulate.ts` comment in the main loop: "Skips wait for the instant's last run: a run that schedules an event due now (a zero-second walk) is followed by another, and that event may still let a step due to skip start."
  - Backed by the loop's `continue` on `eventDueNow`. A move with `walkSeconds: 0` schedules its arrival at `state.time + 0` (`simulate.ts:546`).

## Pinned outputs

None. Every expected value in the new test comes from the review's probe (start at 10) and is checked first as a precondition without the field.

## Mutation checks

`mutation-items.sh` was run on the task checkout against `origin/main` at the final tip: `at 848aa9fdf44b0fe0e0e071c79f3d640dc553674b 3545a8d233fbc41b`. This pass made no later commit, so this is also the final-tip line.

- The hash differs from the one in implementer-3 (`8e387a90d77b4dd3`) because `simulate-skip.test.ts` changed. The new test was inserted at lines 28-37, which moves every later item in that file down by 11 lines.
- So every item in `simulate-skip.test.ts` was re-run in this pass. That covers the unchanged lines 16-25 too, since the `offerStep` guard they break was renamed. `simulate.test.ts:400` and `:435` were also re-run, because their break line moved.
- Every other item's line and text are unchanged since 0dd08e2. Those rows are carried from `SGS-246-implementer-3.md` and were run there at 0dd08e2. Where a carried row's break is in `simulate.ts`, the cell gives the line at this tip.

How the re-run ran:
- In the `mutate-SGS-246` scratch (`checkout.sh scratch "$PROJECT_DIR" mutate-SGS-246 sgs-246-skip-after-step-marker sgs-246-skip-after-step-marker`), created at 848aa9f. The task checkout was clean, so nothing needed copying.
- Provisioning: `bash $FACTORY_DIR/bin/link-node-modules.sh .` via run.sh. A baseline run was green: 114 passed over `simulate-skip.test.ts` and `simulate.test.ts`.
- A script (`$TMPDIR/implementer-SGS-246/run_breaks.py`, breaks in `breaks-rework1.json` and `breaks-rework1b.json`) applied each break as an exact unique string replacement. It ran `npx vitest run lib/aoe4-build-order/simulate-skip.test.ts` (B37 also `simulate.test.ts`) through run.sh with the JSON reporter, recorded each failing test's first failing line in the test file, then ran `git checkout --` on the file and `git diff --exit-code`.
- The scratch was clean after every break.

`tree-record.sh` on the task checkout:
- Before the scratch was created: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After the scratch was removed: see the line below the table.

Break key (`simulate.ts` lines at 848aa9f):
- B1 `:580` `engine.time >= skipAt` -> `>`
- B2 `:869` drop the nextWake skip candidate
- B3 `:581` also set `waitingOn = null` on skip
- B4 `:622` return after a skip (the next step waits for the next wake)
- B5 `:580` drop `decideSkips &&` (skip in every pass)
- B6 `:546` move walk ignores `walkSeconds`
- B7 `:559` `Math.min(armedAt + N, 120)`
- B8 `:559` `armedAt + Math.min(N, 100)`
- B9 `:559` an absent N defaults to 10
- B10 `:1161` step-stuck only for steps without the field
- B11 `:1162` no step-skipped warnings
- B12 `:1161` skipped steps also get step-stuck
- B13 `:1162` step-skipped also for waiting steps with the field
- B14 `:572` and `:559` one timer per step, from the first copy's armedAt
- B15 `:569` arm a step with the field even when its trigger fails
- B16 `:1155` mark a started step skipped when it ran longer than N
- B17 `:1162` step-skipped for started steps with the field
- B18 `:580` reactions never skip
- B19 `:598` offer skipped reactions again
- B20 `:611` an armed, unstarted reaction blocks later steps until its skip
- B21 `:611` a skipped reaction blocks later steps after its skip
- B22 `:581` and `:645` the skipped reserve holds producer payment 1 s longer
- B23 `:581` schedule `stone -= 50` 60 s after a skip
- B24 `:656` production time x5
- B25 `:582` drop the `waitSeconds` assignment on skip
- B26 `:1018` `waitingSteps` keeps skipped steps (wait accrues after the skip)
- B27 `:1151` accrue details for skipped steps after the skip
- B28 `:581` also set `waitingFor = null` on skip
- B29 `:1055` severity `'warning'`
- B30 `:1059` `at: armedAt`
- B31 `:1036` `timing.step + 1`
- B32 `:1036` single-copy label prints `'step'` instead of the action
- B33 `:1036` `copies > 3`
- B34 `:1056` the message prints the run end instead of skippedAt
- B35 `:1056` the message drops `on ${waitingOn}`
- B36 `:1056` the message prints `formatMinSec(0)` for armedAt
- B37 `:949` initial `skippedAt: 0`
- B38 `:623` a cursor step with the field sets no reserve
- B39 `:1179` the result has `steps: []`
- B40 `:1162` step-skipped for every armed step
- B41 `schema.ts:62` default `durationSeconds` 1200 -> 3600
- B42 `:546` `walkSeconds ?? default` -> `walkSeconds || default` (a zero walk becomes the default walk)
- N1 `:1119` `runInstant(engine, false)` -> `runInstant(engine, true)`. This is the bounced tip's behavior: skips decided in the last pass of every `runInstant`.

| Item (file:line) | Break | Alternative substituted | Failing assertion |
|---|---|---|---|
| acceptance/aoe4-builds-api-contract.spec.ts:27 test | docs/api/openapi.json info.version: 2.11.0 -> 2.10.0 (carried) | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim row, aoe4-builds-api-contract.spec.ts:27 "is version 2.11.0" | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim row, aoe4-builds-api-contract.spec.ts:27 "documents exactly the route files" | openapi paths: rename /api/fight to /api/fights (carried) | | acceptance/aoe4-builds-api-contract.spec.ts:29 |
| acceptance/aoe4-builds-api-contract.spec.ts:28 | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-gathered-resources.spec.ts:67 test | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| claim row, aoe4-gathered-resources.spec.ts:67 "a documented ... property" | openapi SimulationResult.properties.gathered: delete stone (carried) | | acceptance/aoe4-gathered-resources.spec.ts:72 |
| claim row, aoe4-gathered-resources.spec.ts:67 "required" | openapi SimulationResult.required: remove gathered (carried) | | acceptance/aoe4-gathered-resources.spec.ts:71 |
| claim row, aoe4-gathered-resources.spec.ts:67 "of the closed SimulationResult" | openapi SimulationResult.additionalProperties = true (carried) | | acceptance/aoe4-gathered-resources.spec.ts:70 |
| claim row, aoe4-gathered-resources.spec.ts:67 "at version 2.11.0" | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-gathered-resources.spec.ts:69 | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:30 test | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim row, aoe4-named-builds-api-contract.spec.ts:30 "is version 2.11.0" | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim row, aoe4-named-builds-api-contract.spec.ts:30 "has both named-builds paths" | openapi path named-builds/{id} -> named-builds/{key} (carried) | | acceptance/aoe4-named-builds-api-contract.spec.ts:33 |
| claim row, aoe4-named-builds-api-contract.spec.ts:30 "every operationId is non-empty" | openapi patch operationId = '' (carried) | | acceptance/aoe4-named-builds-api-contract.spec.ts:35 |
| claim row, aoe4-named-builds-api-contract.spec.ts:30 "and unique" | openapi patch operationId duplicated (carried) | | acceptance/aoe4-named-builds-api-contract.spec.ts:36 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:31 | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| acceptance/aoe4-simulate-api-contract.spec.ts:112 | openapi SimWarning.oneOf: pop the step-skipped variant (carried) | | acceptance/aoe4-simulate-api-contract.spec.ts:112 |
| acceptance/aoe4-simulate-api-contract.spec.ts:351 test | openapi StepTiming.status.enum: remove 'skipped' (carried) | | acceptance/aoe4-simulate-api-contract.spec.ts:353 (expectValid; its assertion at line 60) |
| claim row, aoe4-simulate-api-contract.spec.ts:351 "a real 200 with a skipped step validates" | openapi StepTiming.status.enum: remove 'skipped' (carried) | | acceptance/aoe4-simulate-api-contract.spec.ts:353 |
| claim row, aoe4-simulate-api-contract.spec.ts:351 "a skipped status without skippedAt does not" | openapi StepTiming.required: remove skippedAt (carried) | | acceptance/aoe4-simulate-api-contract.spec.ts:359 |
| acceptance/aoe4-simulate-api-contract.spec.ts:354 | simulate.ts:559: `armedAt + skipAfterSeconds` -> `+ 1` (carried) | | acceptance/aoe4-simulate-api-contract.spec.ts:354 |
| acceptance/aoe4-simulate-api-contract.spec.ts:355 | simulate.ts:1162 (1145 at 0dd08e2): skipped warning filter -> `() => false` (carried) | | acceptance/aoe4-simulate-api-contract.spec.ts:355 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 test | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| claim row, aoe4-simulate-api-issue-shape.spec.ts:13 "suggestion is an optional" | openapi BuildOrderIssue.required: append suggestion (carried) | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:15 |
| claim row, aoe4-simulate-api-issue-shape.spec.ts:13 "string property" | openapi suggestion.type = integer (carried) | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:14 |
| claim row, aoe4-simulate-api-issue-shape.spec.ts:13 "the document version is 2.11.0" | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 | openapi info.version -> 2.10.0 (carried) | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| components/apps/aoe4-build-order/step-annotation.test.ts:135 test | step-annotation.tsx:41: drop `run.status !== 'skipped' &&` (carried) | | step-annotation.test.ts:139 |
| claim row, step-annotation.test.ts:135 "with its wait" | step-annotations.ts:48: skipped reads as STILL_WAITING (carried) | | step-annotation.test.ts:138 |
| claim row, step-annotation.test.ts:135 "and skip text" | step-annotation.tsx:104: blank step-blocked-by for skipped (carried) | | step-annotation.test.ts:138 |
| claim row, step-annotation.test.ts:135 "and no warning background" | step-annotation.tsx:41: drop the skipped exclusion (carried) | the warning tone as for any long wait | step-annotation.test.ts:139 |
| claim row, step-annotation.test.ts:135 "however long it waited" | step-annotation.tsx:41: drop the skipped exclusion (carried) | | step-annotation.test.ts:139 |
| components/apps/aoe4-build-order/step-annotation.test.ts:138 | step-annotations.ts:43: Finished shows skippedAt (carried) | skippedAt as Finished | step-annotation.test.ts:138 |
| components/apps/aoe4-build-order/step-annotation.test.ts:139 | step-annotation.tsx:41: drop the skipped exclusion (carried) | | step-annotation.test.ts:139 |
| components/apps/aoe4-build-order/step-annotation.test.ts:140 | step-annotation.tsx:41: exclude on `run.skippedAt === null` (carried) | key on skippedAt | step-annotation.test.ts:140 |
| components/apps/aoe4-build-order/step-annotations.test.ts:576 test | step-annotations.ts:48: skipped reads as STILL_WAITING (carried) | | step-annotations.test.ts:578 |
| claim row, step-annotations.test.ts:576 "reads its wait" | step-annotations.ts:48 (carried) | | step-annotations.test.ts:578 |
| claim row, step-annotations.test.ts:576 "an en dash for Finished" | step-annotations.ts:43: Finished = skippedAt (carried) | skippedAt as Finished | step-annotations.test.ts:578 |
| claim row, step-annotations.test.ts:576 "shows a popover with no wait" | step-annotations.ts:50: no popover for skipped with 0 wait (carried) | | step-annotations.test.ts:578 |
| components/apps/aoe4-build-order/step-annotations.test.ts:578 | step-annotations.ts:43 (carried) | | step-annotations.test.ts:578 |
| components/apps/aoe4-build-order/step-annotations.test.ts:579 | step-annotations.ts:54: skipped detail reads 'Still waiting' (carried) | | step-annotations.test.ts:579 |
| components/apps/aoe4-build-order/step-annotations.test.ts:588 | step-annotations.ts:99: `skipped: 4` (carried) | above completed | step-annotations.test.ts:588 |
| claim row, step-annotations.test.ts:588 "ranks with completed" | step-annotations.ts:99: `skipped: 2` (carried) | below completed | step-annotations.test.ts:588 |
| components/apps/aoe4-build-order/step-annotations.test.ts:591 test | step-annotations.ts:112: all-skipped -> completed (carried) | | step-annotations.test.ts:594 |
| claim row, step-annotations.test.ts:591 "combines all-skipped copies as skipped" | step-annotations.ts:112 (carried) | combined as completed | step-annotations.test.ts:594 |
| claim row, step-annotations.test.ts:591 "with no finish" | step-annotations.ts:123 (carried) | | step-annotations.test.ts:594 |
| claim row, step-annotations.test.ts:591 "ending blockedBy" | step-annotations.ts:62: no time in the cause (carried) | | step-annotations.test.ts:595 |
| claim row, step-annotations.test.ts:591 "with the first skipped copy" | step-annotations.ts:117: last matching copy (carried) | the last copy | step-annotations.test.ts:594 |
| components/apps/aoe4-build-order/step-annotations.test.ts:594 | step-annotations.ts:117 (carried) | | step-annotations.test.ts:594 |
| components/apps/aoe4-build-order/step-annotations.test.ts:595 | step-annotations.ts:62 (carried) | | step-annotations.test.ts:595 |
| components/apps/aoe4-build-order/step-annotations.test.ts:598 test | step-annotations.ts:123: last completed (carried) | | step-annotations.test.ts:600 |
| claim row, step-annotations.test.ts:598 "takes the latest completed finish" | step-annotations.ts:123 (carried) | the last copy's finish | step-annotations.test.ts:600 |
| claim row, step-annotations.test.ts:598 "when every copy is completed or skipped" | step-annotations.ts:123: only when combined is completed (carried) | | step-annotations.test.ts:602 |
| components/apps/aoe4-build-order/step-annotations.test.ts:600 | step-annotations.ts:123 (carried) | | step-annotations.test.ts:600 |
| components/apps/aoe4-build-order/step-annotations.test.ts:602 | step-annotations.ts:123 (carried) | | step-annotations.test.ts:602 |
| components/apps/aoe4-build-order/step-table-model.test.ts:113 test | step-table-model.ts:74: drop the copy (carried) | | step-table-model.test.ts:115 |
| claim row, step-table-model.test.ts:113 "keeps skipAfterSeconds" | step-table-model.ts:74 (carried) | | step-table-model.test.ts:115 |
| claim row, step-table-model.test.ts:113 "drops the fields that action does not take" | step-table-model.ts:71: keep every old field (carried) | keep every field | step-table-model.test.ts:115 |
| components/apps/aoe4-build-order/step-table-model.test.ts:115 | step-table-model.ts:74 (carried) | | step-table-model.test.ts:115 |
| lib/aoe4-build-order/cap-test-helpers.test.ts:99 test | cap-test-helpers.ts:64: widest of repeat (carried) | | cap-test-helpers.test.ts:101 |
| claim row, cap-test-helpers.test.ts:99 "carries skipAfterSeconds at its widest" | cap-test-helpers.ts:64 (carried) | | cap-test-helpers.test.ts:101 |
| claim row, cap-test-helpers.test.ts:99 "written last on its paste line" | parse-text.ts:412: skip before the action (carried) | | cap-test-helpers.test.ts:102 |
| lib/aoe4-build-order/cap-test-helpers.test.ts:101 | cap-test-helpers.ts:64 (carried) | | cap-test-helpers.test.ts:101 |
| lib/aoe4-build-order/cap-test-helpers.test.ts:102 | parse-text.ts:412 (carried) | | cap-test-helpers.test.ts:102 |
| lib/aoe4-build-order/depletion.test.ts:223 test | depletion.ts:196: step-skipped rank 2 (carried) | | depletion.test.ts:226 |
| claim row, depletion.test.ts:223 "sorts step-skipped by at" | depletion.ts:205: ignore `at` (carried) | | depletion.test.ts:226 |
| claim row, depletion.test.ts:223 "after farm-idle" | depletion.ts:196: rank 0 (carried) | with node warnings | depletion.test.ts:226 |
| claim row, depletion.test.ts:223 "with step-stuck by step" | depletion.ts:196: rank 2 (carried) | after step-stuck | depletion.test.ts:226 |
| lib/aoe4-build-order/depletion.test.ts:226 | depletion.ts:196 (carried) | | depletion.test.ts:226 |
| lib/aoe4-build-order/parse-text.test.ts:570 | parse-text.ts:241: seconds kept as a string (carried) | | parse-text.test.ts:570 |
| lib/aoe4-build-order/parse-text.test.ts:571 | parse-text.ts:412: print skip before the action (carried) | | parse-text.test.ts:571 |
| lib/aoe4-build-order/parse-text.test.ts:574 test | parse-text.ts:241: swallow trailing tokens (carried) | | parse-text.test.ts:584 |
| claim row, parse-text.test.ts:574 "rejects %s" | parse-text.ts:241 (carried) | accept the line | parse-text.test.ts:584 |
| claim row, parse-text.test.ts:574 "on its line" | parse-text.ts:317: line + 1 (carried) | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:575 row | parse-text.ts:151: skip before walk accepted (carried) | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:576 row | parse-text.ts:235: skip before repeat accepted (carried) | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:577 row | parse-text.ts:241: produce count after skip accepted (carried) | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:578 row | parse-text.ts:241: swallow trailing tokens (carried) | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:579 row | parse-text.ts:241: seconds optional (carried) | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:580 row | parse-text.ts:241: `s` optional (carried) | `s` optional | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:581 row | parse-text.ts:241: decimal allowed (carried) | decimal seconds | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:582 row | parse-text.ts:239: `after` optional (carried) | `after` optional | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:584 | parse-text.ts:317 (carried) | | parse-text.test.ts:584 |
| lib/aoe4-build-order/parse-text.test.ts:587 test | parse-text.ts:241: clamp (carried) | | parse-text.test.ts:589 |
| claim row, parse-text.test.ts:587 "parses skip after %is" | parse-text.ts:241: clamp (carried) | parser clamps | parse-text.test.ts:589 |
| claim row, parse-text.test.ts:587 "validation reports out-of-range" | schema.ts:44: bound(0, 3601) (carried) | | parse-text.test.ts:590 |
| lib/aoe4-build-order/parse-text.test.ts:589 | parse-text.ts:241 (carried) | | parse-text.test.ts:589 |
| lib/aoe4-build-order/parse-text.test.ts:590 | schema.ts:44 (carried) | | parse-text.test.ts:590 |
| lib/aoe4-build-order/parse-text.test.ts:593 test | parse-text.ts:300: drop the start check (carried) | | parse-text.test.ts:594 |
| claim row, parse-text.test.ts:593 "rejects it on a start line" | parse-text.ts:300 (carried) | | parse-text.test.ts:594 |
| lib/aoe4-build-order/parse-text.test.ts:594 | parse-text.ts:300 (carried) | | parse-text.test.ts:594 |
| lib/aoe4-build-order/schema.test.ts:632 | schema.ts:417: field dropped from `common` (carried) | | schema.test.ts:632 |
| lib/aoe4-build-order/schema.test.ts:635 | schema.ts:44: bound(0, 3600) (carried) | 0 allowed | schema.test.ts:635 |
| lib/aoe4-build-order/schema.test.ts:644 | schema.ts:44: non-integer allowed (carried) | | schema.test.ts:644 |
| lib/aoe4-build-order/simulate-skip.test.ts:16 test | B1 | | simulate-skip.test.ts:18 |
| claim row, simulate-skip.test.ts:16 "skips a move off a node" | B2 | | simulate-skip.test.ts:18 |
| claim row, simulate-skip.test.ts:16 "with too few villagers" | B3 | | simulate-skip.test.ts:18 |
| claim row, simulate-skip.test.ts:16 "at exactly armedAt + N" | B1 | skip one wake later | simulate-skip.test.ts:18 |
| claim row, simulate-skip.test.ts:16 "starts the next step in that instant" | B4 | | simulate-skip.test.ts:19 |
| lib/aoe4-build-order/simulate-skip.test.ts:18 | B2 | | simulate-skip.test.ts:18 |
| lib/aoe4-build-order/simulate-skip.test.ts:19 | B4 | | simulate-skip.test.ts:19 |
| lib/aoe4-build-order/simulate-skip.test.ts:22 test | B5 | | simulate-skip.test.ts:25 |
| claim row, simulate-skip.test.ts:22 "an event due at the skip instant makes startable" | B6 | | simulate-skip.test.ts:24 |
| claim row, simulate-skip.test.ts:22 "start rather than skip" | B5 | skip wins over start | simulate-skip.test.ts:25 |
| lib/aoe4-build-order/simulate-skip.test.ts:24 | B6 | | simulate-skip.test.ts:24 |
| lib/aoe4-build-order/simulate-skip.test.ts:25 | B5 | | simulate-skip.test.ts:25 |
| lib/aoe4-build-order/simulate-skip.test.ts:28 test (new) | N1 | skips decided in the last pass of each runInstant (the bounced tip) | simulate-skip.test.ts:36 |
| claim row, simulate-skip.test.ts:28 "lets a reaction start" | B5 | skip wins over start | simulate-skip.test.ts:36 |
| claim row, simulate-skip.test.ts:28 "through a zero-second walk" | B42 | | simulate-skip.test.ts:35 |
| claim row, simulate-skip.test.ts:28 "that arrives within the skip instant" | N1 | decide before the instant's re-run | simulate-skip.test.ts:36 |
| lib/aoe4-build-order/simulate-skip.test.ts:35 (new) | B42 | | simulate-skip.test.ts:35 |
| lib/aoe4-build-order/simulate-skip.test.ts:36 (new) | N1 | | simulate-skip.test.ts:36 |
| lib/aoe4-build-order/simulate-skip.test.ts:44 | B7 | | simulate-skip.test.ts:44 |
| claim row, simulate-skip.test.ts:42 "skips one step" (row a larger N) | B8 | | simulate-skip.test.ts:44 |
| claim row, simulate-skip.test.ts:42 "while the next, with %s, keeps waiting to the end" (row no N) | B9 | | simulate-skip.test.ts:44 |
| claim row, simulate-skip.test.ts:42 "with a step-stuck warning" | B10 | | simulate-skip.test.ts:48 |
| lib/aoe4-build-order/simulate-skip.test.ts:48 | B12 | | simulate-skip.test.ts:48 |
| lib/aoe4-build-order/simulate-skip.test.ts:49 | B11 | | simulate-skip.test.ts:49 |
| lib/aoe4-build-order/simulate-skip.test.ts:52 test | B7 | skip at the run end | simulate-skip.test.ts:54 |
| claim row, simulate-skip.test.ts:52 "leaves a step waiting when the run ends before armedAt + N" | B7 | | simulate-skip.test.ts:54 |
| lib/aoe4-build-order/simulate-skip.test.ts:54 | B7 | | simulate-skip.test.ts:54 |
| lib/aoe4-build-order/simulate-skip.test.ts:55 | B10 | | simulate-skip.test.ts:55 |
| lib/aoe4-build-order/simulate-skip.test.ts:56 | B13 | | simulate-skip.test.ts:56 |
| lib/aoe4-build-order/simulate-skip.test.ts:61 test | B14 | | simulate-skip.test.ts:64 |
| claim row, simulate-skip.test.ts:61 "times each copy from its own armedAt" | B14 | one timer per step | simulate-skip.test.ts:64 |
| claim row, simulate-skip.test.ts:61 "one copy is skipped while the next starts" | B4 | | simulate-skip.test.ts:64 |
| lib/aoe4-build-order/simulate-skip.test.ts:63 | B6 | | simulate-skip.test.ts:63 |
| lib/aoe4-build-order/simulate-skip.test.ts:64 | B14 | | simulate-skip.test.ts:64 |
| lib/aoe4-build-order/simulate-skip.test.ts:71 test | B15 | | simulate-skip.test.ts:73 |
| claim row, simulate-skip.test.ts:71 "never arms" | B15 | timer from the offer | simulate-skip.test.ts:73 |
| claim row, simulate-skip.test.ts:71 "or skips" | B15 | | simulate-skip.test.ts:73 |
| claim row, simulate-skip.test.ts:71 "a step whose trigger never holds" | B15 | | simulate-skip.test.ts:73 |
| lib/aoe4-build-order/simulate-skip.test.ts:73 | B15 | | simulate-skip.test.ts:73 |
| claim row, simulate-skip.test.ts:79 "never skips a started step: %s" (both rows) | B16 | timeout on run length | simulate-skip.test.ts:81 |
| lib/aoe4-build-order/simulate-skip.test.ts:81 | B16 | | simulate-skip.test.ts:81 |
| lib/aoe4-build-order/simulate-skip.test.ts:82 | B17 | | simulate-skip.test.ts:82 |
| lib/aoe4-build-order/simulate-skip.test.ts:92 test | B18 | | simulate-skip.test.ts:93 |
| claim row, simulate-skip.test.ts:92 "is skipped N s after it armed" | B18 | | simulate-skip.test.ts:93 |
| claim row, simulate-skip.test.ts:92 "is not started by a villager that reaches its node later" | B19 | | simulate-skip.test.ts:93 |
| lib/aoe4-build-order/simulate-skip.test.ts:93 | B19 | | simulate-skip.test.ts:93 |
| lib/aoe4-build-order/simulate-skip.test.ts:94 | B21 | | simulate-skip.test.ts:94 |
| lib/aoe4-build-order/simulate-skip.test.ts:97 test | B20 | | simulate-skip.test.ts:98 |
| claim row, simulate-skip.test.ts:97 "delays no later step before ... its skip" | B20 | | simulate-skip.test.ts:98 |
| claim row, simulate-skip.test.ts:97 "or after its skip" | B21 | | simulate-skip.test.ts:98 |
| lib/aoe4-build-order/simulate-skip.test.ts:98 | B20 | | simulate-skip.test.ts:98 |
| lib/aoe4-build-order/simulate-skip.test.ts:103 test | B22 | | simulate-skip.test.ts:125 |
| claim row, simulate-skip.test.ts:103 "is released at the skip instant" | B22 | release 1 s later | simulate-skip.test.ts:125 (got [0, 45]) |
| claim row, simulate-skip.test.ts:103 "so a held producer order pays then" | B38 | | simulate-skip.test.ts:125 (got [0, 15]) |
| claim row, simulate-skip.test.ts:103 "and nothing goes negative" | B23 | | simulate-skip.test.ts:126 (noneNegative; assertion at lib/aoe4-build-order/test-helpers.ts:78, got -50) |
| lib/aoe4-build-order/simulate-skip.test.ts:123 | B24 | | simulate-skip.test.ts:123 |
| lib/aoe4-build-order/simulate-skip.test.ts:124 | B1 | | simulate-skip.test.ts:124 |
| lib/aoe4-build-order/simulate-skip.test.ts:125 | B22 | | simulate-skip.test.ts:125 |
| lib/aoe4-build-order/simulate-skip.test.ts:134 test | B25 | | simulate-skip.test.ts:138 |
| claim row, simulate-skip.test.ts:134 "counts the wait from armedAt to skippedAt only, in waitSeconds" | B25 | | simulate-skip.test.ts:138 |
| claim row, simulate-skip.test.ts:134 "waitBreakdown" | B26 | | simulate-skip.test.ts:139 |
| claim row, simulate-skip.test.ts:134 "and waitDetails" | B27 | | simulate-skip.test.ts:140 |
| lib/aoe4-build-order/simulate-skip.test.ts:135 | B6 | | simulate-skip.test.ts:135 |
| lib/aoe4-build-order/simulate-skip.test.ts:138 | B25 | | simulate-skip.test.ts:138 |
| lib/aoe4-build-order/simulate-skip.test.ts:139 | B26 | | simulate-skip.test.ts:139 |
| lib/aoe4-build-order/simulate-skip.test.ts:140 | B27 | | simulate-skip.test.ts:140 |
| lib/aoe4-build-order/simulate-skip.test.ts:141 | B3 | clear the reason | simulate-skip.test.ts:141 |
| lib/aoe4-build-order/simulate-skip.test.ts:142 | B28 | | simulate-skip.test.ts:142 |
| lib/aoe4-build-order/simulate-skip.test.ts:146 test | B29 | | simulate-skip.test.ts:147 |
| claim row, simulate-skip.test.ts:146 "gives one ... warning per skipped step" | B11 | | simulate-skip.test.ts:147 |
| claim row, simulate-skip.test.ts:146 "info" | B29 | warning severity | simulate-skip.test.ts:147 |
| claim row, simulate-skip.test.ts:146 "at its skippedAt" | B30 | at the arm time | simulate-skip.test.ts:147 |
| claim row, simulate-skip.test.ts:146 "and no step-stuck warning for it" | B12 | | simulate-skip.test.ts:148 |
| lib/aoe4-build-order/simulate-skip.test.ts:147 | B30 | | simulate-skip.test.ts:147 |
| lib/aoe4-build-order/simulate-skip.test.ts:148 | B12 | | simulate-skip.test.ts:148 |
| lib/aoe4-build-order/simulate-skip.test.ts:151 test | B31 | | simulate-skip.test.ts:152 |
| claim row, simulate-skip.test.ts:151 "names the submitted step" | B31 | expanded index | simulate-skip.test.ts:152 |
| claim row, simulate-skip.test.ts:151 "its action" | B32 | | simulate-skip.test.ts:152 |
| claim row, simulate-skip.test.ts:151 "and copy" | B33 | | simulate-skip.test.ts:152 |
| claim row, simulate-skip.test.ts:151 "the skip time" | B34 | | simulate-skip.test.ts:152 |
| claim row, simulate-skip.test.ts:151 "the reason" | B35 | | simulate-skip.test.ts:152 |
| claim row, simulate-skip.test.ts:151 "and the arm time" | B36 | | simulate-skip.test.ts:152 |
| lib/aoe4-build-order/simulate-skip.test.ts:152 | B35 | | simulate-skip.test.ts:152 |
| lib/aoe4-build-order/simulate-skip.test.ts:163 test | B37 | | simulate-skip.test.ts:166 (every preset) |
| claim row, simulate-skip.test.ts:163 "%s runs with no skip" | B9 | an absent N defaults to 10 | simulate-skip.test.ts:166 (every preset) |
| claim row, simulate-skip.test.ts:163 "a timer past the run end changes nothing" | B38 | | simulate-skip.test.ts:170 (every preset) |
| lib/aoe4-build-order/simulate-skip.test.ts:165 | B39 | | simulate-skip.test.ts:165 |
| lib/aoe4-build-order/simulate-skip.test.ts:166 | B37 | | simulate-skip.test.ts:166 |
| lib/aoe4-build-order/simulate-skip.test.ts:167 | B40 | | simulate-skip.test.ts:167 |
| lib/aoe4-build-order/simulate-skip.test.ts:168 | B41 | | simulate-skip.test.ts:168 |
| lib/aoe4-build-order/simulate-skip.test.ts:170 | B38 | | simulate-skip.test.ts:170 |
| lib/aoe4-build-order/simulate.test.ts:400 | B37 | | simulate.test.ts:400 |
| lib/aoe4-build-order/simulate.test.ts:435 | B37 | | simulate.test.ts:435 |

How the failing cells were read: each cell is the first failing line vitest reported inside that item's own test. When a break failed other tests too, those are in the run log (`$TMPDIR/implementer-SGS-246/rework1-run.txt`), not here. On a Bug-style check, N1 reproduces the bounced tip's behavior and fails only `simulate-skip.test.ts:36`.

After `checkout.sh remove "$PROJECT_DIR" mutate-SGS-246` (removed), `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. That is identical to the record taken before the scratch was created.

## Codegen, build, lint

- Codegen: no `codegen` command is configured.
- Build (`link-node-modules.sh . && npx next build`): succeeded.
- Lint (`npx tsc --noEmit && npm run lint:dup`): `tsc` clean, and jscpd found 0 clones. Test files are included.
- `git diff --stat` covers only the five files listed above. No lockfile, formatting or editor noise.
- No acceptance spec was added or edited in this pass, so none was run. None is blocked.

## Invariant check

- A1: holds. No game number was added; `skipAfterSeconds` stays a request field with its schema bound.
- A2: holds. A skip still calls no payment and sets no reserve or hold. The skip run is `runInstant` again, whose payments go through the same `canAfford` checks. `noneNegative` passes in the reserve test, and the B23 break shows that test catches a negative.
- A3: holds. The skip run depends only on simulated time and the event queue (`eventDueNow`, `skipDueNow`), with no clock or randomness. Builds without the field never take the skip run, so their results are unchanged: the preset loop's deep-equal at line 170 passes, and so does the full suite.
- S3: holds. The skip run happens at most once per loop iteration, and only when a waiting step's skip is due. After it, that step is skipped or started, so no instant repeats without bound. The `continue` re-runs for due events are unchanged behavior.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `lib/aoe4-build-order/simulate.ts`: a step whose skip instant fell in an instant that ran again (for an event scheduled at that same time, such as a `walk 0s` arrival) was skipped before that event applied. It is now decided only after the instant's last run. Test: `simulate-skip.test.ts:28`.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 848aa9fdf44b0fe0e0e071c79f3d640dc553674b
