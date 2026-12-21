# SGS-259 review 4

- Branch `sgs-259-civ-catalog-api`, tip `e47412d133696048c4fde3d74a7e98ba8a620e35`, base `origin/main` (not stacked). Full review (first review of this ticket).
- Scratch: `worktrees/review-sgs-259-civ-catalog-api`.

## Blocking findings

None.

## Acceptance criteria

1. pass. `civ-catalog.test.ts:7-19`: the `civ` of each catalog, `toBe` on repeat calls for both civs, `house-of-wisdom` absent from English and present in Abbasid, and equal `dataPatch`. The record shows a single cache for every civ (U1) failing `:10`. The ticket's "different objects" clause is implied by `:10`, because the two catalogs' `civ` values differ.
2. pass. `civ-catalog.test.ts:30-53` has every listed row. `isCivId` is `CIV_IDS.some(===)` (`model.ts:13-14`) and `catalogForRequest` guards with `isRecord` (which rejects null and arrays, `schema.ts:101`). The plain-object `in` lookup break (U17) fails the `constructor`, `__proto__` and `toString` rows.
3. pass. `simulate-api.acceptance.test.ts:55-66` runs the order through the route: it answers 200 with `civ` `abbasid` and is JSON-equal to `simulateBuildOrder(order, ABBASID, inputsFor(ABBASID))`. The same order named `english` gives `unknown building "house-of-wisdom"` on step 1. The English `listBuilds` cases are untouched.
4. pass. `french` and `constructor` give the exact `civ: unknown civ "<civ>"` issue through simulate (`simulate-api.acceptance.test.ts:68`, plus edges spec `:170`) and through the `builds`, `named-builds` and `named-builds/[id]` route files (`civ-save-routes.test.ts:55`).
5. pass. `civ-save-routes.test.ts:61-71` covers all three route files: an English landmark gives `unknown-id` on step 1 with no `unknown civ` issue, and `house-of-wisdom` gives no issue that names it. No status-200 expectation. The per-route breaks R1a, R1b and R1c each fail.
6. pass. `build-sets-api.test.ts:67` now mocks `./civ-catalog`, and its mock depends on the civ. The expected values are unchanged.
7. pass. `effects.test.ts:97-116`: the three effect shapes are each checked without the class and then with it. English `scar_*_age_upgrade` techs exist (asserted first) and none of them is `unmodeled-age-up`. The substring break (E2) fails.
8. pass. `schema.test.ts:161-167`: there is at least one age-up entry, every one is in `rejectedTechs` with the exact shape, and none is in `techs`. The English assertions are untouched. I confirmed `abbasid.json` has 16 `age_up_upgrade` entries, all `technology`.
9. pass. `schema.test.ts:169` (`checkBuildOrder`) and `simulate-api.acceptance.test.ts:74` (route, 400, exact issue with step index) cover it. The `unsupported-tech` text is unchanged (`schema.ts:331`).
10. pass. `english-catalog.ts` and its test are deleted. `git grep` finds no reference in any non-md file, and `npx tsc --noEmit` passes. `tsconfig.json` includes `**/*.ts`, so `acceptance/` is typechecked too. The old behaviors are kept at `civ-catalog.test.ts:7` and `:21`.
11. pass. `info.version` is `2.12.0`. The `CivId` enum is `["english","abbasid"]`, asserted equal to `CIV_IDS` at contract `:175`. `unmodeled-age-up` is in the issue-code enum. The real wing 400 is validated through `expect400` (contract `:373`). The `abbasid` request and 200 examples go through the existing loops (`:251`, `:264`, `:277`). The four version pins are now `2.12.0`. These are judged by reading the specs and the implementer's single-file runs: 79 passed for the contract spec, 2 for the Abbasid spec.
12. pass. A grep of `docs/`, `lib/aoe4-build-order/README.md`, `README.md` and `ARCHITECTURE.md` finds no `english-catalog` or `englishCatalog`, and nothing calls English the only civ. In the Technologies list, the age-up check is item 1. The format doc's issue table has the `unmodeled-age-up` row, its diagram node names `{civ}.json` (matching `data.ts:122-125, 210`), and its Route section states the per-civ check and the per-civ simulation. The OpenAPI descriptions are updated. I checked `BuildStart` villagers 6 and rally `capital-town-center` against `rules/abbasid.json`. No doc gives an entry count or a time.
13. pass. The English tests are untouched apart from the edits Scope lists (version pins, the edges title, the `build-sets-api` mock, the catalog test rename). The changed unit files pass: 7 files, 513 tests.
14. pass. See Invariants.

