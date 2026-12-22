# SGS-272 review (pass 4)

- Branch `sgs-272-fertile-crescent-stone-cost`, tip `9b5a09ee52ea05c7ea160fae3cdbad36c246139f` (one commit), base `origin/main` (7069ba2), not stacked. Full review (first review of this ticket).
- Scratch: `worktrees/review-sgs-272-fertile-crescent-stone-cost`.
- Diff: `abbasid.json` (new `stoneCost` row on `town-center`, woodCost source wording), `engine-common.test.ts`, `abbasid-data.test.ts`, `acceptance/aoe4-abbasid-cost-effects.spec.ts`, `docs/aoe4-build-order.md`, `data/aoe4-build-order/README.md`.

## Blocking findings

None.

## Acceptance criteria

1. Pass. The town center costs 280/210 after Fertile Crescent and 400/300 before it: `engine-common.test.ts:183-186`, plus the town-center row at `:169` with the stone assertion at `:179`. The implementer's base run records `:179` failing with "expected 300 to be close to 210", which is the assertion that names the bug, and `:186` failing too.
2. Pass. Rows `:164-168` and `:170` assert stone factor 1, and `:180` asserts every other resource stays raw. The pin at `abbasid-data.test.ts:268-271` fixes the stone row's `select.id` to exactly `['town-center']`, so selecting any other building fails it. The farm row asserts the full price.
3. Pass. `abbasid-data.test.ts:268` pins both rows as multiply 0.7 passive. The loop at `:273-276` checks each source is non-empty and each verified flag is a boolean. At the base it fails at `:268` (implementer base run).
4. Pass, judged by the implementer's single-file run (6 passed) and its base run (`spec.ts:80`, 580 vs 490). I read the spec: the `town-center` entry is `280 + 210`, and the title and comment are corrected.
5. Pass. Recorded values: Feudal at 241.07 s with 18 villagers (reference 236 s / 17, within 15 s / 1 villager); the second town center started at 291.79 s and paid 280 wood + 210 stone. In my `npm test` run, `builds.test.ts` passes, Eco Wing 2TC included.
6. Pass. Both docs now state the `stoneCost` row on `town-center`. Neither says the discount is wood only, and neither quotes a measured value. The README file-table row ("Fertile Crescent and Agriculture") is still true.
7. Pass. Only `rules/abbasid.json` changes among the data files, with no engine, loader or English change. The full unit suite passes. On the fourth edited assertion (`abbasid-data.test.ts:73`, 31 to 32), see Pre-existing tests.
8. Pass. See Invariants.

## Pre-existing tests edited (ticket rule: a test of the changed behavior gets the new expected value; any other test keeps its assertions; the named tests are examples, not a closed list)

- `engine-common.test.ts` "after Fertile Crescent" table: named in the ticket. Allowed.
- `abbasid-data.test.ts` "carries the Fertile Crescent and Agriculture rows": named in the ticket. Allowed.
- `aoe4-abbasid-cost-effects.spec.ts` Fertile Crescent test: named in the ticket. Allowed.
- `abbasid-data.test.ts:73` `toHaveLength(31)` to `32` (the implementer flagged this one). This test counts the `value`-bearing rows of `rules/abbasid.json`, the file the ticket changes. Adding the required row moves the count, so the test pins the changed data itself. The ticket's rule covers it, and its list is explicitly not closed. The test's per-row source and flag assertions are untouched. Allowed. Criterion 7's wording, "apart from the three named above", reads narrower than the Scope rule. That is a non-blocking note, not a spec gap: the Scope rule is the ticket's rule for existing tests.

## Mutation record

`mutation-items.sh check <task checkout> origin/main SGS-272-implementer-3.md` printed nothing: every item has an item row with a failing line, and the hash is current (`at 9b5a09e... 5cc2ab80db72c09a`). Reading the rows:
- Each failing `file:line` is the item's own assertion. The `:179` break C fails the zero-stone rows, since adding stone is the only break that can move them, as the record notes. `:169` fails under A, which is the base behavior. `:183` has claim rows for both "before" (G, raw stone 301, fails `:185`) and "after" (F, fails `:186`).
- The spec test at `:62` has claim rows for the new town-center stone claim (A) and for the farm claim (H). The pre-existing "70% of their wood" claim is untouched and outside the unit.
- No break ran against code changed after it was recorded; the branch is one commit.

