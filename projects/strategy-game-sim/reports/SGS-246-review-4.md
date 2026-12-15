# SGS-246 review 4

- Branch `sgs-246-skip-after-step-marker`, tip 0dd08e2011507a88edb3efdf7bd054e70c4c3457, base `origin/main` 27aa0bb (full review; no earlier review of this ticket).
- Scratch: `worktrees/review-sgs-246-skip-after-step-marker`.

## Blocking findings

1. `lib/aoe4-build-order/simulate.ts:579` - correctness - "Starting wins" fails when an instant runs `runInstant` more than once. The skip is decided in the last pass of each `runInstant` call. But the main loop (`simulate.ts:1107-1110`: `runInstant(engine); if (engine.events[0].time <= engine.time) continue;`) runs `runInstant` again at the same time whenever that instant scheduled an event due now. A zero-second walk (`walk 0s` is valid: `walkSeconds` bound 0..60) started in a last offer pass schedules its arrival at the current time. Reactions are offered before the cursor step in `offerSteps`, so a reaction whose skip falls at T is skipped in the first `runInstant`. The arrival that would let it start only lands in the second `runInstant` at T.
   - Reproduced with a probe in the scratch (`run` from `test-helpers`, `durationSeconds: 120`, `nodeAmounts: { sheep: 0 }`) on these steps:
     - `[reaction move 1 gold -> wood (depleted sheep), move 1 sheep -> stone walk 10s, move 1 stone -> gold walk 0s]`
     - Without the field, the reaction starts at exactly 10 = armedAt + 10: `["completed",0,10,15,null]`.
     - With `skipAfterSeconds: 10` it is `["skipped",0,null,null,10]`.
     - Same root cause, second case: a reaction that starts a zero-second walk to a node in the last pass, followed by a cursor step whose skip falls at that instant and that waits on that node.
   - Why it matters: this breaks criterion 4 and the design's skip/conflict and skip/offer-passes rows ("a step that can start at exactly `armedAt + N` starts"). It also makes three sentences the diff adds untrue:
     - `docs/aoe4-build-order.md` ("even through an event due then ... starts: starting wins")
     - the OpenAPI `skipAfterSeconds` description ("Starting wins")
     - `lib/aoe4-build-order/README.md` ("In the instant's last `offerSteps` only")
     - The build reaches this input: paste text or JSON with a reaction, `skip after Ns` and `walk 0s`.
   - Direction: decide skips only once the instant has no event left due at `engine.time`. One way: after the loop's `continue` check, mark every armed, unstarted step whose `skipDueAt <= engine.time` as skipped, then run the instant again so the next step is offered in that same instant. The implementer picks the mechanism.
     - Add a unit test in `simulate-skip.test.ts` with the steps above and `skipAfterSeconds: 10` on the reaction.
     - Precondition, asserted first: at the tip, the timing without the field has the reaction starting at 10.
     - The test asserts `steps[0]` is `{ status: 'completed', startedAt: 10, skippedAt: null }`. At the tip it is `{ status: 'skipped', startedAt: null, skippedAt: 10 }`, so it fails on `simulate.ts:579` as written.
     - Then fix the doc sentence "An instant offers the steps twice, around the events due then; ..." in `docs/aoe4-build-order.md` and the README's "In the instant's last `offerSteps` only (the one after `applyDueEvents`)" bullet so they state the rule as implemented.

## Acceptance criteria

