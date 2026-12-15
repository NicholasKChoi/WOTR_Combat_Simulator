# SGS-246 review 6

- Branch `sgs-246-skip-after-step-marker`, tip 848aa9fdf44b0fe0e0e071c79f3d640dc553674b, base `origin/main` (merge-base 27aa0bb). Full review of the tip after Rework 1. The rework is one commit on top of the bounced tip 0dd08e2.
- Scratch: `worktrees/review-sgs-246-skip-after-step-marker`.

## Blocking findings

1. `lib/aoe4-build-order/simulate.ts:1122-1123` (with `offerReactions`, `simulate.ts:594-605`) - correctness - "Starting wins" still fails when a skip in the skip run is what starts the zero-second walk.
   - The skip run (`runInstant(engine, true)`) offers the reactions before the cursor step, with skips on. A reaction whose skip is due at T is skipped first. Then the cursor step, also due at T, is skipped. The next step starts a `walk 0s` move that arrives at T. That arrival makes the loop run the instant again (`continue` on `eventDueNow`). By then the reaction is already `skipped`, although the arrival would have let it start at exactly `armedAt + N`.
   - Reproduced with a probe in the scratch (`run` from `test-helpers`, `durationSeconds: 120`, `nodeAmounts: { sheep: 0 }`). Steps:
     - R: `{ action: 'move', count: 1, from: 'gold', to: 'wood', trigger: { kind: 'depleted', node: 'sheep' }, reaction: true, skipAfterSeconds: n }`
     - A: `{ action: 'move', count: 1, from: 'stone', to: 'wood', skipAfterSeconds: 10 }`
     - C: `{ action: 'move', count: 1, from: 'sheep', to: 'gold', walkSeconds: 0 }`
   - Results, as `[status, armedAt, startedAt, completedAt, skippedAt]`:
     - R with no field, or with n = 11: R is `["completed",0,10,15,null]`, A is `["skipped",0,null,null,10]` and C is `["completed",10,10,10,null]`. So R can start at exactly 10 = `armedAt + 10`, once A's skip at 10 lets C walk.
     - R with n = 10: R is `["skipped",0,null,null,10]`; A and C are the same as above.
   - The input is reachable in production: paste text or JSON with a reaction, two `skip after` suffixes and a `walk 0s` move.
   - Why it matters:
     - It breaks design/M16.md's skip/conflict row ("A step that can start at exactly `armedAt + N` starts").
     - It breaks criterion 4 and the Rework 1 criterion. The instant does run again for a walk-0s arrival started within it, but the reaction is skipped before that last run.
     - It makes sentences this diff adds untrue:
       - `docs/aoe4-build-order.md` Ordering and triggers: "So a step that can start at exactly `armedAt + N`, even through an event due then (... a zero-second walk started in that instant ...), starts: starting wins."
       - The OpenAPI `skipAfterSeconds` description (six variants): "a step that can start then, even through such an event (a zero-second walk started in that instant), starts."
       - The `offerStep` comment (`simulate.ts:562-564`): "an event due at the skip instant, even one scheduled within it, can still let the step start."
     - The order is well defined. A cursor step's skip can enable a reaction: the next step starts and can schedule a zero-second arrival. A reaction's skip cannot enable the cursor step. Reactions never reserve or hold for the cursor, and cursor steps after the skipped one arm at T, so their skip is at T + N or later. So the contract is not ambiguous here.
   - Direction:
     - Decide the reaction skips of an instant only after the cursor's skips, and the events those skips lead to, have run. For example, a skip run skips only the cursor step. While an event is due, the loop runs the instant again with skips off. Only a skip run with no cursor skip left due skips reactions. The implementer picks the mechanism.
     - Add a unit test in `simulate-skip.test.ts` with the steps R, A and C above.
     - Precondition, asserted first: with R's `skipAfterSeconds` 11, `steps[0]` has `startedAt: 10` and `steps[1]` has `status: 'skipped', skippedAt: 10`. This checks that A's skip at 10 is what lets R start then.
     - Then, with R's `skipAfterSeconds` 10, assert that `steps[0]` is `{ status: 'completed', startedAt: 10, skippedAt: null }`. At this tip it is `{ status: 'skipped', startedAt: null, skippedAt: 10 }`, so the test fails on the skip run at `simulate.ts:1122-1123`, which skips reactions before the cursor.
     - The three sentences above then hold as written. Re-check them against the new mechanism; the README bullet ("the loop runs `runInstant` once more with skips on ...") must still match it.

## Acceptance criteria

