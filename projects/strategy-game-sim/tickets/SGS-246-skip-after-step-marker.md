# SGS-246: Add the `skip after Ns` step marker

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M16
- **Priority**: medium
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator: A1 (the field is a request input, not a game number), A2 (a skipped step spends nothing and releases its reserve), A3 (skip timing is deterministic: no clock, no randomness), S3 (the new field has a bound, and the paste-text and saved-record caps must still hold the longest valid order)
- **Unverified assumptions**: none
- **LOC estimate**: 170 (`schema.ts` field and bound ~8; `parse-text.ts` suffix parse and format ~30; `simulate.ts` skip decision, wake, wait accounting, final status, warning ~65; `model.ts` and `depletion.ts` ~15; `step-annotations.ts` and `step-annotation.tsx` ~30; `step-table-model.ts` ~2; `textChars` and `cap-test-helpers.ts` ~5; business logic only, tests, OpenAPI JSON and docs excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: design/M16.md Skip marker contract and the Behavior rules `skip` rows; Criteria map M16.3 and the skip part of M16.7 (`plans/M16-20261215.md` row A)

## Context

A step that can never start (a `move` off a node that ran dry, with too few villagers there) waits on `villagers` until the run ends and blocks every later step, so a parameter search cannot express "give up after a while". M16 adds an opt-in `skip after Ns` suffix, the common step field `skipAfterSeconds`, and a `skipped` step status. The engine drops such a step when it has waited N seconds since it was armed without starting, and the build moves on. Builds without the field simulate exactly as before.

## Scope

All names are the design's (design/M16.md, Skip marker contract). Files are pointers; find the symbols in them.

1. **Schema** (`lib/aoe4-build-order/schema.ts`). Add `skipAfterSeconds` to `common` in `stepUnion` (an optional integer checked with `inRange`), so every step action takes it, reactions included. Add `SIM_INPUT_BOUNDS.skipAfterSeconds` = 1..3600, integer. The bound table is pinned whole by a test (see Existing tests below). The step objects are not strict, so a key left out of `common` is stripped without an issue; the field must reach the engine.
2. **Paste text** (`lib/aoe4-build-order/parse-text.ts`).
   - `parseAction` reads `skip after Ns` (`N` an integer, `s` literal, no space, as `walk Ns`) as the last token group of a step line: after `walk Ns` and after a trailing `xN`. A produce line has `xN` as its count, so its order is `xN`, `-> node`, `walk Ns`, `skip after Ns`. Any token after the suffix, or the suffix before `walk` or `xN`, is a `syntax` issue with the line number. A malformed suffix (`skip after`, `skip after 30`, `skip after 1.5s`) is a `syntax` issue. A value the bound rejects (`skip after 0s`, `skip after 3601s`) parses and fails validation as `out-of-range`.
   - A `start` line rejects it with the message `'start' takes no 'skip after'`.
   - `formatBuildStep` writes the suffix back in the same place for every action, so text, order and text round-trips. `alignSteps` and the page's text view use `formatBuildStep`, so they pick the suffix up unchanged.
3. **Result model** (`lib/aoe4-build-order/model.ts`). `StepTiming.status` adds `'skipped'`; `StepTiming.skippedAt: number | null`, non-null only when the status is `skipped`. `SimWarning` adds `{ code: 'step-skipped'; severity; message; step; waitingOn: StepWait; at }` with severity `info` and `at` the skip time; `waitingOn` is what the step waited on when it was skipped.
4. **Engine** (`lib/aoe4-build-order/simulate.ts`; critical path: `offerSteps`, `nextWake`). Every rule in the design's Behavior rules `skip` rows holds. The points a reader must not get wrong:
   - **Order.** The offer first tries to start the step. Only when it did not start and `now >= armedAt + skipAfterSeconds` is it skipped (`skippedAt = now`, `status` `skipped`). The cursor then moves on and the next step is offered in the same instant.
   - **Starting wins.** A step that can start at exactly `armedAt + N` starts. `runInstant` offers steps twice, with `applyDueEvents` and a house pass between the passes, and a villager arrival or a house completing at that instant can make a step startable only in the second pass. So the skip is decided only in the instant's last offer pass (the one after `applyDueEvents`); the first pass only tries to start. The implementer picks how the pass is told apart.
   - **Wake.** `nextWake` adds `armedAt + skipAfterSeconds` for the armed, unstarted cursor step and for each armed, unstarted reaction that has the field, so a skip lands at that exact time and not at the next unrelated event. The wake and the skip test use the same sum so the instant is hit exactly.
   - **Reserve and hold.** A skipped step spends nothing, and the reserve and hold `offerSteps` rebuilds each pass are not set for it, so what it held is free in the same instant. A skipped reaction adds nothing to `reactionNeeds`.
   - **Reactions.** A reaction with the field is skipped when it was armed and still has not started N s later; it never blocks, so this only ends its wait. `offerReactions` stops offering a skipped reaction.
   - **Copies.** `expandRepeats` copies the step (the spread keeps the field), so each written-out copy is its own step with its own `armedAt` and its own timer; skipping one copy leaves the others.
   - **Never skips.** A step whose trigger never held is never armed and stays `not-reached`. A started step (`in-progress`, `completed`), and continuous production, never skips. A step still waiting at the end with `armedAt + N` after the duration stays `waiting` and gets the usual `step-stuck` warning.
   - **Wait accounting.** `waitingSteps` excludes a skipped step, so `accrueWait` stops at `skippedAt`: `waitSeconds` is `skippedAt - armedAt` and `waitBreakdown` and `waitDetails` sum to it. `waitingOn` and `waitingFor` keep their last values.
   - **Result.** `finalStatus` gives `skipped` for a skipped step; the `step-stuck` warning is for `waiting` steps only, so a skipped step never gets it. Every step timing has `skippedAt` (null unless skipped). The `step-skipped` warning is built like `stepStuckWarning`; its message names the submitted step number, the action (with `copy k of n` for a step with two or more copies, as `step-stuck` does), the skip time, what it waited on, and the arm time.
5. **Warning order** (`lib/aoe4-build-order/depletion.ts`, `tieRank` and `sortWarnings`). `step-skipped` sorts by `at`; at one instant it ranks with `step-stuck`, after `farm-idle`, by step index.
6. **Annotations** (`components/apps/aoe4-build-order/step-annotations.ts`, `step-annotation.tsx`).
   - `StepRun` carries the skip time. A skipped step's cause text is `skipped at m:ss (<waitingOn>)` (`formatMinSec`), added to `Blocked by` where `not reached (...)` is for a not-reached step; its `Waited` is its wait in `m:ss`; its Finished is an en dash; it is not `flagged`; it has a popover.
   - `annotationToneClass` gives a skipped step no warning style, even when it waited 60 s or longer.
   - `ADVANCE` gains `skipped: 3`, so a skipped copy counts as passed when copies are combined. The combined status is the least advanced copy's, and among copies of equal rank the earlier copy's. A combined row whose status is `skipped` ends its `Blocked by` with the first skipped copy's text. The combined Finished is the latest completed copy's finish when every copy is completed or skipped and at least one is completed, else an en dash. `<done> of <n> done` counts skipped copies as done. The `Each copy` list shows each copy's own text.
   - `compare.ts` reads `ages` and `spent` and needs no change.
   - Any other `switch` or table keyed on `StepTiming['status']` that `tsc` finds is updated in the same ticket.
7. **Step table** (`components/apps/aoe4-build-order/step-table-model.ts`). `changeAction` keeps `skipAfterSeconds` like it keeps `trigger` and `reaction`, for every action. The step table gets no field for it; the text view edits it.
8. **Worst-case helpers and caps.** `worstCaseStep` in `lib/aoe4-build-order/cap-test-helpers.ts` is the valid step with the longest paste line, so it carries `skipAfterSeconds` at its widest. At the base the 1000-step worst-case text is already close to `SIM_INPUT_BOUNDS.textChars` (measured at origin/main 27aa0bb: 96137 of 100000 characters, 96 characters per line), and a suffix of at least 14 characters per line pushes it past the cap. Saving round-trips the build through paste text (`roundTripIssues` in `saved-builds.ts`), so a valid build would be refused. So `textChars` rises until the worst-case text, with the field on every step, is within it. `SAVED_BUILD_MAX_BYTES` and the routes' body limits rise only if the worst-case saved record now exceeds them (the record grows by about 24 bytes a step at base, measured 181868 of 262144). The implementer records the new values and the measured lengths in the report. `cap-test-helpers.test.ts` (`worstCaseStep` against `everyAction`) follows the helper.
9. **Docs and comments made untrue** (sites found by search; each statement fixed, not listed here as replacement text):
   - `docs/aoe4-build-order-format.md`: the step field intro (`reaction`, `repeat`); the paste grammar table and the suffix-order bullets; the `StepTiming` field list and `status` sentence; the `waitingOn` and `waitingFor` "null once started" statements; the `waitBreakdown` sum statement; the `warnings` code list, the `step-stuck` paragraph and the sort-order sentence; the step-life diagram and the status table; the paste-text cap in the data-flow diagram, if `textChars` changes.
   - `docs/aoe4-build-order.md`: the bounds table (new row; the paste-text cap in the text before it and in the table, if it changes); Ordering and triggers (the skip rule, wait accounting, `armedAt` timer); Priority (a skipped step releases its reserve); the warnings table, its sort sentence and the Severity table (`step-skipped`, `info`); the sentence "a step that armed but never started is `waiting`".
   - `docs/aoe4-build-order-ui.md`: the gutter popover sentence ("for a `waiting` or `not-reached` step ..."), the run-cell paragraph (skipped text, no warning background, combined run, `<done> of <n> done`), and any sentence that says every step ends `completed`, `waiting` or `not-reached`.
   - `components/apps/aoe4-build-order/page-help.tsx`: the help text on what a step cell shows (`still waiting`, `not reached`, the warning background).
   - `lib/aoe4-build-order/README.md`, The event loop section only: the `offerSteps`, `nextWake` and result-assembly bullets. SGS-247 edits the module map of the same file; different section.
   - `docs/api/openapi.json`: version 2.10.0 to 2.11.0; `skipAfterSeconds` (integer 1..3600) on every step variant, from `SIM_INPUT_BOUNDS`; `StepTiming.status` enum adds `skipped`; `skippedAt` is a required, nullable property of `StepTiming` (response schemas are closed and require every non-optional key); `SimWarning` gains a closed `step-skipped` variant; the `warnings` and `waitingOn` descriptions that state sort order, "null once started" or the step-stuck source.
   - Code comments at the seam that name what changes: the `StepTiming` and `SimWarning` doc comments in `model.ts`, the `tieRank` and `sortWarnings` comments in `depletion.ts`, the `common` comment in `schema.ts`, and the `offerStep`, `waitingSteps` and `nextWake` comments in `simulate.ts`.
10. **Existing tests** (the search found these depend on the change; the implementer lists every test it edits):
    - Every `StepTiming` fixture in a unit test gains `skippedAt: null` (`tsc` finds them; examples: `simulate.test.ts`, `simulate-triggers.test.ts`, `simulate-wait-details.test.ts`, `step-annotations.test.ts`, `data.acceptance.test.ts`).
    - `schema.test.ts` "keeps the request bounds" pins the whole bound table: it gets the `skipAfterSeconds` row, and its `textChars` row follows Scope 8.
    - `depletion.test.ts` warning-order tests and `step-table-model.test.ts` `changeAction` tests get the new case; the other rows keep their assertions.
    - Acceptance: `aoe4-simulate-api-contract.spec.ts` pins the `SimWarning` variant list and the per-variant key tuple, `Record<keyof StepTiming, true>`, and `locations: Record<keyof typeof SIM_INPUT_BOUNDS, ...>` (a new bound key needs a location: every step variant's `skipAfterSeconds`); `acceptance/helpers.ts` `Timing` has the old status union; four specs assert the document version `2.10.0` (`aoe4-builds-api-contract.spec.ts`, `aoe4-gathered-resources.spec.ts`, `aoe4-named-builds-api-contract.spec.ts`, `aoe4-simulate-api-issue-shape.spec.ts`; examples, search for the rest). A test of the changed behavior gets the new expected value; any other test keeps its assertions.

**Out of scope:** the search template, score, optimizer and CLI (SGS-247 and later); a step-table field for `skipAfterSeconds`; a `skipWhen` or can-never-start proof; a UI control or chart change; changing `compare.ts`; any change to saved-build or named-build `version` (records stay `version: 1`; the id hash changes only for builds that use the field).

## Diagrams

The skip decision sits in the engine's offer path. Phases are read, act, record; the skip is decided only in the instant's last offer pass.

```mermaid
flowchart TD
  subgraph Read
    A[offerStep: trigger holds? set armedAt] --> B[handler: try to start]
  end
  subgraph Act
    B -->|started| C[start the step]
    B -->|not started| D{last offer pass of the instant<br/>and skipAfterSeconds set<br/>and now >= armedAt + N?}
    D -->|no| E[keep waiting: reserve, hold, wake at armedAt + N]
    D -->|yes| F[skip: no reserve, no hold, cursor moves on]
    F --> G[offer the next step in this instant]
  end
  subgraph Record
    C --> H[startedAt, waitSeconds]
    F --> I[skippedAt, waitSeconds = skippedAt - armedAt, step-skipped warning]
    E --> J[waitingOn, waitingFor, accrue wait]
  end
```

## Acceptance criteria

- [ ] `skipAfterSeconds` validates on each of the six step actions, reactions included: 1 and 3600 pass; 0, 3601, a non-integer and a non-number are `out-of-range` or `syntax` issues that name the field; a step without it validates as before. The bound table pins `skipAfterSeconds` as 1..3600 integer (unit, `schema.test.ts`).
- [ ] Paste text: a `skip after Ns` suffix on a line of each action sets `skipAfterSeconds` (with a trigger, a reaction, `walk Ns` and a trailing `xN` where the action allows them); for each action, text to order to text prints the suffix in the same place. The suffix before `walk Ns` or before a trailing `xN`, any token after it, and a malformed suffix are `syntax` issues with the right line; `skip after 0s` and `skip after 3601s` are `out-of-range` after validation; a `start` line with the suffix gives the message `'start' takes no 'skip after'` (unit, `parse-text.test.ts`).
- [ ] A `move` off a node with too few villagers, with `skipAfterSeconds` N, is `skipped` with `skippedAt` equal to `armedAt + N`, a step timing at that exact time and not at the next unrelated event (a test fails if the skip waits for the next event or sample), and the next step is offered and starts in that same instant (unit, new `simulate-skip.test.ts`).
- [ ] Starting wins: a step that becomes startable only through an event due at exactly `armedAt + N` (such as a villager arriving at its source node) starts and is not skipped. A test fails if the skip is decided in the instant's first offer pass (unit).
- [ ] A step not startable at `armedAt + N` is skipped there while a step with a larger N, or none, keeps waiting. A step still waiting at the end with `armedAt + N` after the duration is `waiting` with a `step-stuck` warning and no `step-skipped` warning (unit).
- [ ] Copies: for a step with `repeat` and the field, each copy is timed from its own `armedAt`; skipping one copy leaves the others, which start or are skipped on their own timers. A step whose trigger never holds is `not-reached` and never skipped. A started step, including continuous production, never skips whatever N is (unit).
- [ ] A reaction with the field that was armed and has not started N s later is `skipped`, and a later non-reaction step is not delayed by it before or after (unit).
- [ ] Reserve: a step waiting on resources that is skipped stops reserving in the same instant; a producer order that its reserve held back pays at the skip instant, and no resource goes negative at any sample (unit).
- [ ] Wait accounting: a skipped step's `waitSeconds` is `skippedAt - armedAt` and its `waitBreakdown` and `waitDetails` sum to it, with no accrual after `skippedAt`; `waitingOn` keeps the last reason. Each skipped step yields one `step-skipped` warning with `severity` `info`, `at` equal to `skippedAt`, `step` its index and `waitingOn` the reason; no `step-stuck` warning for it; the message names the submitted step number, the action (with the copy of a multi-copy step), the skip time, the reason and the arm time. At one instant `step-skipped` sorts after `farm-idle` and by step index among step warnings (unit, `simulate-skip.test.ts` and `depletion.test.ts`).
- [ ] Every step timing of every result has `skippedAt` (null unless the status is `skipped`). Every shipped preset in `data/aoe4-build-order/builds/` simulates with `skippedAt` null on every step, no `skipped` status and no `step-skipped` warning, and the same result with `skipAfterSeconds` set beyond the default run duration on every step is deep-equal to it, so a timer that never fires changes no timing, wake or warning (unit, loops over the preset list).
- [ ] Annotations: a skipped step reads `skipped at m:ss (<waitingOn>)` in its `Blocked by` text, is not `flagged`, shows a popover, and has no warning tone even with a wait of 60 s or longer. Combined copies: `ADVANCE` ranks `skipped` with `completed`; with every copy skipped the combined status is `skipped`; with completed and skipped copies the combined status is the first least-advanced copy's, the Finished time is the latest completed copy's, and `<done> of <n> done` counts skipped copies; with a waiting copy the combined status stays `waiting`. A test fails if a skipped copy ranks below `completed` or is counted as not done (unit, `step-annotations.test.ts`, with a `renderToStaticMarkup` check of the done count and the tone class).
- [ ] `changeAction` keeps `skipAfterSeconds` for a change to every action, and still drops fields the new action does not take (unit, `step-table-model.test.ts`).
- [ ] The worst-case step carries `skipAfterSeconds` at its widest and its paste line ends with the suffix; the worst-case build passes `checkBuildOrder`, its paste text is within `SIM_INPUT_BOUNDS.textChars.max` and converts back with no issue, and its saved record is accepted by `checkSaveBuildRequest` within `SAVED_BUILD_MAX_BYTES`; through the real `POST` routes for saved and named builds the worst-case body is accepted (201) and read back equal (unit, `cap-test-helpers.test.ts` and `saved-builds.test.ts`; acceptance, `aoe4-step-cap-saves.spec.ts`). The report records the new `textChars` and the measured lengths.
- [ ] Types: `tsc --noEmit` is clean, so a leftover `StepTiming` literal without `skippedAt` or a status table without `skipped` is a type error.
- [ ] `docs/api/openapi.json` is version 2.11.0 and validates against the contract specs: `skipAfterSeconds` (integer, minimum and maximum equal to `SIM_INPUT_BOUNDS.skipAfterSeconds`) is on every step variant; `StepTiming.status` lists `skipped`; `skippedAt` is a required nullable property of the closed `StepTiming`; `SimWarning` has a closed `step-skipped` variant that requires every property; a real simulate response with a skipped step satisfies the schema (acceptance, `aoe4-simulate-api-contract.spec.ts`).
- [ ] Docs (review reads against the code): each doc and comment site of Scope 9 states the field, the `skipped` status and `skippedAt`, the `step-skipped` warning with its sort order and severity, the starting-wins and last-offer-pass rule, the wait accounting, the reserve release, and the paste suffix position. No doc statement says a step ends only `completed`, `in-progress`, `waiting` or `not-reached`, or that `waitingOn` is null for every unstarted step that was armed. `docs/aoe4-build-order-format.md` and `docs/aoe4-build-order.md` state `textChars` as the code has it.
- [ ] Existing tests keep their assertions apart from the ones Scope 10 names; a build without the field produces results identical to the base (pre-existing simulate, acceptance and preset tests pass unchanged).
- [ ] A step whose skip instant falls in an instant that runs again for an event scheduled at that same time (a `walk 0s` arrival started in that instant) is skipped only after the instant's last run: a reaction made startable by such an arrival at exactly armedAt + N starts and is not skipped (rework 1) (unit, `simulate-skip.test.ts`).
- [ ] A reaction whose skip falls in the same instant as a cursor step's skip, and that a zero-second walk started after that cursor skip makes startable at exactly armedAt + N, starts and is not skipped (rework 2) (unit, `simulate-skip.test.ts`).
- [ ] No INVARIANTS.md regressions

## Open questions

none

## Rework 1 - 2026-12-15 (review)

Source: reports/SGS-246-review-4.md; passed tips: none; bounced tip: 0dd08e2011507a88edb3efdf7bd054e70c4c3457

### Findings
- `lib/aoe4-build-order/simulate.ts:579`: a skip is decided in the last pass of each `runInstant`, but the main loop (`simulate.ts:1107-1110`) runs `runInstant` again at the same time when an event is due now (a `walk 0s` arrival), so a step that should start at `armedAt + N` is skipped first. Breaks Acceptance criterion 4 and three doc sentences.

### Required fixes
- [x] Decide a skip only once the instant has no event left due at `engine.time`, then offer the next step in that same instant (`simulate.ts:579`).
- [x] Add the unit test in `simulate-skip.test.ts`: steps `[reaction move 1 gold->wood on depleted sheep skipAfterSeconds 10, move 1 sheep->stone walk 10s, move 1 stone->gold walk 0s]`, `durationSeconds: 120`, `nodeAmounts: { sheep: 0 }`. Assert the same steps without the field start the reaction at 10, then `steps[0]` is `{ status: 'completed', startedAt: 10, skippedAt: null }`.
- [x] Update the `docs/aoe4-build-order.md` "An instant offers the steps twice ..." sentence and the `lib/aoe4-build-order/README.md` "In the instant's last `offerSteps` only" bullet, and the OpenAPI `skipAfterSeconds` description, to state the rule as implemented.
  criterion: new: A step whose skip instant falls in an instant that runs again for an event scheduled at that same time (a `walk 0s` arrival started in that instant) is skipped only after the instant's last run: a reaction made startable by such an arrival at exactly armedAt + N starts and is not skipped (rework 1) (unit, `simulate-skip.test.ts`).

## Rework 2 - 2026-12-15 (review)

Source: reports/SGS-246-review-6.md; passed tips: none; bounced tip: 848aa9fdf44b0fe0e0e071c79f3d640dc553674b

### Findings
- `lib/aoe4-build-order/simulate.ts:1122-1123`, `offerReactions` 594-605: reactions are offered before the cursor step with skips on, so a reaction due to skip at T is skipped before a cursor skip's zero-second walk arrival (run again at T) can make it startable. Breaks Acceptance criterion 4, the Rework 1 criterion, and the starting-wins doc sentences.

### Required fixes
- [ ] Decide a reaction's skip only after the cursor step's skip in the same instant, and every event that skip leads to (a zero-second walk the next step starts), has run. A reaction made startable by such an arrival at exactly `armedAt + N` must start (`simulate.ts:1122`).
- [ ] Add the unit test in `simulate-skip.test.ts`: steps `[reaction move 1 gold->wood on depleted sheep skipAfterSeconds n, move 1 stone->wood skipAfterSeconds 10, move 1 sheep->gold walkSeconds 0]`, `durationSeconds: 120`, `nodeAmounts: { sheep: 0 }`. With n = 11, assert `steps[0].startedAt` is 10 and `steps[1]` is `{ status: 'skipped', skippedAt: 10 }`. With n = 10, assert `steps[0]` is `{ status: 'completed', startedAt: 10, skippedAt: null }`.
- [ ] Re-check the `docs/aoe4-build-order.md` starting-wins sentence, the OpenAPI `skipAfterSeconds` description, the `offerStep` comment and the README `offerSteps` bullet against the new mechanism.
  criterion: new: A reaction whose skip falls in the same instant as a cursor step's skip, and that a zero-second walk started after that cursor skip makes startable at exactly armedAt + N, starts and is not skipped (rework 2) (unit, `simulate-skip.test.ts`).