## Invariants

- A1 (game numbers only from versioned data): holds. The diff adds no numbers, and the catalog and data come from `loadGameData(civ)`.
- A2 (resources never negative): holds. No payment code is touched.
- A3 (deterministic): holds. The cache is a `Map` keyed by civ, and nothing in the path depends on time or randomness.
- S3 (bounded): holds. Caps are still applied by `checkBuildOrder` and `checkSimInputs` with the chosen catalog, and `SIM_INPUT_BOUNDS` is global.

## Contract checks

- Names match the M18 design Contracts and Modules: `civCatalog`, `catalogForRequest`, `unmodeled-age-up`, the issue text, OpenAPI 2.12.0. The Caller table rows for the six routes and the step-cap spec are done. No seam is closed off: the age-up rule is one class check, as the M19 extension point expects.
- The Abbasid example is in the simulate `requestBody.examples`, as the ticket puts it; the design says `BuildOrder`. The ticket refines the design here, so this is not a finding.
- Out of scope is respected: no change to the page, `parse-text.ts`, the formatter, `saved-builds.ts`, search, `acceptance/helpers.ts`, `builds.ts`, `ARCHITECTURE.md` or `orderObject`. `ABBASID_DARK_AGE_ORDER` is a test-helper constant, not the shipped fixture.
- No open question was answered with an invented constant.
- Pre-existing test edits are all covered by the ticket's "Tests that depend on the change" rule. Two of them change only the title:
  - named-builds contract: "has both named-builds paths" was dropped from the title; the `toHaveProperty` assertions remain.
  - edges spec: the `french` title no longer says "other than english".
- Mutation record: `mutation-items.sh check` over `origin/main` with `SGS-259-implementer-3.md` printed nothing, so every item has a row and the hash is current. The record was taken at 164b19c. `git diff 164b19c e47412d` touches only a comment in `effects.ts` and `docs/aoe4-build-order.md`, so no break was run against code that changed later. I read the claim rows against their failing lines, and each failing line checks its claim; for example, contract `:373` "validates" fails at `:68` inside `expect400`'s `expectValid`.
- Doc claims: each one in the implementer's list checks against the code. The effects.ts comment "(HP or none)" matches the data: the `administration-wing` tiers have no effects and the other wings have only `hitpoints`.

## Linter

`npx tsc --noEmit && npm run lint:dup`, run in the scratch, is clean: tsc printed nothing and jscpd found 0 clones in 246 files. `npx next build` passes and compiles every route.

## Bot reconciliation

There is no `reviewBot.cli` or `rulesFile`, so this step was skipped.

## Non-blocking notes

- `lib/aoe4-build-order/README.md:159` and `docs/aoe4-build-order-format.md:221` have lines well past the file's usual wrap width.
- `acceptance/aoe4-abbasid-api.spec.ts:16` defines its own Abbasid order. That is fine (it is a different order from `ABBASID_DARK_AGE_ORDER`), but a later Abbasid spec could share one fixture in `acceptance/helpers.ts`.
- `civ-save-routes.test.ts:68` does not assert a status, which is deliberate given the save round trip. It still fails when a route keeps the English catalog (record R1a, R1b, R1c), and each test gets a fresh store dir, so the 30-save rate limit cannot make it pass vacuously.

## Coverage

- I reviewed every file in the diff: the 31 files in `git diff --stat`. For `openapi.json` I read the description hunks; the examples were generated and are covered by the loop.
- Siblings compared:
  - `civ-save-routes.test.ts` against `build-sets-api.test.ts:20-33` (route-file harness with `recordingTarget`).
  - `civ-catalog.ts` against the deleted `english-catalog.ts` (doc comment shape, semicolon style).
- UI inspection did not run, because the diff changes no UI.
- REPO checklist: I did "Every diff" and "AoE4 build order".
  - Build passed.
  - No page was touched, so none was loaded.
  - No helper was copied: `isRecord` and `isCivId` are reused.
  - No engine rule doc was left contradicted.
- The Combat, StarCraft, Shared and golang sections do not apply.
- I ran no acceptance specs. I ran the changed unit files.

## Verdict
verdict: APPROVE
tip: e47412d133696048c4fde3d74a7e98ba8a620e35