1. `skipAfterSeconds` validates on every action and on a reaction; the bound table is pinned: **pass** (`schema.test.ts:632, 635, 644`). Unchanged since review 4.
2. Paste suffix: round-trip, placement and malformed `syntax` issues, out-of-range, start-line message: **pass** (`parse-text.test.ts:570-594`).
3. Skipped at exactly armedAt + N, and the next step starts in that instant: **pass** (`simulate-skip.test.ts:16`).
4. Starting wins through an event due at armedAt + N: **fail**. The tested cases pass (`simulate-skip.test.ts:22, 28`). A reaction made startable by a zero-second walk that a cursor skip in the same instant starts is skipped (finding 1).
5. A larger N or no N keeps waiting; a run that ends first gives `waiting` with `step-stuck` and no `step-skipped`: **pass** (`simulate-skip.test.ts:39-57`).
6. Copies on their own timers, never-armed `not-reached`, started steps never skip: **pass** (`simulate-skip.test.ts:61-82`).
7. A reaction is skipped N s after arming and delays no later step: **pass** for the tested behavior (`simulate-skip.test.ts:92-98`). The starting-wins gap for reactions is finding 1.
8. Reserve released at the skip instant, the held producer order pays then, nothing negative: **pass** (`simulate-skip.test.ts:103`).
9. Wait accounting, one `info` `step-skipped` warning per skip with its fields and message, sort order: **pass** (`simulate-skip.test.ts:134-152`, `depletion.test.ts:223`).
10. `skippedAt` on every timing; presets unchanged and deep-equal with a timer past the run end: **pass** (`simulate-skip.test.ts:163-170`). A build without the field never takes the skip run, because `skipDueNow` is false.
11. Annotations and combined copies: **pass** (`step-annotations.test.ts:576-602`, `step-annotation.test.ts:135-140`). The UI inspection confirms them (below).
12. `changeAction` keeps the field: **pass** (`step-table-model.test.ts:113`).
13. Worst-case step and caps: **pass** (`cap-test-helpers.test.ts:99`; `textChars` 120,000; recorded lengths in `SGS-246-implementer-3.md`). I did not run the acceptance spec.
14. `tsc --noEmit` clean: **pass** (run here).
15. OpenAPI 2.11.0 with the field, `skipped`, required nullable `skippedAt`, and the closed `step-skipped` variant: **pass** by reading the diff and the contract specs (`aoe4-simulate-api-contract.spec.ts:112, 351-355`). The implementer ran them in the first pass, and the rework changed only description strings.
16. Docs: **fail**, only on the sentences finding 1 makes untrue: the `docs/aoe4-build-order.md` starting-wins sentence and the OpenAPI `skipAfterSeconds` description. The README bullet states the current mechanism correctly. Every other doc site was checked in review 4 and is unchanged.
17. Existing tests keep their assertions apart from Scope 10: **pass**. The rework edits no pre-existing test. The first pass's edits fall under Scope 10, as review 4 found. Full unit suite: 3681 passed, 2 skipped (the accepted blob-live skips).
18. (Rework 1) A step whose skip falls in an instant that runs again for a walk-0s arrival started in that instant is skipped only after the instant's last run: **fail**. The reviewed case passes (`simulate-skip.test.ts:28`). In finding 1's case, the instant runs again for C's walk-0s arrival after the reaction was already skipped.
19. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1: holds. `skipAfterSeconds` is a bounded request field, and the engine adds no game literal.
- A2: holds.
  - A skip sets no reserve or hold and spends nothing.
  - The extra skip run pays only through the existing `canAfford` checks.
  - `noneNegative` passes in the reserve test.
- A3: holds. `eventDueNow` and `skipDueNow` read only simulated time and the event queue.
- S3: holds.
  - The skip run happens at most once per loop iteration, and only when a waiting step's skip is due.
  - After it, every due step has been offered with skips on, so it is started or skipped.
  - `nextWake` takes only times later than now, so the loop always advances.
  - `textChars` 120,000 fits the worst case.

## Spec checklist

- Contracts: `skipAfterSeconds`, `skip after Ns`, `skipped`, `skippedAt` and `step-skipped` match design/M16.md and CONTEXT.md.
- Scope: nothing out of scope; no `golang/` change.
- Open questions: none. No invented constant: `textChars` was delegated by Scope 8.
- Naming: `decideSkips` states what the flag does. It replaces `lastPass`, which no longer described the caller's rule.
- A1-A3 and S3: as above.

## Mutation record

- I ran `mutation-items.sh` over `origin/main..HEAD`: `at 848aa9fdf44b0fe0e0e071c79f3d640dc553674b 3545a8d233fbc41b`. That equals the hash in `SGS-246-implementer-5.md`, the newest implementer report. No acceptance-test report of the ticket exists, so I compared the hashes. Not stale.
- Every printed item has a row in implementer-5's table, and each failing `file:line` is the item's own assertion.
- The new test `simulate-skip.test.ts:28` has claim rows for "lets a reaction start" (B5), "through a zero-second walk" (B42, line 35) and "that arrives within the skip instant" (N1, line 36). N1 reproduces the bounced tip's behavior and fails line 36.
- The rows carried from implementer-3 cover items whose test and code are unchanged since 0dd08e2. The `simulate-skip.test.ts` items after line 28 moved, and they were re-run.

## UI inspection