1. `skipAfterSeconds` validates on six actions plus a reaction (1/3600 pass, 0/3601/1.5/'30'/null rejected naming the field); bound table pinned: **pass** (`schema.test.ts` 618-645, 1063).
2. Paste text suffix on every action, round-trip, misplaced/malformed suffix syntax with line, 0s/3601s out-of-range, start-line message: **pass** (`parse-text.test.ts` 552-596).
3. Move off a node skipped at exactly armedAt + N, next step starts in that instant: **pass** (`simulate-skip.test.ts:16`; skip wake break recorded failing line 18).
4. Starting wins through an event due at armedAt + N: **fail**. The tested case (an event due before the instant's first offer) passes. A zero-second arrival scheduled within the instant does not, as reproduced in finding 1.
5. Larger N or none keeps waiting; a run that ends before armedAt + N leaves the step `waiting` with `step-stuck` and no `step-skipped`: **pass** (`simulate-skip.test.ts:28-46`).
6. Copies on their own timers; never-armed stays `not-reached`; started steps (continuous production, a long move) never skip: **pass** (`simulate-skip.test.ts:50-72`).
7. A reaction is skipped N s after arming and does not delay later steps before or after: **pass** (`simulate-skip.test.ts:75-89`). The zero-walk gap is finding 1.
8. Reserve released at the skip instant, held producer pays then, nothing negative: **pass** (`simulate-skip.test.ts:92`, `noneNegative`).
9. Wait accounting, one `info` `step-skipped` per skipped step with `at`/`step`/`waitingOn`, message wording, and the sort order: **pass** (`simulate-skip.test.ts:119-147`, `depletion.test.ts:223`).
10. `skippedAt` on every timing; presets unchanged, and deep-equal with a 3600 s timer on every step: **pass** (`simulate-skip.test.ts:152`; `createEngine` sets `skippedAt: null`).
11. Annotations: text, not flagged, popover, no tone; `ADVANCE` ranking, combined status, Finished and done count, `renderToStaticMarkup` checks: **pass** (`step-annotations.test.ts:572-604`, `step-annotation.test.ts:57-58,72-76,135-141`).
12. `changeAction` keeps the field for every action and drops the others: **pass** (`step-table-model.test.ts:113`).
13. Worst-case step carries the field last on its line; caps hold: **pass** (`cap-test-helpers.test.ts:99`). `saved-builds.test.ts` and `aoe4-step-cap-saves.spec.ts` use `worstCaseSaveBody`, so they cover the field. The report records 113,137 of 120,000 chars, 205,927 of 262,144 bytes, and a 205,868-byte body. I did not run the acceptance spec (acceptance-test owns it).
14. `tsc --noEmit` clean: **pass** (run here).
15. OpenAPI 2.11.0 with the field on six variants, `skipped`, required nullable `skippedAt`, and a closed `step-skipped` variant; real skipped 200 validates: **pass** by reading the diff and the spec (`aoe4-simulate-api-contract.spec.ts:112, 214, 351`). The implementer ran it (76 passed).
16. Docs: **fail**, only on the three sentences finding 1 makes untrue. Everything else is stated, and checked against the code:
    - the field, the status and `skippedAt`
    - the warning, its severity and its sort order
    - the wait accounting and the reserve release
    - the paste position
    - `textChars` 120,000 in both docs
    - no remaining statement of a four-status-only ending
17. Existing tests keep their assertions apart from Scope 10. **pass**:
    - The edits are `skippedAt: null` fixtures, the bound-table rows, the version bumps, the contract lists, the `everyAction` field, and the `digestTimeline` key strip.
    - All of these fall under Scope 10's rule; the house-gate digest change adds no timing.
    - The full unit suite passes: 3680 passed, 2 skipped (the accepted blob-live skips).
18. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1: holds. `skipAfterSeconds` is a request field with a schema bound. The engine adds no game literal.
- A2: holds. On a skip the code calls no handler and sets no reserve or hold. The handlers' `started: false` paths mutate nothing (read `simulate.ts:403-553`), and `noneNegative` passes in the reserve test.
- A3: holds. The skip time is `armedAt + N` from simulated time only, with no clock or randomness. The wake and the skip check share `skipDueAt`.
- S3: holds:
  - `skipAfterSeconds` is bounded 1..3600.
  - `textChars` rose to 120,000, so the worst-case text (113,137) fits.
  - `SAVED_BUILD_MAX_BYTES` and the route limits are unchanged, and the worst-case record is within them.
  - The skip adds wake candidates only per waiting step, so the work per wake stays bounded.

## Spec checklist

- Contracts: names match design/M16.md and CONTEXT.md: `skipAfterSeconds`, `skip after Ns`, `skipped`, `skippedAt`, `step-skipped`.
- Scope: nothing out of scope. No search, optimizer or CLI; no step-table field; `compare.ts` untouched; no `golang/` changes.
- Open questions: none; `textChars` 120,000 is the ticket's delegated choice (Scope 8).
- Naming: no dead enum values.
- S1-S3, A1-A3: as above.

## UI inspection

- I served the task checkout with `next dev` on port 3871 (stopped, port free) and loaded `/apps/aoe4-build-order` at 1200, 1280 and 1800 px.
- The build was:
  - `produce villager from capital-town-center`
  - `move 1 gold to wood skip after 30s`
  - `move 1 gold to wood x3 skip after 70s`
  - `move 1 stone to wood`
- Text view: hovering the skipped line's annotation shows `Waited 0:30. Blocked by: 1 more villager at gold 0:30, skipped at 0:30 (villagers)`.
- Table view, at every width:
  - The skipped run cell reads Finished `–`, Waited `0:30`, `... skipped at 0:30 (villagers)`, with a white background.
  - The all-skipped copies row reads Waited `3:30`, `... skipped at 1:40 (villagers)`, `3 of 3 done`. Its background is white even though the summed wait is 60 s or more.
  - The waiting row is `rgb(255, 243, 205)` (warning), so the skipped and waiting states render differently.
- Checks: no clipped overflow, no overlapping run-cell children, no mid-word wraps, no horizontal page overflow.
- Screenshots `text-1200.png` and `table-1200.png` were read and look correct. The `step-skipped` warnings are under "Show 4 info messages".

## Mutation record

- `mutation-items.sh` over `origin/main..HEAD` gives `at 0dd08e2011507a88edb3efdf7bd054e70c4c3457 8e387a90d77b4dd3`, equal to the hash quoted in `SGS-246-implementer-3.md`. No acceptance-test report exists, so I compared the hashes.
- Every printed item has a row, and each failing `file:line` is the item's own assertion.
- Every claim of each test name has a claim row whose failing assertion checks it. Examples:
  - `simulate-skip.test.ts:16`: "at exactly armedAt + N" (`>=` to `>`, line 18) and "starts the next step in that instant" (line 19).
  - `step-annotations.test.ts:591`: four claims.
  - `parse-text.test.ts:574`: eight rows.
- The two multi-claim acceptance tests (`aoe4-simulate-api-contract.spec.ts:351`, `aoe4-named-builds-api-contract.spec.ts:30`) have a row per claim.
- No stale-record finding.

## Bot reconciliation

No `reviewBot.cli` and no `rulesFile`; nothing to reconcile.

## Non-blocking notes

- `step-annotations.ts:115-131`: a combined row whose status is `completed` (the earlier copy completed) still gets the warning tone when a later skipped copy's wait pushes the summed wait to 60 s or more. This matches the UI doc's summed-wait rule, and the ticket's no-tone rule names only a skipped step. If the owner wants a skipped copy's wait excluded from the combined tone, that is a spec decision.
- `parse-text.ts:300`: `start skip after 30s` (a start line with no parts) reports `expected a villager count or '->' after 'start', got 'skip'`, not the start-specific message. It is still a `syntax` issue on its line; the ticket's case (a start line with parts) gets the specified message.
- The `docs/aoe4-build-order.md` depletion "Results" table lists only node warnings (it never listed `step-stuck`), so leaving `step-skipped` out of it, as the implementer reports, is consistent. The Severity table and the sort sentence have the new row.

## Coverage

- Files reviewed: all 31 changed files. Production files were read in full where they changed:
  - `simulate.ts` (including the offer, house-pass, wake and main loop paths)
  - `schema.ts`, `parse-text.ts`, `model.ts`, `depletion.ts`, `cap-test-helpers.ts`
  - `step-annotations.ts`, `step-annotation.tsx`, `step-table-model.ts`, `page-help.tsx`
- Every doc and OpenAPI hunk was read against the code.
- Ran in the scratch:
  - `commands.lint`: `tsc` clean, jscpd 0 clones.
  - `commands.unit`: 115 files passed, 1 skipped; 3680 tests passed, 2 skipped.
  - `npx next build`: success.
  - One probe test (deleted afterwards).
- I ran no acceptance specs, per the gate's rules.
- Review checklist sections applied: Every diff (build plus page load) and AoE4 build order (no copied helper; engine rule changes against `docs/aoe4-build-order.md`; UI at 1200, 1280 and 1800).
- LESSONS.md: its one entry (`acceptance/**` layout reads) does not apply to the API-only spec change.
- Exemplars: none of the listed kinds is written here.
- No LSP tool was available; callers of the changed symbols were found with grep (`step-stuck`, status switches, `StepTiming` consumers in `components/`, `compare.ts`).

## Required fixes

- [ ] lib/aoe4-build-order/simulate.ts:579 - Decide a skip only once the instant has no event left due at `engine.time`, so an arrival scheduled within the instant (a `walk 0s` move started in the last offer pass) can still start a step whose skip falls then. Then offer the next step in that same instant. Add the unit test in `simulate-skip.test.ts`:
  - Steps: `[{ action: 'move', count: 1, from: 'gold', to: 'wood', trigger: { kind: 'depleted', node: 'sheep' }, reaction: true, skipAfterSeconds: 10 }, { action: 'move', count: 1, from: 'sheep', to: 'stone', walkSeconds: 10 }, { action: 'move', count: 1, from: 'stone', to: 'gold', walkSeconds: 0 }]` with `durationSeconds: 120` and `nodeAmounts: { sheep: 0 }`.
  - First assert the same steps without the field start the reaction at 10.
  - Then assert `steps[0]` is `{ status: 'completed', startedAt: 10, skippedAt: null }`. At the tip it is `{ status: 'skipped', startedAt: null, skippedAt: 10 }`.
  - Update the `docs/aoe4-build-order.md` "An instant offers the steps twice ..." sentence and the `lib/aoe4-build-order/README.md` "In the instant's last `offerSteps` only (the one after `applyDueEvents`)" bullet to state the rule as implemented.
  criterion: new: A step whose skip instant falls in an instant that runs again for an event scheduled at that same time (a `walk 0s` arrival started in that instant) is skipped only after the instant's last run: a reaction made startable by such an arrival at exactly armedAt + N starts and is not skipped (unit, `simulate-skip.test.ts`).

## Verdict

verdict: REQUEST_CHANGES
tip: 0dd08e2011507a88edb3efdf7bd054e70c4c3457
text-only: no
