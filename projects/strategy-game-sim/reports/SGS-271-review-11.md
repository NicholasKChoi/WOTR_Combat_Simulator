# SGS-271 review 11

- Ticket: SGS-271 (Abbasid Eco Wing 2TC reference build), risk standard, Type Feature, Re-spec 2 applied
- Branch `sgs-271-eco-wing-2tc`, tip `2a2934de7b958fceace7d08966c457b3c9c42d02`, base `origin/main` (`e4bb0a3`, unchanged since review 6), not stacked
- Mode: full review of `git diff origin/main...HEAD` (7 files). I also read the delta since review 6 (`0698ca5..2a2934d`: one README sentence, one new unit test, two spec assertions) line by line.

## Blocking findings

1. `lib/aoe4-build-order/builds.test.ts:348` - test - The mutation record does not hold a real failing break for this item.
   - The item is `expect(house).toBeGreaterThanOrEqual(0)`. Implementer report 10 records the break "the berry house step's building changed to `barracks` (no house step)", failing at `builds.test.ts:348`.
   - That break cannot fail line 348. The build has a second house step, `build house from stone` at JSON index 11 (`abbasid-eco-wing-2tc.json:94-99`). With the berry house changed to barracks, `findIndex` returns 11, so line 348 passes. Line 349 then fails, because `steps[12]` is the `fertile-crescent` research. The failing line cited is another assertion's, not the item's own.
   - I found this by reading the code. Per the instructions, review runs no mutation for this check.
   - Why it matters: the record claims a break that fails this item, and none does.
   - Direction: re-run the break for this item with both house steps (JSON index 2 and 11) changed to `barracks`. Then `findIndex` returns -1 instead of 2, and line 348 fails on its own. Record that row in place of the current one. Alternatively, delete the assertion, since line 349 already fails when no house step exists (`steps[0]` is the produce step). Either way, update the item row.

## Acceptance criteria

1. List order: the four English builds, then the Dark Age opening, then the Eco Wing 2TC. Pass.
   - `builds.test.ts:205` asserts the exact list, and the "last" assertion is gone. The swap, move and drop breaks are recorded against `:205`.
2. Civ, source URL, start rally, integers, paste round trip, Abbasid valid, English `unknown-id`: pass.
   - Checked at `builds.test.ts:302-316`, plus the per-build `describe.each`, which picks up the new file. My run: 78 passed.
3. Feudal within 15 s of 236 s, villagers within 1 of 17: pass.
   - Checked at `builds.test.ts:318-325`.
   - My probe at the tip measured Feudal `reachedAt` at 241.07 s. The 18-villager count is review 6's measurement on the same data and engine (the base has not moved).
   - The delay break and the count break are recorded.
4. The wing step's `completedAt` equals the age-2 `reachedAt`, and an `age-up` marker sits at that time: pass. Checked at `builds.test.ts:335-343`.
5. Past the second Town Center, every non-reaction step has started, no step is `waiting`, and there is no `step-stuck` warning: pass.
   - Checked at `builds.test.ts:327-333`.
   - My probe of the shipped build at 420 s: nothing waiting, 0 stuck warnings, and the second Town Center completed at 372.1 s.
6. No `PRODUCTION_FLOORS` row, and the table is still the four English builds: pass. Checked at `builds.test.ts:352-355`.
7. Simulate API: pass, judged by reading and by the implementer's single-file run (report 5: 5 passed). I did not run it.
   - The Eco Wing returns 200, validates against `SimulationResult`, and `ages` is `[1, 2]` (`aoe4-abbasid-shipped-build.spec.ts:21-28`).
   - The Dark Age cases keep their assertions and now select the build by name.
8. (respec 2) Real page: pass, judged by reading plus the implementer's run (report 10: 2 passed) and its mutation rows.
   - The Eco Wing row's rendered `step-kind-badge` is asserted to read `Age up` (`aoe4-abbasid-wing.spec.ts:41`). The `data-kind` check stays beside it at `:40`.
   - The Dark Age control asserts zero `step-kind-badge` elements with text `Age up` (`:54`).
   - Both rows carry the breaks the ticket names. `StepKindBadge` is at `step-annotation.tsx:19-25`, and the classification it reads is `step-annotations.ts:140`.
9. (respec 2) The mill is the step right after the house, built from berry and returning to berry: pass.
   - Checked at `builds.test.ts:345-350`.
   - The claim rows cover the building, `from`, `then`, and the position (mill moved after the gold rally).
   - My probe without the mill: step 12 (`fresh-foodstuffs`) is `waiting`, there is 1 `step-stuck` warning, and the last step (the second Town Center) is `not-reached`. So criterion 5's test fails without the mill. Feudal stays 241.07 s either way.
10. Page specs that loop over shipped builds, each run alone: pass, by implementer report 5 (nine files with counts, none edited). Nothing they read changed in report 10's commit.
11. (respec 1) Looping unit files, each run alone, none edited: pass, by implementer report 5 (eight files with results).
12. (respec 2) Docs: pass.
   - The README entry calls the mill "an approved addition that is not in the guide's step list". It says why the mill is there (Fresh Foodstuffs is researched at a mill: `abbasid.json` `producedBy: ["mill"]`, confirmed by the probe) and that its position is chosen, not the guide's.
   - Neither doc states a measured Feudal time or villager count.
   - No sentence says there is one Abbasid build, that the Abbasid build is a Dark Age opening only, or that there are five prebuilt builds.
