# SGS-268 review 6

- Ticket: SGS-268 (Gate Abbasid techs behind their House of Wisdom wing with a `research` wait, and grant the Military Wing's units), Feature, risk high
- Branch: `sgs-268-wing-gating-grants`, tip `5b63a20abfb751b542d5cfe838517490ced04cb7`, base `origin/main` (51814b3, has SGS-266)
- Mode: first review (full branch). Scratch: `worktrees/review-sgs-268-wing-gating-grants`.
- Implementer report read: `reports/SGS-268-implementer-5.md`. No acceptance-test report exists for this ticket, so every test in the diff is the implementer's.

## Blocking findings

1. `lib/aoe4-build-order/wait-detail.test.ts:44`, `:65`; `lib/aoe4-build-order/research-gate.test.ts:89`, `:90`, `:119`-`:122`; `lib/aoe4-build-order/abbasid-data.test.ts:198`-`:202` - test - the mutation record is missing item rows and claim rows for items the diff adds.
   - `wait-detail.test.ts:44` (the added `waitDetailText` row "a required tech, by its name alone") has no failing break anywhere in the record.
   - `wait-detail.test.ts:65` (the added `waitReasonOf and waitTargetKey` row) is covered only by a prose note under "Other results", not an item row.
   - The three `it.each<...>([` tables (research-gate `:88`, `:118`; abbasid-data `:197`) have no item row per table row and no claim rows for their names. That covers research-gate `:91` "runs %s as it runs with techRequires removed", `:122` "%s at the one entry of the unit for that age", and abbasid-data `:202` "throws on load for %s".
   - For research-gate `:122`, no recorded break covers the claim "at the one entry of the unit for that age". B26 covers which row applies, not which entry. B20 (highest-tier entry) would fail the age 2 row (`camel-rider-4` exists), but the record runs it only against `:103`.
   - Why it matters: the review rule needs a failing break per table row and one claim row per name claim. `mutation-items.sh` missed these because it lists neither a generic `it.each<...>(` table nor a row added to a pre-existing table, so the clean script output does not cover them.
   - Direction: add item rows for `wait-detail.test.ts:44` and `:65`, `research-gate.test.ts:89`, `:90`, `:119`, `:120`, `:121` and `abbasid-data.test.ts:198`-`:201`, each with its own failing break and failing `file:line`. For `:44` a working alternative is `waitDetailText` returning `` `the ${detail.tech.name}` ``. For `:89`/`:90` and `:198`-`:201` the existing per-row breaks (B14/B15/B16/B17, D9-D12) can be restated as rows. Add claim rows for research-gate `:91` and `:122` and abbasid-data `:202`, with B20 run against `research-gate.test.ts:125` for "at the one entry of the unit for that age". Refresh the `Built from:` line if any test text changes.
2. `lib/aoe4-build-order/research-gate.test.ts:134` - convention - `result.unitsProduced.find((s) => s.unitId === 'camel-rider-3')?.counts[sampleIndex(result, 100)]` writes out the body of `tierCountAt(result, unitId, t)`, which `lib/aoe4-build-order/test-helpers.ts:131` already exports.
   - Why it matters: the REPO.md AoE4 checklist treats a helper copied from another `lib/aoe4-build-order/` module as blocking.
   - Direction: `expect(tierCountAt(result, 'camel-rider-3', 100)).toBe(2)`, importing `tierCountAt` from `./test-helpers`. Precondition: camel riders are 0 before the completion at 100 (`countsAt(result, 95)` would be `{}`). Value before is 0, after is 2. It fails on `research.ts:42` with `grantUnits(...)` removed.

## Acceptance criteria

1. Loading - pass. `abbasid-data.test.ts:50` (schema), `:160` (12 `techRequires` rows pinned), `:177` (4 grant rows pinned, `unverified` per row with tier 4 `true`), `:55` (every hand value has a non-empty `source` and a boolean `unverified`, count 25), `:192` (English file and `GameData` lack both fields).
2. Load errors - pass. `abbasid-data.test.ts:197` covers both sides of `techRequires` separately (D9 and D10 each fail only their own row), the unknown entry, and a building used as a unit. `:208` covers a count of 0, a non-integer count, a missing `source` and a missing `unverified`. The messages match Scope.
3. `techWait` and the three `research` cases - pass in code (`wait-detail.ts:70`, `:102`, `:118`, `:158`). Tests: `wait-detail.test.ts:44`, `:65`, `:81`, `:100`. The record gap is finding 1.
4. Gate wait - pass. `research-gate.test.ts:46` checks `waitingOn`, `waitingFor`, `waitDetails` and `waitBreakdown.prerequisite: 600`, and B5 (check skipped) fails it.
5. Gate release - pass. `research-gate.test.ts:68` checks start at 102, and 102 is not a sample (`:71`). B11 (later release) fails it.
6. Gate order - pass. `:62` (age before the gate, B8 fails it) and `:57` (gate before the building, B7 fails it).
7. Reserves nothing - pass. `:76`, and B12 (a reserve on the gate) fails it. The bank precondition is asserted at `:83`.
8. Stuck to the horizon - pass. `:46` checks status `waiting`; `:52` checks that the only warning is `step-stuck` and nothing is spent.
9. Unchanged path - pass. `:88` deep-equals the whole result against a run with `techRequires` deleted, for a tech with no row and for a met row. English has no row (criterion 12).
10. Grants - pass. `:99` checks the instance, `spearman-1`/`archer-2`, and `unitsProduced` before and at the completion. `:108` starts at population = supply 10 and checks `used: 14` on the next population wait, with no wait for the grant.
11. Grants per entry - pass. `:118` (`camel-rider-3`, `handcannoneer-4` ×3 at ages 3 and 4), `:137` (other wings and `textiles` add nothing), `:128` (a Feudal `military-wing-2` reaches Castle at 100 and adds camel riders at 100).
12. Grant units follow spawned-unit rules - pass. `:143` checks `archer-2` → `archer-3` conversion with its own `upgradeTargets` row and repeat equality.
13. English unchanged - pass. The full `npm test` run gives 4492 passed, 2 skipped (the Tooling-gaps Blob tests), 0 failed. No English test assertion was edited, and `abbasid-data.test.ts:192` covers the loading part.
14. Over the real route - unverified for the route body (200 with a `research` entry in `waitDetails`). No spec in the diff covers it: no criterion names an implementer-run spec, so it belongs to acceptance-test. The OpenAPI part passes: `docs/api/openapi.json` has a closed `research` variant that requires `kind` and `tech`, with every property described. `acceptance/aoe4-simulate-api-contract.spec.ts:121` and `:552` pin it, and the implementer ran that spec alone (80 passed). `info.version` is still 2.13.0.
15. No doc names the old behavior - pass. Every site in the ticket's Docs list is updated and matches the code:
    - `docs/aoe4-build-order.md`: the loader bullet, the unverified list, the Model rules check order and examples, Priority, the research check order and its wait/reserve sentence, the completion order, and the age-up tech paragraph.
    - `docs/aoe4-build-order-format.md`: the `prerequisite` row, the order sentence, the `research` row, target matching, and the `prerequisite` count.
    - `data/aoe4-build-order/README.md`: the table row and the paragraph.
    - `lib/aoe4-build-order/README.md`: the `research.ts` and `wait-detail.ts` bullets.
    - The ARCHITECTURE.md row lists no builders, so leaving it unchanged is correct.
16. No INVARIANTS.md regressions - pass (below).

### Invariants touched

- A1 (game numbers only from versioned data): holds. Gated pairs and grant counts come from `rules/abbasid.json` with sources. Popcap and tiers come from the snapshot. There are no number literals in `research.ts`, `data.ts` or `wait-detail.ts`.
- A2 (resources never go negative): holds. The gate return (`research.ts:83`) pays and reserves nothing. Grants call no `payCost`. The payment path after the gate is unchanged (criterion 9 test).
- A3 (same input, same timings): holds. There is no randomness or clock. `Object.entries` over non-integer string keys gives JSON key order. Repeat equality is tested at `research-gate.test.ts:151`.

### Pre-existing tests edited

All are allowed by the ticket's rule:
- `acceptance/aoe4-simulate-api-contract.spec.ts:121` and `:552`/`:560` (kind list, bullet 1).
- `wait-detail.test.ts:44` and `:65` (rows added, bullet 2).
- `abbasid-data.test.ts:69` (9 → 25, 16 new hand values, bullet 3).

No other assertion changed.

## Lint, build, tests

- `commands.lint` (`npx tsc --noEmit && npm run lint:dup`): clean. tsc found no errors, and jscpd found 0 clones in both configs.
- `npx next build` (REPO.md Every diff): passed.
- `npm test`: 137 files passed and 1 skipped; 4492 tests passed and 2 skipped.
- `mutation-items.sh check` with `implementer-5`: no output, so the record hash is current. The script's listing omits the items in finding 1.

## Bot reconciliation

No `reviewBot` CLI or rules file in REPO.md, so there are no bot findings.

## UI inspection

Did not run. The diff changes no component, style, markup or page. The only user-visible effect is the text `waitDetailText` returns for the new kind (the tech name), which existing UI shows through the existing path. Ticket Out of scope: no UI change beyond that text.

## Non-blocking notes

- `research-gate.test.ts:7`-`:26` and `:34`:
  - `plenty`, `sixSheep`, the `abbasid(...)` builder and `research(...)` repeat the setup of `age-up.test.ts:10`-`:25`.
  - The builder is also near `startingWith` (`test-helpers.ts:54`), which takes no `from` and so cannot build Abbasid data.
  - A later ticket could give `startingWith` a `from` parameter, or move an Abbasid builder into `test-helpers.ts`. `age-up.test.ts` has the same copy, and `sixSheep` is already repeated in four test files.
- `abbasid-data.test.ts:158`: `hand(value)` is a generic copy of `override(value)` at `:21` with the same shape. `override` could take its place, or be widened, to keep one helper.
- Re-research: the engine lets a step research the same tech again (the `textiles` row of `research-gate.test.ts:89` runs it twice to completion). A build that researches `military-wing` twice gets both grants and both age advances. The age advance comes from SGS-266, and the gate and grants follow the existing re-research rule, so this is out of scope here. In the game each wing is built once, so a future ticket could reject a second research of a wing.
- `acceptance/aoe4-simulate-api-waits.spec.ts:255` maps kinds to reasons by hand and would file `research` under `research`. The implementer already flagged it for acceptance-test, and it is correct today because that spec runs English only.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD` (16 files): `research.ts`, `simulate.ts` (`spawn` member and `spawnUnit`), `wait-detail.ts`, `model.ts`, `data.ts`, `data-schema.ts`, `rules/abbasid.json`, `docs/api/openapi.json`, the three docs, both READMEs, the three unit test files and the acceptance spec.
- Checked the snapshot's wing descriptions against the 12 gated rows and the grant counts. Checked other `StepWaitDetail` kind consumers (only the acceptance specs; `waitDetailText` handles the UI text).
- Siblings compared: `age-up.test.ts:10`-`:30` and `test-helpers.ts:54`/`:131` for test setup, `data.ts:142` `checkStartingUnits` for the load checks, `wait-detail.ts:12` and `:58`-`:66` for builders.
- REPO.md Review checklist: ran "Every diff" (build) and the AoE4 section (copied helper, doc sentences). There is no page to load in the UI sense (see UI inspection). The other sections' paths are untouched.
- Not reviewed: the over-the-route behavior of criterion 14 (acceptance-test owns it). No LSP tool was available.

## Out of scope

- `scripts/mutation-items.sh` in code-factory does not list an `it.each<...>([` table with a type argument (research-gate `:88`, `:118`; abbasid-data `:197`) or its rows. It also does not list a row added inside a pre-existing table (`wait-detail.test.ts:44`, `:65`). So `check` passes a record that lacks those items. This is engine work, for a code-factory issue.

## Required fixes

- [ ] lib/aoe4-build-order/wait-detail.test.ts:44 - Add mutation-record item rows, each with its own failing break and failing `file:line`, for `wait-detail.test.ts:44` (for example `waitDetailText` returning `` `the ${detail.tech.name}` ``) and `:65`, `research-gate.test.ts:89`, `:90`, `:119`, `:120`, `:121` and `abbasid-data.test.ts:198`, `:199`, `:200`, `:201`. Add claim rows for `research-gate.test.ts:91` ("as it runs with techRequires removed"), `research-gate.test.ts:122` ("at the one entry of the unit for that age", with B20 run against `research-gate.test.ts:125`), and `abbasid-data.test.ts:202` ("throws on load"). Refresh the `Built from:` line if any test text changes.
- [ ] lib/aoe4-build-order/research-gate.test.ts:134 - Replace the inline `result.unitsProduced.find((s) => s.unitId === 'camel-rider-3')?.counts[sampleIndex(result, 100)]` with `tierCountAt(result, 'camel-rider-3', 100)`, imported from `./test-helpers`, keeping `.toBe(2)`. Precondition: 0 camel riders at 95. Value goes from 0 to 2 at 100. It fails when `grantUnits(state, entry, at)` at `research.ts:42` is removed.

## Verdict
verdict: REQUEST_CHANGES
tip: 5b63a20abfb751b542d5cfe838517490ced04cb7
text-only: no
