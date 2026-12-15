# SGS-245 review 6

- Ticket: SGS-245, charge units produced at the Council Hall their discounted cost (Bug, risk high)
- Branch: `sgs-245-council-hall-unit-discount`, tip `4786608b98670ea4e2b1b62a7eb8bbb289e0b6cf`
- Base: `origin/main` 6431b06. Full review (first review of this ticket, not delta mode).
- Scratch: `worktrees/review-sgs-245-council-hall-unit-discount`

## Blocking findings

None.

## Acceptance criteria

1. pass. The test `simulate-venue-cost.test.ts:43` produces the same longbowman at `council-hall` and at `archery-range`. It asserts spent 81 against 90 (`:50`, `:51`) and that the banks differ by the row's amount (`:52`, `:53`). The implementer's base run at 6431b06 failed on `:50` (`expected 90 to be 81`), which is the assertion that names the bug. Villagers, buildings, techs and houses: `costOf` gets no producer at `simulate.ts:473`, `:526`, `:714`, `research.ts:57` and `houses.ts:44`, so the entry cost applies there. `engine-common.test.ts:51` covers both "no row for this producer" and "no producer".
2. pass. `simulate-venue-cost.test.ts:56` edits the row to 7 food and 11 wood, which is not 90% of the entry cost, and asserts that 18 is spent and the bank matches. The implementer's 0.9-multiplier break failed `:63`.
3. pass. `simulate-venue-cost.test.ts:67` covers the check. The bank is exactly 36/45, the step starts at 0 with no wait and no `step-stuck`, `noneNegative` holds, and the bank ends at 0. Each payment path has its own failing break:
   - check: `simulate.ts:423` at the entry cost
   - reserve: `:425`, caught by test `:79`; I traced it by hand, and 116 food covers 80 + 36 but not 80 + 40
   - `payUnit`: `:392`
   - `payOrder`: `:629`, caught by test `:89`

   The house hold uses the same `total` through `heldNeed(total, [state.houseHold])`.
4. pass. `simulate-venue-cost.test.ts:89` runs count 3 on an exact 3 x (36/45) bank. It ends with 3 units, 243 spent and a bank of 0. The break of `payOrder` at the entry cost leaves 2 units.
5. pass. `simulate-venue-cost.test.ts:97` sets the row's time to 99 and popcap to 5, and asserts the entry's time and popcap. The row-time break (`simulate.ts:641`) and row-popcap break (`:374`) each failed it. In code, popcap is read only from `entry.costs.popcap` (`simulate.ts:374, 393, 419, 624, 688, 886`) and time only from `entry.costs.time` (`:641`).
6. pass. `data.test.ts` adds three defect rows: an extra cost key, a string cost, and a missing venue. The row's `costs` uses the same `costsSchema` (a `z.strictObject`), and the committed `english.json` passes in the full suite.
7. pass.
   - Pin: `simulate-house-gate.test.ts:139` was 1158.2043721756909 / `8a940a7a15538c4f` and is now 1152.4554673084108 / `e72209fa557b350b`. These are the values the engine returns, recorded in the implementer report.
   - Other builds: their pins are unchanged. `english-spear-longbow-maa-crossbow.json` builds a Council Hall (line 128) but never produces there. My probe shows its age-ups (379, 680.31) and Knight/Longbow's (262.57, 776.54) are unchanged.
   - Production floors: `production-floors.test.ts` passes in my full-suite run.
8. pass.
   - Edited pre-existing tests: only the house-gate Council Hall row with its title reworded (allowed by Scope), and `snapshot-change.test.ts` (allowed by Scope). The implementer's report lists both.
   - `UNREAD_FIELDS` no longer contains `productionVariations`. The new precondition at `:73` asserts that the remaining stripped fields exist on `longbowman-2`.
   - The deleted `not.toContain('productionVariations')` was decided only by the test's own strip, so no production break could fail it.
   - `simulate-busy-buildings.test.ts` and `simulate-house-hold.test.ts` pass unedited.
9. pass. I read each Doc claim against the code:
   - `docs/aoe4-build-order.md` Game data snapshot paragraph. The claim that the rows are a 10% discount holds: I checked all six `english.json` rows (`longbowman-2/3/4`, `crossbowman-3/4`, `handcannoneer-4`). Every one is at 90% food, wood and gold, with time and popcap equal to the entry's. The data-test claim matches `costsSchema`.
   - The Coverage bullet and the Extension points row. The Later list is unchanged.
   - `lib/aoe4-build-order/README.md`
   - Doc comments in `data.ts`: `SnapshotCosts`, `ProductionVariation`, and `SnapshotEntry`. Every typed field is a key of `entrySchema`.
   - The `costOf` doc comment.
   - `acceptance/aoe4-chart-zoom.spec.ts:733`: my probe of the shipped build at 1200 s returns age-ups `[269, 920.13]`, so "269 and 920 s" is true.
   - No remaining sentence says the variations are unread.
