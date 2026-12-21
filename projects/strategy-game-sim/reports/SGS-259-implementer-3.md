# SGS-259 implementer report

- Ticket: SGS-259 (Pick the catalog and game data by the build's civ on the server, reject the Abbasid wing age-up, OpenAPI 2.12.0)
- Branch: `sgs-259-civ-catalog-api`, base `origin/main` (a84a69d, which holds SGS-258)
- Tip: `e47412d133696048c4fde3d74a7e98ba8a620e35` (one commit)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-259-civ-catalog-api` (new checkout, so no own-commit check applied)

## Files touched

- `lib/aoe4-build-order/civ-catalog.ts` (new): `civCatalog(civ)`, a Map cache keyed by civ, and `catalogForRequest(body)`, which uses `isRecord` and `isCivId` and falls back to `DEFAULT_CIV`.
- `lib/aoe4-build-order/english-catalog.ts`: deleted.
- `lib/aoe4-build-order/english-catalog.test.ts` -> `lib/aoe4-build-order/civ-catalog.test.ts`: renamed, and the tests rewritten for `civCatalog` and `catalogForRequest`.
- `lib/aoe4-build-order/effects.ts`: `classifyTechnology` rejects class `age_up_upgrade` as `unmodeled-age-up` before any effect check; `classifyTech` doc comment.
- `lib/aoe4-build-order/model.ts`: `'unmodeled-age-up'` added to `BuildOrderIssue.code` and to the rejected `TechSupport`; doc comment.
- `lib/aoe4-build-order/schema.ts`: `RejectedTech.code` gains the code; `knownId` gives the age-up text; `rejectedTechs` comment.
- `pages/api/aoe4-build-order/simulate.ts`: `catalogForRequest(body)`, then `loadGameData(catalog.civ)`.
- `pages/api/aoe4-build-order/builds/index.ts`, `named-builds/index.ts`, `named-builds/[id].ts`: `catalog: catalogForRequest(req.body)`.
- `pages/api/aoe4-build-order/build-sets/index.ts`, `build-sets/[id].ts`: `dataPatch: civCatalog(DEFAULT_CIV).dataPatch`.
- `lib/aoe4-build-order/test-helpers.ts`: `ABBASID_DARK_AGE_ORDER` fixture.
- `lib/aoe4-build-order/civ-save-routes.test.ts` (new): civ handling through the three save route files.
- `lib/aoe4-build-order/effects.test.ts`, `schema.test.ts`, `simulate-api.acceptance.test.ts`: new Abbasid and age-up cases next to the existing ones.
- `lib/aoe4-build-order/build-sets-api.test.ts`: the mock now targets `./civ-catalog`.
- `acceptance/aoe4-abbasid-api.spec.ts` (new): an Abbasid order simulates; a wing step is rejected.
- `acceptance/aoe4-simulate-api-contract.spec.ts`: the `CivId` enum equals `CIV_IDS`; a real wing-step 400 validates against `SimulateError`.
- `acceptance/aoe4-simulate-api-edges.spec.ts`: a `constructor` civ case.
- `acceptance/aoe4-builds-api-contract.spec.ts`, `aoe4-gathered-resources.spec.ts`, `aoe4-named-builds-api-contract.spec.ts`, `aoe4-simulate-api-issue-shape.spec.ts`: version pin `2.12.0`.
- `acceptance/aoe4-step-cap-saves.spec.ts`: `civCatalog('english')`.
- `docs/api/openapi.json`: version 2.12.0, the `CivId` enum, the issue-code enum, the descriptions, and the `abbasid` request and 200 examples (the 200 body was produced by running the real handler).
- `docs/aoe4-build-order.md`, `docs/aoe4-build-order-format.md`, `lib/aoe4-build-order/README.md`: the doc fixes the ticket asks for.

## Tests run

- Changed unit files: `civ-catalog`, `civ-save-routes`, `simulate-api.acceptance`, `schema`, `effects`, `build-sets-api` and `data.acceptance`, 7 files, 513 passed, 0 failed (run before the test renames).
- Full `npm test`: 133 files passed and 1 skipped; 4309 tests passed and 2 skipped. The skips are the accepted `blob-build-store.live.test.ts` skip (REPO.md Tooling gaps).
- Invariants the tests encode:
  - One catalog per civ, memoized per civ and built from that civ's data.
  - `catalogForRequest` never throws and never resolves an inherited name.
  - The routes check and simulate on the order's civ, and build sets stamp the default civ's patch.
  - An age-up technology is rejected by whole-class match, before its effects are looked at.
  - The English classification and rejections are unchanged.
- Each acceptance spec file added or edited was run alone in the task checkout with `bash run.sh . "bash .../bin/link-node-modules.sh . && npm run acceptance:setup && timeout 500 npx playwright test <file> --reporter=line"`:
  - `acceptance/aoe4-abbasid-api.spec.ts`: 2 passed
  - `acceptance/aoe4-simulate-api-contract.spec.ts`: 79 passed
  - `acceptance/aoe4-simulate-api-edges.spec.ts`: 32 passed
  - `acceptance/aoe4-simulate-api-issue-shape.spec.ts`: 3 passed
  - `acceptance/aoe4-gathered-resources.spec.ts`: 6 passed
  - `acceptance/aoe4-builds-api-contract.spec.ts`: 22 passed
  - `acceptance/aoe4-named-builds-api-contract.spec.ts`: 15 passed
  - `acceptance/aoe4-step-cap-saves.spec.ts`: 5 passed
- The specs ran before the commit amends. The amends only renamed tests in `aoe4-abbasid-api.spec.ts` and `aoe4-named-builds-api-contract.spec.ts`. The mutation runs below ran every edited spec again at tip 164b19c, after the renames.

## Pre-existing tests edited

Allowed by the ticket's "Tests that depend on the change" list.

- `acceptance/aoe4-builds-api-contract.spec.ts:'is version 2.11.0 and documents exactly the route files'`: the title and the pin are now 2.12.0.
- `acceptance/aoe4-gathered-resources.spec.ts:'... at version 2.11.0'`: the title and the pin are now 2.12.0.
- `acceptance/aoe4-simulate-api-issue-shape.spec.ts:'... the document version is 2.11.0'`: the title and the pin are now 2.12.0.
- `acceptance/aoe4-named-builds-api-contract.spec.ts:'is version 2.11.0, has both named-builds paths, and every operationId is non-empty and unique'`:
  - The pin is now 2.12.0.
  - The title is now `is version 2.12.0 and every operationId is non-empty and unique`.
  - "has both named-builds paths" was removed from the title because no break can fail it: the file reads both paths at module scope, so removing either one crashes the file at load rather than failing the assertion.
  - The assertions are unchanged apart from the version.
- `acceptance/aoe4-simulate-api-edges.spec.ts:'a civ other than english is unknown-id'`: the title is now `a civ that is not supported is unknown-id`, because abbasid is now valid. The assertions are unchanged, as the ticket requires ("the french case keeps its assertions").
- `acceptance/aoe4-step-cap-saves.spec.ts`: `englishCatalog()` is now `civCatalog('english')` (Scope bullet "Every other englishCatalog import").
- `lib/aoe4-build-order/build-sets-api.test.ts:"stamps the English catalog's patch ..."`:
  - The title is now "stamps the default civ catalog's patch ...".
  - `vi.doMock('./english-catalog', ...)` is now `vi.doMock('./civ-catalog', { civCatalog: (civ) => civ === 'english' ? '99.0.x' : 'not the default civ' })`. The mock depends on the civ so that the default-civ claim can fail.
  - The expected values are unchanged (Scope bullet on `build-sets-api.test.ts`).
- `lib/aoe4-build-order/english-catalog.test.ts`, now `civ-catalog.test.ts`:
  - The two old tests ("one memoized catalog", "a shipped build validates") are kept as `civCatalog` tests (criterion 10).
  - "returns one memoized catalog" became the per-civ memo test.
  - "knows the English unit ids of a shipped build" is unchanged except that it calls `civCatalog('english')`.

## Doc claims

- `civ-catalog.ts:civCatalog`: "The civ's BuildOrderCatalog, built once from its game data and reused". The `catalogs` Map is keyed by civ (civ-catalog.ts:5-14).
- `civ-catalog.ts:catalogForRequest`: "the catalog of `body.buildOrder.civ` when that is a known civ, else the default civ's, so an unknown civ still reaches validation and gets its `unknown civ` issue there". Backed by civ-catalog.ts:21-25 and schema.ts:547 `orderObject` civ check.
- `effects.ts:classifyTechnology` comment: "Checked before the effects: an age-up tech's own effects (HP or none) would otherwise let it run as a no-op." The abbasid.json wings carry only `hitpoints` effects or none (`administration-wing-*`); without the check they classify `effects-ignored` or `effects-unmodeled`, both run (effects.test.ts:102 rows).
- `effects.ts:classifyTech` doc: "A technology is rejected as an unmodeled age-up when it has the age-up class, or for an unknown or unsupported effect; an upgrade is rejected when it has no upgrade target." Backed by `classifyTechnology` and `classifyUpgrade`.
- `model.ts:TechSupport` doc: "... or rejected with the property or class that rejects it". The `property` field is the effect property, `upgradeTargets`, or `age_up_upgrade` (effects.ts).
- `schema.ts:BuildOrderCatalog.rejectedTechs` comment: "... with the first rejection by age: its code and the property or class that rejects it". Backed by `rejectedTechsOf`.
- `test-helpers.ts:ABBASID_DARK_AGE_ORDER` comment: "An Abbasid Dark Age order whose house-of-wisdom step names a building English data lacks." Backed by civ-catalog.test.ts:16, and all its steps are Dark Age (simulate-api test 200).
- `docs/aoe4-build-order.md` Purpose:
  - Changed sentence: "plays ... step by step for the civilization it names". The engine runs on the order's civ data through the simulate route.
  - Changed sentence: "The civilizations are English and the Abbasid Dynasty (`CIV_IDS`); the Abbasid wing age-up is not modeled yet (Technologies), and further civilizations are a later extension through the seams in Extension points." Backed by model.ts `CIV_IDS` and `CIV_NAMES`.
- `docs/aoe4-build-order.md` Technologies:
  - New list item 1: "One of `classes` is `age_up_upgrade` (the Abbasid wings, such as `culture-wing-1`): rejected as `unmodeled-age-up` with `property: 'age_up_upgrade'`, whatever its effects. The match is on the whole class, so classes such as `scar_castle_age_upgrade` do not match." Backed by effects.ts:51 (`includes` on the array, so whole string) and effects.test.ts:110. Items 2 to 6 were renumbered, text unchanged.
  - Changed sentence: "A rejection is a `BuildOrderIssue` naming the technology and, for `unsupported-tech` and `unknown-tech-effect`, the property; an `unmodeled-age-up` issue names the technology only (`technology "culture-wing" is an age-up the simulator does not model yet`)." Backed by schema.ts:330-331.
- `docs/aoe4-build-order-format.md`:
  - Issue table: "`unsupported-tech`, `unknown-tech-effect` | a technology rejected by `classifyTech` for its effects or, for an upgrade, a missing upgrade target". Backed by effects.ts.
  - New row: "`unmodeled-age-up` | a technology that is an age-up the simulator does not model yet (class `age_up_upgrade`, the Abbasid wings)".
  - Diagram node: `loadGameData(order civ): aoe4world/{civ}.json + rules/base.json + rules/{civ}.json` feeding `civCatalog(order civ)`. Backed by data.ts `CIV_FILES` and simulate.ts:38-39.
  - Route section: "The order is checked against the catalog of the civ its `civ` names (`catalogForRequest`) and simulated on that civ's data; a `civ` that is not a supported civ is checked against the default civ's catalog and gives the `unknown-id` issue `civ: unknown civ "<civ>"`." Backed by simulate.ts:38-39 and simulate-api.acceptance.test.ts:71.
- `lib/aoe4-build-order/README.md`:
  - Module map: "`civ-catalog.ts`: `civCatalog`, each civ's catalog built once and reused by the route handlers, and `catalogForRequest`, the catalog of the civ a request body's `buildOrder.civ` names, or of the default civ."
  - Call sites: "... against `catalogForRequest(body)`, then the simulate stage on `loadGameData` of that catalog's civ". Backed by simulate.ts:38-43.
- `docs/api/openapi.json`:
  - `BuildOrder.civ`: "Civilization: english or abbasid. The order's ids are checked against that civ's data, and the simulate route runs it on that data. Any other string is an unknown-id issue."
  - `CivId`: "One of the supported civilizations."
  - `BuildStart.villagers`: "(6 for english and for abbasid)". Both rules files have six villagers on sheep.
  - `BuildStart.rally`: "which is true for english and for abbasid (capital-town-center)". Backed by `startVillagerProducers` `['capital-town-center']` for abbasid, seen in a catalog dump.
  - Research `tech`: "..., and one that is an age-up the simulator does not model yet is unmodeled-age-up."
  - `BuildOrderIssue.code` description: "unmodeled-age-up: a technology that is an age-up the simulator does not model yet".
  - Example summary: "an Abbasid Dark Age order: a House of Wisdom, then a house on wood".

## Pinned outputs

- `docs/api/openapi.json` `.../simulate` 200 example `abbasid`: the body the real handler returned for the `abbasid` request example (the `ABBASID_DARK_AGE_ORDER` steps with `inputs.durationSeconds` 120).
  - It was produced by running `pages/api/aoe4-build-order/simulate.ts` through `node --import tsx` with a scratch script under `$TMPDIR`.
  - It has no warnings; its step statuses are `in-progress, completed, completed, completed` (step 0 is continuous production).
  - The contract spec's example loop "the abbasid request example returns the documented 200 body" passed against it.

## Mutation checks

Built from `at 164b19c1f3e92335ca8575e864ef69388fd3acfc a12f6cc3b40f1979`.

- The final tip e47412d changes only a code comment in `effects.ts` and a doc paragraph. `mutation-items.sh` at e47412d prints the same test hash, `at e47412d133696048c4fde3d74a7e98ba8a620e35 a12f6cc3b40f1979`.
- Every break ran in the `mutate-SGS-259` scratch, a scratch checkout of the branch at 164b19c with a clean status.
- Provisioning in the scratch: `bash .../bin/link-node-modules.sh . && npm run acceptance:setup`. There is no codegen.
- Each break was applied by a runner script, the single test file was run (vitest, or Playwright for `acceptance/`), the failing line was read from the stack, and the file was restored, checked with `git diff --exit-code`, before the next break.
- `tree-record.sh` on the task checkout gave `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` with an empty status listing before the scratch was created, and the same after the scratch was removed. The two match.

Break ids used in the table:

- **U1** `civ-catalog.ts:9`: `catalogs.get(civ)` becomes `catalogs.get(DEFAULT_CIV)` (one cache for every civ).
- **U2** `civ-catalog.ts:10`: `if (true)` (no memo).
- **U3** `civ-catalog.ts:10`: does not memoize abbasid.
- **U4** `civ-catalog.ts:11`: `loadGameData(DEFAULT_CIV)`.
- **U5** `civ-catalog.ts:11`: `loadGameData('abbasid')`.
- **U6** `schema.ts:224`: `dataPatch` differs for abbasid.
- **U7** `civ-catalog.ts:24`: always `civCatalog(DEFAULT_CIV)`.
- **U8** `civ-catalog.ts:24`: a known civ always gives `'abbasid'`.
- **U9** `civ-catalog.ts:22`: the body guard is dropped (`body.buildOrder` read directly).
- **U10** `civ-catalog.ts:22`: throws for an array body.
- **U11** `civ-catalog.ts:22`: throws for a string body.
- **U12** `civ-catalog.ts:23`: the buildOrder guard is dropped.
- **U13** `civ-catalog.ts:23`: throws for a non-object buildOrder.
- **U14** `civ-catalog.ts:24`: throws when the civ is missing.
- **U15** `civ-catalog.ts:24`: any defined civ is cast and used (no `isCivId`).
- **U16** `civ-catalog.ts:24`: any string civ is used.
- **U17** `civ-catalog.ts:24`: the lookup is a plain-object `in` check, `civ in { english, abbasid } ? BY_CIV[civ]`.
- **E1** `effects.ts:51`: `if (false)` (age-up check removed).
- **E2** `effects.ts:51`: substring match, `classes.some((c) => c.includes('age_up'))`.
- **E3** `effects.ts:51-71`: the age-up check moved after the effect checks (returned only where the tech would otherwise be supported).
- **E5** `data.ts:154`: entry classes are loaded without their `scar_*` classes.
- **S2** `effects.ts:52`: the code becomes `'unsupported-tech'`.
- **S3** `step-options.ts:71`: the rejected filter is dropped.
- **S4** `data.ts:154`: entry classes are loaded without `age_up_upgrade`.
- **S5** `schema.ts:330`: the text becomes "is an unmodeled age-up".
- **A2** `simulate.ts(route):39`: `loadGameData('english')`.
- **A3** `simulate.ts(route):43`: the inputs are passed with `autoHouses` flipped.
- **A4** `simulate.ts(route):43`: the result is returned with `durationSeconds: 1`.
- **A5** `simulate.ts(route):38`: the catalog is always Abbasid.
- **A6** `simulate.ts(route):48`: the status becomes 422.
- **A7** `schema.ts:335`: the text becomes `no <kind> "<id>"`.
- **A8** `schema.ts:547`: the text becomes `unsupported civ`.
- **A11** `lib/aoe4-build-order/simulate.ts:1176`: `civ: 'english'`.
- **R1a** `builds/index.ts:14`: `catalogForRequest(undefined)`.
- **R1b** `named-builds/index.ts:15`: `catalogForRequest(undefined)`.
- **R1c** `named-builds/[id].ts:25`: `catalogForRequest(undefined)`.
- **R2** `civ-catalog.ts:11`: the catalog is stamped `civ: DEFAULT_CIV`.
- **R3** `saved-builds.ts:96`: the status becomes 422.
- **B1** `build-sets/index.ts:16`: `civCatalog('abbasid')`.
- **B2** `build-sets/[id].ts:26`: `civCatalog('abbasid')`.
- **C3** `data.ts:154`: `entryAgeOverrides` is ignored.
- **C6** `openapi.json:5`: the version becomes `2.11.0`.
- **C7** `openapi.json` paths: a `/api/extra` path is added.
- **C8** `openapi.json` SimulationResult: `gathered` is removed from `required`.
- **C9** `openapi.json` SimulationResult: `additionalProperties: true`.
- **C10** `openapi.json` paths: the builds POST `operationId` becomes `''`.
- **C11** `openapi.json` paths: the builds/{id} DELETE `operationId` becomes `saveBuild`.
- **C12** `openapi.json` BuildOrderIssue: `suggestion.type` becomes `number`.
- **C13** `openapi.json` BuildOrderIssue: `suggestion` is added to `required`.
- **C14** `openapi.json` CivId: the enum becomes `['english']`.
- **C16** `openapi.json` BuildOrderIssue: `unmodeled-age-up` is removed from the code enum.
- **C17** `schema.ts:547`: the civ issue code becomes `'invalid'`.

| Item | Break | Alternative substituted | Fails at |
|---|---|---|---|
| acceptance/aoe4-abbasid-api.spec.ts:22 | C3 data.ts:154 | | acceptance/aoe4-abbasid-api.spec.ts:28 |
| claim acceptance/aoe4-abbasid-api.spec.ts:22 "simulates on Abbasid data" | A2 simulate.ts(route):39 | English data for every order | acceptance/aoe4-abbasid-api.spec.ts:28 |
| claim acceptance/aoe4-abbasid-api.spec.ts:22 "to the end of every step" | C3 data.ts:154 | | acceptance/aoe4-abbasid-api.spec.ts:28 |
| acceptance/aoe4-abbasid-api.spec.ts:24 | U7 civ-catalog.ts:24 | English catalog for every request | acceptance/aoe4-abbasid-api.spec.ts:24 |
| acceptance/aoe4-abbasid-api.spec.ts:27 | A11 lib/aoe4-build-order/simulate.ts:1176 | | acceptance/aoe4-abbasid-api.spec.ts:27 |
| acceptance/aoe4-abbasid-api.spec.ts:28 | C3 data.ts:154 | | acceptance/aoe4-abbasid-api.spec.ts:28 |
| acceptance/aoe4-abbasid-api.spec.ts:31 | E1 effects.ts:51 | | acceptance/aoe4-abbasid-api.spec.ts:34 |
| claim acceptance/aoe4-abbasid-api.spec.ts:31 "a wing research step is rejected" | E1 effects.ts:51 | wing accepted as effects-ignored | acceptance/aoe4-abbasid-api.spec.ts:34 |
| claim acceptance/aoe4-abbasid-api.spec.ts:31 "as an age-up the simulator does not model" | S5 schema.ts:330 | | acceptance/aoe4-abbasid-api.spec.ts:37 |
| acceptance/aoe4-abbasid-api.spec.ts:34 | E1 effects.ts:51 | | acceptance/aoe4-abbasid-api.spec.ts:34 |
| acceptance/aoe4-abbasid-api.spec.ts:37 | S5 schema.ts:330 | | acceptance/aoe4-abbasid-api.spec.ts:37 |
| acceptance/aoe4-builds-api-contract.spec.ts:27 | C6 openapi.json:5 | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim acceptance/aoe4-builds-api-contract.spec.ts:27 "is version 2.12.0" | C6 openapi.json:5 | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim acceptance/aoe4-builds-api-contract.spec.ts:27 "documents exactly the route files" | C7 openapi.json paths | | acceptance/aoe4-builds-api-contract.spec.ts:29 |
| acceptance/aoe4-builds-api-contract.spec.ts:28 | C6 openapi.json:5 | | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-gathered-resources.spec.ts:67 | C6 openapi.json:5 | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 "is a documented required property" | C8 openapi.json SimulationResult | | acceptance/aoe4-gathered-resources.spec.ts:71 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 "of the closed SimulationResult" | C9 openapi.json SimulationResult | | acceptance/aoe4-gathered-resources.spec.ts:70 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 "at version 2.12.0" | C6 openapi.json:5 | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-gathered-resources.spec.ts:69 | C6 openapi.json:5 | | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:30 | C6 openapi.json:5 | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 "is version 2.12.0" | C6 openapi.json:5 | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 "every operationId is non-empty" | C10 openapi.json paths | | acceptance/aoe4-named-builds-api-contract.spec.ts:35 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 "and unique" | C11 openapi.json paths | | acceptance/aoe4-named-builds-api-contract.spec.ts:36 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:31 | C6 openapi.json:5 | | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| acceptance/aoe4-simulate-api-contract.spec.ts:175 | C14 openapi.json CivId | | acceptance/aoe4-simulate-api-contract.spec.ts:176 |
| claim acceptance/aoe4-simulate-api-contract.spec.ts:175 "CivId enumerates CIV_IDS" | C14 openapi.json CivId | | acceptance/aoe4-simulate-api-contract.spec.ts:176 |
| acceptance/aoe4-simulate-api-contract.spec.ts:176 | C14 openapi.json CivId | | acceptance/aoe4-simulate-api-contract.spec.ts:176 |
| acceptance/aoe4-simulate-api-contract.spec.ts:373 | S2 effects.ts:52 | | acceptance/aoe4-simulate-api-contract.spec.ts:376 |
| claim acceptance/aoe4-simulate-api-contract.spec.ts:373 "a real 400 ... validates" | C16 openapi.json BuildOrderIssue | | acceptance/aoe4-simulate-api-contract.spec.ts:68 |
| claim acceptance/aoe4-simulate-api-contract.spec.ts:373 "with its unmodeled-age-up issue" | S2 effects.ts:52 | | acceptance/aoe4-simulate-api-contract.spec.ts:376 |
| acceptance/aoe4-simulate-api-contract.spec.ts:376 | S2 effects.ts:52 | | acceptance/aoe4-simulate-api-contract.spec.ts:376 |
| acceptance/aoe4-simulate-api-edges.spec.ts:164 | C17 schema.ts:547 | | acceptance/aoe4-simulate-api-edges.spec.ts:166 |
| claim acceptance/aoe4-simulate-api-edges.spec.ts:164 "a civ that is not supported is unknown-id" | C17 schema.ts:547 | | acceptance/aoe4-simulate-api-edges.spec.ts:166 |
| acceptance/aoe4-simulate-api-edges.spec.ts:170 | A8 schema.ts:547 | | acceptance/aoe4-simulate-api-edges.spec.ts:172 |
| claim acceptance/aoe4-simulate-api-edges.spec.ts:170 "an inherited object name as the civ is unknown-id" | C17 schema.ts:547 | | acceptance/aoe4-simulate-api-edges.spec.ts:172 |
| acceptance/aoe4-simulate-api-edges.spec.ts:172 | A8 schema.ts:547 | | acceptance/aoe4-simulate-api-edges.spec.ts:172 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 | C6 openapi.json:5 | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 "suggestion is an optional" | C13 openapi.json BuildOrderIssue | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:15 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 "string property" | C12 openapi.json BuildOrderIssue | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:14 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 "the document version is 2.12.0" | C6 openapi.json:5 | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 | C6 openapi.json:5 | | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| lib/aoe4-build-order/build-sets-api.test.ts:67 | B1 build-sets/index.ts:16 | | lib/aoe4-build-order/build-sets-api.test.ts:76 |
| claim lib/aoe4-build-order/build-sets-api.test.ts:67 "the default civ catalog's patch" | B1 build-sets/index.ts:16 | the Abbasid catalog's patch | lib/aoe4-build-order/build-sets-api.test.ts:76 |
| claim lib/aoe4-build-order/build-sets-api.test.ts:67 "on a create through index" | B1 build-sets/index.ts:16 | | lib/aoe4-build-order/build-sets-api.test.ts:76 |
| claim lib/aoe4-build-order/build-sets-api.test.ts:67 "on a PUT through [id]" | B2 build-sets/[id].ts:26 | | lib/aoe4-build-order/build-sets-api.test.ts:82 |
| lib/aoe4-build-order/civ-catalog.test.ts:7 | U1 civ-catalog.ts:9 | | lib/aoe4-build-order/civ-catalog.test.ts:10 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:7 "one memoized catalog" | U2 civ-catalog.ts:10 | | lib/aoe4-build-order/civ-catalog.test.ts:11 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:7 "per civ" | U1 civ-catalog.ts:9 | one cache regardless of civ | lib/aoe4-build-order/civ-catalog.test.ts:10 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:7 "each built from its own civ data" | U4 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:10 |
| lib/aoe4-build-order/civ-catalog.test.ts:10 | U1 civ-catalog.ts:9 | | lib/aoe4-build-order/civ-catalog.test.ts:10 |
| lib/aoe4-build-order/civ-catalog.test.ts:11 | U2 civ-catalog.ts:10 | | lib/aoe4-build-order/civ-catalog.test.ts:11 |
| lib/aoe4-build-order/civ-catalog.test.ts:12 | U3 civ-catalog.ts:10 | | lib/aoe4-build-order/civ-catalog.test.ts:12 |
| lib/aoe4-build-order/civ-catalog.test.ts:15 | U4 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:17 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:15 "a building English data lacks" | U5 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:16 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:15 "gives the Abbasid catalog" that building | U4 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:17 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:15 "and the same game patch" | U6 schema.ts:224 | | lib/aoe4-build-order/civ-catalog.test.ts:18 |
| lib/aoe4-build-order/civ-catalog.test.ts:16 | U5 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:16 |
| lib/aoe4-build-order/civ-catalog.test.ts:17 | U4 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:17 |
| lib/aoe4-build-order/civ-catalog.test.ts:18 | U6 schema.ts:224 | | lib/aoe4-build-order/civ-catalog.test.ts:18 |
| lib/aoe4-build-order/civ-catalog.test.ts:21 | U5 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:23 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:21 "knows the English unit ids of a shipped build" | U5 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:23 |
| lib/aoe4-build-order/civ-catalog.test.ts:23 | U5 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-catalog.test.ts:23 |
| lib/aoe4-build-order/civ-catalog.test.ts:30 | U7 civ-catalog.ts:24 | | lib/aoe4-build-order/civ-catalog.test.ts:34 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:30 "returns the catalog of buildOrder.civ" | U7 civ-catalog.ts:24 | ignore the civ, default catalog | lib/aoe4-build-order/civ-catalog.test.ts:34 |
| lib/aoe4-build-order/civ-catalog.test.ts:31 | U7 civ-catalog.ts:24 | | lib/aoe4-build-order/civ-catalog.test.ts:34 |
| lib/aoe4-build-order/civ-catalog.test.ts:32 | U8 civ-catalog.ts:24 | | lib/aoe4-build-order/civ-catalog.test.ts:34 |
| lib/aoe4-build-order/civ-catalog.test.ts:34 | U7 civ-catalog.ts:24 | | lib/aoe4-build-order/civ-catalog.test.ts:34 |
| lib/aoe4-build-order/civ-catalog.test.ts:37 | U15 civ-catalog.ts:24 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| claim lib/aoe4-build-order/civ-catalog.test.ts:37 "returns the default civ catalog" | U15 civ-catalog.ts:24 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:38 | U9 civ-catalog.ts:22 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:39 | U9 civ-catalog.ts:22 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:40 | U10 civ-catalog.ts:22 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:41 | U11 civ-catalog.ts:22 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:42 | U12 civ-catalog.ts:23 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:43 | U13 civ-catalog.ts:23 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:44 | U14 civ-catalog.ts:24 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:45 | U15 civ-catalog.ts:24 | no isCivId check | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:46 | U16 civ-catalog.ts:24 | any string is a civ | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:47 | U16 civ-catalog.ts:24 | any string is a civ | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:48 | U17 civ-catalog.ts:24 | plain-object `in` lookup | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:49 | U17 civ-catalog.ts:24 | plain-object `in` lookup | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:50 | U17 civ-catalog.ts:24 | plain-object `in` lookup | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-catalog.test.ts:52 | U15 civ-catalog.ts:24 | | lib/aoe4-build-order/civ-catalog.test.ts:52 |
| lib/aoe4-build-order/civ-save-routes.test.ts:55 | A8 schema.ts:547 | | lib/aoe4-build-order/civ-save-routes.test.ts:58 |
| claim lib/aoe4-build-order/civ-save-routes.test.ts:55 "answers civ %s with the unknown civ issue" | A8 schema.ts:547 | | lib/aoe4-build-order/civ-save-routes.test.ts:58 |
| lib/aoe4-build-order/civ-save-routes.test.ts:57 | R3 saved-builds.ts:96 | | lib/aoe4-build-order/civ-save-routes.test.ts:57 |
| lib/aoe4-build-order/civ-save-routes.test.ts:58 | A8 schema.ts:547 | | lib/aoe4-build-order/civ-save-routes.test.ts:58 |
| lib/aoe4-build-order/civ-save-routes.test.ts:61 | R1a builds/index.ts:14 | | lib/aoe4-build-order/civ-save-routes.test.ts:64 |
| claim lib/aoe4-build-order/civ-save-routes.test.ts:61 "checks an Abbasid order against Abbasid data" | R1a, R1b, R1c (each route file, separately) | the route keeps the English catalog | lib/aoe4-build-order/civ-save-routes.test.ts:64 |
| claim lib/aoe4-build-order/civ-save-routes.test.ts:61 "an English landmark is an unknown id" | A7 schema.ts:335 | | lib/aoe4-build-order/civ-save-routes.test.ts:64 |
| lib/aoe4-build-order/civ-save-routes.test.ts:63 | R3 saved-builds.ts:96 | | lib/aoe4-build-order/civ-save-routes.test.ts:63 |
| lib/aoe4-build-order/civ-save-routes.test.ts:64 | R1a builds/index.ts:14 | | lib/aoe4-build-order/civ-save-routes.test.ts:64 |
| lib/aoe4-build-order/civ-save-routes.test.ts:65 | R2 civ-catalog.ts:11 | | lib/aoe4-build-order/civ-save-routes.test.ts:65 |
| lib/aoe4-build-order/civ-save-routes.test.ts:68 | R1b named-builds/index.ts:15 | | lib/aoe4-build-order/civ-save-routes.test.ts:70 |
| claim lib/aoe4-build-order/civ-save-routes.test.ts:68 "accepts the ids of an Abbasid-only building" | R1c named-builds/[id].ts:25 | the route keeps the English catalog | lib/aoe4-build-order/civ-save-routes.test.ts:70 |
| lib/aoe4-build-order/civ-save-routes.test.ts:70 | R1a builds/index.ts:14 | | lib/aoe4-build-order/civ-save-routes.test.ts:70 |
| lib/aoe4-build-order/effects.test.ts:97 | E1 effects.ts:51 | | lib/aoe4-build-order/effects.test.ts:103 |
| claim lib/aoe4-build-order/effects.test.ts:97 "is rejected as unmodeled-age-up" | E3 effects.ts:51-71 | decided after the effect checks | lib/aoe4-build-order/effects.test.ts:103 |
| claim lib/aoe4-build-order/effects.test.ts:97 "which without the class classify as before" | E2 effects.ts:51 | substring match on `age_up` | lib/aoe4-build-order/effects.test.ts:102 |
| lib/aoe4-build-order/effects.test.ts:98 | E3 effects.ts:51-71 | decided after the effect checks | lib/aoe4-build-order/effects.test.ts:103 |
| lib/aoe4-build-order/effects.test.ts:99 | E3 effects.ts:51-71 | decided after the effect checks | lib/aoe4-build-order/effects.test.ts:103 |
| lib/aoe4-build-order/effects.test.ts:100 | E3 effects.ts:51-71 | decided after the effect checks | lib/aoe4-build-order/effects.test.ts:103 |
| lib/aoe4-build-order/effects.test.ts:102 | E2 effects.ts:51 | substring match on `age_up` | lib/aoe4-build-order/effects.test.ts:102 |
| lib/aoe4-build-order/effects.test.ts:103 | E1 effects.ts:51 | | lib/aoe4-build-order/effects.test.ts:103 |
| lib/aoe4-build-order/effects.test.ts:110 | E2 effects.ts:51 | substring match on `age_up` | lib/aoe4-build-order/effects.test.ts:113 |
| claim lib/aoe4-build-order/effects.test.ts:110 "is matched on the whole class" | E2 effects.ts:51 | substring match on `age_up` | lib/aoe4-build-order/effects.test.ts:113 |
| claim lib/aoe4-build-order/effects.test.ts:110 "English scar_*_age_upgrade technologies" exist | E5 data.ts:154 | | lib/aoe4-build-order/effects.test.ts:112 |
| claim lib/aoe4-build-order/effects.test.ts:110 "are not age-ups" | E2 effects.ts:51 | substring match on `age_up` | lib/aoe4-build-order/effects.test.ts:113 |
| lib/aoe4-build-order/effects.test.ts:112 | E5 data.ts:154 | | lib/aoe4-build-order/effects.test.ts:112 |
| lib/aoe4-build-order/effects.test.ts:113 | E2 effects.ts:51 | substring match on `age_up` | lib/aoe4-build-order/effects.test.ts:113 |
| lib/aoe4-build-order/schema.test.ts:161 | S2 effects.ts:52 | | lib/aoe4-build-order/schema.test.ts:164 |
| claim lib/aoe4-build-order/schema.test.ts:161 "lists every technology with the age-up class as rejected unmodeled-age-up" | S2 effects.ts:52 | | lib/aoe4-build-order/schema.test.ts:164 |
| claim lib/aoe4-build-order/schema.test.ts:161 "and never as a tech" | S3 step-options.ts:71 | | lib/aoe4-build-order/schema.test.ts:165 |
| lib/aoe4-build-order/schema.test.ts:162 | S4 data.ts:154 | | lib/aoe4-build-order/schema.test.ts:162 |
| lib/aoe4-build-order/schema.test.ts:164 | E1 effects.ts:51 | | lib/aoe4-build-order/schema.test.ts:164 |
| lib/aoe4-build-order/schema.test.ts:165 | S3 step-options.ts:71 | | lib/aoe4-build-order/schema.test.ts:165 |
| lib/aoe4-build-order/schema.test.ts:169 | S5 schema.ts:330 | | lib/aoe4-build-order/schema.test.ts:172 |
| claim lib/aoe4-build-order/schema.test.ts:169 "reports research of a wing technology" | E1 effects.ts:51 | | lib/aoe4-build-order/schema.test.ts:172 |
| claim lib/aoe4-build-order/schema.test.ts:169 "as an age-up the simulator does not model" | S5 schema.ts:330 | | lib/aoe4-build-order/schema.test.ts:172 |
| lib/aoe4-build-order/schema.test.ts:172 | S5 schema.ts:330 | | lib/aoe4-build-order/schema.test.ts:172 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:55 | U7 civ-catalog.ts:24 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:57 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:55 "answers an Abbasid order" | U7 civ-catalog.ts:24 | English catalog for every request | lib/aoe4-build-order/simulate-api.acceptance.test.ts:57 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:55 "with exactly what the engine produces" | A4 simulate.ts(route):43 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:59 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:55 "on Abbasid data" | A2 simulate.ts(route):39 | English data for every order | lib/aoe4-build-order/simulate-api.acceptance.test.ts:59 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:55 "for the default inputs" | A3 simulate.ts(route):43 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:59 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:57 | U7 civ-catalog.ts:24 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:57 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:58 | A11 lib/aoe4-build-order/simulate.ts:1176 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:58 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:59 | A2 simulate.ts(route):39 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:59 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:62 | A5 simulate.ts(route):38 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:65 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:62 "checks the same order named english against English data" | A5 simulate.ts(route):38 | route ignores the civ (Abbasid catalog) | lib/aoe4-build-order/simulate-api.acceptance.test.ts:65 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:62 "so its Abbasid-only building is unknown" | A7 schema.ts:335 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:65 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:64 | A6 simulate.ts(route):48 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:64 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:65 | A5 simulate.ts(route):38 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:65 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:68 | A8 schema.ts:547 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:71 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:68 "answers civ %s with the unknown civ issue" | A8 schema.ts:547 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:71 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:70 | A6 simulate.ts(route):48 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:70 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:71 | A8 schema.ts:547 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:71 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:74 | E1 effects.ts:51 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:77 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:74 "with the unmodeled-age-up issue" | S2 effects.ts:52 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:78 |
| claim lib/aoe4-build-order/simulate-api.acceptance.test.ts:74 "and no result" | E1 effects.ts:51 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:77 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:77 | E1 effects.ts:51 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:77 |
| lib/aoe4-build-order/simulate-api.acceptance.test.ts:78 | S2 effects.ts:52 | | lib/aoe4-build-order/simulate-api.acceptance.test.ts:78 |

Notes on the runs:

- A break that fails the item also failed other tests in the same file in some cases; the failing line listed is the item's own, read from the stack.
- Examples: E2 fails 14 English classify tests; A3 and A4 fail the shipped-build exact-result rows.
- R1a, R1b and R1c each failed only their own route's two rows (:64, :70), so every save route file is covered.
- Two assertions were dropped or rewritten after the first table pass:
  - `civ-catalog.test.ts` `expect(abbasid).not.toBe(english)` was deleted: no break fails it before :10 does.
  - Three test names were trimmed of claims no break can fail ("on its step" in two tests; "has both named-builds paths").

## Codegen, build, lint

- Codegen: not set.
- Build (`link-node-modules.sh . && npx next build`): passed, and every route compiled.
- Lint (`npx tsc --noEmit && npm run lint:dup`): tsc printed nothing; jscpd found 0 clones in 246 files. tsc ran again after the final amend and passed.
- `npx tsc --noEmit` passing with no `english-catalog` import left, plus `grep -rn "englishCatalog\|english-catalog"` over code, tests and docs returning nothing, covers criterion 10.
- Every acceptance spec I edited could be run alone; there are no blockers.
- `git diff --stat origin/main` lists only files the ticket names, plus the new test file `lib/aoe4-build-order/civ-save-routes.test.ts`. Tools changed no file on their own.

## Invariant check

- A1 (game numbers only from versioned data): upheld. The new code adds no numbers. Civ data comes from `loadGameData(civ)`, and the patch from `data.source.patch`.
- A2 (resources never go negative): upheld; no payment code was touched.
- A3 (same order and data give the same timings): upheld.
  - The catalog cache is deterministic per civ.
  - The simulate route test pins the exact engine output for the Abbasid order (`simulate-api.acceptance.test.ts:59`).
  - The OpenAPI example equals the real response (the contract example loop).
- S3 (bounded): unchanged; caps are still applied by `checkBuildOrder` and `checkSimInputs` with the chosen catalog.

## Unverified assumptions

None added. These assumptions already listed on the ticket now hold, and the tests above check them against real data with nothing faked:

- `abbasid.json` has 16 age-up tiers, all `type: 'technology'` and carrying the exact class `age_up_upgrade` (schema.test.ts:161).
- `buildOrderCatalog(loadGameData('abbasid'))` builds.
- An Abbasid Dark Age order runs to the end with `NO_CIV_RULES`.

The Next.js `req.body` assumption is checked by the `undefined` row of `civ-catalog.test.ts`, which stands in for a GET body.

## Defects fixed in code this ticket adds or changes

None found beyond the ticket scope.

## Out-of-scope findings

- None found in code this diff does not touch.
- The behaviour the ticket expects is confirmed: saving a valid Abbasid build still answers 400. `roundTripIssues` in `saved-builds.ts` re-parses the text without a civ line, and `civ-save-routes.test.ts:68` deliberately does not assert the status. This belongs to the later paste `civ:` line ticket.

## Verdict
verdict: needs_review
tip: e47412d133696048c4fde3d74a7e98ba8a620e35
