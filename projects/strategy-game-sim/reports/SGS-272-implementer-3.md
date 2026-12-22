# SGS-272 implementer report (pass 3)

- Ticket: SGS-272, branch `sgs-272-fertile-crescent-stone-cost`, base `origin/main` (7069ba2)
- Tip: `9b5a09ee52ea05c7ea160fae3cdbad36c246139f` (one commit)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-272-fertile-crescent-stone-cost`

## Files touched

- `data/aoe4-build-order/rules/abbasid.json`: second row in `techEffectOverrides["fertile-crescent-2"]`: `stoneCost` multiply 0.7, passive, selecting `town-center`, source records the in-game confirmation (2026-12-22), `unverified: false`. The `woodCost` row keeps ids and value; its source's "not checked in game" now reads "only the town center's discount is checked in game (2026-12-22), see the stoneCost row", and it stays `unverified: true` because the other five buildings are still unchecked.
- `lib/aoe4-build-order/engine-common.test.ts`: "after Fertile Crescent" table takes a stone factor per row and asserts stone and every other resource per row; new test pins the town center at 400/300 before and 280/210 after.
- `lib/aoe4-build-order/abbasid-data.test.ts`: the row-list pin gets the `stoneCost` row; the hand-value count 31 becomes 32.
- `acceptance/aoe4-abbasid-cost-effects.spec.ts`: town-center expected payment `280 + 210`; test title and comment corrected.
- `docs/aoe4-build-order.md`, `data/aoe4-build-order/README.md`: the `techEffectOverrides` paragraphs state the `stoneCost` row on the town center.

## Tests

- `npm test`: 141 files passed, 1 skipped (the live blob store, a known gap); 4664 tests passed, 2 skipped, 0 failed.
- Acceptance spec edited: `acceptance/aoe4-abbasid-cost-effects.spec.ts`. Command (one `run.sh` call): `link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/aoe4-abbasid-cost-effects.spec.ts`, under `timeout`. Result: 6 passed. The spec's payment indices were unchanged by the cheaper price, as the gate's note asked.
- Invariants encoded: a town center costs 400/300 before Fertile Crescent and 280/210 after; the stone discount reaches no other selected building and not the farm; the override holds exactly the wood row and the stone row; the simulate API charges 490 buildings spend for the town center.

## Pre-existing tests edited

- `engine-common.test.ts:"makes a %s cost %s of its wood and %s of its stone and leaves its other resources"` (was "...of its wood and leaves its other resources"): rows gain a stone factor and the stone check; named in the ticket.
- `abbasid-data.test.ts:"carries the Fertile Crescent and Agriculture rows..."`: new row in the pin; named in the ticket.
- `abbasid-data.test.ts:"gives every hand value a source and a verified flag"`: `toHaveLength(31)` becomes `32`. Not named in the ticket: the count of `value`-bearing hand rows moves by one when the new row is added. It is the data change's direct consequence and its per-row source and flag assertions are untouched.
- `aoe4-abbasid-cost-effects.spec.ts:"after Fertile Crescent the economy buildings cost 70% of their wood..."`: expected `280 + 210`, title and comment; named in the ticket.

## Doc claims

- `abbasid.json` woodCost source: "only the town center's discount is checked in game (2026-12-22), see the stoneCost row": true by the stoneCost row's source and the woodCost row's `unverified: true` for the other five.
- `abbasid.json` stoneCost source: "confirmed in game (2026-12-22): Fertile Crescent discounts the Abbasid town center's stone by 30% as well as its wood, so it costs 280 wood and 210 stone; the other selected buildings cost wood only, so only town-center is selected": the row's `select` is `town-center`; costs 400/300 in `aoe4world/abbasid.json` (town-center-1); the engine-common test pins 280/210.
- `docs/aoe4-build-order.md` (the `techEffectOverrides` paragraph): "plus `stoneCost` `multiply 0.7` on `town-center` alone, since the discount takes 30% of the town center's stone as well as its wood": matches the row.
- `data/aoe4-build-order/README.md` (the same paragraph): "plus `stoneCost` x0.7 on the town center alone (the discount takes 30% of its stone as well as its wood)": matches the row.
- Spec comment: "A town center costs 300 stone, which the discount takes 30% of as well.": `engine-common.test.ts` before/after pin.
- No doc quotes measured results. The README file-table row ("Fertile Crescent and Agriculture") stays true.

## Pinned outputs

None pinned from engine returns beyond the ticket's own values (280/210, 400/300).

## Bug regression at base

Scratch `regress-272` at `origin/main` (7069ba2) with the three edited test files copied in:
- `npx vitest run lib/aoe4-build-order/engine-common.test.ts lib/aoe4-build-order/abbasid-data.test.ts`: 4 failed, including `engine-common.test.ts:179` "expected 300 to be close to 210" and `:186` (town center `wood: 280` with the stone still 300, not 210), and the `abbasid-data.test.ts` pin (:268) and count (:73).
- `npx playwright test acceptance/aoe4-abbasid-cost-effects.spec.ts` (setup first): the Fertile Crescent test failed at `spec.ts:80` (charged payments differ at the town center: 580 vs 490); 5 others passed.
- Scratch removed.

## Reference check (Eco Wing 2TC), measured after the fix

From a temporary measuring test (deleted, not committed), 420 s run of the shipped build:
- Feudal `reachedAt` 241.07 s (reference 236 s, tolerance 15 s); 18 villagers at that instant (reference 17, tolerance 1). Pass; Feudal precedes the town center, so it could not move.
- Second town center: armed 275 s, started 291.79 s, completed 358.67 s; it waited 16.79 s on resources (short 47 wood, 22 stone); it paid 490 (280 wood + 210 stone).
- `builds.test.ts` "Abbasid Eco Wing 2TC build": 7 tests passed, including "starts every non-reaction step, leaves no step waiting, and completes the second town center by 420 s". No assertion needed a new value.

## Mutation checks

`mutation-items.sh` ran at `at 9b5a09ee52ea05c7ea160fae3cdbad36c246139f 5cc2ab80db72c09a`. All breaks ran in scratch `mutate-272` (branch tip copy; provisioned with `link-node-modules.sh .`, and `npm run acceptance:setup` for the spec). `tree-record.py` of the task checkout before the scratch (clean tree after commit: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`) and after removal (same empty listing, same hash): they match. Each break was reset with `git checkout -- <file>` and `git diff --exit-code`.