- I served the task checkout with `next dev` on port 3893 and loaded `/apps/aoe4-build-order` at 1200, 1280 and 1800 px. The port was stopped and is free.
- The text view build was: `start 6 sheep -> sheep` / `produce villager from capital-town-center` / `move 1 gold to wood skip after 30s` / `move 1 gold to wood x3 skip after 70s` / `move 1 stone to wood`. I then switched to the table view.
- Run cells, the same at every width:
  - The skipped step reads `Finished –`, `Waited 0:30` and `1 more villager at gold 0:30, skipped at 0:30 (villagers)`, with a white background.
  - The all-skipped copies row reads `Waited 3:30`, `... skipped at 1:40 (villagers)` and `3 of 3 done`, with a white background.
  - The waiting step has the warning background `rgb(255, 243, 205)`, so the skipped and waiting states render differently.
- Checks: no clipped overflow, no overlapping run-cell children, no mid-word wraps, and no horizontal page overflow at any width.
- I read `table-1200.png` and `text-1200.png`, and they look right. The text gutter shows dashes for the skipped lines and a warning tint for the waiting line. The `step-skipped` messages sit under "Show 4 info messages".

## Bot reconciliation

There is no `reviewBot.cli` and no `rulesFile`, so there is nothing to reconcile.

## Non-blocking notes

- Carried from review 4, and still open as possible spec decisions:
  - A combined `completed` row still gets the warning tone when a later skipped copy's wait pushes the summed wait to 60 s or more (`step-annotations.ts`).
  - `start skip after 30s` with no parts reports the generic start-line message (`parse-text.ts:300`).
- `runInstant(engine, true)` re-runs `runHousePass`, `offerSteps` and `startProduction` with no event in between. I traced each one for a double effect:
  - `collectRunOuts` dedupes.
  - Busy instances are skipped.
  - `payOrder` checks affordability again.
  - I found none, and the preset deep-equal test covers builds without the field.

## Coverage

- Files reviewed:
  - The rework commit in full (`simulate.ts`, `simulate-skip.test.ts`, `docs/aoe4-build-order.md`, `lib/aoe4-build-order/README.md`, `docs/api/openapi.json`).
  - The whole branch diff of the production files again: `simulate.ts`, `schema.ts`, `parse-text.ts`, `model.ts`, `depletion.ts`, `cap-test-helpers.ts`, `step-annotations.ts`, `step-annotation.tsx`, `step-table-model.ts`, `page-help.tsx` and `docs/aoe4-build-order-ui.md`.
  - The remaining test, acceptance and doc hunks are unchanged since review 4, which read them in full.
- Ran in the scratch:
  - `commands.lint`: `tsc` clean, jscpd 0 clones.
  - `commands.unit`: 115 files passed, 1 skipped; 3681 tests passed, 2 skipped.
  - `npx next build`: succeeded.
  - One probe test, deleted afterwards.
- I ran no acceptance specs.
- Review checklist sections applied:
  - Every diff: the build, and the page loaded in a browser.
  - AoE4 build order: no copied helper; the engine rule checked against `docs/aoe4-build-order.md`; the UI checked at 1200, 1280 and 1800 px.
- LESSONS.md: its one entry (`acceptance/**` layout reads) does not apply.
- Exemplars: none of the listed kinds is written in this diff.
- No LSP tool was available, so I found callers with grep.

## Required fixes

- [ ] lib/aoe4-build-order/simulate.ts:1122 - Decide a reaction's skip only after the cursor step's skip in the same instant, and every event that skip leads to (a zero-second walk the next step starts), has run. A reaction that such an arrival makes startable at exactly `armedAt + N` must start. Add the unit test in `simulate-skip.test.ts`:
  - Steps: `[{ action: 'move', count: 1, from: 'gold', to: 'wood', trigger: { kind: 'depleted', node: 'sheep' }, reaction: true, skipAfterSeconds: n }, { action: 'move', count: 1, from: 'stone', to: 'wood', skipAfterSeconds: 10 }, { action: 'move', count: 1, from: 'sheep', to: 'gold', walkSeconds: 0 }]`, with `durationSeconds: 120` and `nodeAmounts: { sheep: 0 }`.
  - Precondition first: with n = 11, `steps[0].startedAt` is 10 and `steps[1]` is `{ status: 'skipped', skippedAt: 10 }`.
  - Then, with n = 10, assert that `steps[0]` is `{ status: 'completed', startedAt: 10, skippedAt: null }`. At 848aa9f it is `{ status: 'skipped', startedAt: null, skippedAt: 10 }`.
  - Re-check the `docs/aoe4-build-order.md` starting-wins sentence, the OpenAPI `skipAfterSeconds` description, the `offerStep` comment and the README `offerSteps` bullet against the new mechanism.
  criterion: new: A reaction whose skip falls in the same instant as a cursor step's skip, and that a zero-second walk started after that cursor skip makes startable at exactly armedAt + N, starts and is not skipped (rework 2) (unit, `simulate-skip.test.ts`).

## Verdict

verdict: REQUEST_CHANGES
tip: 848aa9fdf44b0fe0e0e071c79f3d640dc553674b
text-only: no
