# SGS-221: Add the build set record, store methods and build-sets API (OpenAPI 2.8.0)

- **Type**: Feature
- **Component**: aoe4-build-order
- **Milestone**: M14
- **Priority**: high
- **Risk**: high
- **Invariants**: AoE4 Build Order Simulator A1, A2, A3 (Scope paths under `lib/aoe4-build-order/**` and `pages/api/aoe4-build-order/**` match their `Paths:`; none of them is changed: no game number, no resource spend, no simulation output)
- **Unverified assumptions**: `@vercel/blob` `put` with `ifMatch` compares against the strong etag that a fresh `get` (`useCache: false`, `accept-encoding: identity`) returns, so a set write after a set read swaps only an unchanged blob; `del` of an absent key throws `BlobNotFoundError` (so `deleteSet` resolves for an absent set); a `put` with `allowOverwrite: false` on an existing key fails and `head` then finds it. Unit tests drive a fake; only `blob-build-store.live.test.ts` (`BLOB_LIVE=1`) reaches a real store, and the named-build path already rests on the same three behaviors; Next's pages API body parser (next 16.4.6, `api-utils/node/parse-body.js` `parseBody`, sent by `sendError`) answers a body over the route's `bodyParser.sizeLimit` with status 413 and the plain-text body `Body exceeded 16kb limit` before the handler runs, and a body that is not valid JSON with a plain-text 400 `Invalid JSON`; unit tests call the reply functions and never reach the parser, so only the acceptance requests under `next dev` exercise it (production runs the same parser code)
- **LOC estimate**: 300 (build-sets.ts ~110, build-sets-routes.ts ~110, generic write path extracted into builds-routes.ts ~40, store methods in build-store.ts and blob-build-store.ts ~50; business logic only, tests, OpenAPI JSON and docs excluded)
- **Depends on**: none
- **On merge**: CONTEXT.md Key surfaces: add the `build-sets` routes (`createBuildSet`, `getBuildSet`, `updateBuildSet`, `deleteBuildSet`) with their handlers in `lib/aoe4-build-order/build-sets-routes.ts`
- **Source**: M14 criteria M14.1 and M14.4; `design/M14.md` Record and API, Behavior rules (POST set, GET set, PUT set, DELETE set, key `build-sets/<id>`); `plans/M14-20261201.md` outline A, Q1-Q3

Branch: `sgs-221-build-set-api`.

## Context

A build set is a server-backed record next to named builds: a name and 1-3 named-build ids, with its own random id, edit secret, revision and `?s=<id>` link. This ticket adds the record, the four `BuildStore` set methods, the four routes and the OpenAPI/doc changes; the browser client, My sets and page work are later tickets. The named-build write path (compare-and-swap, credential checks, 412 handling) sits in `named-builds-routes.ts` typed to `StoredNamedBuild`, so it is extracted into generic code in `builds-routes.ts` rather than copied (the review copy rule and `lint:dup` reject a copy).

## Scope