Breaks: A = `abbasid.json:130` stone row property `stoneCost` to `goldCost` (the base behavior, stone stays 300); B = delete the stone row; C = `abbasid.json:130-137` stone row becomes `change` +5 on every building and the farm (a stone discount reaching other buildings, rejected alternative to town-center only); D = `abbasid.json:124` woodCost value 0.8; E = `abbasid.json:130-137` stone row becomes `goldCost` `change` 5 on house; F = `abbasid.json:137` stone value 0.8; G = `aoe4world/abbasid.json:6070` raw town center stone 301.

| Item | Break | Failing assertion |
|------|-------|-------------------|
| acceptance/aoe4-abbasid-cost-effects.spec.ts:62 | A | `acceptance/aoe4-abbasid-cost-effects.spec.ts:80` |
| claim acceptance/aoe4-abbasid-cost-effects.spec.ts:62 a town center pays 70% of its stone through the API | A | `aoe4-abbasid-cost-effects.spec.ts:80` |
| claim acceptance/aoe4-abbasid-cost-effects.spec.ts:62 the farm stays at its full 75 | H: `abbasid.json:120` woodCost selection gains `farm` (farm charged 52.5) | `acceptance/aoe4-abbasid-cost-effects.spec.ts:80` |
| lib/aoe4-build-order/abbasid-data.test.ts:73 | B (31 hand values) | `abbasid-data.test.ts:73` |
| lib/aoe4-build-order/engine-common.test.ts:164 | C | `engine-common.test.ts:179` (house row) |
| lib/aoe4-build-order/engine-common.test.ts:165 | C | `engine-common.test.ts:179` (mill row) |
| lib/aoe4-build-order/engine-common.test.ts:166 | C | `engine-common.test.ts:179` (lumber-camp row) |
| lib/aoe4-build-order/engine-common.test.ts:167 | C | `engine-common.test.ts:179` (mining-camp row) |
| lib/aoe4-build-order/engine-common.test.ts:168 | C | `engine-common.test.ts:179` (dock row) |
| lib/aoe4-build-order/engine-common.test.ts:169 | A (base behavior) | `engine-common.test.ts:179` (town-center row) |
| lib/aoe4-build-order/engine-common.test.ts:170 | C | `engine-common.test.ts:179` (farm row) |
| lib/aoe4-build-order/engine-common.test.ts:178 | D | `engine-common.test.ts:178` |
| lib/aoe4-build-order/engine-common.test.ts:179 | F | `engine-common.test.ts:179` (town-center row; also A and C) |
| lib/aoe4-build-order/engine-common.test.ts:180 | E (gold +5 on house) | `engine-common.test.ts:180` (house row) |
| lib/aoe4-build-order/engine-common.test.ts:183 | A | `engine-common.test.ts:186` |
| claim lib/aoe4-build-order/engine-common.test.ts:183 400 wood and 300 stone before the discount | G (stone 301) | `engine-common.test.ts:185` |
| claim lib/aoe4-build-order/engine-common.test.ts:183 280 wood and 210 stone after it | F (value 0.8, so 240) | `engine-common.test.ts:186` |
| lib/aoe4-build-order/engine-common.test.ts:185 | G | `engine-common.test.ts:185` |
| lib/aoe4-build-order/engine-common.test.ts:186 | F | `engine-common.test.ts:186` |

Notes on rows: the `toEqual` pin at `abbasid-data.test.ts:268` (the added `stoneCost` row) failed under A and B at `:268`. H ran in a second `mutate-272` scratch (same provisioning, task checkout record before and after identical: hash `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`). Rows 164-170 hold stone factor `1` for zero-stone buildings, so only a break that adds stone (C) can fail their stone assertion.

## Codegen, build, lint

- codegen: not set. `npx next build`: passed. `npx tsc --noEmit && npm run lint:dup`: passed, 0 clones. `npm test`: see above.
- `git diff --stat origin/main`: only the six files above; no lockfile or tool changes.

## Invariant check

A1: the discount is a data row with a source, no number in code. A2 and A3: no engine change; the shipped build still starts every step and its timings are deterministic. English data untouched.

## Unverified assumptions added

None. The stone row is `unverified: false` per the owner's in-game confirmation.

## Defects fixed in code this ticket changes

None beyond the ticket's bug.

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 9b5a09ee52ea05c7ea160fae3cdbad36c246139f
