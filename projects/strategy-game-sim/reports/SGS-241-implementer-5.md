# SGS-241 implementer report

- Ticket: SGS-241, record the game patch on saved builds, named builds and sets; OpenAPI 2.9.0 (Feature, risk high)
- Branch: `sgs-241-record-data-patch`, base `origin/main` 7e92950 (SGS-240 integrated)
- Tip: `852aff3b0613dc3726f14b19567152a186f98c2e` (one commit on the base)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-241-record-data-patch`
- New checkout on this pass, so no own-commit pre-call record or check applied (common.md Skips).
- Prerequisites: node 24 through `commands.shellSetup`, Playwright Chromium (`npm run acceptance:setup`), node_modules from `bin/link-node-modules.sh`. All present.

## Files touched

- `lib/aoe4-build-order/schema.ts`: `BuildOrderCatalog.dataPatch` (required), set by `buildOrderCatalog` from `data.source.patch`.
- `lib/aoe4-build-order/saved-builds.ts`: `DATA_PATCH_MAX_CHARS`, `storedDataPatchSchema` (string 1..32, optional), `savedBuildSchema.dataPatch`, `SaveBuildRequest` omits `dataPatch`, `checkSaveBuildRequest` stamps `catalog.dataPatch` as the record's last key; doc comments for `savedBuildSchema`, `savedBuildId` and `checkSaveBuildRequest`.
- `lib/aoe4-build-order/build-sets.ts`: `storedBuildSetSchema.dataPatch` (same field schema); `buildSetRequestSchema` unchanged (strict).
- `lib/aoe4-build-order/build-sets-routes.ts`: `deps.dataPatch` on `createBuildSetReply` and `buildSetReply`; create stores it, PUT replaces it.
- `pages/api/aoe4-build-order/build-sets/index.ts`, `[id].ts`: pass `englishCatalog().dataPatch`.
- `lib/aoe4-build-order/named-builds-routes.ts`: unchanged. Checked: create and PUT store `checked.record` (now stamped); PATCH rename's change is `{ buildOrder }` only, so `{...stored, ...change(stored)}` keeps the stored `dataPatch` or its absence (tests below).
- `docs/api/openapi.json`: 2.9.0; optional `dataPatch` on `SavedBuild` and `BuildSet`; saveBuild prose; `created`/`exists`/`saved` examples re-derived; the three `recordTooLarge` 413 examples re-derived (see Defects fixed).
- `docs/aoe4-build-order.md` (Patch policy), `docs/aoe4-build-order-format.md` (Builds, Named builds, Build sets routes), `docs/aoe4-build-order-ui.md` (same-link sentence), `data/aoe4-build-order/README.md` (Refreshing the snapshot).
- Unit tests: `schema.test.ts`, `saved-builds.test.ts`, `builds-routes.test.ts`, `named-builds-routes.test.ts`, `build-sets-routes.test.ts`, `build-sets-api.test.ts`.
- Acceptance specs: `aoe4-builds-api-contract`, `aoe4-named-builds-api-contract`, `aoe4-build-sets-api-contract`, `aoe4-builds-api`, `aoe4-build-sets-behavior`, `aoe4-gathered-resources`, `aoe4-simulate-api-issue-shape` (all `acceptance/*.spec.ts`).

LOC: business logic about 45 lines (schema.ts 3, saved-builds.ts ~20, build-sets.ts ~6, build-sets-routes.ts ~6, route files 5); tests, OpenAPI and docs excluded.

## Derived OpenAPI examples (Scope 8)

- `english.json` `source.patch` at the base: `17.1.12388`.
- Stamped record of the save request example: `{"version":1,"buildOrder":{"civ":"english","name":"Rally opener",...},"durationSeconds":300,"dataPatch":"17.1.12388"}`.
- `savedBuildId` of that record: `vAjXAkXDzOf` (was `Mp3W3nzWigC`). `created` and `exists` are `{ id: "vAjXAkXDzOf", path: "/apps/aoe4-build-order?b=vAjXAkXDzOf" }`; `saved` gains `"dataPatch": "17.1.12388"` and that id.
- `recordTooLarge` 413 byte count: `checkSaveBuildRequest` gives `saved build: 90370 bytes, more than 65536` for the request example order with a 30000-character `€` source at 300 s (was 90345, 25 bytes of `,"dataPatch":"17.1.12388"` fewer).
- Derived with a throwaway vitest file calling `checkSaveBuildRequest(body, englishCatalog())` and `savedBuildId`; the file was deleted before the commit.

## Tests run

- `npm test` (full unit suite): 109 files passed, 1 skipped (the known Blob live file); 3561 passed, 2 skipped.
- New and changed unit tests encode:
  - the catalog patch comes from `data.source.patch` (a re-patched GameData gives the new value);
  - the saved record carries the catalog patch as the last JSON key, and a body `dataPatch` is ignored;
  - one build gets one id per patch and different ids on two patches;
  - each of the three stored schemas parses with and without `dataPatch`, leaves no key when absent, keeps a 32-character value, and fails `''`, 33 characters and a number;
  - POST /builds, named create and named PUT store the catalog patch; a PUT over an older or absent patch re-stamps at the next revision; rename keeps an older patch and leaves an absent one absent;
  - GET of a saved build, named build and set returns `dataPatch` when stored and has no key otherwise, with version 1 kept;
  - set create stores `deps.dataPatch`, PUT replaces it and stores only the request name and members, and a POST or PUT body carrying `dataPatch` is a 400 naming the unknown field;
  - the set route files pass the English catalog's patch (mocked `english-catalog` returning `99.0.1`/`99.0.2`, so a literal fails);
  - the OpenAPI examples' `dataPatch` equals `english.json` `source.patch`, the `saved`/`created`/`exists` ids and paths equal `savedBuildId` of the `saved` record, and the three `recordTooLarge` examples equal what `checkSaveBuildRequest` reports.
- Acceptance specs, each run alone as `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh . && npm run acceptance:setup && timeout 580 npx playwright test acceptance/<file> --reporter=line` through `run.sh` in the task checkout:
  - `acceptance/aoe4-builds-api-contract.spec.ts`: 22 passed
  - `acceptance/aoe4-named-builds-api-contract.spec.ts`: 15 passed
  - `acceptance/aoe4-build-sets-api-contract.spec.ts`: 15 passed (rerun at the final tip)
  - `acceptance/aoe4-builds-api.spec.ts`: 14 passed
  - `acceptance/aoe4-build-sets-behavior.spec.ts`: 20 passed
  - `acceptance/aoe4-gathered-resources.spec.ts`: 6 passed (rerun at the final tip)
  - `acceptance/aoe4-simulate-api-issue-shape.spec.ts`: 3 passed

## Pre-existing tests edited

- `lib/aoe4-build-order/saved-builds.test.ts`:"rejects a record over the byte cap by UTF-8 bytes, not characters": the expected byte count is now computed from the record with `dataPatch: catalog.dataPatch`. Scope 11 (a test that pins a whole stored record).
- `lib/aoe4-build-order/build-sets-routes.test.ts`:"answers 201 for members %j and stores revision 1 under build-sets/ with only the secret hash": the stored-record `toStrictEqual` gains `dataPatch: DATA_PATCH`; `postSet` and `onSet` helpers pass `deps.dataPatch`. Scope 11 (stored-record `toStrictEqual`, deps without `dataPatch`).
- `lib/aoe4-build-order/build-sets-api.test.ts`: the `callSetRoute` helper now wraps a shared `callRoute(file, request)` used by the new route-file test; no assertion changed. Scope 11 (`build-sets-api.test.ts` named).
- `acceptance/aoe4-builds-api-contract.spec.ts`:"is version 2.9.0 ..." (title and value) and "SavedBuild is open and requires every property but the optional dataPatch; ..." (required list now excludes `dataPatch`; added the `dataPatch` shape and the `SaveBuildRequest` absence checks). Scope 9 and criterion 9.
- `acceptance/aoe4-named-builds-api-contract.spec.ts`:"is version 2.9.0 ..." and "a real GET validates as NamedBuild with the game patch, ..." (adds `dataPatch` equal to `english.json` `source.patch`). Scope 9.
- `acceptance/aoe4-build-sets-api-contract.spec.ts`:"the four set schemas exist, are referenced and closed, and every property has a description" (the `SET_SCHEMAS` required check now excludes `BuildSet.dataPatch`; added the `BuildSet.dataPatch` shape and `BuildSetRequest` absence checks) and "201, 200 and 200: create, read and update ..." (adds the GET `dataPatch` check). Scope 9.
- `acceptance/aoe4-builds-api.spec.ts`:"GET returns the saved order and duration with the version, game patch and id" (whole-body `toEqual` gains `dataPatch` from `english.json`). Scope 9 whole-body rule.
- `acceptance/aoe4-build-sets-behavior.spec.ts`:"returns the stored fields, game patch and id with no secret hash, ..." (key list gains `dataPatch`; `toMatchObject` gains its value from `english.json`). Scope 9 whole-body rule.
- `acceptance/aoe4-gathered-resources.spec.ts`:"is a documented required property of the closed SimulationResult at version 2.9.0" (title and value; added `expect(schema.additionalProperties).toBe(false)` because the title claims "closed" and no assertion checked it). Scope 9.
- `acceptance/aoe4-simulate-api-issue-shape.spec.ts`:"suggestion is an optional string property and the document version is 2.9.0" (title and value). Scope 9.

## Doc claims

- `schema.ts` `BuildOrderCatalog.dataPatch` comment: "The game patch of the data, stamped on every saved record." `buildOrderCatalog` sets it from `data.source.patch`; `checkSaveBuildRequest` (saved and named builds) and `createBuildSetReply`/`buildSetReply` (sets) stamp it.
- `saved-builds.ts` `storedDataPatchSchema`: "Schema of a stored game patch label; records saved before the server stamped it have none." `z.string().min(1).max(32).optional()`.
- `saved-builds.ts` `savedBuildSchema`: "... the game patch it was saved on, absent on records saved before the server stamped it". `checkSaveBuildRequest` sets `dataPatch`; the field is optional.
- `saved-builds.ts` `SaveBuildRequest`: "a saved build without its version or the patch the server stamps". `Omit<SavedBuild, 'version' | 'dataPatch'>`.
- `saved-builds.ts` `savedBuildId`: "so the same build saved on the same game patch gets the same id". It hashes `JSON.stringify(record)`, which includes `dataPatch`.
- `saved-builds.ts` `checkSaveBuildRequest`: "The record carries the catalog's game patch as its last key, and a dataPatch in the body is ignored". The record literal lists `dataPatch: catalog.dataPatch` last and reads no body `dataPatch`.
- `build-sets.ts` `storedBuildSetSchema`: "the game patch of its last create or update, absent on sets stored before the server stamped it". `build-sets-routes.ts` create and PUT set it; the field is optional.
- `build-sets-routes.ts` `createBuildSetReply`: "stores revision 1 stamped with deps.dataPatch"; `buildSetReply`: "a PUT ... stamps deps.dataPatch". Lines 53 and 70.
- `openapi.json` `SavedBuild.dataPatch`: "The game patch of the data the build was saved on. The server sets it from its game data on every save, create and update, and a rename keeps it; a request never sends it. Records saved before the server recorded the patch omit it." `checkSaveBuildRequest` (POST /builds, named create, named PUT); rename change is `{ buildOrder }` only.
- `openapi.json` `BuildSet.dataPatch`: "The game patch of the data at the set's last create or update. The server sets it from its game data; a request never sends it. Sets stored before the server recorded the patch omit it." `build-sets-routes.ts` lines 53, 70; `buildSetRequestSchema` is strict.
- `openapi.json` saveBuild description: "Validates a build order, records the game patch of the server's data on it as dataPatch, and stores it under a content-addressed id, so saving the same build again on the same game patch returns the same id." `saveBuildReply` uses `savedBuildId(checked.record)`.
- `docs/aoe4-build-order.md` Patch policy: "Simulation always uses the current data; there are no older snapshots to run a build on. Saved builds, named builds and build sets record the patch of the data they were saved on (`dataPatch`, from the snapshot's `source.patch`), so a record can tell which patch it was made on; records saved before this was recorded have none." `loadGameData('english')` is the only data; the stamp sites above.
- `docs/aoe4-build-order-format.md` Builds routes: "The stored record carries `dataPatch`, the patch of the server's game data (`source.patch` of the snapshot), as its last key; a `dataPatch` in the request body is ignored. `GET` returns it, and omits it for a build saved before records carried it." and "The id is content-addressed over the record, patch included, so saving the same build again on the same patch returns the same id with 200 instead of 201, and saving it on another patch gives a new id." `checkSaveBuildRequest`, `readSavedBuild`, `savedBuildId`; tests `saved-builds.test.ts:194`, `builds-routes.test.ts:294`.
- Named builds routes: "It has `dataPatch` when the record does, and omits it for a build stored before records carried it." `readOrDeleteEditable` returns the parsed record; "A create and an update store `dataPatch`, the patch of the server's game data, as for saved builds, so an update moves the record to the current patch. A rename keeps the stored `dataPatch`, or its absence." and "changes only `buildOrder.name`, `revision` and `updatedAt` (not `dataPatch`)". `named-builds-routes.ts` lines 53, 64, 90-92.
- Build sets routes: "`dataPatch` is an unknown field in a request, so a body that carries it is a 400 too." `buildSetRequestSchema` strict; "A create and an update store `dataPatch`, the patch of the server's game data, on the set record; an update replaces the stored value. The members' own records are not touched." `build-sets-routes.ts` never reads or writes member records; "`GET` returns `{ version, name, members, revision, createdAt, updatedAt, dataPatch, id }` ... `dataPatch` is absent for a set stored before records carried it." `storedBuildSetSchema` minus `secretHash` plus `id`.
- `docs/aoe4-build-order-ui.md`: "The same content saved on the same game data patch returns the same link." `savedBuildId`.
- `data/aoe4-build-order/README.md` refresh step 5: "A refresh to another patch also re-derives the saved-build examples in `docs/api/openapi.json`, which the OpenAPI example tests in `lib/aoe4-build-order/saved-builds.test.ts` flag: every example `dataPatch` becomes the new patch, the `saved` record's `id` and the `created` and `exists` ids and paths become `savedBuildId` of that record without its `id`, and the `recordTooLarge` 413 byte counts become what `checkSaveBuildRequest` reports for the test's oversized request." `saved-builds.test.ts` "the OpenAPI saved-build examples" (lines 286, 292, 301).

## Pinned outputs

- `saved-builds.test.ts:292`: it does not pin a literal. It derives the id from the `saved` example (`vAjXAkXDzOf` today, for the request example stamped with `17.1.12388`).
- `saved-builds.test.ts:301`: it derives the byte count with `checkSaveBuildRequest` (90370 today).

## Mutation checks

Built from `at 852aff3b0613dc3726f14b19567152a186f98c2e cd17d8e9ab77e733` (final tip). The first run was `at 55bd84536b352aad4da2b6914bb3fbc02f68a626 71f89b9bfa4dcc46`. After it I edited three files: `builds-routes.test.ts:294` (renamed), `aoe4-gathered-resources.spec.ts:70` (new assertion; lines 71-72 shifted) and `aoe4-build-sets-api-contract.spec.ts:73` (name reverted, so it is no longer an item). I synced the scratch to those files and re-ran the breaks for the changed items (B14, B12d, A16, A17, A18) on the synced scratch. Every other item's line and text is unchanged between the two runs.

The checks ran in the `mutate-SGS-241` scratch (`checkout.sh scratch ... mutate-SGS-241 sgs-241-record-data-patch sgs-241-record-data-patch`). It was provisioned with `bash .../bin/link-node-modules.sh .` and `npm run acceptance:setup` through `run.sh`. A driver script applied each break, ran the named vitest files (JSON reporter) or Playwright spec files (JSON reporter), recorded the failing test and line, then ran `git checkout -- <file>` and `git diff --exit-code`. `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` before the scratch was created, and the same empty listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` after it was removed. They match. The scratch was removed with `checkout.sh remove`.

Break key (production `file:line` at the tip, the change; "alt" marks a rejected alternative written as a working implementation):

- B1 `schema.ts:223` `dataPatch: '17.1.12388'` (alt: a literal instead of `source.patch`)
- B2 `schema.ts:223` `dataPatch: data.source.commit`
- B26 `schema.ts:223` `dataPatch: '0.0.1'`
- B36 `schema.ts:223` `dataPatch: '17.0.12182'`
- B3 `saved-builds.ts:144` record without `dataPatch`
- B4 `saved-builds.ts:144` `dataPatch: typeof body.dataPatch === 'string' ? body.dataPatch : catalog.dataPatch` (alt: trust the client value)
- B5 `saved-builds.ts:141` `dataPatch` as the first record key (alt: not last)
- B6 `saved-builds.ts:69` hash `{ ...record, dataPatch: undefined }` (alt: id ignores the patch)
- B7 `saved-builds.ts:69` hash `JSON.stringify(record) + Math.random()`
- B8 `saved-builds.ts:18` drop `.min(1)`
- B9a `saved-builds.ts:18` `.max(DATA_PATCH_MAX_CHARS - 1)`
- B9b `saved-builds.ts:18` drop `.max`
- B10 `saved-builds.ts:18` `z.coerce.string()`
- B11 `saved-builds.ts:18` drop `.optional()` (alt: required field)
- B12f `saved-builds.ts:18` `.default('17.0.12182')` (alt: old records default to an older patch)
- B14 `saved-builds.ts:28` drop `dataPatch` from `savedBuildSchema` (base behaviour: key stripped)
- B13 `build-sets.ts:53` drop `dataPatch` from `storedBuildSetSchema` (base behaviour)
- B18 `build-sets.ts:39` add `dataPatch: z.string().optional()` to `buildSetRequestSchema` (alt: request accepts the field)
- B35 `build-sets.ts:81` message `'request body: unknown field'` (no key named)
- B15 `build-sets-routes.ts:53` create without `dataPatch: deps.dataPatch`
- B16 `build-sets-routes.ts:70` `() => checked.record` (alt: PUT keeps the stored patch)
- B17 `build-sets-routes.ts:70` `() => ({ dataPatch: deps.dataPatch })`
- SB3 `build-sets-routes.ts:63` malformed id answers `{ error: 'malformed build set id' }`
- B19 `named-builds-routes.ts:91` rename adds `dataPatch: '17.1.12388'` (alt: rename re-stamps)
- B19b `named-builds-routes.ts:91` rename adds `dataPatch: ''`
- B20 `named-builds-routes.ts:91` rename adds `dataPatch: undefined`
- B12d `builds-routes.ts:89` body `{ ...parsed.data, dataPatch: parsed.data.dataPatch, id }`
- BA1 `builds-routes.ts:89` body renames `buildOrder.name`
- BA2 `builds-routes.ts:89` body `durationSeconds + 1`
- BA3 `builds-routes.ts:89` body `version: 2`
- BA4 `builds-routes.ts:89` body reversed id
- B34 `builds-routes.ts:194` `const shown = read.stored` (secretHash kept)
- B12e `builds-routes.ts:198` body adds `dataPatch: shown.dataPatch`
- SB1 `builds-routes.ts:198` body `createdAt: undefined`
- SB2 `builds-routes.ts:198` body `id: req.id.toLowerCase()`
- B21b `builds-routes.ts:230` `if (req.revision === req.revision)` (every write 412)
- B21 `builds-routes.ts:236` `revision + 2`
- B33 `build-store.ts:88` memory replace drops the write
- B22 `build-sets/index.ts:14` `method: 'GET'`
- B24a `build-sets/index.ts:15` `dataPatch: '17.1.12388'` (alt: literal)
- B24c `build-sets/index.ts:15` `dataPatch: '17.0.12182'`
- B23 `build-sets/[id].ts:20` `ifMatch: undefined`
- B24b `build-sets/[id].ts:25` `dataPatch: '17.1.12388'` (alt: literal)
- D1 `openapi.json:2289` delete the `saved` example `dataPatch`
- D2 `openapi.json:2289` `saved` example `dataPatch: "17.0.12182"` (ticket-mandated)
- D3 `openapi.json:2041` `created` id `Mp3W3nzWigC` (ticket-mandated)
- D3b `openapi.json:2023` `exists` path `?b=Mp3W3nzWigC`
- D3c `openapi.json:2290` `saved` id `Mp3W3nzWigC`
- D4 `openapi.json:3082` named PUT `recordTooLarge` back to 90345
- A1 `openapi.json:5` version `2.8.0`
- A2 `openapi.json:6639` `SavedBuild.required` += `dataPatch` (alt: required)
- A3 `openapi.json:6639` delete `SavedBuild.properties.dataPatch`
- A4 `openapi.json:6639` `SavedBuild.dataPatch.maxLength` 64
- A5 `openapi.json:6619` `SaveBuildRequest.properties.dataPatch` added
- A6 `openapi.json:6871` `BuildSet.required` += `dataPatch` (alt: required)
- A7 `openapi.json:6871` `BuildSet.dataPatch.minLength` 0
- A8 `openapi.json:6845` `BuildSetRequest` gains and requires `dataPatch`
- A9 `openapi.json:6639` `SavedBuild.additionalProperties: false`
- A10 `openapi.json:6668` `SavedBuildWithId.allOf[1].required: []`
- A11 `openapi.json:6668` `SavedBuildWithId.unevaluatedProperties: true`
- A12 `openapi.json` delete path `/api/aoe4-build-order/build-sets`
- A13 `openapi.json` delete path `/api/aoe4-build-order/named-builds/{id}`
- A14 `openapi.json:11` `runFight` operationId `""`
- A15 `openapi.json:11` `runFight` operationId `simulateBuildOrder`
- A16 `openapi.json:5407` `SimulationResult.required: ["times"]`
- A17 `openapi.json:5407` delete `gathered.properties.stone`
- A18 `openapi.json:5407` `SimulationResult.additionalProperties: true`
- A19 `openapi.json:5948` `BuildOrderIssue.required` += `suggestion`
- A20 `openapi.json:5948` `suggestion.type: "number"`
- NC1 `openapi.json:6806` `NamedBuild.allOf[1].required` += `extra`
- NC2 `openapi.json:6806` `NamedBuild.unevaluatedProperties: true`

| item | kind | break | failing assertion |
|---|---|---|---|
| acceptance/aoe4-build-sets-api-contract.spec.ts:79 | assertion | A6 (alt: dataPatch required) | aoe4-build-sets-api-contract.spec.ts:79 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:83 | assertion | A7 | aoe4-build-sets-api-contract.spec.ts:83 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:84 | assertion | A8 | aoe4-build-sets-api-contract.spec.ts:84 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:113 | assertion | B15; B24c | aoe4-build-sets-api-contract.spec.ts:113 |
| acceptance/aoe4-build-sets-behavior.spec.ts:101 | test | B15 | aoe4-build-sets-behavior.spec.ts:106 |
| claim row of :101 "returns the stored fields" | claim | SB1 | aoe4-build-sets-behavior.spec.ts:106 |
| claim row of :101 "game patch" | claim | B24c | aoe4-build-sets-behavior.spec.ts:107 |
| claim row of :101 "id" | claim | SB2 | aoe4-build-sets-behavior.spec.ts:107 |
| claim row of :101 "with no secret hash" | claim | B34 | aoe4-build-sets-behavior.spec.ts:106 |
| claim row of :101 "an unknown or malformed id is the same 404" | claim | SB3 | aoe4-build-sets-behavior.spec.ts:113 |
| acceptance/aoe4-build-sets-behavior.spec.ts:106 | assertion | B15 | aoe4-build-sets-behavior.spec.ts:106 |
| acceptance/aoe4-build-sets-behavior.spec.ts:107 | assertion | B24c | aoe4-build-sets-behavior.spec.ts:107 |
| acceptance/aoe4-builds-api-contract.spec.ts:27 | test | A1 | aoe4-builds-api-contract.spec.ts:28 |
| claim row of :27 "is version 2.9.0" | claim | A1 | aoe4-builds-api-contract.spec.ts:28 |
| claim row of :27 "documents exactly the route files" | claim | A12 | aoe4-builds-api-contract.spec.ts:29 |
| acceptance/aoe4-builds-api-contract.spec.ts:28 | assertion | A1 | aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-builds-api-contract.spec.ts:58 | test | A2 | aoe4-builds-api-contract.spec.ts:61 |
| claim row of :58 "SavedBuild is open" | claim | A9 | aoe4-builds-api-contract.spec.ts:59 |
| claim row of :58 "requires every property but the optional dataPatch" | claim | A2 (alt: dataPatch required) | aoe4-builds-api-contract.spec.ts:61 |
| claim row of :58 "the optional dataPatch" (property present) | claim | A3 | aoe4-builds-api-contract.spec.ts:60 |
| claim row of :58 "SavedBuildWithId composes it with a required id" | claim | A10 | aoe4-builds-api-contract.spec.ts:64 |
| claim row of :58 "and is closed" | claim | A11 | aoe4-builds-api-contract.spec.ts:68 |
| acceptance/aoe4-builds-api-contract.spec.ts:60 | assertion | A3 | aoe4-builds-api-contract.spec.ts:60 |
| acceptance/aoe4-builds-api-contract.spec.ts:61 | assertion | A2 | aoe4-builds-api-contract.spec.ts:61 |
| acceptance/aoe4-builds-api-contract.spec.ts:62 | assertion | A4 | aoe4-builds-api-contract.spec.ts:62 |
| acceptance/aoe4-builds-api-contract.spec.ts:63 | assertion | A5 | aoe4-builds-api-contract.spec.ts:63 |
| acceptance/aoe4-builds-api.spec.ts:41 | test | B3 | aoe4-builds-api.spec.ts:48 |
| claim row of :41 "the saved order" | claim | BA1 | aoe4-builds-api.spec.ts:47 |
| claim row of :41 "duration" | claim | BA2 | aoe4-builds-api.spec.ts:48 |
| claim row of :41 "with the version" | claim | BA3 | aoe4-builds-api.spec.ts:46 (expectValid, raised in openapi-schemas.ts:28) |
| claim row of :41 "game patch" | claim | B3 | aoe4-builds-api.spec.ts:48 |
| claim row of :41 "and id" | claim | BA4 | aoe4-builds-api.spec.ts:48 |
| acceptance/aoe4-builds-api.spec.ts:48 | assertion | B3 | aoe4-builds-api.spec.ts:48 |
| acceptance/aoe4-gathered-resources.spec.ts:67 | test | A1 | aoe4-gathered-resources.spec.ts:69 |
| claim row of :67 "a documented ... property" | claim | A17 | aoe4-gathered-resources.spec.ts:72 |
| claim row of :67 "required property" | claim | A16 | aoe4-gathered-resources.spec.ts:71 |
| claim row of :67 "of the closed SimulationResult" | claim | A18 | aoe4-gathered-resources.spec.ts:70 |
| claim row of :67 "at version 2.9.0" | claim | A1 | aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-gathered-resources.spec.ts:69 | assertion | A1 | aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-gathered-resources.spec.ts:70 | assertion | A18 | aoe4-gathered-resources.spec.ts:70 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:30 | test | A1 | aoe4-named-builds-api-contract.spec.ts:31 |
| claim row of :30 "is version 2.9.0" | claim | A1 | aoe4-named-builds-api-contract.spec.ts:31 |
| claim row of :30 "has both named-builds paths" | claim | A13 | aoe4-named-builds-api-contract.spec.ts:33 |
| claim row of :30 "every operationId is non-empty" | claim | A14 | aoe4-named-builds-api-contract.spec.ts:35 |
| claim row of :30 "and unique" | claim | A15 | aoe4-named-builds-api-contract.spec.ts:36 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:31 | assertion | A1 | aoe4-named-builds-api-contract.spec.ts:31 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:121 | test | B3 | aoe4-named-builds-api-contract.spec.ts:126 |
| claim row of :121 "a real GET validates as NamedBuild" | claim | NC1 | aoe4-named-builds-api-contract.spec.ts:124 (expectValid, raised in openapi-schemas.ts:28) |
| claim row of :121 "with the game patch" | claim | B3 | aoe4-named-builds-api-contract.spec.ts:126 |
| claim row of :121 "and not with an added property" | claim | NC2 | aoe4-named-builds-api-contract.spec.ts:125 (expectInvalid, raised in openapi-schemas.ts:32) |
| acceptance/aoe4-named-builds-api-contract.spec.ts:126 | assertion | B3 | aoe4-named-builds-api-contract.spec.ts:126 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 | test | A1 | aoe4-simulate-api-issue-shape.spec.ts:16 |
| claim row of :13 "suggestion is an optional" | claim | A19 | aoe4-simulate-api-issue-shape.spec.ts:15 |
| claim row of :13 "string property" | claim | A20 | aoe4-simulate-api-issue-shape.spec.ts:14 |
| claim row of :13 "the document version is 2.9.0" | claim | A1 | aoe4-simulate-api-issue-shape.spec.ts:16 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 | assertion | A1 | aoe4-simulate-api-issue-shape.spec.ts:16 |
| lib/aoe4-build-order/build-sets-api.test.ts:67 | test | B15 | build-sets-api.test.ts:76 |
| claim row of :67 "the English catalog's patch" | claim | B24a (alt: literal) | build-sets-api.test.ts:76 |
| claim row of :67 "on a create through index" | claim | B15 | build-sets-api.test.ts:76 |
| claim row of :67 "and on a PUT through [id]" | claim | B24b (alt: literal); B16 | build-sets-api.test.ts:82 |
| lib/aoe4-build-order/build-sets-api.test.ts:74 | assertion | B22 | build-sets-api.test.ts:74 |
| lib/aoe4-build-order/build-sets-api.test.ts:76 | assertion | B24a | build-sets-api.test.ts:76 |
| lib/aoe4-build-order/build-sets-api.test.ts:81 | assertion | B23; B21b | build-sets-api.test.ts:81 |
| lib/aoe4-build-order/build-sets-api.test.ts:82 | assertion | B24b; B16 | build-sets-api.test.ts:82 |
| lib/aoe4-build-order/build-sets-routes.test.ts:147 | assertion | B15 | build-sets-routes.test.ts:147 (all 3 rows) |
| lib/aoe4-build-order/build-sets-routes.test.ts:430 | test | B16 | build-sets-routes.test.ts:434 (both rows) |
| claim row of :430 "a set with an older patch / no patch" (rows) | claim | B16 | build-sets-routes.test.ts:434 (each row) |
| claim row of :430 "stores deps.dataPatch" | claim | B16 (alt: PUT keeps the stored patch) | build-sets-routes.test.ts:434 |
| claim row of :430 "and the request name and members" | claim | B17 | build-sets-routes.test.ts:434 |
| lib/aoe4-build-order/build-sets-routes.test.ts:433 | assertion | B21b | build-sets-routes.test.ts:433 |
| lib/aoe4-build-order/build-sets-routes.test.ts:434 | assertion | B16 | build-sets-routes.test.ts:434 |
| lib/aoe4-build-order/build-sets-routes.test.ts:437 | test | B13 | build-sets-routes.test.ts:440 |
| claim row of :437 "a set with an older patch" (row) | claim | B13 | build-sets-routes.test.ts:440 |
| claim row of :437 "a set with no patch" (row) | claim | B12e; B12f | build-sets-routes.test.ts:440 |
| claim row of :437 "returns exactly its stored fields" | claim | B13 | build-sets-routes.test.ts:440 |
| claim row of :437 "but secretHash" | claim | B34 | build-sets-routes.test.ts:440 (both rows) |
| lib/aoe4-build-order/build-sets-routes.test.ts:440 | assertion | B13; B12e | build-sets-routes.test.ts:440 |
| lib/aoe4-build-order/build-sets-routes.test.ts:443 | test | B18 | build-sets-routes.test.ts:448 |
| claim row of :443 "with 400" | claim | B18 (alt: request accepts dataPatch) | build-sets-routes.test.ts:448 |
| claim row of :443 "naming the unknown field" | claim | B35 | build-sets-routes.test.ts:448 (both rows) |
| lib/aoe4-build-order/build-sets-routes.test.ts:444 | row (POST) | B18 | build-sets-routes.test.ts:448 |
| lib/aoe4-build-order/build-sets-routes.test.ts:445 | row (PUT) | B18 | build-sets-routes.test.ts:448 |
| lib/aoe4-build-order/build-sets-routes.test.ts:448 | assertion | B18 | build-sets-routes.test.ts:448 |
| lib/aoe4-build-order/builds-routes.test.ts:187 | test | B3 | builds-routes.test.ts:191 |
| claim row of :187 "stores the catalog's patch on the record" | claim | B3 | builds-routes.test.ts:191 |
| lib/aoe4-build-order/builds-routes.test.ts:190 | assertion | B2 | builds-routes.test.ts:190 |
| lib/aoe4-build-order/builds-routes.test.ts:191 | assertion | B3 | builds-routes.test.ts:191 |
| lib/aoe4-build-order/builds-routes.test.ts:294 | test | B14 | builds-routes.test.ts:301 |
| claim row of :294 "returns exactly the fields and the id" | claim | B14; B12d | builds-routes.test.ts:301 |
| lib/aoe4-build-order/builds-routes.test.ts:295 | row (older patch) | B14 (base behaviour: key stripped) | builds-routes.test.ts:301 |
| lib/aoe4-build-order/builds-routes.test.ts:296 | row (no patch) | B12d; B12f | builds-routes.test.ts:301 |
| lib/aoe4-build-order/builds-routes.test.ts:301 | assertion | B14 | builds-routes.test.ts:301 |
| lib/aoe4-build-order/named-builds-routes.test.ts:805 | test | B3 | named-builds-routes.test.ts:809 |
| claim row of :805 "stores the catalog's patch on create" | claim | B3 | named-builds-routes.test.ts:809 |
| lib/aoe4-build-order/named-builds-routes.test.ts:808 | assertion | B2 | named-builds-routes.test.ts:808 |
| lib/aoe4-build-order/named-builds-routes.test.ts:809 | assertion | B3 | named-builds-routes.test.ts:809 |
| lib/aoe4-build-order/named-builds-routes.test.ts:812 | test | B3 | named-builds-routes.test.ts:816 (both rows) |
| claim row of :812 "a record with an older patch / no patch" (rows) | claim | B3 | named-builds-routes.test.ts:816 (each row) |
| claim row of :812 "stores the catalog's patch" | claim | B3 | named-builds-routes.test.ts:816 |
| claim row of :812 "at the next revision" | claim | B21 | named-builds-routes.test.ts:816 |
| lib/aoe4-build-order/named-builds-routes.test.ts:814 | assertion | B33 | named-builds-routes.test.ts:814 |
| lib/aoe4-build-order/named-builds-routes.test.ts:815 | assertion | B21b | named-builds-routes.test.ts:815 |
| lib/aoe4-build-order/named-builds-routes.test.ts:816 | assertion | B3; B21 | named-builds-routes.test.ts:816 |
| lib/aoe4-build-order/named-builds-routes.test.ts:819 | test | B19 | named-builds-routes.test.ts:825 |
| claim row of :819 "a record with an older patch" (row) "keeps it as stored" | claim | B20; B14 | named-builds-routes.test.ts:825 |
| claim row of :819 "a record with no patch" (row) "keeps it as stored" | claim | B19 (alt: rename re-stamps); B19b (empty value) | named-builds-routes.test.ts:825 |
| lib/aoe4-build-order/named-builds-routes.test.ts:821 | assertion | B36 | named-builds-routes.test.ts:821 |
| lib/aoe4-build-order/named-builds-routes.test.ts:822 | assertion | B21b | named-builds-routes.test.ts:822 |
| lib/aoe4-build-order/named-builds-routes.test.ts:824 | assertion | B21 | named-builds-routes.test.ts:824 |
| lib/aoe4-build-order/named-builds-routes.test.ts:825 | assertion | B19b | named-builds-routes.test.ts:825 |
| lib/aoe4-build-order/named-builds-routes.test.ts:828 | test | B14 | named-builds-routes.test.ts:831 |
| claim row of :828 "a record with an older patch" (row) | claim | B14 | named-builds-routes.test.ts:831 |
| claim row of :828 "a record with no patch" (row) | claim | B12e; B12f | named-builds-routes.test.ts:831 |
| claim row of :828 "returns exactly the stored patch field" | claim | B12e | named-builds-routes.test.ts:831 |
| lib/aoe4-build-order/named-builds-routes.test.ts:831 | assertion | B14 | named-builds-routes.test.ts:831 |
| lib/aoe4-build-order/saved-builds.test.ts:186 | test | B3 | saved-builds.test.ts:190 |
| claim row of :186 "stamps the catalog patch" | claim | B3 | saved-builds.test.ts:190 |
| claim row of :186 "as the last key of the record json" | claim | B5 (alt: first key) | saved-builds.test.ts:191 |
| claim row of :186 "ignoring a dataPatch in the body" | claim | B4 (alt: trust the client) | saved-builds.test.ts:190 |
| lib/aoe4-build-order/saved-builds.test.ts:187 | assertion | B26 | saved-builds.test.ts:187 |
| lib/aoe4-build-order/saved-builds.test.ts:190 | assertion | B4 | saved-builds.test.ts:190 |
| lib/aoe4-build-order/saved-builds.test.ts:191 | assertion | B5 | saved-builds.test.ts:191 |
| lib/aoe4-build-order/saved-builds.test.ts:194 | test | B6 | saved-builds.test.ts:201 |
| claim row of :194 "the same id on one catalog patch" | claim | B7 | saved-builds.test.ts:200 |
| claim row of :194 "different ids on two" | claim | B6 (alt: id ignores the patch) | saved-builds.test.ts:201 |
| lib/aoe4-build-order/saved-builds.test.ts:200 | assertion | B7 | saved-builds.test.ts:200 |
| lib/aoe4-build-order/saved-builds.test.ts:201 | assertion | B6 | saved-builds.test.ts:201 |
| lib/aoe4-build-order/saved-builds.test.ts:286 | test | D2 | saved-builds.test.ts:289 |
| claim row of :286 "every example dataPatch the snapshot patch" | claim | D2 (ticket-mandated) | saved-builds.test.ts:289 |
| lib/aoe4-build-order/saved-builds.test.ts:288 | assertion | D1 | saved-builds.test.ts:288 |
| lib/aoe4-build-order/saved-builds.test.ts:289 | assertion | D2 | saved-builds.test.ts:289 |
| lib/aoe4-build-order/saved-builds.test.ts:292 | test | D3 | saved-builds.test.ts:297 |
| claim row of :292 "the saved example ... the id savedBuildId derives" | claim | D3c; B6 | saved-builds.test.ts:295 |
| claim row of :292 "the created ... example" | claim | D3 (ticket-mandated) | saved-builds.test.ts:297 |
| claim row of :292 "and exists examples" | claim | D3b | saved-builds.test.ts:297 (message `exists`) |
| lib/aoe4-build-order/saved-builds.test.ts:295 | assertion | D3c | saved-builds.test.ts:295 |
| lib/aoe4-build-order/saved-builds.test.ts:297 | assertion | D3 | saved-builds.test.ts:297 |
| lib/aoe4-build-order/saved-builds.test.ts:301 | test | D4 | saved-builds.test.ts:306 |
| claim row of :301 "the 413 examples the byte count" | claim | D4; B2 | saved-builds.test.ts:306 |
| lib/aoe4-build-order/saved-builds.test.ts:306 | assertion | D4 | saved-builds.test.ts:306 |
| lib/aoe4-build-order/saved-builds.test.ts:320 | test | B12f | saved-builds.test.ts:323 (3 rows) |
| claim row of :320 "parses" | claim | B11 (alt: required) | saved-builds.test.ts:322 (3 rows) |
| claim row of :320 "with no dataPatch key when it has none" | claim | B12f (alt: default an older patch) | saved-builds.test.ts:323 (3 rows) |
| lib/aoe4-build-order/saved-builds.test.ts:322 | assertion | B11 | saved-builds.test.ts:322 |
| lib/aoe4-build-order/saved-builds.test.ts:323 | assertion | B12f | saved-builds.test.ts:323 |
| lib/aoe4-build-order/saved-builds.test.ts:326 | test | B14; B13 | saved-builds.test.ts:329 |
| claim row of :326 "keeps the stored dataPatch 17.0.12182" (saved, named / set rows) | claim | B14 / B13 | saved-builds.test.ts:329 |
| claim row of :326 "keeps the stored dataPatch" 32 characters (3 rows) | claim | B9a | saved-builds.test.ts:329 |
| lib/aoe4-build-order/saved-builds.test.ts:329 | assertion | B9a | saved-builds.test.ts:329 |
| lib/aoe4-build-order/saved-builds.test.ts:333 | test | B8 | saved-builds.test.ts:337 |
| claim row of :333 "fails to parse with the stored dataPatch \"\"" (3 rows) | claim | B8 | saved-builds.test.ts:337 |
| claim row of :333 "... 33 characters" (3 rows) | claim | B9b | saved-builds.test.ts:337 |
| claim row of :333 "... 17" (3 rows) | claim | B10 | saved-builds.test.ts:337 |
| lib/aoe4-build-order/saved-builds.test.ts:336 | assertion | B11 | saved-builds.test.ts:336 |
| lib/aoe4-build-order/saved-builds.test.ts:337 | assertion | B8 | saved-builds.test.ts:337 |
| lib/aoe4-build-order/schema.test.ts:1063 | test | B1 | schema.test.ts:1066 |
| claim row of :1063 "takes dataPatch from the data source patch" | claim | B1 (alt: literal); B2 | schema.test.ts:1066; schema.test.ts:1064 |
| lib/aoe4-build-order/schema.test.ts:1064 | assertion | B2 | schema.test.ts:1064 |
| lib/aoe4-build-order/schema.test.ts:1066 | assertion | B1 | schema.test.ts:1066 |

Breaks tried and dropped as not failing anything: `.optional().transform((value) => value)` and `z.preprocess` on the patch schema. Zod 4 leaves an absent optional key absent under both, so they are not real alternatives. `z.union([..., z.undefined()])` fails 322 (makes the key required). The row for 323 uses B12f instead.

## Stages

- codegen: not set.
- build (`link-node-modules.sh . && npx next build`): passed.
- lint (`npx tsc --noEmit && npm run lint:dup`): tsc clean, jscpd 0 clones; rerun at the final tip.
- unit (`npm test`): passed at the final tip.
- `git diff --stat origin/main`: 24 files. Every file is named in Scope or is a test, spec or doc that a Scope rule covers. No tool-made changes; `.builds-local`/`test-results` are ignored.
- Nothing left running: Playwright's webServer stopped after each run, and the only port that listens is the sandbox proxy (3128).

## Invariant check

- A1 (game numbers from versioned data): upheld. The patch label comes from `english.json` `source.patch` through `buildOrderCatalog`; no number is written into code. The OpenAPI example patch is tied to the file by a unit test.
- A2 (resources never go negative): untouched; no simulation input or result changes.
- A3 (same input gives same timings): untouched. The stamp is not a simulation input, and the saved-build id stays deterministic within one patch (`saved-builds.test.ts:194`).
- S3: no new numeric input; `dataPatch` is a server-set string capped at 32 characters on read.

## Unverified assumptions added

None. The tests use the real zod, the real memory/file stores and the real catalog. `build-sets-api.test.ts` mocks `english-catalog` only to tell the catalog's value from a literal.

## Defects fixed in code this ticket changes

- `docs/api/openapi.json` `recordTooLarge` 413 examples on `POST /builds`, `POST /named-builds` and `PUT /named-builds/{id}` said `90345 bytes`. Stamping the patch makes the record 25 bytes longer, so the live comparison in `acceptance/aoe4-builds-api-contract.spec.ts` "the 413 example equals the real response" would have failed. The ticket did not list it. Updated to `90370`, and covered by `saved-builds.test.ts:301`, which ties all three to `checkSaveBuildRequest`, so a refresh to a patch of another length is also flagged. The data README refresh step names it.
- The `saveBuild` operation description said saving the same build again returns the same id. That is now true only within one patch, so it was reworded (Doc claims above).

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 852aff3b0613dc3726f14b19567152a186f98c2e