13. English and Dark Age results unchanged: pass.
   - No rule or data file changes apart from the new build.
   - The Dark Age waiting/stuck assertions moved verbatim into `expectAllStartedNoneStuck`. That is structural; no assertion changed.
14. No INVARIANTS regressions: pass (see below).

## Invariants touched

- A1 (game numbers only from versioned data): holds. The build holds only guide times, counts and builder counts, and no simulation code changed.
- A2 (resources never go negative): holds. No engine change. The resource waits show in the timings: the second Town Center waits 30.2 s on wood and stone.
- A3 (deterministic): holds. No randomness or clock.

## spec-checklist

- Contracts (`lib/**`): the new build's name and file match the M19 design Layouts and the ticket. No Key-surface name changed. Holds.
- Scope: nothing out of scope, and no `golang/` change. The mill (the open point in review 6) is now owner-decided in the ticket Scope. No open question is answered with an invented constant. Holds.
- Naming: `ECO_WING_NAME`, `expectAllStartedNoneStuck` and `villagersAt` state their intent. Holds.
- A1-A3: as above.

## Mutation record

- I ran `mutation-items.sh check` over `origin/main` with `SGS-271-implementer-5.md` and `SGS-271-implementer-10.md` (no acceptance-test report exists, so no `--skip-hash`). It printed nothing and exited 0: every item has a row, and the newest hash is current.
- Reading the rows: each failing line belongs to its item, except `builds.test.ts:348` (finding 1).
- The claim rows of the new mill test and the two re-run spec rows check their claims.

## Lint

`npx tsc --noEmit && npm run lint:dup` in the review scratch: zero type errors, and 0 clones in both jscpd configs.

## Bot reconciliation

No `reviewBot.cli` or `rulesFile` is configured, so this section does not apply.

## Non-blocking notes

- `acceptance/aoe4-abbasid-wing.spec.ts:53-54`: `showView` only clicks (`acceptance/helpers.ts:224-226`). The zero-count assertion then runs with no check that the table has rendered its rows.
  - The sibling `acceptance/aoe4-step-annotations.spec.ts:30-31` waits for `step-run` to be visible first.
  - If the table ever rendered without annotations at that instant, `toHaveCount(0)` would pass at once. The recorded break failed it (4 badges), so I could not reproduce a vacuous pass.
  - Fix: add `await expect(page.getByTestId('step-kind-badge').first()).toBeVisible()` before line 54. This assumes the Dark Age opening's House of Wisdom row renders a `Building` badge; I did not verify that.
- `data/aoe4-build-order/README.md:247`: "the owner's choice" carries a little process history. The repo already uses "owner-supplied" in docs (`docs/aoe4-build-order.md:37`), and the ticket asked for "approved addition", so I am not filing it.
- `data/aoe4-build-order/README.md:247`: the line runs to about 190 characters, while the surrounding entry wraps at about 115. Many README lines are long, so this is cosmetic.
- These carry over from review 6. The README step list gives trigger times (2:10, 2:12), not start times, which its next sentence explains. `villagersAt` reads the last sample at or before `reachedAt`, which is correct today.

## Coverage

- Reviewed all 7 changed files:
  - `builds.ts`
  - `builds.test.ts`
  - the build JSON
  - `aoe4-abbasid-shipped-build.spec.ts`
  - `aoe4-abbasid-wing.spec.ts`
  - `docs/aoe4-build-order-ui.md`
  - `data/aoe4-build-order/README.md`
- Also read: `step-annotation.tsx`, `step-table.tsx:331`, and `acceptance/helpers.ts` `showView`. Sibling compared: `aoe4-step-annotations.spec.ts:30`.
- Ran:
  - `builds.test.ts`: 78 passed.
  - lint.
  - `mutation-items.sh check`.
  - A throwaway probe in the review scratch, deleted afterwards: the shipped build, and the build without the mill, at 420 s.
- UI inspection not run: the diff changes no component, style or markup (data, tests and docs only).
- REPO checklist:
  - "Every diff": no page or component is touched. I did not re-run `next build`; implementer report 10 records a passing build at this tip.
  - "AoE4 build order": no copied helper or constant, the engine doc is unaffected, and the UI rules do not apply.
  - The "Combat simulator", "Starcraft helper", "Shared code" and `golang/` sections do not apply.
- Not reviewed: the guide page itself (no network tool here).

## Required fixes

- [ ] lib/aoe4-build-order/builds.test.ts:348 - Re-run this item's break with both house steps (JSON index 2 and 11) changed to `barracks`, so `findIndex` returns -1 instead of 2 and line 348 fails on its own check. Replace the item row in the Mutation checks with that break, failing at `builds.test.ts:348`. Or delete the assertion, since line 349 already fails when no house step exists, and drop its row.

## Verdict

verdict: REQUEST_CHANGES
tip: 2a2934de7b958fceace7d08966c457b3c9c42d02
text-only: no
