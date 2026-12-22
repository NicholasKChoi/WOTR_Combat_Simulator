# Tech-lead gate: batch SGS-267 to SGS-269

## Decision

No blockers and no untested hotspots. Three standalone draft PRs opened against `main`, each a new task (no PR existed for any branch). Stack check passed: each branch is based on `main` (SGS-266 integrated) and its diff against `origin/main` holds only its own commits.

### Opened PRs (bottom to top)

#### SGS-267: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/273
Base `main`, new, head `fc8d83d75001fc74b1cc5a73fd152dd01c0108e4`.

## Merge risk
**medium** - every engine payment and affordability check now reads `modifiedCostOf` and the civ rules file schema gains an optional field; backward-compatible (English costs are unchanged) and a revert undoes it.

## Review focus
- [`lib/aoe4-build-order/engine-common.ts:44-53`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/273/files#diff-35b3ec4fb3937c43fadaab0ea6b0a6bc00e22339001ac5e39657bb13873f4c61R44-R53) - applying the unit count before the effects, or dropping the floor, would make a `change` effect double-count on batches or let a large discount drive a payment negative and a bank below zero - check the per-unit order and the `Math.max(0, ...)` floor - pinned by [`lib/aoe4-build-order/engine-common.test.ts`: modifiedCostOf applies the change and then the multiplier to the per-unit cost / floors a resource at 0](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/273/files#diff-97ae99a26bf603bb925e059e935b33f0183dc9e9c51e2e7c0bd01f2e85f72516R90-R116)
- [`lib/aoe4-build-order/simulate.ts:642-643`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/273/files#diff-310305ffeb6ab9fa1ee43274c0609a8023b9c6106a9fbd1c97b9847949ad34f6R642-R643) - a default order whose need used a different cost than its payment would wake at the wrong instant or pay before the bank covers it - check the need and the payment share one modified cost - pinned by [`lib/aoe4-build-order/simulate-cost-effects.test.ts`: the need of an unaffordable order is its modified cost](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/273/files#diff-82508ca808a3679e531ab5f1cfe98a49068e726efad3ce0e71b6faae1e844697R137-R149)

#### SGS-268: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274
Base `main`, new, head `c3c036881201315babdb3fb8d1be4495326ce3aa`.

## Merge risk
**medium** - the simulate response's `StepWaitDetail` gains a `research` variant and the civ rules file schema gains two optional fields; backward-compatible for the page, which renders every detail through the updated `waitDetailText`, and a revert undoes it.

## Review focus
- [`lib/aoe4-build-order/research.ts:17-30`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274/files#diff-6dea0adf30bf11d9accf8e7e324e7d858172051b5845ec1a4cbae0e47c1be4d4R17-R30) - a grant that skipped the popcap add, or applied a row to the wrong entry id, would leave population below the units alive and let later production overrun supply, or spawn units at the wrong wing - check the population add precedes each spawn and the own-property lookup by entry id - pinned by [`lib/aoe4-build-order/research-gate.test.ts`: research grants](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274/files#diff-b68e08024f9c652b8e05ca6b3e38aa605c3305469df7267099c3e8d3d71ac89eR98-R150)
- [`lib/aoe4-build-order/research.ts:82-85`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274/files#diff-6dea0adf30bf11d9accf8e7e324e7d858172051b5845ec1a4cbae0e47c1be4d4R82-R85) - a gate placed before the age check, or returning a reserve, would report the wrong wait or starve other production while a tech waits on its wing - check the order and that no `reserve` is returned - pinned by [`lib/aoe4-build-order/research-gate.test.ts`: a research step whose tech requires an unresearched tech](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/274/files#diff-b68e08024f9c652b8e05ca6b3e38aa605c3305469df7267099c3e8d3d71ac89eR43-R85)

#### SGS-269: https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275
Base `main`, new, head `e9473f47a3d5ff84bcfce75ad9fa846b404e7ff4`.

## Merge risk
**high** - an Abbasid request that names `boar` in a node field, which the simulate route accepted before, now answers 400 with `unavailable-node`, so a saved or shared Abbasid build that used boar stops simulating.

## Review focus
- [`lib/aoe4-build-order/schema.ts:321-333`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275/files#diff-d6dc7551ac06a7b81b7fba568c068b4b268bcf8ca3e62296c5031c1e4791558eR321-R333) - a forbidden-node check that ran before the malformed-ref check, or compared the whole ref instead of the node part before `#`, would relabel a malformed `boar#2` or let a deposit-suffixed boar ref through on Abbasid; one that fired with no catalog would reject English orders - check the order of the two checks and the `nodeKindOf` match - pinned by [`lib/aoe4-build-order/forbidden-nodes.test.ts`: boar in a node ref](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275/files#diff-4d91663836840d16c155db3f0976840562dc914d1f5abcd5eafdb9ec8a2be8f0R107-R147)
- [`lib/aoe4-build-order/schema.ts:505`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275/files#diff-d6dc7551ac06a7b81b7fba568c068b4b268bcf8ca3e62296c5031c1e4791558eR505-R505) - forbidding a `start.villagers` key regardless of count would reject an Abbasid start that names `boar: 0`, the form of the Abbasid default split - check the `count > 0` condition - pinned by [`lib/aoe4-build-order/forbidden-nodes.test.ts`: allows a start.villagers count of 0 on Abbasid](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/275/files#diff-4d91663836840d16c155db3f0976840562dc914d1f5abcd5eafdb9ec8a2be8f0R122-R124)

## What I reviewed

- SGS-267 `origin/main...sgs-267-cost-effects` (ba57eef..fc8d83d, 11 commits): 18 files, +815/-63; hand-written business logic +125/-36 (`engine-common.ts`, `effects.ts`, `simulate.ts`, `research.ts`, `houses.ts`, `data.ts`, `data-schema.ts`).
- SGS-268 `origin/main...sgs-268-wing-gating-grants` (5b63a20..c3c0368, 3 commits): 17 files, +569/-32; business logic +86/-6 (`research.ts`, `data.ts`, `simulate.ts`, `wait-detail.ts`, `model.ts`, `data-schema.ts`), plus `docs/api/openapi.json`.
- SGS-269 `origin/main...sgs-269-berries-no-boar` (07b8152..e9473f4, 3 commits): 20 files, +357/-42; business logic +34/-21 (`schema.ts`, `step-options.ts`, `data.ts`, `data-schema.ts`, `effects.ts`, `model.ts`), plus `docs/api/openapi.json` and `rules/base.json`.
- Checked against INVARIANTS A1 to A3 (and S3): no hard-coded game numbers (the only new literal in `engine-common.ts` is 0), payments are floored at 0 and still pass `canAfford`/`canAffordHeld` before `payCost` (A2), no new randomness or wall-clock reads (A3). No `costOf` payment read remains in engine code on SGS-267; English snapshot and rules carry no cost property, so English costs are unchanged. `resolveUnitEntry(...)!` in `grantUnits` cannot be undefined: `checkResearchGrants` rejects any granted id with no unit entry at load. No search template, shipped build or engine default names `boar`. Gate reports read: suite PASS, simplify no changes.

## Non-blocking notes

- The three PRs are parallel off `main` and overlap in `data/aoe4-build-order/rules/abbasid.json`, `abbasid-data.test.ts` (hand-value count), `SUPPORTED_EFFECT_PROPERTIES`, `data.ts`/`data-schema.ts`, `docs/aoe4-build-order.md` and `docs/api/openapi.json`, and SGS-268's `research.ts` import line touches the line SGS-267 changes. The second and third merges need a rebase; the conflicts are mechanical.
- SGS-268 adds a `StepWaitDetail` variant and SGS-269 an issue code under the unchanged OpenAPI 2.13.0, as the tickets specify. A strict external client of the API would see a new enum value without a version change.
- SGS-269: Abbasid builds already saved in the blob store that name `boar` will now fail validation (reflected in the PR's `high` merge risk). This is intended by the design, but no migration or notice exists for them.
- SGS-268: a grant can raise `population` above `supply`; `planAutoHouse`'s shortfall then grows, so auto-houses react, which is the intended behavior.

## Verdict
verdict: OPENED
pr: SGS-267 273 fc8d83d75001fc74b1cc5a73fd152dd01c0108e4 new
pr: SGS-268 274 c3c036881201315babdb3fb8d1be4495326ce3aa new
pr: SGS-269 275 e9473f47a3d5ff84bcfce75ad9fa846b404e7ff4 new
