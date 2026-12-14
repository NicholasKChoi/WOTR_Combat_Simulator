# SGS-241: Record the game patch on saved builds, named builds and sets; OpenAPI 2.9.0

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M15
- **Priority**: high
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator: A1, A2, A3 (the change touches `lib/aoe4-build-order/**`, `pages/api/aoe4-build-order/**`; it adds a patch label to records and changes no simulation input or result)
- **Unverified assumptions**: none
- **LOC estimate**: 80 (`schema.ts` catalog field and its builder, `saved-builds.ts` schema field and stamp, `build-sets.ts` schema field, `build-sets-routes.ts` deps and two record writes, two set route files; tests, OpenAPI and docs excluded)
- **Depends on**: none
- **On merge**: none
- **Source**: design/M15.md Contracts (`dataPatch`) and Criteria map M15.3, M15.4 (old records keep opening), M15.5 (OpenAPI, format doc, record unit tests); plans/M15-20261214.md outline C

## Context

The page and API never say which game patch a saved build was made on, so a link saved on 17.0 and opened after a data refresh reads as if it were current. This ticket makes the server stamp the catalog's patch on every saved build, named build and set record it writes (an optional field, so every old record still parses), and documents it as OpenAPI 2.9.0; the page-side patch line and older-patch notice are a later ticket.

## Scope

All in `aoe4-build-order`. Design names are exact: `BuildOrderCatalog.dataPatch`, record field `dataPatch`, set route `deps.dataPatch`.

1. `lib/aoe4-build-order/schema.ts`: `BuildOrderCatalog` gains a required `dataPatch: string`, set by `buildOrderCatalog(data)` from `data.source.patch`. Every caller goes through `buildOrderCatalog` today (no hand-built catalog literal at the base), so only a test fixture that builds a catalog by hand adds the field.
2. `lib/aoe4-build-order/saved-builds.ts`:
   - `savedBuildSchema` gains `dataPatch: z.string().min(1).max(32).optional()`. `storedNamedBuildSchema` (extends it) inherits it, and the client parse schemas that derive from these schemas (`named-build-client.ts`, `build-set-client.ts`, `saved-build-loader.ts`) accept it with no edit.
   - `checkSaveBuildRequest(body, catalog)` puts `dataPatch: catalog.dataPatch` as the last key of `record`, before `JSON.stringify`, the byte-size check and `savedBuildId`, so the content-addressed id differs across patches and is the same within one. A `dataPatch` in the request body is ignored (the record is built from named fields).
   - `SaveBuildRequest` (`Omit<SavedBuild, 'version'>`) must not offer `dataPatch`: requests never carry it.
