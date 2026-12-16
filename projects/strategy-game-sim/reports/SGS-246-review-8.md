# SGS-246 review 8

- Branch `sgs-246-skip-after-step-marker`, tip 54deb7e1e20533171941ebfa32f8e7b0bd1aa961, base `origin/main` (merge-base 27aa0bb).
- This is a full review after Rework 2. No earlier gate passed a tip.
- Rework 2 added three commits on top of the bounced tip 848aa9f: 4bd0d22, c3e662a and 54deb7e.
- Scratch: `worktrees/review-sgs-246-skip-after-step-marker`. It was removed after this report.

## Blocking findings

None.

## Rework 2 fix

The required fix landed at `simulate.ts:1128-1137` (the main loop), `:1030-1039` (`skipPassDue`) and `:614-631` (`offerSteps`).
- A skip pass is now `'cursor'` or `'reactions'`. The loop runs the `'cursor'` pass first.
- The loop runs the instant again when either of these holds:
  - an event is due now;
  - a `'cursor'` pass leaves a reaction skip due.
- So a zero-second walk that the step after a cursor skip starts arrives before any reaction skip is decided.

Why the loop stays bounded at one instant:
- The only armed, unstarted non-reaction step is the cursor step.
- After a cursor skip, the new cursor is armed at T with N >= 1, so no second `'cursor'` pass can be due at T.
- A `'reactions'` pass forces a re-run only through a due event, as before.
- In each skip pass, every due step is offered with skips on, so it either starts or is skipped. None stays due.

Probe (a temporary vitest file in the scratch, deleted afterwards):
- I generated 15,000 random builds of 2 to 5 `move` steps (deterministic seed). The pool covered reactions, time triggers, `walk 0s`, `skipAfterSeconds` of 5 or 10, and `nodeAmounts.sheep` of 0 or 50.
- Review 6's R/A/C build was added as case 0.
- For every skipped step I checked three things:
  - status `skipped` matches a non-null `skippedAt`;
  - no step is both started and skipped;
  - `waitSeconds = skippedAt - armedAt`.
- Starting wins: I re-ran the same build with only that step's `skipAfterSeconds` removed. If the step then started at exactly `skippedAt`, I counted a violation.
- At 54deb7e: 22,354 skipped steps checked, 0 violations, and no run hung.
- With 848aa9f's `simulate.ts` swapped in, the probe flags review 6's case. So the oracle catches the bounced behavior.

## Acceptance criteria

1. `skipAfterSeconds` validates on all six actions and on a reaction, and the bound table is pinned: **pass** (`schema.test.ts:632, 635, 644`; the bound row in "keeps the request bounds").
2. The paste suffix:
   - round-trip, placement and malformed suffixes as `syntax` issues on the right line: **pass**;
   - out-of-range values and the `start`-line message: **pass**.
   - Tests: `parse-text.test.ts:570-594`.
3. A step is skipped at exactly armedAt + N and the next step starts in that instant: **pass** (`simulate-skip.test.ts:16-19`).
4. Starting wins through an event due at armedAt + N, not decided in the first pass: **pass** (`simulate-skip.test.ts:22-25`, `:28-36`, `:39-49`; break B5 fails `:25`). The probe above found no counterexample.
5. A larger N or no N keeps waiting. A run that ends first gives `waiting` with `step-stuck` and no `step-skipped`: **pass** (`simulate-skip.test.ts:62-80`).
6. Copies run on their own timers, a never-armed step is `not-reached`, and a started step or continuous production never skips: **pass** (`simulate-skip.test.ts:84-106`).
7. A reaction is skipped N s after arming and delays no later step: **pass** (`simulate-skip.test.ts:115-122`). A reaction due in the same instant as a cursor skip is skipped in that instant: **pass** (`:52-60`).
8. The reserve is released at the skip instant, the held producer order pays then, and nothing goes negative: **pass** (`simulate-skip.test.ts:126-150`).
9. Wait accounting, one `info` `step-skipped` warning per skip with its fields and message, and the sort order: **pass** (`simulate-skip.test.ts:157-180`, `depletion.test.ts:223-226`).
10. `skippedAt` is on every timing. Presets are unchanged and deep-equal with a timer past the run end: **pass** (`simulate-skip.test.ts:186-194`). A build without the field never reaches a skip pass, because `skipPassDue` returns `'none'`.
11. Annotations and combined copies: **pass** (`step-annotations.test.ts:576-602`, `step-annotation.test.ts:135-140`). The UI inspection agrees.
12. `changeAction` keeps the field and still drops fields the new action does not take: **pass** (`step-table-model.test.ts:113-115`).
13. Worst-case step and caps: **pass** (`cap-test-helpers.test.ts:99-102`, `saved-builds.test.ts`).
    - `textChars` is 120,000. The measured lengths are recorded in `SGS-246-implementer-3.md`.
    - I did not run the acceptance spec `aoe4-step-cap-saves.spec.ts`. Its run is in implementer-3's record.