10. pass. No INVARIANTS.md regressions (below).

## Invariants touched

- A1 holds. The discounted cost comes from the snapshot's `productionVariations` (`engine-common.ts:27`), and no multiplier or cost literal was added to engine code.
- A2 holds. Every unit payment checks first, using one amount from `costOf(entry, n, producer)`:
  - `produce`: the check at `:424`, then `payUnit`
  - `payOrder`: `canAfford` at `:631`, then `payUnit`
  - The produce-side reserve and the house hold use the same `total`.
  - `payCost` still floors at 0.
  - `targetInstances` looks instances up by the `step.producer` baseId (`simulate.ts:322`), so `step.producer` and `instance.baseId` always name the same venue.
- A3 holds. The lookup is a pure `find` over loaded data, with no clock or randomness.

## Spec checklist

- Contracts: CONTEXT.md Key surfaces names no changed symbol. The new names (`productionVariations`, `venue`) match the upstream data's field names.
- Scope: nothing out of scope is touched. There is no production-speed change, no `english.json`, build JSON or OpenAPI edit, and nothing under `golang/`. No open question is answered with a constant.
- Naming: fine.
- A1 to A3: as above.

## Test record check

- `mutation-items.sh` over `origin/main..HEAD` prints `at 4786608b98670ea4e2b1b62a7eb8bbb289e0b6cf 4226ae6186ba41ac`. That equals the hash in `SGS-245-implementer-5.md`, and no acceptance-test report of SGS-245 exists.
- Every item the script prints has a row:
  - All 31 items have one, and each row's failing `file:line` is the item's own assertion or the test's own assertion.
  - Each test's name claims have claim rows, and each claim's failing assertion checks that claim. Examples: "starts at once" fails at `:73`; "nothing negative" fails at `noneNegative` (`:74`); "the last on an exact bank" fails at `:94`.
  - The data.test.ts defect rows, which the script does not list, also have rows.
- The Bug regression is recorded at base 6431b06, failing on the assertion that names the bug (`:50`).
- No added test is a copy-paste block that should be a table. The six engine tests share setup through `noIncome`/`simulate` helpers, and the `costOf` cases form one `it.each`.

## Lint, tests, build

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npm test` in my scratch: 114 files passed and 1 skipped; 3613 tests passed and 2 skipped. The skips are the accepted `blob-build-store.live` Tooling gap.
- `npx next build`: not rerun. The implementer's build succeeded, and the diff touches no page, component or route.
- No acceptance or browser tests run (by rule).

## UI inspection

Not run. The diff changes no UI that renders in a browser: no component, style, markup or page. The only acceptance-file change is a comment.

## Bot reconciliation

No review bot: `reviewBot.cli` and `rulesFile` are empty.

## Non-blocking notes

- `lib/aoe4-build-order/simulate-house-gate.test.ts:141`: `'%s matches its pinned timeline up to its cap instant',(name, ...` is missing the space after the comma. Every sibling `it.each(...)` call in the file has the space. This is cosmetic; there is no formatter or lint rule for it.
- Implementer's out-of-scope finding, confirmed: `data/aoe4-build-order/snapshot-source.mjs:14` `unknownCostKeys` checks only `entry.costs`, not `productionVariations[].costs`. The refresh script would not catch a new cost key in a row, but the zod schema now does in `data.test.ts`. This is a BACKLOG candidate, low severity, and outside the diff.

## Coverage

- Files reviewed: all 12 changed files.
  - `acceptance/aoe4-chart-zoom.spec.ts`
  - `docs/aoe4-build-order.md`
  - `lib/aoe4-build-order/README.md`
  - `data-schema.ts`, `data.test.ts`, `data.ts`
  - `engine-common.test.ts`, `engine-common.ts`
  - `simulate-house-gate.test.ts`, `simulate-venue-cost.test.ts`, `simulate.ts`
  - `snapshot-change.test.ts`
- Every `costOf` and `.costs` reader in `lib/`, `components/`, `pages/` and `data/` was checked for a missed unit-payment site; none was found.
- Sibling conventions compared:
  - `simulate-busy-buildings.test.ts`, `simulate-house-gate.test.ts:13`: local step builders and `last`-style helpers are common in sibling engine tests.
  - The shared helpers come from `test-helpers.ts` (`startingWith`, `noAutoVillagers`, `run`, `countAt`, `noneNegative`).
- LESSONS.md: its one entry (`acceptance/**`) does not apply, since the spec change is a comment.
- REVIEW.md: not present.
- REPO.md Review checklist: "Every diff" and "AoE4 build order" were applied. The page-load and screenshot steps do not apply, because no page or UI changed.
- The LSP tool was not available; callers were found by grep.

## Verdict
verdict: APPROVE
tip: 4786608b98670ea4e2b1b62a7eb8bbb289e0b6cf