3. `lib/aoe4-build-order/named-builds-routes.ts`: no logic change expected. Create and PUT store `checked.record`, which now carries the stamp; PATCH rename returns only `buildOrder`, so `{...stored, ...change(stored)}` in `writeNextRevision` keeps the stored `dataPatch` or its absence. Check this, do not re-stamp on rename.
4. `lib/aoe4-build-order/build-sets.ts`: `storedBuildSetSchema` gains the same optional `dataPatch` field. `buildSetRequestSchema` stays a strict object without it, so a set request body that carries `dataPatch` is still a 400 `unknown field`. `BuildSet` and `StoredBuildSet` types follow from the schema.
5. `lib/aoe4-build-order/build-sets-routes.ts`: `createBuildSetReply` and `buildSetReply` gain `deps.dataPatch: string`; create stores it in the record and a PUT replaces the stored value with it (a PUT re-stamps, members' own patches are untouched because the routes never read members). `pages/api/aoe4-build-order/build-sets/index.ts` and `[id].ts` pass `englishCatalog().dataPatch`.
6. GET replies (`GET /builds/{id}`, `GET /named-builds/{id}`, `GET /build-sets/{id}`) return `dataPatch` when the record has it and omit the key otherwise; the existing `safeParse` on read already does this once the schemas have the field. A stored `dataPatch` that is not a string, is empty, or is over 32 characters fails `safeParse` and is the existing 500 for a corrupt record.
7. `SAVED_BUILD_VERSION` and `BUILD_SET_VERSION` stay 1.
8. `docs/api/openapi.json`: `info.version` becomes 2.9.0. Add an optional `dataPatch` (string, `minLength` 1, `maxLength` 32, a description saying it is set by the server from the game data patch and that older records omit it) to `SavedBuild` (so `NamedBuild` and `SavedBuildWithId`, which compose it, accept it) and to the closed `BuildSet`. `SaveBuildRequest`, `BuildSetRequest` and the create and update responses do not gain it. It must be in the same diff because `NamedBuild`, `BuildSet` and `SavedBuildWithId` are closed and the live contract specs validate GET replies against them.
9. Acceptance specs pinned to the version: `acceptance/aoe4-builds-api-contract.spec.ts`, `aoe4-named-builds-api-contract.spec.ts`, `aoe4-simulate-api-issue-shape.spec.ts` and `aoe4-gathered-resources.spec.ts` (including its test title) move to 2.9.0. Also examples of specs this change makes untrue, to be found by searching for the assertion shape rather than this list: the builds contract spec's "SavedBuild ... requires every property" check (`required` equals all property keys) and the build-sets contract spec's same check on `BuildSet` (the `SET_SCHEMAS` loop) become "every property except `dataPatch` is required, and `dataPatch` is optional". The live named-build and build-set contract specs that GET a freshly created record and `expectValid` it also assert the reply's `dataPatch` equals the patch in `data/aoe4-build-order/aoe4world/english.json` `source.patch` (read from the file, not a literal).
10. Docs made untrue (name each, the implementer writes the replacement against the code):
    - `docs/aoe4-build-order.md` "Patch policy": "There is no per-patch support" no longer holds without qualification; records now carry the patch they were saved on, while simulation still uses only the current data.
    - `docs/aoe4-build-order-format.md`: Builds routes ("The id is content-addressed, so saving the same build again returns the same id": true only within one patch); Named builds routes (GET body, update re-stamps, rename keeps); Build sets routes (the `GET` field list `{ version, name, members, revision, createdAt, updatedAt, id }`, create and update stamp, a request carrying `dataPatch` is a 400 as for any unknown field); Storage if it describes record contents.
    - Code comments at the seam: the `savedBuildId` doc comment ("so the same build gets the same id"), the `savedBuildSchema` and `storedBuildSetSchema` doc comments, and the header of `build-sets-routes.ts` / handler doc comments if they list the record fields.
    - `lib/aoe4-build-order/README.md` `saved-builds.ts` entry only if it lists record fields.
11. Tests to edit by rule, not list: every test that pins a whole stored record, a reply body, a content-addressed id computed for a fixed build, or a route's `deps` (examples: `saved-builds.test.ts`, `builds-routes.test.ts`, `named-builds-routes.test.ts`, `build-sets-routes.test.ts`, `build-sets-api.test.ts`; `build-sets-routes.test.ts` has a stored-record `toStrictEqual` after create and takes `deps` without `dataPatch`) gets the new expected value; any other test keeps its assertions. The implementer lists every test it edits.

**Out of scope:** the page: `DataPatchLine`, `OlderPatchNotice`, `olderPatchSaves`, `LoadedVersion` or `OpenSet` changes, the results patch line (a later M15 ticket); refreshing the snapshot to 17.1; the cost-key guard; a `dataPatch` on the simulate response; versioned snapshots or re-simulating an old save on its own patch; migrating existing stored records.

## Diagrams

Single-component change outside the core control loop; no diagram required.

## Acceptance criteria

- [ ] `buildOrderCatalog(data).dataPatch` equals `data.source.patch` for the shipped English data (unit test; the base catalog has no such field).
- [ ] `checkSaveBuildRequest` returns a record whose `dataPatch` is the catalog's patch and is the last key of the record's JSON text, even when the request body carries a different `dataPatch`; the saved-build id is equal for one build under the same catalog patch and different under two catalog patches (unit tests with two catalogs differing only in `dataPatch`).
- [ ] A stored saved build, named build and set parse with and without `dataPatch`, and the parsed result of a record without it has no `dataPatch` key; a stored `dataPatch` that is empty, over 32 characters, or not a string fails `safeParse` for each of the three schemas (unit tests; at the base the unknown key is stripped, so the invalid cases wrongly parse).
- [ ] `POST /builds` stores a record carrying the catalog's patch; named-build create stores it; named-build PUT of a stored record that has an older patch, and of one with no patch, stores the current catalog patch and bumps the revision (route unit tests over the memory store).
- [ ] Named-build PATCH rename keeps a stored older `dataPatch` unchanged and leaves a record with none still without the field (a test fails if rename re-stamps the current patch or adds an empty value).
- [ ] Set create stores `deps.dataPatch`; set PUT of a stored set with an older patch or none stores `deps.dataPatch` and changes nothing about `members` beyond the request; a set request body that carries `dataPatch` is still a 400 naming the unknown field, so the field is not in `buildSetRequestSchema` (route unit tests; this last case guards a break the stored-schema change could introduce).
- [ ] GET of a saved build, named build and set that has a `dataPatch` returns it, and GET of one without returns a body with no `dataPatch` key (route unit tests, one stored record of each kind with and one without).
- [ ] The set API route files pass the English catalog's `dataPatch` to the route functions (a `build-sets-api.test.ts` case that creates through the route files and reads the stored record's `dataPatch`, which fails if a route file passes nothing or a literal).
- [ ] `docs/api/openapi.json` has `info.version` 2.9.0; `SavedBuild` and `BuildSet` each have an optional `dataPatch` of type string with `minLength` 1, `maxLength` 32 and a non-empty description, not listed in `required`; `SaveBuildRequest` and `BuildSetRequest` have no such property (the updated contract acceptance specs assert this).
- [ ] The four pinned acceptance specs assert 2.9.0, and the live named-build and build-set contract specs validate a freshly created record's GET reply against the closed `NamedBuild` and `BuildSet` schemas with `dataPatch` equal to the `english.json` `source.patch`.
- [ ] Record `version` stays 1 for saved builds and sets, and a record stored before this change (no `dataPatch`) still opens through GET (unit test with such a stored fixture).
- [ ] `docs/aoe4-build-order.md` "Patch policy" and the `docs/aoe4-build-order-format.md` sections named in Scope no longer claim there is no per-patch information on records or that GET returns the old field list; review reads each against the code.
- [ ] `npx tsc --noEmit` passes, so a missed `deps.dataPatch` or a fixture catalog without the field is a type error.
- [ ] No INVARIANTS.md regressions

## Open questions

none
