# SGS-246 implementer 7 (rework 2)

- Ticket: SGS-246, Add the `skip after Ns` step marker. This pass is the corrective pass for `## Rework 2` (review 6).
- Branch: `sgs-246-skip-after-step-marker`
- Tip: `54deb7e1e20533171941ebfa32f8e7b0bd1aa961` (three new commits on top of 848aa9f: 4bd0d22, c3e662a, 54deb7e)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-246-skip-after-step-marker`
- Base: `origin/main`. This is not a rebase rework, so origin/main was not merged in.
- Pre-call record: tip 848aa9f. The checkout had no `origin/sgs-246-skip-after-step-marker` ref, so the own-commit check was skipped (common.md Skips). `checkout.sh task` reused the checkout at 848aa9f, so the tip did not change.

## Required fixes (Rework 2), all ticked in the ticket

- [x] A reaction's skip is now decided only after the cursor step's skip in the same instant, and after every event that skip leads to.
  - `runInstant(engine, skips)` now takes a `SkipPass`: `'none' | 'cursor' | 'reactions'`.
  - The first `offerSteps` of a run always uses `'none'`. The second one (after `applyDueEvents`) skips only the kind of step the pass names: `offerReactions(engine, skips === 'reactions')`, and the cursor gets `offerStep(..., skips === 'cursor')`.
  - `skipPassDue` (it replaces `skipDueNow`) returns `'cursor'` when a due skip belongs to a non-reaction step, else `'reactions'` when a reaction's skip is due, else `'none'`.
  - The loop works like this:
    - It runs `runInstant(engine, 'none')`.
    - If no event is due now, it runs the pass `skipPassDue` names.
    - It `continue`s (runs the instant again) when an event is due now, or when a `'cursor'` pass leaves a reaction skip due.
  - So a zero-second walk started by the step after a cursor skip arrives before the reactions' pass. A `'reactions'` pass never leads to a re-run by itself, so each instant takes at most these runs between events: none, cursor, none, reactions.
  - A build without the field never takes a skip pass, as before.
- [x] Added the review's unit test at `simulate-skip.test.ts:39`, "decides a reaction skip after a cursor skip in the same instant, whose next step walks zero seconds to free the reaction".
  - It uses the steps R/A/C from the ticket, with `durationSeconds: 120` and `nodeAmounts: { sheep: 0 }`.
  - Precondition with n = 11: `steps[0].startedAt` is 10 (line 47), and `steps[1]` is `{ status: 'skipped', skippedAt: 10 }` (line 48).
  - With n = 10: `steps[0]` is `{ status: 'completed', startedAt: 10, skippedAt: null }` (line 49).
  - The 848aa9f behavior (break N2) fails line 49.
- [x] Re-checked the four doc sites against the new mechanism. Three needed changes and are quoted under Doc claims: the `docs/aoe4-build-order.md` starting-wins sentence, the OpenAPI `skipAfterSeconds` description (all six variants) and the README `offerSteps` bullet. I also rewrote the `offerStep` comment and added a `SkipPass` comment.

I also added a second test, `simulate-skip.test.ts:52`, "skips a reaction due in the same instant as a cursor skip at that instant". It covers the new re-run after a `'cursor'` pass when no event is due. Without that re-run (break N3), the reaction's skip slips to the next wake.

## Files touched (this pass)

- `lib/aoe4-build-order/simulate.ts`: adds the `SkipPass` type; `offerSteps` and `runInstant` take it; `skipPassDue` replaces `skipDueNow`; the main loop orders the cursor pass before the reactions pass and runs the instant again between them.
- `lib/aoe4-build-order/simulate-skip.test.ts`: adds the two new tests at lines 39 and 52.
- `docs/aoe4-build-order.md`: the starting-wins sentence in Ordering and triggers.
- `lib/aoe4-build-order/README.md`: the `offerSteps` bullet in The event loop.
- `docs/api/openapi.json`: the `skipAfterSeconds` description on the six step variants. The version stays 2.11.0.

## Tests

- `npx vitest run lib/aoe4-build-order/simulate-skip.test.ts lib/aoe4-build-order/simulate.test.ts`: 116 passed.
- `commands.unit` (`npm test`) at the final tip: 115 files passed and 1 skipped; 3683 tests passed and 2 skipped. The 2 skips are the accepted `blob-build-store.live.test.ts` skips (REPO.md Tooling gaps, Q161).
- Invariants the new tests encode:
  - Starting wins over a reaction's skip, even when what lets the reaction start is a zero-second walk started by the step after another step's skip in the same instant.
  - A reaction due to skip in the same instant as a cursor skip is still skipped in that instant.
- No acceptance spec was added or edited in this pass. The OpenAPI edit changes only description strings, which no spec pins.

## Pre-existing tests edited

None in this pass. The first pass's edits stand as reported in `SGS-246-implementer-3.md`.

## Doc claims

- `docs/aoe4-build-order.md` (Ordering and triggers): "Only once no event is left due at that time does the engine run the instant once more, this time skipping the non-reaction step whose `armedAt + N` has come if it still cannot start. Its skip can start the next step, whose `walk 0s` arrival makes the instant run again. Only once no non-reaction skip and no event is left due does the engine run the instant once more to skip each reaction whose `armedAt + N` has come and that still cannot start; a reaction's skip lets no other step start. So a step that can start at exactly `armedAt + N`, even through an event due then (a villager arriving at its `from` node, a zero-second walk started in that instant, one started after another step's skip included, a house completing), starts: starting wins."
  - The ordering comes from `simulate.ts:1128-1137`: `runInstant(engine, 'none')`, then `skipPassDue` only if `!eventDueNow`, then `continue` on `eventDueNow` or a `'cursor'` pass that leaves `'reactions'` due.
  - `skipPassDue` (`:1030-1039`) returns `'cursor'` before `'reactions'`.
  - "a reaction's skip lets no other step start" holds for these reasons:
    - A skipped reaction sets no `engine.reserve` or `engine.held`; only the cursor sets them (`offerSteps:627-629`).
    - It spends nothing.
    - Its `reactionNeeds` entry is read only by `nextWake` (`:888`; grep for `reactionNeeds` finds no other reader).
- `lib/aoe4-build-order/README.md` (The event loop, `offerSteps` bullet): "Once `runInstant` has left no event due at the current time and a waiting step's `armedAt + skipAfterSeconds` has come, the loop runs `runInstant` once more with a skip pass (`skipPassDue`): `'cursor'` while the cursor step's skip is due, else `'reactions'`. In that run's second `offerSteps` (the one after `applyDueEvents`), `offerStep` skips a step of that kind that did not start: it sets `skippedAt`, sets no reserve or hold for it, and the cursor moves on in the same pass; a skipped reaction is not offered again. While an event is due, or a reaction skip is still due after a `'cursor'` pass, the loop runs the instant again, so a zero-second walk the step after a cursor skip starts arrives before any reaction skip is decided."
  - Backed by `runInstant` (`offerSteps(engine, 'none')`, then `applyDueEvents`, then `offerSteps(engine, skips)`), `offerSteps:616` and `:623`, and the loop at `:1128-1137`.
  - The only armed, unstarted non-reaction step is the cursor step: the cursor moves only past started or skipped steps, and later steps are not offered. So "the cursor step's skip" matches `skipPassDue`'s non-reaction check.
- `docs/api/openapi.json` `skipAfterSeconds` description (six variants): "Starting wins: the skip is decided only once no event is left due at armedAt + skipAfterSeconds, and a reaction's skip only after the skip of a non-reaction step due then and the events that skip leads to, so a step that can start then, even through such an event (a zero-second walk started in that instant, one started after another step's skip included), starts."
  - Backed by the same loop and by the tests at `simulate-skip.test.ts:28` and `:39`.
- `simulate.ts` comment on `SkipPass`: "Which steps an offer pass may skip. The loop runs a skip pass only once no event is left due this instant, and runs the cursor's before the reactions': a cursor skip lets the next step start, and a zero-second walk that step starts may still let a reaction due to skip start. A reaction skip lets no other step start."
  - Backed by the loop at `:1131` (`eventDueNow ? 'none' : skipPassDue`) and `skipPassDue:1038`, for the reasons given above.
- `simulate.ts` comment on `offerStep`: "Arms the step if its trigger holds, then tries to start it; null while it stays unarmed. Only with decideSkips is a step that did not start skipped, so an event due at the skip instant, even one scheduled within it, can still let the step start."
  - Backed by the `decideSkips &&` guard at `:585`. Callers set it only in a skip pass's second offer.
- The main-loop comment at `:1129-1130` is unchanged from 848aa9f and still holds.

## Pinned outputs

None. Every expected value in the new tests comes from the review's probe or from a precondition checked first.
- Line 39: the n = 11 run gives start 10 and a skip at 10.
- Line 52: the skip times are `armedAt + 10`, with both steps armed at 0.

## Mutation checks

`mutation-items.sh` was run on the task checkout against `origin/main` at the final tip: `at 54deb7e1e20533171941ebfa32f8e7b0bd1aa961 413aea31459317f0`.
- c3e662a printed the same hash. 54deb7e changed no test file, but it changed `simulate.ts`, so every break was run against 54deb7e.
- The hash differs from implementer-5's (`3545a8d233fbc41b`) because `simulate-skip.test.ts` gained the tests at lines 39-50 and 52-60. Every item after line 37 in that file moved down 23 lines.
- Every `simulate-skip.test.ts` item was re-run in this pass, and so were `simulate.test.ts:400` and `:435`. Their break code in `simulate.ts` changed or moved.
- Every other item's line and text are unchanged since 848aa9f. Those rows are carried from `SGS-246-implementer-5.md`, which carried them from implementer-3, where they ran at 0dd08e2. They are marked "(carried)".

How the run went:
- It ran in the `mutate-SGS-246` scratch (`checkout.sh scratch "$PROJECT_DIR" mutate-SGS-246 sgs-246-skip-after-step-marker sgs-246-skip-after-step-marker`), created at 54deb7e. The task checkout was clean, so nothing needed copying.
- Provisioning: `bash $FACTORY_DIR/bin/link-node-modules.sh .` through run.sh. The baseline run was green: 116 passed over `simulate-skip.test.ts` and `simulate.test.ts`.
- A script (`$TMPDIR/implementer-SGS-246/run_breaks.py`, with the breaks in `breaks-rework2.json` and `breaks-rework2b.json`) applied each break as an exact, unique string replacement and ran `npx vitest run lib/aoe4-build-order/simulate-skip.test.ts` (B37 also ran `simulate.test.ts`) under `timeout 60` with the JSON reporter. It recorded each failing test's first failing line, then ran `git checkout --` and `git diff --exit-code`. The scratch was clean after every break.
- An earlier scratch, at c3e662a, was removed before the change below. Its run exposed a design fault:
  - With B18 (reactions never skip), that tip's `continue` on any due skip looped forever at one instant.
  - 54deb7e bounds the re-run: it happens only after a `'cursor'` pass that leaves a reaction skip due.
  - Under B18 the run now ends and fails `simulate-skip.test.ts:55` and `:116`.
  - All breaks were then re-run in a fresh scratch at 54deb7e. That is the run in this table.

`tree-record.sh` on the task checkout:
- Before the scratch at 54deb7e was created: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.
- After `checkout.sh remove "$PROJECT_DIR" mutate-SGS-246` (removed): empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two records are identical.

Break key (`simulate.ts` lines at 54deb7e):
- B1 `:585` `engine.time >= skipAt` -> `>`
- B2 `:874` drop the nextWake skip candidate
- B3 `:586` also set `waitingOn = null` on skip
- B4 `:627` return after a skip (the next step waits for the next wake)
- B5 `:585` drop `decideSkips &&` (skip in every pass)
- B6 `:546` move walk ignores `walkSeconds`
- B7 `:559` `Math.min(armedAt + N, 120)`
- B8 `:559` `armedAt + Math.min(N, 100)`
- B9 `:559` an absent N defaults to 10
- B10 `:1171` step-stuck only for steps without the field
- B11 `:1172` no step-skipped warnings
- B12 `:1171` skipped steps also get step-stuck
- B13 `:1172` step-skipped also for waiting steps with the field
- B14 `:577` and `:559` one timer per step, from the first copy's armedAt
- B15 `:574` arm a step with the field even when its trigger fails
- B16 `:1165` mark a started step skipped when it ran longer than N
- B17 `:1172` step-skipped for started steps with the field
- B18 `:585` reactions never skip
- B19 `:603` offer skipped reactions again
- B20 `:616` an armed, unstarted reaction blocks later steps until its skip
- B21 `:616` a skipped reaction blocks later steps after its skip
- B22 `:586` and `:650` the skipped reserve holds producer payment 1 s longer
- B23 `:586` schedule `stone -= 50` 60 s after a skip
- B24 `:661` production time x5
- B25 `:587` drop the `waitSeconds` assignment on skip
- B26 `:1023` `waitingSteps` keeps skipped steps (wait accrues after the skip)
- B27 `:1161` accrue details for skipped steps after the skip
- B28 `:586` also set `waitingFor = null` on skip
- B29 `:1064` severity `'warning'`
- B30 `:1068` `at: armedAt`
- B31 `:1045` `timing.step + 1`
- B32 `:1045` single-copy label prints `'step'` instead of the action
- B33 `:1045` `copies > 3`
- B34 `:1065` the message prints the run end instead of skippedAt
- B35 `:1065` the message drops `on ${waitingOn}`
- B36 `:1065` the message prints `formatMinSec(0)` for armedAt
- B37 `:954` initial `skippedAt: 0`
- B38 `:628` a cursor step with the field sets no reserve
- B39 `:1189` the result has `steps: []`
- B40 `:1172` step-skipped for every armed step
- B41 `schema.ts:62` default `durationSeconds` 1200 -> 3600
- B42 `:546` `walkSeconds ?? default` -> `walkSeconds || default` (a zero walk becomes the default walk)
- B43 `:586-587` a due skip is recorded as a start (`startedAt = now`) instead of `skippedAt` (the step "times out by starting")
- N1 `:1128` `runInstant(engine, 'none')` -> `runInstant(engine, skipPassDue(engine))`: skips are decided in the instant's first run, before an event scheduled within it applies (the 0dd08e2 behavior).
- N2 `:616` `offerReactions(engine, skips === 'reactions')` -> `skips !== 'none'`: reactions skip in the cursor's pass, before the cursor offer. This is 848aa9f's behavior.
- N3 `:1135` drop `|| (skips === 'cursor' && skipPassDue(engine) === 'reactions')`: no re-run for a reaction skip after a cursor pass.
- N4 `:1038` the rejected order: `'reactions'` whenever a reaction's skip is due, else `'cursor'`.
- N5 `:631` the cursor pass also offers reactions with skips on, right after the cursor loop: the reaction skip comes after the cursor skip but before the events that skip leads to.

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
| acceptance/aoe4-simulate-api-contract.spec.ts:355 | simulate.ts:1172: skipped warning filter -> `() => false` (carried) | | acceptance/aoe4-simulate-api-contract.spec.ts:355 |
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
| lib/aoe4-build-order/simulate-skip.test.ts:28 test | N1 | skips decided in the instant's first run (0dd08e2) | simulate-skip.test.ts:36 |
| claim row, simulate-skip.test.ts:28 "lets a reaction start" | B5 | skip wins over start | simulate-skip.test.ts:36 |
| claim row, simulate-skip.test.ts:28 "through a zero-second walk" | B42 | | simulate-skip.test.ts:35 |
| claim row, simulate-skip.test.ts:28 "that arrives within the skip instant" | N1 | decide before the instant's re-run | simulate-skip.test.ts:36 |
| lib/aoe4-build-order/simulate-skip.test.ts:35 | B42 | | simulate-skip.test.ts:35 |
| lib/aoe4-build-order/simulate-skip.test.ts:36 | N1 | | simulate-skip.test.ts:36 |
| lib/aoe4-build-order/simulate-skip.test.ts:39 test (new) | N2 | reactions skip in the cursor's pass, before the cursor (848aa9f) | simulate-skip.test.ts:49 |
| claim row, simulate-skip.test.ts:39 "decides a reaction skip after a cursor skip" | N4 | reaction skips before cursor skips | simulate-skip.test.ts:49 |
| claim row, simulate-skip.test.ts:39 "in the same instant" | B1 | skip one wake later | simulate-skip.test.ts:47 |
| claim row, simulate-skip.test.ts:39 "whose next step walks zero seconds" | B42 | | simulate-skip.test.ts:47 |
| claim row, simulate-skip.test.ts:39 "to free the reaction" | N5 | reaction skip after the cursor skip but before the events it leads to | simulate-skip.test.ts:49 |
| lib/aoe4-build-order/simulate-skip.test.ts:47 (new) | B42 | | simulate-skip.test.ts:47 |
| lib/aoe4-build-order/simulate-skip.test.ts:48 (new) | B43 | a due skip recorded as a start | simulate-skip.test.ts:48 |
| lib/aoe4-build-order/simulate-skip.test.ts:49 (new) | N2 | | simulate-skip.test.ts:49 |
| lib/aoe4-build-order/simulate-skip.test.ts:52 test (new) | N3 | | simulate-skip.test.ts:55 |
| claim row, simulate-skip.test.ts:52 "skips a reaction" | B18 | | simulate-skip.test.ts:55 |
| claim row, simulate-skip.test.ts:52 "due in the same instant as a cursor skip" | N4 | reaction skips before cursor skips | simulate-skip.test.ts:55 |
| claim row, simulate-skip.test.ts:52 "at that instant" | N3 | reaction skip waits for the next wake | simulate-skip.test.ts:55 |
| lib/aoe4-build-order/simulate-skip.test.ts:55 (new) | N3 | | simulate-skip.test.ts:55 |
| lib/aoe4-build-order/simulate-skip.test.ts:67 | B7 | | simulate-skip.test.ts:67 |
| claim row, simulate-skip.test.ts:62 "skips one step" (row a larger N) | B8 | | simulate-skip.test.ts:67 |
| claim row, simulate-skip.test.ts:62 "while the next, with %s, keeps waiting to the end" (row no N) | B9 | | simulate-skip.test.ts:67 |
| claim row, simulate-skip.test.ts:62 "with a step-stuck warning" | B10 | | simulate-skip.test.ts:71 |
| lib/aoe4-build-order/simulate-skip.test.ts:71 | B12 | | simulate-skip.test.ts:71 |
| lib/aoe4-build-order/simulate-skip.test.ts:72 | B11 | | simulate-skip.test.ts:72 |
| lib/aoe4-build-order/simulate-skip.test.ts:75 test | B7 | skip at the run end | simulate-skip.test.ts:77 |
| claim row, simulate-skip.test.ts:75 "leaves a step waiting when the run ends before armedAt + N" | B7 | | simulate-skip.test.ts:77 |
| lib/aoe4-build-order/simulate-skip.test.ts:77 | B7 | | simulate-skip.test.ts:77 |
| lib/aoe4-build-order/simulate-skip.test.ts:78 | B10 | | simulate-skip.test.ts:78 |
| lib/aoe4-build-order/simulate-skip.test.ts:79 | B13 | | simulate-skip.test.ts:79 |
| lib/aoe4-build-order/simulate-skip.test.ts:84 test | B14 | | simulate-skip.test.ts:87 |
| claim row, simulate-skip.test.ts:84 "times each copy from its own armedAt" | B14 | one timer per step | simulate-skip.test.ts:87 |
| claim row, simulate-skip.test.ts:84 "one copy is skipped while the next starts" | B4 | | simulate-skip.test.ts:87 |
| lib/aoe4-build-order/simulate-skip.test.ts:86 | B6 | | simulate-skip.test.ts:86 |
| lib/aoe4-build-order/simulate-skip.test.ts:87 | B14 | | simulate-skip.test.ts:87 |
| lib/aoe4-build-order/simulate-skip.test.ts:94 test | B15 | | simulate-skip.test.ts:96 |
| claim row, simulate-skip.test.ts:94 "never arms" | B15 | timer from the offer | simulate-skip.test.ts:96 |
| claim row, simulate-skip.test.ts:94 "or skips" | B15 | | simulate-skip.test.ts:96 |
| claim row, simulate-skip.test.ts:94 "a step whose trigger never holds" | B15 | | simulate-skip.test.ts:96 |
| lib/aoe4-build-order/simulate-skip.test.ts:96 | B15 | | simulate-skip.test.ts:96 |
| claim row, simulate-skip.test.ts:102 "never skips a started step: %s" (both rows) | B16 | timeout on run length | simulate-skip.test.ts:104 |
| lib/aoe4-build-order/simulate-skip.test.ts:104 | B16 | | simulate-skip.test.ts:104 |
| lib/aoe4-build-order/simulate-skip.test.ts:105 | B17 | | simulate-skip.test.ts:105 |
| lib/aoe4-build-order/simulate-skip.test.ts:115 test | B18 | | simulate-skip.test.ts:116 |
| claim row, simulate-skip.test.ts:115 "is skipped N s after it armed" | B18 | | simulate-skip.test.ts:116 |
| claim row, simulate-skip.test.ts:115 "is not started by a villager that reaches its node later" | B19 | | simulate-skip.test.ts:116 |
| lib/aoe4-build-order/simulate-skip.test.ts:116 | B19 | | simulate-skip.test.ts:116 |
| lib/aoe4-build-order/simulate-skip.test.ts:117 | B21 | | simulate-skip.test.ts:117 |
| lib/aoe4-build-order/simulate-skip.test.ts:120 test | B20 | | simulate-skip.test.ts:121 |
| claim row, simulate-skip.test.ts:120 "delays no later step before ... its skip" | B20 | | simulate-skip.test.ts:121 |
| claim row, simulate-skip.test.ts:120 "or after its skip" | B21 | | simulate-skip.test.ts:121 |
| lib/aoe4-build-order/simulate-skip.test.ts:121 | B20 | | simulate-skip.test.ts:121 |
| lib/aoe4-build-order/simulate-skip.test.ts:126 test | B22 | | simulate-skip.test.ts:148 |
| claim row, simulate-skip.test.ts:126 "is released at the skip instant" | B22 | release 1 s later | simulate-skip.test.ts:148 (got [0, 45]) |
| claim row, simulate-skip.test.ts:126 "so a held producer order pays then" | B38 | | simulate-skip.test.ts:148 |
| claim row, simulate-skip.test.ts:126 "and nothing goes negative" | B23 | | simulate-skip.test.ts:149 (noneNegative; got -50) |
| lib/aoe4-build-order/simulate-skip.test.ts:146 | B24 | | simulate-skip.test.ts:146 |
| lib/aoe4-build-order/simulate-skip.test.ts:147 | B1 | | simulate-skip.test.ts:147 |
| lib/aoe4-build-order/simulate-skip.test.ts:148 | B22 | | simulate-skip.test.ts:148 |
| lib/aoe4-build-order/simulate-skip.test.ts:157 test | B25 | | simulate-skip.test.ts:161 |
| claim row, simulate-skip.test.ts:157 "counts the wait from armedAt to skippedAt only, in waitSeconds" | B25 | | simulate-skip.test.ts:161 |
| claim row, simulate-skip.test.ts:157 "waitBreakdown" | B26 | | simulate-skip.test.ts:162 |
| claim row, simulate-skip.test.ts:157 "and waitDetails" | B27 | | simulate-skip.test.ts:163 |
| lib/aoe4-build-order/simulate-skip.test.ts:158 | B6 | | simulate-skip.test.ts:158 |
| lib/aoe4-build-order/simulate-skip.test.ts:161 | B25 | | simulate-skip.test.ts:161 |
| lib/aoe4-build-order/simulate-skip.test.ts:162 | B26 | | simulate-skip.test.ts:162 |
| lib/aoe4-build-order/simulate-skip.test.ts:163 | B27 | | simulate-skip.test.ts:163 |
| lib/aoe4-build-order/simulate-skip.test.ts:164 | B3 | clear the reason | simulate-skip.test.ts:164 |
| lib/aoe4-build-order/simulate-skip.test.ts:165 | B28 | | simulate-skip.test.ts:165 |
| lib/aoe4-build-order/simulate-skip.test.ts:169 test | B29 | | simulate-skip.test.ts:170 |
| claim row, simulate-skip.test.ts:169 "gives one ... warning per skipped step" | B11 | | simulate-skip.test.ts:170 |
| claim row, simulate-skip.test.ts:169 "info" | B29 | warning severity | simulate-skip.test.ts:170 |
| claim row, simulate-skip.test.ts:169 "at its skippedAt" | B30 | at the arm time | simulate-skip.test.ts:170 |
| claim row, simulate-skip.test.ts:169 "and no step-stuck warning for it" | B12 | | simulate-skip.test.ts:171 |
| lib/aoe4-build-order/simulate-skip.test.ts:170 | B30 | | simulate-skip.test.ts:170 |
| lib/aoe4-build-order/simulate-skip.test.ts:171 | B12 | | simulate-skip.test.ts:171 |
| lib/aoe4-build-order/simulate-skip.test.ts:174 test | B31 | | simulate-skip.test.ts:175 |
| claim row, simulate-skip.test.ts:174 "names the submitted step" | B31 | expanded index | simulate-skip.test.ts:175 |
| claim row, simulate-skip.test.ts:174 "its action" | B32 | | simulate-skip.test.ts:175 |
| claim row, simulate-skip.test.ts:174 "and copy" | B33 | | simulate-skip.test.ts:175 |
| claim row, simulate-skip.test.ts:174 "the skip time" | B34 | | simulate-skip.test.ts:175 |
| claim row, simulate-skip.test.ts:174 "the reason" | B35 | | simulate-skip.test.ts:175 |
| claim row, simulate-skip.test.ts:174 "and the arm time" | B36 | | simulate-skip.test.ts:175 |
| lib/aoe4-build-order/simulate-skip.test.ts:175 | B35 | | simulate-skip.test.ts:175 |
| lib/aoe4-build-order/simulate-skip.test.ts:186 test | B37 | | simulate-skip.test.ts:189 (every preset) |
| claim row, simulate-skip.test.ts:186 "%s runs with no skip" | B9 | an absent N defaults to 10 | simulate-skip.test.ts:189 (every preset) |
| claim row, simulate-skip.test.ts:186 "a timer past the run end changes nothing" | B38 | | simulate-skip.test.ts:193 (every preset) |
| lib/aoe4-build-order/simulate-skip.test.ts:188 | B39 | | simulate-skip.test.ts:188 |
| lib/aoe4-build-order/simulate-skip.test.ts:189 | B37 | | simulate-skip.test.ts:189 |
| lib/aoe4-build-order/simulate-skip.test.ts:190 | B40 | | simulate-skip.test.ts:190 |
| lib/aoe4-build-order/simulate-skip.test.ts:191 | B41 | | simulate-skip.test.ts:191 |
| lib/aoe4-build-order/simulate-skip.test.ts:193 | B38 | | simulate-skip.test.ts:193 |
| lib/aoe4-build-order/simulate.test.ts:400 | B37 | | simulate.test.ts:400 |
| lib/aoe4-build-order/simulate.test.ts:435 | B37 | | simulate.test.ts:435 |

How the failing cells were read: each cell is the first failing line vitest reported inside that item's own test. When a break also failed other tests, those failures are in the run logs (`$TMPDIR/implementer-SGS-246/rework2-run-1.txt`, `-2.txt`, `-3.txt`), not here.

Three breaks reproduce earlier behavior, each failing only the test written against it:
- N1 (0dd08e2) fails only `:36`.
- N2 (848aa9f) fails only `:49`.
- N3 (no re-run after a cursor pass) fails only `:55`.

## Codegen, build, lint

- Codegen: no `codegen` command is configured.
- Build (`link-node-modules.sh . && npx next build`) at 54deb7e: succeeded (exit 0, compiled, 6 of 6 static pages).
- Lint (`npx tsc --noEmit && npm run lint:dup`) at 54deb7e: `tsc` is clean and jscpd found 0 clones. Test files are included.
- `git diff --stat 848aa9f HEAD` covers only the five files listed above. There is no lockfile, formatting or editor noise, and the task checkout is clean.
- No acceptance spec was added or edited in this pass, so none was run. None is blocked.

## Invariant check

- A1: holds. No game number was added.
- A2: holds.
  - A skip still makes no payment and sets no reserve or hold.
  - The extra runs are `runInstant` again, and their payments go through the same `canAfford` checks.
  - `noneNegative` passes in the reserve test, and break B23 shows that test catches a negative.
- A3: holds.
  - `skipPassDue` and `eventDueNow` read only simulated time, the step timings and the event queue.
  - Builds without the field never take a skip pass, so their results are unchanged. The preset deep-equal at `:193` passes, as does the full suite.
- S3: holds.
  - Within one instant, with no event due, the loop runs at most: `'none'`, `'cursor'`, `'none'`, `'reactions'`. A `'reactions'` pass never forces another run, and a `'cursor'` pass forces one only when a reaction skip is due.
  - Event re-runs (`continue` on `eventDueNow`) behave as before.
  - The mutation run checked this bound directly. At c3e662a, where the loop re-ran on any due skip, a break that stopped reaction skips looped forever. 54deb7e removed that path.

## Unverified assumptions added

None.

## Defects fixed in code this ticket adds or changes

- `lib/aoe4-build-order/simulate.ts`: a reaction due to skip in the same instant as a cursor step's skip was skipped before the zero-second walk that the cursor skip let start could arrive and let it start. Test: `simulate-skip.test.ts:39`.
- `lib/aoe4-build-order/simulate.ts` (intermediate commit c3e662a, fixed in 54deb7e): the loop re-ran the instant while any skip was due. The bound now holds even if a skip pass fails to resolve a due step. Covered by `simulate-skip.test.ts:52` (N3) and by the B18 run ending instead of hanging.

## Out-of-scope findings

None.

## Verdict

verdict: needs_review
tip: 54deb7e1e20533171941ebfa32f8e7b0bd1aa961
