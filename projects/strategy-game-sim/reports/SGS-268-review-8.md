# SGS-268 review 8

- Ticket: SGS-268 (Gate Abbasid techs behind their House of Wisdom wing with a `research` wait, and grant the Military Wing's units), Feature, risk high
- Branch: `sgs-268-wing-gating-grants`, tip `a7824008a0b39829f75a73914a5144682b804e85`, base `origin/main` (51814b3, has SGS-266)
- Mode: full re-review after Rework 1 (review 6 bounced tip 5b63a20). Scratch: `worktrees/review-sgs-268-wing-gating-grants`.
- Reports read: `SGS-268-implementer-5.md`, `SGS-268-implementer-7.md`, `SGS-268-review-6.md`. No acceptance-test report exists for this ticket, so every test in the diff is the implementer's.

## Blocking findings

None.

## Rework 1 Required fixes

1. Mutation record rows - landed. Report 7 adds an item row for each of the items review 6 listed, each with its own break and a failing `file:line` that is that item's own assertion:
   - `wait-detail.test.ts:44` (WT, fails `:53`, only this row).
   - `wait-detail.test.ts:65` (WR fails `:70`; W1 fails `:71`).
   - `research-gate.test.ts:89` (B15) and `:90` (B14), both failing `:93`.
   - `research-gate.test.ts:119` (B20), `:120` (D4) and `:121` (D4b), all failing `:125`.
   - `abbasid-data.test.ts:198`-`:201` (D9, D10, D11, D12, each failing only its own row at `:205`).
   - The claim rows for `research-gate.test.ts:91`, `:122` (B20 run against `:125`, which gets `camel-rider-4` on the age 2 row) and `abbasid-data.test.ts:202` are present.
   - I checked every cited line number against the tip.
   - The `Built from:` line was refreshed to a7824008.
2. `research-gate.test.ts:134` - landed. It now reads `tierCountAt(result, 'camel-rider-3', 100)` with `.toBe(2)`, imported from `./test-helpers` (`:3`).
   - It adds the precondition `tierCountAt(result, 'camel-rider-3', 95)` is 0 (`:134`), and the 100 s check moved to `:135`.
   - `tierCountAt` returns `?? 0` for a missing series (`test-helpers.ts:131`), so the precondition reads a real 0.
   - The record shows B18 (grant at payment) failing `:134`, and B33 (grant removed) and B28 (grant late) failing `:135`.
   - The delta `5b63a20..a782400` touches only this test file.

## Acceptance criteria

1. Loading - pass. `abbasid-data.test.ts:50` (schema), `:160` (12 `techRequires` rows), `:177` (4 grant rows, `unverified` per row, tier 4 `true`), `:55` (hand values count 25 with source and flag), `:192` (English file and `GameData` lack both fields).
2. Load errors - pass. `abbasid-data.test.ts:197`-`:205`: each side of `techRequires` is a separate row (D9 and D10 each fail only their own row), plus the unknown entry and a building used as a unit. `:208`-`:214`: count 0, a non-integer count, missing `source`, missing `unverified`. The messages match Scope (`data.ts:151`-`:172`).
3. `techWait` and the three `research` cases - pass. Code: `wait-detail.ts:70`, `:102`, `:118`, `:158`. Tests: `wait-detail.test.ts:44`, `:65`, `:81`, `:100`.
4. Gate wait - pass. `research-gate.test.ts:46`; B5 (gate skipped) fails it.
5. Gate release - pass. `:68`: the step starts at 102, and 102 is not a sample (`:71`). B11 fails it.
6. Gate order - pass. `:62` (age first, B8) and `:57` (gate before the building, B7).
7. Reserves nothing - pass. `:76`, B12. The bank precondition is at `:83`.
8. Stuck to the horizon - pass. `:46` (status `waiting`) and `:52` (only `step-stuck`, nothing spent).
9. Unchanged path - pass. `:88` deep-equals the full result against a run with `techRequires` deleted, for a tech with no row and for a met row.
10. Grants - pass. `:99` and `:108`: tiers `spearman-1`/`archer-2`, before and at the completion, and population past supply (`used: 14`, supply 10).
11. Grants per entry - pass. `:118` rows, `:128` (a Feudal completion reaches Castle at 100, 0 camel riders at 95, 2 at 100), `:138` (no row adds nothing).
12. Grant units follow spawned-unit rules - pass. `:144`: `archer-2` to `archer-3`, and repeat equality.
13. English unchanged - pass. The full `npm test` passed in my scratch (4492 passed, 2 Tooling-gaps skips), no English test assertion was edited, and `abbasid-data.test.ts:192` covers the loading part.
14. Over the real route - unverified for the route body: no spec in the diff covers it, and acceptance-test owns it. The OpenAPI part passes: the `research` variant is closed, requires `kind` and `tech`, and describes every property; `aoe4-simulate-api-contract.spec.ts:121` and `:552` pin it; `info.version` is still 2.13.0.
15. No doc names the old behavior - pass. I re-read every added doc line in `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md`, `data/aoe4-build-order/README.md` and `lib/aoe4-build-order/README.md` against `research.ts` and `wait-detail.ts`:
    - The check order, "reserving nothing" and the completion order (`research.ts:34`-`:43`) match the code.
    - The tier rule ("highest researched tier, else its lowest-age entry") matches `resolveUnitEntry`, which returns `entries[0]` of an age-sorted list.
16. No INVARIANTS.md regressions - pass (below).

### Invariants touched

- A1 (game numbers only from versioned data): holds. Gated pairs and grant counts come from `rules/abbasid.json` with sources, and popcap and tiers from the snapshot. The diff adds no number literal to the engine.
- A2 (resources never go negative): holds. The gate return (`research.ts:82`-`:85`) pays and reserves nothing, grants call no `payCost`, and the payment path after the gate is unchanged (criterion 9 test).
- A3 (same input, same timings): holds. The diff adds no randomness or clock. `Object.entries` gives JSON key order for non-integer keys. Repeat equality is tested at `research-gate.test.ts:152`.

### Pre-existing tests edited

These are unchanged since review 6, and each is allowed by the ticket's Existing tests rule:
- contract spec kind list and tuple (bullet 1);
- `wait-detail.test.ts:44` and `:65` (bullet 2);
- `abbasid-data.test.ts:69` 9 → 25 (bullet 3).

## Lint, build, tests

All of these ran in the review scratch:
- `commands.lint` (`npx tsc --noEmit && npm run lint:dup`): clean. tsc found no errors, and jscpd found 0 clones in both configs.
- `npx next build` (REPO.md Every diff): passed.
- `npm test`: 137 files passed and 1 skipped; 4492 tests passed and 2 skipped.
- `mutation-items.sh check <task checkout> origin/main implementer-5 implementer-7`: no output, so the hash is current and every listed item has a row. Review 6 noted that the script misses `it.each<...>([` tables and rows added inside a pre-existing table, so I checked those items against report 7 by reading (above).

## Bot reconciliation

REPO.md has no `reviewBot` CLI or rules file, so there are no bot findings.

## UI inspection

Did not run. The diff changes no component, style, markup or page. The only user-visible effect is the text `waitDetailText` returns for the new kind, which existing UI shows through the existing path.

## Non-blocking notes

These carry over from review 6, unchanged:
- `research-gate.test.ts:7`-`:34` repeats the Abbasid setup of `age-up.test.ts:10`-`:25`. A later ticket could move an Abbasid builder into `test-helpers.ts`.
- `abbasid-data.test.ts:158` `hand(value)` has the same shape as `override(value)` at `:21`.
- Re-researching `military-wing` would grant twice. This follows the existing re-research rule and is out of scope.
- `acceptance/aoe4-simulate-api-waits.spec.ts:255` maps kinds to reasons by hand and would file `research` under `research`. It is correct today because that spec runs English only.

## Coverage

- Reviewed all 16 files of `git diff origin/main...HEAD`, plus the delta `5b63a20..a782400` (one test file).
- Siblings compared: `test-helpers.ts:122`-`:133`, `data.ts` `checkStartingUnits`, and `simulate.ts:371` `spawnUnit` / `:391` `payUnit` (population and popcap accounting match).
- REPO.md Review checklist: ran Every diff (build) and the AoE4 section (no copied helper remains; no doc sentence is contradicted). There is no page to load, since the diff has no UI change. The other sections' paths are untouched.
- Not reviewed: the route behavior of criterion 14 (acceptance-test owns it). No LSP tool was available.

## Verdict
verdict: APPROVE
tip: a7824008a0b39829f75a73914a5144682b804e85