## Invariants touched

- A1 holds. The discount is a data row in `rules/abbasid.json` with a source and a verified flag, and no number is in code.
- A2 holds. The engine is unchanged; the second town center waits 16.79 s on resources and then pays, per the record.
- A3 holds. Data only, no change to randomness or timing.
- S1-S3, W1-W2, H1-H3: paths not touched.

## Spec checklist

- Contracts: no route, schema or Key-surfaces name changes.
- Scope: no `golang/`. The farm, the other techs, the build JSON, the engine and the tolerance are all untouched.
- Open questions: none is answered with a constant; 0.7 comes from the owner's in-game check, recorded in `source`.
- Naming: n/a.
- A1-A3: see Invariants.

## Doc claims checked

- woodCost `source`: "only the town center's discount is checked in game (2026-12-22), see the stoneCost row". True. The owner's check covers the town center's full price (280/210), and the row keeps `unverified: true` for the five unchecked buildings.
- stoneCost `source`: "the other selected buildings cost wood only, so only town-center is selected". True. The table rows `:164-168` assert `entry.costs.wood > 0`, and their raw stone is 0 (factor-1 rows pass `:179` only with stone at 0 or unchanged). `unverified: false` matches the confirmed source.
- `docs/aoe4-build-order.md:128-130` and `data/aoe4-build-order/README.md:361-363` both state `stoneCost` multiply 0.7 on `town-center` alone. This matches `abbasid.json:129-140`.
- Spec comment "A town center costs 300 stone, which the discount takes 30% of as well." True: the snapshot's raw stone is 300, and the engine charges 210.

## Lint and tests

- `npx tsc --noEmit && npm run lint:dup`: clean, 0 clones.
- `npm test` in the scratch: 141 files passed, 1 skipped (the known live-blob gap); 4664 passed, 2 skipped, 0 failed.
- No acceptance or browser tests run, per the role.

## Bot reconciliation

There is no `reviewBot.cli` and no `rulesFile`, so this section does not apply.

## Conventions

- The test table extends the existing `it.each` row shape in place (`engine-common.test.ts:163-171`).
- The new town-center test follows the sibling "makes a villager cost 30 food after Fresh Foodstuffs and its raw 50 before" (`engine-common.test.ts:150-156`).
- The data row copies the woodCost row's key order and formatting (`abbasid.json:111-127`).
- AoE4 review checklist: no helper or constant is copied. The docs match the code. No UI is touched.

## Non-blocking notes

- `docs/aoe4-build-order.md:129-130`: the new lines run to 119 and 124 characters, against about 110 for the surrounding paragraph. Other lines in the file already exceed that, so this is cosmetic. The parenthetical "(upstream codes it as `foodCost` on buildings that cost wood)" now follows the stone clause, not the wood row it describes. It is still readable.
- `data/aoe4-build-order/README.md:363`: the edited line is long compared with its wrapped neighbours. Cosmetic.
- Criterion 7's "apart from the three named above" is narrower than the Scope rule. A future ticket of this shape could name the hand-value count test explicitly.

## Coverage

- Reviewed: all six changed files in full context, `lib/aoe4-build-order/effects.ts` (`stoneCost` supported), the README file table, and a repo search for "fertile" outside the snapshot.
- UI inspection: not run, since the diff changes no browser-rendered UI.
- REPO.md "Every diff": `npx next build` was not re-run by review. The diff is data, docs and tests only, the implementer records a passing build, and tsc passed here. Review loaded no page, as none is touched.
- Combat, Starcraft and Shared code checklist sections: paths not touched.

## Verdict
verdict: APPROVE
tip: 9b5a09ee52ea05c7ea160fae3cdbad36c246139f
