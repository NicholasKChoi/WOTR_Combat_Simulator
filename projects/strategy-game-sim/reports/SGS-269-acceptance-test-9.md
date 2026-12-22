# SGS-269 acceptance-test 9

Branch `sgs-269-berries-no-boar`, passed-in tip `3a69816a7617628734c2b985064f22dc910b3fb7`, tip after my work `e9473f47a3d5ff84bcfce75ad9fa846b404e7ff4` (one test commit).

## Tests written

New file `acceptance/aoe4-abbasid-no-boar-api.spec.ts` (Playwright, real `POST /api/aoe4-build-order/simulate`). The implementer's `forbidden-nodes.test.ts` and `simulate-api.acceptance.test.ts` already cover the validation, catalog, picker and one route case, so I added only what the HTTP boundary left uncovered:

- Abbasid boar in `start.rally`, a `start.villagers` key with count 1, a `rally` step `to`, a `move` step `to`, a `move` step `from`, and a `build` step `then`: each answers 400 with exactly one `unavailable-node` issue whose message names Abbasid and boar, and the body is valid `SimulateError` (6 rows).
- The same six orders with civ english answer 200 (6 rows).
- Abbasid `start.villagers.boar: 0` plus `inputs.nodeAmounts.boar` answers 200.
- Abbasid `start.rally: boar#2` answers 400 with only `invalid`.
- Near-miss `boarr`: English suggests `boar`, Abbasid does not.

## Results

- New spec: 15 passed. Run with the existing `aoe4-abbasid-api`, `aoe4-abbasid-documented-api`, `aoe4-civ` and `aoe4-simulate-api-contract` specs: 110 passed, 0 failed (after fixing two of my own setup errors: the villager split must sum to the civ's 6).
- Component unit and acceptance tests (`npx vitest run lib/aoe4-build-order`): 81 files passed, 1 skipped; 2953 tests passed, 2 skipped.
- Lint (`npx tsc --noEmit && npm run lint:dup`): clean, 0 clones.
- Harness ran: Playwright with `acceptanceSetup` first (Chromium installed), `next dev` started by the config.

## Skipped tests

- The 2 `blob-build-store.live.test.ts` tests: need `BLOB_LIVE=1` and `BUILDS_STORE_ID`, a real Vercel Blob store. REPO.md `## Tooling gaps` names this as unavailable in the factory environment (owner 2026-12-01, Q161). Permitted; does not block.

## Mutation checks

Ran in scratch `mutate-sgs-269` (provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`; each break run as `playwright test` on the new spec); each break reset with `git checkout -- <file>` and `git diff --exit-code`.

| Break (`lib/aoe4-build-order/schema.ts`) | Item | Failed on |
|---|---|---|
| M1 `:481` villagers forbid when `count >= 0` (rejected alternative: count 0 forbidden) | boar 0 accepted | "accepts an Abbasid boar count of 0..." |
| M2 start.rally `nodeAt(..., false)` forbid off | start.rally row | "boar in start.rally" |
| M3 start.villagers forbid off | villagers key row | "boar in a start.villagers key..." |
| M4 `stepUnion` `node()` forbid off for field `to` | rally `to`, move `to` rows | those two rows only |
| M5 same, for field `from` | move `from` row | that row only |
| M6 same, for field `then` | build `then` row | that row only |
| M7 `:238` catalog `forbiddenNodes` always `['boar']` | all 6 English rows | the 6 English-200 rows |
| M8 forbidden check before the validity check (rejected alternative: forbidden wins over malformed) | `boar#2` keeps `invalid` | "keeps the invalid issue..." |
| M9 `:332` suggestion choices from `NODE_REFS` not the catalog | Abbasid suggestion not boar | "suggests boar for a near-miss..." |
| M10 message drops `CIV_NAMES[catalog.civ]` | "names Abbasid" assertion | the 6 Abbasid rows |
| M11 `nodeAmounts` check rejects a forbidden node | `inputs.nodeAmounts.boar` accepted | "accepts an Abbasid boar count of 0 and a boar node amount" |

The English-200 rows and the 400 rows each have a break that fails them. No unmatched item.

Tree record of the task checkout before the scratch and after its removal, identical:
```
?? acceptance/aoe4-abbasid-no-boar-api.spec.ts
hash 809992e3a52c62af2e24cc2692e6680b1666c1d7
```

## Failures

None.

## Criteria not expressible

- The berry rate and capacity criterion (1, 2) is not observable through the API without the Abbasid and English starts also differing, so it stays with the implementer's trip-model unit tests (`forbidden-nodes.test.ts:27-45`), which the review confirmed with breaks.
- The pasted-text criterion (6) has no text route; it stays covered by the implementer's `forbidden-nodes.test.ts:149-160`.

## Verdict
verdict: PASS
tip: e9473f47a3d5ff84bcfce75ad9fa846b404e7ff4