14. `tsc --noEmit` is clean: **pass** (run here).
15. OpenAPI 2.11.0 has the field, `skipped`, a required nullable `skippedAt` and a closed `step-skipped` variant: **pass**. I judged this by reading the diff and the contract specs (`aoe4-simulate-api-contract.spec.ts:112, 351-359`). Rework 2 changed only description strings.
16. Docs: **pass**.
    - Each Rework 2 doc claim matches the code: the `docs/aoe4-build-order.md` starting-wins passage, the OpenAPI `skipAfterSeconds` description on all six variants, the README `offerSteps` bullet, and the `SkipPass`, `offerStep` and main-loop comments.
    - "a reaction's skip lets no other step start" holds for three reasons:
      - `offerReactions` ignores a reaction's `hold`;
      - `engine.reserve` and `engine.held` are set only by the cursor;
      - `reactionNeeds` is read only by `nextWake`.
    - Every other doc site is unchanged since reviews 4 and 6, which checked it.
17. Existing tests keep their assertions except the edits Scope 10 names: **pass**.
    - I diffed the test files across the whole branch. The only edits to pre-existing tests are Scope 10's: version 2.11.0, the warning variant list, the key tuples, `Timing`, `skippedAt: null` fixtures, the `simulate-house-gate` digest dropping `skippedAt`, and the bound rows.
    - Full unit suite: 3683 passed, 2 skipped (the accepted blob-live skips).
18. (Rework 1) A skip waits for the instant's last run after a `walk 0s` arrival: **pass** (`simulate-skip.test.ts:28-36`).
19. (Rework 2) A reaction whose skip falls in the same instant as a cursor skip, and which a zero-second walk started after that skip makes startable, starts: **pass** (`simulate-skip.test.ts:39-49`). Break N2 (the 848aa9f behavior) fails `:49`.
20. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1: holds. `skipAfterSeconds` is a bounded request field, and no game literal was added.
- A2: holds.
  - A skip spends nothing and sets no reserve or hold.
  - The extra `runInstant` runs pay only through the existing `canAfford` checks.
  - `noneNegative` passes in the reserve test.
- A3: holds. `skipPassDue` and `eventDueNow` read only simulated time, the step timings and the event queue. There is no clock and no randomness.
- S3: holds.
  - With no event due, an instant runs at most four times: `'none'`, `'cursor'`, `'none'`, `'reactions'`.
  - `nextWake` keeps only times later than now.
  - `skipAfterSeconds` is capped at 1..3600, and `textChars` (120,000) fits the worst case.

## Spec checklist

- Contracts: `skipAfterSeconds`, `skip after Ns`, `skipped`, `skippedAt` and `step-skipped` match design/M16.md and CONTEXT.md Key surfaces.
- Scope: nothing out of scope. There is no `golang/` change, no step-table field, and no `compare.ts` change.
- Open questions: none were answered with a constant. Scope 8 delegated `textChars`.
- Naming:
  - `SkipPass` values name the kind of step a pass may skip.
  - `skipPassDue` replaces `skipDueNow` and says what it returns.
  - There are no dead enum values: `'none'`, `'cursor'` and `'reactions'` are all used.
- A1-A3 and S3: as above. S1 and S2 do not apply (no new page, no cross-app import).

## Mutation record

- I ran `mutation-items.sh` over `origin/main..HEAD`: `at 54deb7e1e20533171941ebfa32f8e7b0bd1aa961 413aea31459317f0`.
  - That equals the hash in `SGS-246-implementer-7.md`, the newest implementer report. No acceptance-test report of the ticket exists, so I compared the hashes. The record is not stale.