New files, written to the names in `design/M14.md` Record and API (the design's names are the contract):

- `lib/aoe4-build-order/build-sets.ts` (new; browser-safe, Web Crypto only, like `named-builds.ts`): `BUILD_SET_VERSION`, `BUILD_SET_MIN_MEMBERS`, `BUILD_SET_MAX_MEMBERS`, `BUILD_SET_MAX_BYTES` (4,096), `BUILD_SET_ID_PATTERN` (may alias `NAMED_BUILD_ID_PATTERN`), `buildSetRequestSchema` (strict, zod: trimmed name of 1 to `SAVED_NAME_MAX_CHARS` characters, 1-3 members each matching the named-build id pattern, no duplicates as a refinement), `storedBuildSetSchema`, the types `BuildSetRequest`, `StoredBuildSet`, `BuildSet`, `CreateBuildSetResponse`, `UpdateBuildSetResponse` (inferred from the schemas where a schema exists), `newBuildSetId(random?)`, `buildSetKey(env, id)`, `buildSetPath(id)`, `checkBuildSetRequest(body)`. Ids, edit secrets, secret hashes and the header parsers are imported from `named-builds.ts` (`newNamedBuildId`/`newEditSecret`/`editSecretHash`/`parseEditSecret`/`parseIfMatchRevision`/`revisionEtag`), never copied. Both schemas pass the `schemaLibrary` threshold (stored record has 7 fields), so they are zod, and zod errors map onto the existing `SimulateError` issues shape (`issuesError`).
  - `checkBuildSetRequest` check order: body not a plain object is 400; then the size is 413 (`BuildsError`) when the UTF-8 byte length of `JSON.stringify` of the received (parsed) body is over `BUILD_SET_MAX_BYTES`, measured the way `checkSaveBuildRequest` in `saved-builds.ts` measures its record (`TextEncoder`); then the schema is 400 with an issue whose message names the field. The size check precedes the schema check on purpose: a schema-valid record is far below 4,096 bytes, so with the order of `checkSaveBuildRequest` (400 first) the 413 the design specifies could never be reached.
- `lib/aoe4-build-order/build-sets-routes.ts` (new): `createBuildSetReply(req, deps)` and `buildSetReply(req, deps)` with the request and deps shapes of the named routes (method, id, body, authorization, if-match, `clientKey`, store getter, `env`, `nowMs`, optional `random`; no catalog). Behavior follows `design/M14.md` Behavior rules for POST, GET, PUT and DELETE; texts are "no build set with that id", "the build set has changed since that revision" and "the stored build set could not be read". A set write takes the same `SAVE_RATE_LIMIT` slot as named writes (`refusedSaveSlot`/`takeSaveSlot`), and uses `storageUnavailable` and `idFailure` from `builds-routes.ts`. The server never reads members. A PUT with the same name and members still writes the next revision. Method gating: the index route allows `POST` only; the `[id]` route allows `GET` and `PUT`, plus `DELETE` outside production (`disallowedMethod` with `['GET', 'PUT']`, as `namedBuildReply` does), so a 405 carries `Allow: POST`, `Allow: GET, PUT, DELETE` outside production, or `Allow: GET, PUT` in production and when `VERCEL` is set without `VERCEL_ENV`.
- `pages/api/aoe4-build-order/build-sets/index.ts` and `[id].ts` (both new): thin adapters like the `named-builds` route files, each with `export const config = { api: { bodyParser: { sizeLimit: '16kb' } } }` (the design's limit), and `[id].ts` passing `deploymentEnv({ VERCEL, VERCEL_ENV })` from `process.env` into `buildSetReply` as `named-builds/[id].ts` does. Because the parser limit (16 kb) is above `BUILD_SET_MAX_BYTES`, a body from 4,097 bytes up to 16 kb reaches `checkBuildSetRequest` and gets the route's 413 `{error}`; a body over 16 kb never reaches the handler and gets Next's plain-text 413 (no `{error}`, no JSON content type), the same framework reply the named routes document for their 128 kb limit. A body that is not valid JSON gets Next's plain-text 400 `Invalid JSON`.
- A unit test (new, beside `simulate-api.acceptance.test.ts`, which calls the `simulate` route file's default handler with a fake `res`) calls the `build-sets/[id].ts` default handler with `DELETE` under `VERCEL_ENV=production`, and under `VERCEL` set with `VERCEL_ENV` unset, and imports `config` from both set route files. This is the only test that reaches the route file's env wiring: acceptance runs under `next dev`, where `DELETE` is always allowed.

Changed (the shared write path, Q1):

- `lib/aoe4-build-order/builds-routes.ts` gains generic versions of what `named-builds-routes.ts` holds today as `readStored`, `writeNextRevision` and `checkWriteCredentials`, parameterized by the stored schema, the store's get/replace methods, the path function, the not-found and changed texts, and the log label. `named-builds-routes.ts` calls them and keeps its exact replies, log lines and check order (`named-builds-routes.test.ts` passes unedited). Set PUT uses the same generic code, so the check order is: malformed id 404, bearer 401, If-Match 428, body 400/413, rate slot 429, set exists 404, secret 403, revision 412, compare-and-swap (a lost race is 412).
- `lib/aoe4-build-order/build-store.ts`: `BuildStore` gains `createSet(id, json): PutResult`, `getSet(id): StoredWithEtag | null` (always a fresh read), `replaceSet(id, json, etag): ReplaceResult` (compare-and-swap) and `deleteSet(id)`. The memory and file stores get them through `buildMethods` by sharing the keyed code with the named methods, not by copying their bodies. `blob-build-store.ts` gets them with `buildSetKey`, sharing its keyed `create`/`read`/replace code with the named methods (the landed-write read-back, weak-etag throw and absent-key conflict rules apply to sets too). The file store's plain-path check (`fileFor` in `createFileBuildStore`) applies to the `build-sets/` key, so a set id that leaves the store root or aliases another key is rejected before any file is written, as `putBuild` is in `build-store.test.ts` ("rejects ... that leaves the directory").
- Every hand-written `BuildStore` double in `lib/aoe4-build-order/*.test.ts` or `route-test-support.ts` that is a full object literal (not a spread of a real store) gets the four methods. At the base the search finds only spreads (`countingStore`, `withBroken`, `racedStore`), so none may need a stub; the rule stands for any a sibling adds first.

OpenAPI and acceptance:

- `docs/api/openapi.json`: `info.version` 2.8.0; paths `/api/aoe4-build-order/build-sets` (POST `createBuildSet`) and `/api/aoe4-build-order/build-sets/{id}` (GET `getBuildSet`, PUT `updateBuildSet`, DELETE `deleteBuildSet`); schemas `BuildSetRequest`, `BuildSet`, `CreateBuildSetResponse`, `UpdateBuildSetResponse`. Statuses per `design/M14.md` (POST 201/400/405/413/429/500/503; GET 200/404/405/500/503; PUT 200/400/401/403/404/405/412/413/428/429/500/503; DELETE 204/404/405/503), with the named operations' conventions: `editSecret` bearer security and required `If-Match` on PUT, `Retry-After` on 429, `WWW-Authenticate: Bearer` on 401, `ETag` on 201/200, `Cache-Control: no-store` on GET, the id parameter pattern, a description on every schema property and response, and examples the contract spec validates. The POST and PUT 413 responses carry the `BuildsError` schema for a body over 4,096 bytes and their description says, as the named operations' 413 descriptions do, that a body over the 16 kb body limit is a 413 from the framework with a plain-text body and no schema. The POST and PUT descriptions state the 4,096-byte rule and both framework replies (plain-text 400 `Invalid JSON`, plain-text 413 over 16 kb), following `createNamedBuild`'s description.
- Version pin 2.7.0 to 2.8.0 in every acceptance spec that asserts `spec.info.version` (examples: `aoe4-builds-api-contract`, `aoe4-gathered-resources`, `aoe4-named-builds-api-contract`, `aoe4-simulate-api-issue-shape`; their test titles that name the version change too). `AOE4_SCHEMA_NAMES` in `acceptance/fight-api-spec-surface.spec.ts` gains the four schema names. The route-files-equal-OpenAPI-paths tests (`routeFilePaths()` in `aoe4-builds-api-contract` and `fight-api-spec-surface`) hold only when the route files and the OpenAPI paths land together, which this ticket does.
- New `acceptance/aoe4-build-sets-api-contract.spec.ts`, modeled on `aoe4-named-builds-api-contract.spec.ts`: spec structure (each operation's documented status list), request/response validation against the OpenAPI schemas, and real requests to the route files for every documented status reachable under `next dev` with the file store: 201, 200, 204, 400, 401, 403, 404, 405 (a method no operation documents), 412, 413, 428 and 429. The statuses `next dev` cannot produce without faking the store or the deployment env (500, 503, and the production `DELETE` 405) are checked only by their documented examples validating against the schema; the spec never fakes the store. It also sends one raw body over 16 kb and sees a 413 whose body is not JSON. It uses `gatedTest`/`uniqueClient` so its writes do not spend another spec's rate budget. Set-route request helpers and a path constant go beside the named ones in `acceptance/helpers.ts`.
- Existing tests: no unit test pins the `BuildStore` method list or the OpenAPI path set (searched `*.test.ts`); acceptance tests that depend on the change are the four version pins, `AOE4_SCHEMA_NAMES`, and the two path-equality tests above. A test of the changed behavior gets the new expected value; any other test keeps its expectation.

Docs made untrue (named by statement, implementer writes the replacement):

- `docs/aoe4-build-order-format.md`:
  - the intro sentence listing the routes it documents ("the simulate, builds and named-builds routes");
  - the Named builds routes statement that creates, updates, renames and `POST /builds` saves share the write budget (set writes share it too);
  - the Storage statements that the builds and named-builds routes use `BuildStore`, that keys are `builds/`, `named-builds/` (`namedBuildKey`) and `rate-limit/`, and that "Named builds" are the editable records in each store;
  - the Storage "Choosing the store" statement that when `VERCEL` is set without `VERCEL_ENV` every builds route answers 503 (the set routes do too);
  - the Storage "Blob store" statements, each extended to the set methods: "Its fresh reads (`getNamed` and the counter read)" (`getSet` reads the same way); "The build writes are `create`, behind `putBuild` and `createNamed`, and `replaceNamed`" (`createSet` and `replaceSet` are build writes with the same read-back); and the `replaceNamed` outcome sentence (`conflict` for a precondition or not-found error, and when `head` reports the key absent), which holds for `replaceSet` too.
  - Add a "Build sets routes" section (routes, operationIds, bounds including the 4,096-byte rule and the 16 kb framework limit with its plain-text 413, check order, DELETE rule and its `Allow`, members not read) and the set store methods under Storage.
- `ARCHITECTURE.md`: the "AoE4 saved-build storage" and "AoE4 route logic" rows (they list the modules and what `builds-routes.ts` holds) gain the new modules `lib/aoe4-build-order/build-sets.ts` and `lib/aoe4-build-order/build-sets-routes.ts` and the shared write path.
- `lib/aoe4-build-order/README.md`: the sentence naming the HTTP handler directories (`builds/` and `named-builds/`), the Saved builds and routes module list (`builds-routes.ts` "plus the error helpers the named-builds replies reuse", `build-store.ts`), and the link list to route rules.
- Source comments: `save-rate-limit.ts` (`SAVE_RATE_LIMIT` doc names "saves, named-build creates, updates and renames"), the header comment and `BuildStore` doc comment in `build-store.ts` ("saved builds, named builds and save-rate counters"), the header of `named-builds-routes.ts` and doc comments of the helpers moved out of it, and `builds-routes.ts` doc comments that call `errorReply`, `storageUnavailable` and `idFailure` builds-only.

**Out of scope:** the browser client (`build-set-client.ts`), My sets storage, `?s=` query handling, library entries, the set form and picker, and every page change; the `docs/aoe4-build-order-ui.md` Build sets section; member existence checks on save; a set-level PATCH rename; the `CONTEXT.md` edit (listed under On merge for the factory).

## Diagrams

The PUT path is a state machine whose order is the contract (reads, then the rate slot, then the compare-and-swap record). The first step is Next's body parser, before the handler runs:

```mermaid
flowchart TD
  P[PUT build-sets/id] --> Q{Next parser: body over 16 kb or not JSON?}
  Q -- over 16 kb --> F413[plain-text 413]
  Q -- invalid JSON --> F400[plain-text 400]
  Q -- ok --> B{id well formed?}
  B -- no --> E404[404]
  B -- yes --> C{Bearer secret form}
  C -- bad --> E401[401]
  C -- ok --> D{If-Match present}
  D -- no --> E428[428]
  D -- yes --> F{body size then schema}
  F -- over 4096 B --> E413[413 error]
  F -- invalid --> E400[400]
  F -- ok --> G{take rate slot}
  G -- refused --> E429[429]
  G -- ok --> H{set stored?}
  H -- no --> E404b[404]
  H -- yes --> I{secret hash matches}
  I -- no --> E403[403]
  I -- yes --> J{If-Match equals revision}
  J -- no --> E412[412]
  J -- yes --> K{replaceSet CAS on etag}
  K -- conflict --> E412b[412]
  K -- replaced --> OK[200 next revision]
```

## Acceptance criteria

- [ ] `POST /build-sets` with a valid `{name, members}` of 1, 2 and 3 members answers 201 with `{id, path, editSecret, revision: 1, updatedAt}`, an `ETag` of the revision, `id` a 22-character base64url id, `path` the `?s=<id>` page path, and the stored blob keyed `<env>/build-sets/<id>.json` holding the secret only as its hash. A test fails if the response omits the secret, the store keeps the secret itself, or the key lands under another prefix.
- [ ] `POST` rejects with 400 and an issue whose message names the field: a body that is not an object, an empty or whitespace-only name, a name over 100 characters after trimming, 0 members, 4 members, a member not matching the id pattern, a duplicate member, and an unknown field. A name with surrounding spaces is stored trimmed. A test fails if a duplicate or a 4th member is accepted, or if the stored name is untrimmed.
- [ ] (respec 1) A body that reaches the handler and whose `JSON.stringify` text is over 4,096 UTF-8 bytes answers 413 with `{error}` naming the size, including an otherwise valid body with a long name and a body with an unknown field; a body of 4,096 bytes or fewer is not 413. A test fails if the schema check runs before the size check (the long-name case then answers 400 or 201), and one fails if the size is counted in characters instead of bytes (a body of multi-byte characters that is under 4,096 characters but over 4,096 bytes then passes). A request body over 16 kb is answered by the framework with a 413 whose body is not JSON, checked by the contract spec's over-16-kb request (OpenAPI criterion below).
- [ ] `POST` accepts members that name no stored named build (the server does not read them). A test fails if the route reads or requires the members' records.
- [ ] A rate-spent client gets 429 with `Retry-After` on POST and on PUT, and the set writes share the budget with named-build writes (a set POST after 30 combined writes is refused). An invalid body spends no slot. A test fails if sets keep their own counter.
- [ ] A generated id that is already stored answers 500 and logs; an id-generation failure answers 500 before any store call; a throwing store answers 503. Tests cover each.
- [ ] `GET /build-sets/{id}` answers 200 with the stored name, members, revision, `createdAt`, `updatedAt` and `id`, never `secretHash`, with `Cache-Control: no-store` and `ETag` equal to the revision. A malformed id and an unknown id answer the same 404 "no build set with that id". A stored value that fails `storedBuildSetSchema` answers 500 and logs. A test fails if the response contains `secretHash`.
- [ ] `PUT` checks in the order the diagram shows, and a test per adjacent pair fails when the pair is swapped: malformed id 404 before a missing bearer 401; 401 (and no slot spent) before a missing If-Match 428; 428 before an invalid body 400/413; an invalid body spends no slot; 429 before the existence check; an unknown id 404 costs a slot; a wrong secret 403 before a stale revision 412; and a 403, 404 and 412 each cost a slot.
- [ ] A successful `PUT` replaces the whole `{name, members}`, stores revision + 1 with a new `updatedAt`, keeps `createdAt`, `secretHash` and the id, answers `{id, path, revision, updatedAt}` with the new `ETag`, and a following GET shows the new members. A PUT of unchanged name and members still writes the next revision. A test fails if a no-op PUT keeps the old revision.
- [ ] Two PUTs that read the same revision: exactly one succeeds and the other gets 412, and the stored set is the winner's. A test fails if the loser overwrites the winner (the compare-and-swap is missing or retries with a fresh etag).
- [ ] (respec 1) `DELETE` outside production answers 204 (deleting a well-formed id with no set answers 204 too, as for named builds, and a following GET is 404), a malformed id answers 404, and it costs no rate slot; in production, and with `VERCEL` set without `VERCEL_ENV`, it answers 405 with `Allow: GET, PUT`. A unit test calls the `build-sets/[id].ts` default handler (not only `buildSetReply`) with `DELETE` under `VERCEL_ENV=production` and under `VERCEL` set with `VERCEL_ENV` unset, and sees 405 with `Allow: GET, PUT` each time, and in the production case a set stored before the request is still readable after it; the test fails if the route file passes a constant or wrong env (for example `'development'`) into the reply. The same test file asserts that both set route files export `config.api.bodyParser.sizeLimit` equal to `'16kb'`.
- [ ] (respec 1) Methods other than the documented ones answer 405 on both route files, with `Allow: POST` on the index route and, on the `[id]` route, `Allow: GET, PUT, DELETE` outside production and `Allow: GET, PUT` in production. A test fails if the `[id]` route lists `DELETE` in production or omits it elsewhere.
- [ ] (respec 1) `BuildStore.createSet/getSet/replaceSet/deleteSet` behave the same on the memory, file and Blob stores: `createSet` gives `created` then `exists`; `getSet` is a fresh read with an etag and `null` for an absent set; `replaceSet` writes only when the key exists and the etag is current, else `conflict`; `deleteSet` on an absent set resolves. One table-driven test runs the memory and file stores; the Blob store is tested over `blob-fake-test-helpers.ts` for the same rows plus the landed-write read-back and the weak-etag throw. A set id equal to a named-build id or saved-build id addresses a different record in every store (a test fails if sets share a prefix with another kind). On the file store, `createSet` with an id that is not a plain path inside the store root (one with `..` segments that leaves the directory) rejects with the plain-path error and writes no file, as `putBuild` does; a test fails if the set key skips the plain-path check.
- [ ] (respec 1) The named-build routes are unchanged: `named-builds-routes.test.ts` and the named acceptance specs pass with no edited assertion, and the named PUT, PATCH and POST replies, headers and log lines are byte-for-byte what they were.
- [ ] (respec 1) `docs/api/openapi.json` is version 2.8.0, its paths equal the route files (including the two new ones), the four new schemas exist, are referenced from a path or another schema, and validate the real responses. `acceptance/aoe4-build-sets-api-contract.spec.ts` passes: it asserts each operation's documented status list; it sends real requests for every documented status reachable under `next dev` (201, 200, 204, 400, 401, 403, 404, 405 for a method no operation documents, 412, 413, 428, 429) and validates each body against the spec; it checks 500, 503 and the production `DELETE` 405 only through their documented examples validating against the schema; it covers the 401 `WWW-Authenticate`, the 429 `Retry-After` and the id pattern; and a raw body over 16 kb gets a 413 whose body is not JSON. The POST and PUT 413 descriptions say a body over the 16 kb limit is a plain-text framework 413 with no schema. The four version pins and `AOE4_SCHEMA_NAMES` are updated and their specs pass.
- [ ] (respec 1) Docs: `docs/aoe4-build-order-format.md` has a Build sets routes section (including the 16 kb framework limit and its plain-text 413), and no statement in the sections listed under Scope still says the write budget, the storage keys, the routes, the `VERCEL`-without-`VERCEL_ENV` 503, or the Blob store's fresh reads, build writes and replace outcomes cover only builds and named builds; `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md` name the new modules (docs text, review reads each against the code).
- [ ] (respec 1) `npm test`, the typecheck and `lint:dup` pass (`lint:dup` fails on a copied named-build write path).

## Open questions

none

## Re-spec 1 - 2026-12-01

- Underspecified: the contract spec demanded real requests for statuses `next dev` cannot produce (500, 503, production DELETE 405); the body-over-16-kb framework 413 (plain text, no `{error}`) was unstated in Scope, criteria, OpenAPI and Unverified assumptions; the route file's env wiring for DELETE and the file store's plain-path check on set keys had no test; three Blob store doc statements were missing from Docs made untrue; two criteria were checkable only by reading the diff.
- Changed: contract spec limited to reachable statuses with examples for the rest plus an over-16-kb request; criterion 3 limited to bodies that reach the handler and its byte measure stated; DELETE criterion gains a `[id].ts` handler test under production and `VERCEL`-without-`VERCEL_ENV` plus the `16kb` config check; `Allow` lists stated; plain-path rejection added to the store criterion; format-doc list gains the Blob store and 503 statements; the "same generic functions" and INVARIANTS clauses dropped; diagram shows the parser step.
- No branch exists yet; no branch work to keep.

## Rework 1 - 2026-12-01 (review)

Source: reports/SGS-221-review-6.md; passed tips: none; bounced tip: ab3749624a9633624ec8d67faeb718576e4315da

### Findings

The code is right; four sentences the diff adds say more than the code does, and one test name claims a check its rows cannot make (see the report).

### Required fixes


- [x] lib/aoe4-build-order/build-sets.ts:86-90 - (text) replace the doc comment with:
  /**
   * Checks a set body into the record and its JSON, or a 400 with issues or a 413 over BUILD_SET_MAX_BYTES (Build sets
   * routes). A body that is not an object is a 400 first; then the size is checked before the schema, so a body over the
   * limit is a 413 even when a field is also invalid.
   */
- [x] docs/aoe4-build-order-format.md:331-334 - (text) replace the bullet "The body is measured before its fields are checked: ..." with:
  - A body that is not a JSON object is 400 with `request body: must be a JSON object`. Any other body is measured
    before its fields are checked: when the UTF-8 bytes of its JSON (`JSON.stringify` of the parsed body) are over
    4,096 (`BUILD_SET_MAX_BYTES`), it is 413 `{ error }` naming the size, even when a field is also invalid. Then a
    bad body is 400 with the first issue of each bad field, whose message starts with the field (`name`, `members`,
    `members[1]`), or `request body` for unknown fields.
- [x] docs/api/openapi.json:3567 - (text) in the `createBuildSet` description, replace "The body is checked for size before its fields: a body whose JSON is over 4096 UTF-8 bytes is a 413, even when a field is also invalid." with "A body that is not a JSON object is a 400; any other body is checked for size before its fields: one whose JSON is over 4096 UTF-8 bytes is a 413, even when a field is also invalid."
- [x] docs/api/openapi.json:3955 - (text) in the `updateBuildSet` description, replace "a body over 4096 bytes is 413 and an invalid body 400;" with "a body that is not a JSON object is 400, any other body over 4096 bytes is 413, and any other invalid body 400;"
- [x] lib/aoe4-build-order/build-sets.test.ts:42 - make the '3 members' row unsorted, `['3 members', [C, A, B]]`, so "in the order given" can fail. Record the break "build-sets.ts:101 return members sorted (`[...parsed.data.members].sort()`), the rejected alternative", which fails at build-sets.test.ts:44 (`[C, A, B]` expected, `[A, B, C]` received).