- Every printed item has a row in implementer-7's table. Each failing `file:line` is an assertion of the item's own test.
- The new tests `simulate-skip.test.ts:39` and `:52` have one claim row per name claim:
  - `:39`: "after a cursor skip" (N4), "in the same instant" (B1), "next step walks zero seconds" (B42), "to free the reaction" (N5).
  - `:52`: "skips a reaction" (B18), "due in the same instant as a cursor skip" (N4), "at that instant" (N3).
  - Each claim's failing assertion checks that claim.
- Rows marked carried cover items whose test and code are unchanged since they were recorded. Every `simulate-skip.test.ts` item was re-run at 54deb7e.
- I ran no mutation.

## UI inspection

- I served the task checkout (at 54deb7e) with `next dev` on port 3874. I loaded `/apps/aoe4-build-order` at 1200, 1280 and 1800 px, then stopped the server; the port is free.
- In the text view I entered: `start 6 sheep -> sheep` / `produce villager from capital-town-center` / `move 1 gold to wood skip after 30s` / `move 1 gold to wood x3 skip after 70s` / `move 1 stone to wood`. Then I switched to the table view.
- Run cells, the same at every width:
  - The skipped step reads `Finished –`, `Waited 0:30` and `1 more villager at gold 0:30, skipped at 0:30 (villagers)`, with a white background (`rgb(255, 255, 255)`).
  - The all-skipped copies row reads `Waited 3:30`, `... skipped at 1:40 (villagers)` and `3 of 3 done`, with a white background. Each copy line shows that copy's own skip time (1:40, 2:50, 4:00).
  - The waiting step has the warning background `rgb(255, 243, 205)`, so the two states the ticket distinguishes render differently.
- Checks at each width:
  - no clipped overflow in a run cell;
  - no overlapping run-cell children;
  - no mid-word wraps in `step-blocked-by` or `step-copies`;
  - no horizontal page overflow.
- I read `table-1200.png`; it looks right. The `step-stuck` warning and "Show 4 info messages" (the `step-skipped` messages) appear in the results.

## Bot reconciliation

There is no `reviewBot.cli` and no `rulesFile`, so there is nothing to reconcile.

## Non-blocking notes

- Carried from reviews 4 and 6, and still possible spec decisions:
  - A combined `completed` row still gets the warning tone when a skipped copy's wait pushes the summed wait to 60 s or more (`step-annotations.ts`, `longWait` over the merged wait).
  - `start skip after 30s` with no parts reports the generic start-line message, not `'start' takes no 'skip after'` (`parse-text.ts:300`).
- A cursor skip that frees a hold, with no reaction skip due at that instant, lets a waiting reaction start only at the next wake. This matches how a cursor start that releases a hold behaves at the base, so it is not a regression.

## Coverage

- Files reviewed:
  - the three Rework 2 commits in full;
  - the whole branch diff of every production file: `simulate.ts`, `schema.ts`, `parse-text.ts`, `model.ts`, `depletion.ts`, `cap-test-helpers.ts`, `step-annotations.ts`, `step-annotation.tsx`, `step-table-model.ts`, `page-help.tsx`;
  - every test file's diff across the branch;
  - the Rework 2 doc hunks (`docs/aoe4-build-order.md`, `lib/aoe4-build-order/README.md`, `docs/api/openapi.json`).
  - The other doc hunks are unchanged since review 6, which read them against the code.
- Ran in the scratch:
  - `commands.lint`: `tsc` clean, jscpd 0 clones.
  - `commands.unit`: 115 files passed and 1 skipped; 3683 tests passed and 2 skipped.
  - `npx next build`: succeeded.
  - The fuzz probe above, deleted afterwards. The scratch was clean before removal.
- I ran no acceptance specs.
- Review checklist sections applied:
  - Every diff: the build ran, and the page loaded in a browser.
  - AoE4 build order: no copied helper (`skipDueAt` is shared by the skip test and `nextWake`); the engine rule was checked against `docs/aoe4-build-order.md`; the UI was checked at 1200, 1280 and 1800 px.
- LESSONS.md: its one entry (`acceptance/**` layout reads) does not apply to this diff.
- Exemplars: none of the listed kinds is written in this diff.
- No LSP tool was available. I found callers of `offerSteps`, `runInstant`, `offerStep` and `nextWake` with grep; all are in `simulate.ts` and all were updated.

## Verdict

verdict: APPROVE
tip: 54deb7e1e20533171941ebfa32f8e7b0bd1aa961
