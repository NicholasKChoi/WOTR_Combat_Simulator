# SGS-221 implementer report 5

- Ticket: SGS-221 (build set record, store and API, OpenAPI 2.8.0), Feature, risk high.
- Branch: `sgs-221-build-set-api`, base `origin/main` (648951e).
- Tip: `ab3749624a9633624ec8d67faeb718576e4315da` (two commits: 137d103 the feature, ab37496 drops assertions a stricter earlier check already covers).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-221-build-set-api` (created fresh by `checkout.sh task`; no pre-call record needed).

## Files touched

New:
- `lib/aoe4-build-order/build-sets.ts`: set record (zod `buildSetRequestSchema` strict, `storedBuildSetSchema`), bounds, types, `newBuildSetId`, `buildSetKey`, `buildSetPath`, `checkBuildSetRequest` (object 400, then UTF-8 size 413, then schema 400).
- `lib/aoe4-build-order/build-sets-routes.ts`: `createBuildSetReply`, `buildSetReply` over the shared editable path; the `BUILD_SET` kind (texts and log lines).
- `lib/aoe4-build-order/editable-store.ts`: `EditableMethods` and `editableStoreMethods`, which map one kind's keyed create/get/replace/remove onto the named and set `BuildStore` methods (kept out of `build-store.ts` because `build-store.acceptance.test.ts` pins that module's runtime exports).
- `pages/api/aoe4-build-order/build-sets/index.ts`, `[id].ts`: thin adapters, `bodyParser.sizeLimit: '16kb'`, `[id].ts` passes `deploymentEnv({ VERCEL, VERCEL_ENV })`.
- `lib/aoe4-build-order/build-sets.test.ts`, `build-sets-routes.test.ts`, `build-sets-api.test.ts` (route-file handler test): unit tests.
- `acceptance/aoe4-build-sets-api-contract.spec.ts`: contract spec.

Changed:
- `lib/aoe4-build-order/builds-routes.ts`: gains the generic editable path (`EditableKind`, `editableNotFound`, `createEditable`, `readOrDeleteEditable`, `checkWriteCredentials`, `writeNextRevision`) and a header comment; helper doc comments now name all three route groups.
- `lib/aoe4-build-order/named-builds-routes.ts`: uses the generic path through a `NAMED_BUILD` kind with the exact former texts and log lines; header rewritten.
- `lib/aoe4-build-order/build-store.ts`: `BuildStore` gains `createSet/getSet/replaceSet/deleteSet`; memory and file stores build named and set methods from one keyed `editableMethods`; header and doc comments name build sets.
- `lib/aoe4-build-order/blob-build-store.ts`: named and set methods from one keyed `editable(keyOf)` (same create, fresh read, landed read-back, weak-etag throw, replace/conflict rules).
- `lib/aoe4-build-order/save-rate-limit.ts`: `SAVE_RATE_LIMIT` doc names set writes.
- `lib/aoe4-build-order/build-store.test.ts`, `blob-build-store.test.ts`: new set tests appended (no existing test edited).
- `docs/api/openapi.json`: 2.8.0, two set paths, four schemas, named budget sentences extended to the set operations.
- `acceptance/aoe4-builds-api-contract.spec.ts`, `aoe4-gathered-resources.spec.ts`, `aoe4-named-builds-api-contract.spec.ts`, `aoe4-simulate-api-issue-shape.spec.ts`: version pin and title 2.7.0 to 2.8.0.
- `acceptance/fight-api-spec-surface.spec.ts`: `AOE4_SCHEMA_NAMES` gains the four schemas.
- `acceptance/helpers.ts`: `BUILD_SETS_PATH`, `buildSetUrl`, `postBuildSet`, `putBuildSet`.
- `acceptance/openapi-schemas.ts`: `responseExamples(operation)` (the example loop, so the new spec does not copy the named spec's loop; `lint:dup` flagged the copy).
- `docs/aoe4-build-order-format.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`: docs made untrue, plus the Build sets routes section.

## Tests run

- `npm test` (full, at tip): 99 files passed, 1 skipped (the `BLOB_LIVE` live test); 3278 tests passed, 15 skipped (pre-existing skips).
- New unit tests (all pass): `build-sets.test.ts` 21, `build-sets-routes.test.ts` 58, `build-sets-api.test.ts` 5, new set tests in `build-store.test.ts` (7 rows x 2 stores, plus 3) and `blob-build-store.test.ts` (9). `named-builds-routes.test.ts` passes unedited.
- Invariants encoded: size before schema and measured in UTF-8 bytes; strict body, trimmed name 1..100, 1-3 distinct member ids; members never read; one shared write budget (sets and named builds spend the same counter, an invalid body spends none); PUT check order 404 id, 401, 428, 413/400, 429, 404, 403, 412, CAS (each adjacent pair has a swap test); 403/404/412 cost a slot, 401/428/400 do not; no-op PUT writes the next revision; two PUTs at one revision: one 200, one 412, winner kept; GET never shows `secretHash`, `no-store`, ETag = revision; DELETE 204 outside production (absent 204, malformed 404, no slot), 405 `Allow: GET, PUT` in production and with `VERCEL` without `VERCEL_ENV` (route file test included); store set methods behave alike on memory/file/Blob, separate `build-sets/` prefix, file plain-path rejection writes nothing.

Acceptance spec files added or edited, each run alone as one `run.sh` command with the setup first:
`bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npx playwright test <file> --reporter=line`
- `acceptance/aoe4-build-sets-api-contract.spec.ts`: 15 passed (at tip ab37496).
- `acceptance/fight-api-spec-surface.spec.ts`: 32 passed.
- `acceptance/aoe4-builds-api-contract.spec.ts`: 22 passed.
- `acceptance/aoe4-named-builds-api-contract.spec.ts`: 15 passed.
- `acceptance/aoe4-gathered-resources.spec.ts`: 5 passed.
- `acceptance/aoe4-simulate-api-issue-shape.spec.ts`: 3 passed.
The four pin specs and the surface spec were run at 137d103; ab37496 changes only the new spec and two new unit test files.

`npm run acceptance:setup` first failed on the sandbox network allowlist (cdn.playwright.dev, then storage.googleapis.com); rerun with those hosts allowed it installed chromium v1248 into `~/.cache/ms-playwright`.

## Pre-existing tests edited

- `acceptance/aoe4-builds-api-contract.spec.ts:27-28`, `aoe4-gathered-resources.spec.ts:67-69`, `aoe4-named-builds-api-contract.spec.ts:29-30`, `aoe4-simulate-api-issue-shape.spec.ts:13-16`: `2.7.0` to `2.8.0` in the assertion and title (ticket: "Version pin 2.7.0 to 2.8.0 in every acceptance spec that asserts spec.info.version ... their test titles that name the version change too").
- `acceptance/fight-api-spec-surface.spec.ts` `AOE4_SCHEMA_NAMES`: four names added (ticket: "`AOE4_SCHEMA_NAMES` ... gains the four schema names").
No other pre-existing assertion changed. `build-store.acceptance.test.ts` "build-store exports exactly the documented names" was kept as is by moving `editableStoreMethods` to its own module.

## Doc claims

- `docs/aoe4-build-order-format.md` intro: "the simulate, builds, named-builds and build-sets routes" (route files under `pages/api/aoe4-build-order/build-sets/`).
- Named builds routes: "Creates, updates, renames, build-set creates and updates, and `POST /builds` saves share one per-client write budget" (`createEditable`/`writeNextRevision` call `refusedSaveSlot` with the request client key; `build-sets-routes.test.ts` budget tests).
- Build sets routes section, each bullet: body `{ name, members }` only, trimmed 1..100, 1-3 distinct ids, PUT replaces both (`buildSetRequestSchema`, `buildSetReply` passes `() => checked.record`); "The routes never read the members" (`createBuildSetReply`/`writeNextRevision` read only the set key); size before fields, UTF-8 bytes of `JSON.stringify` of the parsed body over 4,096 is 413 naming the size, then 400 "with the first issue of each bad field" starting with the field or `request body` (`checkBuildSetRequest`, `requestIssue`); 16 kb parser limit, Next plain-text 413 and `Invalid JSON` 400 (route `config`; contract spec raw-body test); create makes a new id and secret, revision 1, hash only, `path` `?s=<id>` (`createEditable`, `buildSetPath`); GET fields, `no-store`, ETag, same 404 (`readOrDeleteEditable`, `buildSetReply`); update check order and slot costs (`buildSetReply` then `writeNextRevision`); "Set creates and updates spend the write budget the named-build routes and `POST /builds` use" (`refusedSaveSlot`); DELETE `Allow` lists and absent 204 (`disallowedMethod(req.method, ['GET','PUT'], env)`, `methodNotAllowed(['POST'])`, `kind.remove`).
- Storage: "The builds, named-builds and build-sets routes read and write through the `BuildStore` interface"; keys include "`buildSetKey` (`<env>/build-sets/<id>.json`)"; "Each kind has its own prefix, so a set id equal to a named-build id addresses a different record" (`buildSetKey`, `namedBuildKey`, `savedBuildKey`).
- Choosing the store: "every builds, named-builds and build-sets route that reaches the store answers 503" (`storeFor` throws; `storageUnavailable`). Narrowed to "that reaches the store" because a production DELETE answers 405 before the store.
- Named builds and build sets: `createSet` created/exists; `getNamed` and `getSet` fresh read, `null` when absent; `replaceNamed`/`replaceSet` CAS; "`deleteNamed` and `deleteSet` remove the record, and resolve when it is already absent" (memory `Map.delete`, file `rm({force:true})`, Blob catches `BlobNotFoundError`).
- Blob store: fresh reads "`getNamed`, `getSet` and the counter read"; build writes "`create`, behind `putBuild`, `createNamed` and `createSet`, and the replace behind `replaceNamed` and `replaceSet`"; `replaceNamed` and `replaceSet` conflict rules (`editable(keyOf)` in `createBlobBuildStore`).
- `ARCHITECTURE.md` storage row: "Named builds and build sets share each store's keyed create, read, replace and delete code, mapped onto the `BuildStore` methods by `editableStoreMethods` in `editable-store.ts`." Route row: modules list and "`builds-routes.ts` also holds ... the create, read and write path both editable kinds use (`EditableKind`, `createEditable`, `readOrDeleteEditable`, `checkWriteCredentials`, `writeNextRevision`)"; "`build-sets.ts` is browser-safe ... reusing those ids and secrets" (imports only zod, `api-route`, `named-builds`, `saved-builds` values).
- `lib/aoe4-build-order/README.md`: handler dirs include `build-sets/`; module lines for `builds-routes.ts`, `build-sets-routes.ts`, `build-sets.ts`, `build-store.ts`, `editable-store.ts`; link to Build sets routes.
- `docs/api/openapi.json`: the set operations' descriptions (generated from `/tmp/claude-1000/implementer-SGS-221/openapi_sets.py`), each checked against the code above; the named descriptions now list `createBuildSet` and `updateBuildSet` in the shared budget.
- Source comments: `build-sets.ts` header and `checkBuildSetRequest` doc (why size first), the zod comment in `checkBuildSetRequest` ("zod still runs the length checks of a field that has the wrong type, so only a field's first issue is kept": observed, a string `members` produced a second "at most 3" issue before the filter); `builds-routes.ts` header and helper docs; `named-builds-routes.ts` and `build-sets-routes.ts` headers; `build-store.ts` header, `StoredWithEtag`, `BuildStore`, `TextByKey` comments; `editable-store.ts` header; `SAVE_RATE_LIMIT` doc.

## Pinned outputs

- OpenAPI `setTooLarge` example: `build set: 5048 bytes, more than 4096`, the real 413 for `{ name: 'n' x 5000, members: [one id] }` (contract spec "413 for a body over 4096 bytes"; equality checked against the real response).

## Mutation checks

`mutation-items.sh` run the table was built from: `at ab3749624a9633624ec8d67faeb718576e4315da 2be31a4aede273dd`. Rerun at the final tip: same line.

Breaks ran in the `mutate-SGS-221` scratch (`checkout.sh scratch ... mutate-SGS-221 sgs-221-build-set-api sgs-221-build-set-api`, recreated once after the second commit; the branch was fully committed, so nothing was copied in). Provisioning in the scratch: `bash .../bin/link-node-modules.sh .` and `npm run acceptance:setup`. Each break was one exact text replacement, its tests run (vitest JSON reporter for unit files; for acceptance files one `run.sh` command `link-node-modules && npm run acceptance:setup && npx playwright test <file>`), then `git checkout -- <file>` and `git diff --exit-code` (every reset clean). Scripts: `/tmp/claude-1000/implementer-SGS-221/{make_breaks.py,mutate.py}`, raw results `results.json`.

`tree-record.sh` on the task checkout before: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after the scratch was removed: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. They match.

Notes on the table: a stated choice's rejected alternative is marked "(alternative)" in the break cell. `blob-build-store.test.ts:342` (replaceSet row): its rejected alternative (l16b, landed read-back dropped) rejects the awaited write at `:350` with the fake's "response lost" error rather than an assertion mismatch, so the row's table entry is l07, which fails `:350` as an assertion; l16b is reported here for the choice. Break c05 changes both id-parameter patterns (named and set) because the text is identical. Assertions removed before the table because an earlier stricter check always fails first: `build-sets-routes.test.ts` slots-0 after a check error (the store getter assertion covers it), raw-JSON-not-containing-secret after the stored-object strict equality, `secretHash`-absent after the GET strict equality, `build-sets.test.ts` byte-length guard computed from the same constant, and the content-type check before the not-JSON body check in the contract spec.

| item | break (file:line, change) | failing assertion |
|---|---|---|
| build-sets.test.ts:16 test | b01: build-sets.ts:92 drop the not-an-object guard | build-sets.test.ts:34 |
| build-sets.test.ts:17 row | b01: build-sets.ts:92 drop the not-an-object guard | build-sets.test.ts:34 |
| build-sets.test.ts:18 row | b01: build-sets.ts:92 drop the not-an-object guard | build-sets.test.ts:34 |
| build-sets.test.ts:19 row | b02: build-sets.ts:31 default zod message for a non-string name | build-sets.test.ts:34 |
| build-sets.test.ts:20 row | b03: build-sets.ts:33 name `.min(1)` to `.min(0)` | build-sets.test.ts:34 |
| build-sets.test.ts:21 row | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets.test.ts:34 |
| build-sets.test.ts:22 row | b04: build-sets.ts:34 name max 100 to 101 | build-sets.test.ts:34 |
| build-sets.test.ts:27 row | b06: build-sets.ts:36 default zod message for non-array members | build-sets.test.ts:34 |
| build-sets.test.ts:28 row | b07: build-sets.ts:39 members min 1 to 0 | build-sets.test.ts:34 |
| build-sets.test.ts:29 row | b08: build-sets.ts:40 members max 3 to 4 | build-sets.test.ts:34 |
| build-sets.test.ts:30 row | b09: build-sets.ts:36 member pattern accepts 11-22 chars | build-sets.test.ts:34 |
| build-sets.test.ts:31 row | b10: build-sets.ts:41 duplicate refine always true | build-sets.test.ts:34 |
| build-sets.test.ts:32 row | b11: build-sets.ts:29 `z.strictObject` to `z.object` (strip unknown keys) | build-sets.test.ts:34 |
| build-sets.test.ts:34 assertion | b11: build-sets.ts:29 `z.strictObject` to `z.object` (strip unknown keys) | build-sets.test.ts:34 |
| build-sets.test.ts:39 test | b12: build-sets.ts:39 members min 1 to 2 | build-sets.test.ts:44 |
| build-sets.test.ts:40 row | b12: build-sets.ts:39 members min 1 to 2 | build-sets.test.ts:44 |
| build-sets.test.ts:41 row | b13: build-sets.ts:40 members max 3 to 1 | build-sets.test.ts:44 |
| build-sets.test.ts:42 row | b14: build-sets.ts:40 members max 3 to 2 | build-sets.test.ts:44 |
| build-sets.test.ts:44 assertion | b13: build-sets.ts:40 members max 3 to 1 | build-sets.test.ts:44 |
| build-sets.test.ts:47 test | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets.test.ts:50 |
| build-sets.test.ts:50 assertion | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets.test.ts:50 |
| build-sets.test.ts:55 test | b15: build-sets.ts:93 schema check before the size check (alternative: checkSaveBuildRequest order, 400 first) | build-sets.test.ts:60 |
| build-sets.test.ts:56 row | b15: build-sets.ts:93 schema check before the size check (alternative: checkSaveBuildRequest order, 400 first) | build-sets.test.ts:60 |
| build-sets.test.ts:57 row | b15: build-sets.ts:93 schema check before the size check (alternative: checkSaveBuildRequest order, 400 first) | build-sets.test.ts:60 |
| build-sets.test.ts:60 assertion | b15: build-sets.ts:93 schema check before the size check (alternative: checkSaveBuildRequest order, 400 first) | build-sets.test.ts:60 |
| build-sets.test.ts:63 test | b16: build-sets.ts:93 size in characters, not UTF-8 bytes (alternative) | build-sets.test.ts:67 |
| build-sets.test.ts:65 assertion | b18: build-sets.ts:24 BUILD_SET_MAX_BYTES 4096 to 1000 | build-sets.test.ts:65 |
| build-sets.test.ts:66 assertion | b17: build-sets.ts:24 BUILD_SET_MAX_BYTES 4096 to 8192 | build-sets.test.ts:66 |
| build-sets.test.ts:67 assertion | b16: build-sets.ts:93 size in characters, not UTF-8 bytes (alternative) | build-sets.test.ts:67 |
| build-sets.test.ts:70 test | b19: build-sets.ts:94 `>` to `>=` limit | build-sets.test.ts:73 |
| build-sets.test.ts:73 assertion | b19: build-sets.ts:94 `>` to `>=` limit | build-sets.test.ts:73 |
| build-sets.test.ts:74 assertion | b20: build-sets.ts:94 limit + 1 | build-sets.test.ts:74 |
| build-sets.test.ts:79 test | b21: build-sets.ts:66 id gets an extra char | build-sets.test.ts:82 |
| build-sets.test.ts:82 assertion | b21: build-sets.ts:66 id gets an extra char | build-sets.test.ts:82 |
| build-sets.test.ts:83 assertion | b22: build-sets.ts:66 id ignores the injected random | build-sets.test.ts:83 |
| build-sets.test.ts:84 assertion | b23: build-sets.ts:66 default random is a constant | build-sets.test.ts:84 |
| build-sets-routes.test.ts:76 assertion | r01: builds-routes.ts:163 create answers 200, not 201 | build-sets-routes.test.ts:76 |
| build-sets-routes.test.ts:81 test | r02: build-sets-routes.ts:51 create route Allow adds GET | build-sets-routes.test.ts:83 |
| build-sets-routes.test.ts:83 assertion | r02: build-sets-routes.ts:51 create route Allow adds GET | build-sets-routes.test.ts:83 |
| build-sets-routes.test.ts:84 assertion | r03: build-sets-routes.ts:51 store getter called before the method check | build-sets-routes.test.ts:84 |
| build-sets-routes.test.ts:87 test | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:88 row | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:89 row | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:90 row | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:91 row | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:96 assertion | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:97 assertion | r04: build-sets-routes.ts:52 store getter called before the body check | build-sets-routes.test.ts:97 |
| build-sets-routes.test.ts:100 test | r06: builds-routes.ts:145 id and secret fall back to a fixed random on error | build-sets-routes.test.ts:111 |
| build-sets-routes.test.ts:101 row | r06: builds-routes.ts:145 id and secret fall back to a fixed random on error | build-sets-routes.test.ts:111 |
| build-sets-routes.test.ts:104 row | r07: builds-routes.ts:146 secret only falls back to a fixed random | build-sets-routes.test.ts:111 |
| build-sets-routes.test.ts:111 assertion | r06: builds-routes.ts:145 id and secret fall back to a fixed random on error | build-sets-routes.test.ts:111 |
| build-sets-routes.test.ts:112 assertion | r08: builds-routes.ts:36 id-failure log text changed | build-sets-routes.test.ts:112 |
| build-sets-routes.test.ts:113 assertion | r09: builds-routes.ts:143 store getter called before the id is made | build-sets-routes.test.ts:113 |
| build-sets-routes.test.ts:116 test | r10: builds-routes.ts:159 collision `exists` ignored | build-sets-routes.test.ts:121 |
| build-sets-routes.test.ts:120 assertion | r01: builds-routes.ts:163 create answers 200, not 201 | build-sets-routes.test.ts:120 |
| build-sets-routes.test.ts:121 assertion | r10: builds-routes.ts:159 collision `exists` ignored | build-sets-routes.test.ts:121 |
| build-sets-routes.test.ts:122 assertion | r11: build-sets-routes.ts:39 collision log text changed | build-sets-routes.test.ts:122 |
| build-sets-routes.test.ts:125 test | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:130 |
| build-sets-routes.test.ts:126 row | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:130 |
| build-sets-routes.test.ts:127 row | r13: builds-routes.ts:159 createSet error swallowed as created | build-sets-routes.test.ts:130 |
| build-sets-routes.test.ts:130 assertion | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:130 |
| build-sets-routes.test.ts:133 test | b24: build-sets.ts:70 buildSetPath `?s=` to `?n=` | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:133 claimed row [A] | b12: build-sets.ts:39 members min 1 to 2 | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:133 claimed row [A, B] | b24: build-sets.ts:70 buildSetPath `?s=` to `?n=` | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:133 claimed row [A, B, C] | b14: build-sets.ts:40 members max 3 to 2 | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:139 assertion | b24: build-sets.ts:70 buildSetPath `?s=` to `?n=` | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:144 assertion | b25: build-sets.ts:68 buildSetKey prefix `build-sets` to `build-set` | build-sets-routes.test.ts:144 |
| build-sets-routes.test.ts:145 assertion | r16: build-sets-routes.ts:54 stored set without `version` | build-sets-routes.test.ts:145 |
| build-sets-routes.test.ts:148 test | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets-routes.test.ts:151 |
| build-sets-routes.test.ts:151 assertion | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets-routes.test.ts:151 |
| build-sets-routes.test.ts:154 test | r17: build-sets-routes.ts:54 create reads each member with getNamed | build-sets-routes.test.ts:158 |
| build-sets-routes.test.ts:158 assertion | r17: build-sets-routes.ts:54 create reads each member with getNamed | build-sets-routes.test.ts:158 |
| build-sets-routes.test.ts:166 test | r18: build-sets-routes.ts:54 set creates count under their own client key (alternative: own counter) | build-sets-routes.test.ts:170 |
| build-sets-routes.test.ts:170 assertion | r18: build-sets-routes.ts:54 set creates count under their own client key (alternative: own counter) | build-sets-routes.test.ts:170 |
| build-sets-routes.test.ts:171 assertion | r19: builds-routes.ts:157 createSet before the slot | build-sets-routes.test.ts:171 |
| build-sets-routes.test.ts:172 assertion | r20: build-store.ts:147 a refused bump still writes count limit+1 | build-sets-routes.test.ts:172 |
| build-sets-routes.test.ts:175 test | r22: build-sets-routes.ts:71 set PUTs count under their own client key (alternative) | build-sets-routes.test.ts:181 |
| build-sets-routes.test.ts:179 assertion | r21: builds-routes.ts:242 PUT answers 201 | build-sets-routes.test.ts:179 |
| build-sets-routes.test.ts:181 assertion | r22: build-sets-routes.ts:71 set PUTs count under their own client key (alternative) | build-sets-routes.test.ts:181 |
| build-sets-routes.test.ts:184 test | r23: builds-routes.ts:45 Retry-After + 1 | build-sets-routes.test.ts:189 |
| build-sets-routes.test.ts:189 assertion | r23: builds-routes.ts:45 Retry-After + 1 | build-sets-routes.test.ts:189 |
| build-sets-routes.test.ts:194 assertion | r24: builds-routes.ts:225 read before the slot (429 kept) | build-sets-routes.test.ts:194 |
| build-sets-routes.test.ts:199 test | r26: build-sets-routes.ts:62 id route allows PATCH | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:200 row | r28: builds-routes.ts:50 DELETE never allowed | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:201 row | r28: builds-routes.ts:50 DELETE never allowed | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:202 row | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:203 row | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:204 row | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:207 assertion | r26: build-sets-routes.ts:62 id route allows PATCH | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:212 assertion | r29: build-sets-routes.ts:62 store getter called before the method check on the id route | build-sets-routes.test.ts:212 |
| build-sets-routes.test.ts:215 test | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:218 |
| build-sets-routes.test.ts:215 claimed row production | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:218 |
| build-sets-routes.test.ts:215 claimed row null | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:218 |
| build-sets-routes.test.ts:218 assertion | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:218 |
| build-sets-routes.test.ts:219 assertion | r30: build-sets-routes.ts:62 DELETE deletes before the method check | build-sets-routes.test.ts:219 |
| build-sets-routes.test.ts:224 test | r32: builds-routes.ts:197 Cache-Control `no-cache` | build-sets-routes.test.ts:229 |
| build-sets-routes.test.ts:228 assertion | r31: builds-routes.ts:147 secretHash gets an extra char | build-sets-routes.test.ts:228 |
| build-sets-routes.test.ts:229 assertion | r32: builds-routes.ts:197 Cache-Control `no-cache` | build-sets-routes.test.ts:229 |
| build-sets-routes.test.ts:232 test | r33: build-sets-routes.ts:64 malformed id answers 400 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:233 row | r33: build-sets-routes.ts:64 malformed id answers 400 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:234 row | r34: builds-routes.ts:171 absent set answers 410 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:235 row | r33: build-sets-routes.ts:64 malformed id answers 400 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:237 assertion | r34: builds-routes.ts:171 absent set answers 410 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:240 test | r35: builds-routes.ts:172 stored value not schema-checked | build-sets-routes.test.ts:244 |
| build-sets-routes.test.ts:244 assertion | r35: builds-routes.ts:172 stored value not schema-checked | build-sets-routes.test.ts:244 |
| build-sets-routes.test.ts:245 assertion | r36: build-sets-routes.ts:40 unreadable log text changed | build-sets-routes.test.ts:245 |
| build-sets-routes.test.ts:248 test | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:251 |
| build-sets-routes.test.ts:248 claimed row GET | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:251 |
| build-sets-routes.test.ts:248 claimed row DELETE | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:251 |
| build-sets-routes.test.ts:251 assertion | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:251 |
| build-sets-routes.test.ts:254 test | r37: builds-routes.ts:189 DELETE answers 200 | build-sets-routes.test.ts:257 |
| build-sets-routes.test.ts:257 assertion | r37: builds-routes.ts:189 DELETE answers 200 | build-sets-routes.test.ts:257 |
| build-sets-routes.test.ts:258 assertion | r38: builds-routes.ts:189 DELETE does not remove | build-sets-routes.test.ts:258 |
| build-sets-routes.test.ts:259 assertion | r39: build-sets-routes.ts:65 DELETE takes a rate slot | build-sets-routes.test.ts:259 |
| build-sets-routes.test.ts:262 test | r40: builds-routes.ts:189 DELETE of an absent set answers 404 | build-sets-routes.test.ts:266 |
| build-sets-routes.test.ts:263 row | r40: builds-routes.ts:189 DELETE of an absent set answers 404 | build-sets-routes.test.ts:266 |
| build-sets-routes.test.ts:264 row | r33: build-sets-routes.ts:64 malformed id answers 400 | build-sets-routes.test.ts:266 |
| build-sets-routes.test.ts:266 assertion | r40: builds-routes.ts:189 DELETE of an absent set answers 404 | build-sets-routes.test.ts:266 |
| build-sets-routes.test.ts:271 test | r41: build-sets-routes.ts:64 credentials checked before the id | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:272 row | r41: build-sets-routes.ts:64 credentials checked before the id | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:273 row | r42: builds-routes.ts:209 If-Match checked before the bearer | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:274 row | r43: builds-routes.ts:209 any auth scheme accepted | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:275 row | r44: build-sets-routes.ts:67 body checked before credentials | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:276 row | r44: build-sets-routes.ts:67 body checked before credentials | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:277 row | r45: build-sets-routes.ts:70 PUT skips the body check | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:278 row | r45: build-sets-routes.ts:70 PUT skips the body check | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:281 assertion | r44: build-sets-routes.ts:67 body checked before credentials | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:282 assertion | r47: build-sets-routes.ts:67 store getter called before credentials | build-sets-routes.test.ts:282 |
| build-sets-routes.test.ts:285 test | r48: builds-routes.ts:210 WWW-Authenticate `Basic` | build-sets-routes.test.ts:286 |
| build-sets-routes.test.ts:286 assertion | r48: builds-routes.ts:210 WWW-Authenticate `Basic` | build-sets-routes.test.ts:286 |
| build-sets-routes.test.ts:289 test | r25: builds-routes.ts:225 existence before the slot (alternative order) | build-sets-routes.test.ts:292 |
| build-sets-routes.test.ts:292 assertion | r25: builds-routes.ts:225 existence before the slot (alternative order) | build-sets-routes.test.ts:292 |
| build-sets-routes.test.ts:295 test | r49: builds-routes.ts:229 revision compared before the secret (alternative) | build-sets-routes.test.ts:299 |
| build-sets-routes.test.ts:299 assertion | r49: builds-routes.ts:229 revision compared before the secret (alternative) | build-sets-routes.test.ts:299 |
| build-sets-routes.test.ts:300 assertion | r50: builds-routes.ts:229 a 403 still writes | build-sets-routes.test.ts:300 |
| build-sets-routes.test.ts:303 test | r51: builds-routes.ts:230 revision check skipped | build-sets-routes.test.ts:308 |
| build-sets-routes.test.ts:308 assertion | r51: builds-routes.ts:230 revision check skipped | build-sets-routes.test.ts:308 |
| build-sets-routes.test.ts:309 assertion | r52: builds-routes.ts:231 a 412 still writes | build-sets-routes.test.ts:309 |
| build-sets-routes.test.ts:310 assertion | r53: build-sets-routes.ts:41 revision-mismatch log text changed | build-sets-routes.test.ts:310 |
| build-sets-routes.test.ts:313 test | r35: builds-routes.ts:172 stored value not schema-checked | build-sets-routes.test.ts:317 |
| build-sets-routes.test.ts:317 assertion | r35: builds-routes.ts:172 stored value not schema-checked | build-sets-routes.test.ts:317 |
| build-sets-routes.test.ts:321 test | r55: builds-routes.ts:225 PUT takes no slot | build-sets-routes.test.ts:331 |
| build-sets-routes.test.ts:322 row | r34: builds-routes.ts:171 absent set answers 410 | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:323 row | r54: builds-routes.ts:229 secret check skipped | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:324 row | r51: builds-routes.ts:230 revision check skipped | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:325 row | r21: builds-routes.ts:242 PUT answers 201 | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:330 assertion | r21: builds-routes.ts:242 PUT answers 201 | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:331 assertion | r55: builds-routes.ts:225 PUT takes no slot | build-sets-routes.test.ts:331 |
| build-sets-routes.test.ts:334 test | r57: build-sets-routes.ts:67 slot taken before credentials | build-sets-routes.test.ts:342 |
| build-sets-routes.test.ts:335 row | r56: build-sets-routes.ts:67 no credential checks | build-sets-routes.test.ts:341 |
| build-sets-routes.test.ts:336 row | r56: build-sets-routes.ts:67 no credential checks | build-sets-routes.test.ts:341 |
| build-sets-routes.test.ts:337 row | r45: build-sets-routes.ts:70 PUT skips the body check | build-sets-routes.test.ts:341 |
| build-sets-routes.test.ts:341 assertion | r56: build-sets-routes.ts:67 no credential checks | build-sets-routes.test.ts:341 |
| build-sets-routes.test.ts:342 assertion | r57: build-sets-routes.ts:67 slot taken before credentials | build-sets-routes.test.ts:342 |
| build-sets-routes.test.ts:347 test | r14: builds-routes.ts:244 PUT reply path `?n=` | build-sets-routes.test.ts:354 |
| build-sets-routes.test.ts:352 assertion | r58: builds-routes.ts:152 create time + 120 s | build-sets-routes.test.ts:352 |
| build-sets-routes.test.ts:354 assertion | r14: builds-routes.ts:244 PUT reply path `?n=` | build-sets-routes.test.ts:354 |
| build-sets-routes.test.ts:359 assertion | r59: builds-routes.ts:236 createdAt overwritten by updatedAt | build-sets-routes.test.ts:359 |
| build-sets-routes.test.ts:360 assertion | r60: builds-routes.ts:198 GET id lower-cased | build-sets-routes.test.ts:360 |
| build-sets-routes.test.ts:363 test | r61: builds-routes.ts:235 no-op PUT keeps the old revision (alternative) | build-sets-routes.test.ts:367 |
| build-sets-routes.test.ts:367 assertion | r61: builds-routes.ts:235 no-op PUT keeps the old revision (alternative) | build-sets-routes.test.ts:367 |
| build-sets-routes.test.ts:368 assertion | r62: builds-routes.ts:235 no-op PUT reports the next revision without writing | build-sets-routes.test.ts:368 |
| build-sets-routes.test.ts:371 test | r63: builds-routes.ts:237 lost CAS retried with a fresh etag (alternative) | build-sets-routes.test.ts:389 |
| build-sets-routes.test.ts:389 assertion | r64: build-store.ts:88 editable replace ignores the etag, memory and file (CAS missing, alternative) | build-sets-routes.test.ts:389 |
| build-sets-routes.test.ts:391 assertion | r65: build-store.ts:88 editable replace writes on a stale etag but reports conflict | build-sets-routes.test.ts:391 |
| build-sets-routes.test.ts:392 assertion | r66: build-sets-routes.ts:42 etag-conflict log text changed | build-sets-routes.test.ts:392 |
| build-sets-routes.test.ts:395 test | r67: builds-routes.ts:237 replaceSet error mapped to conflict | build-sets-routes.test.ts:399 |
| build-sets-routes.test.ts:399 assertion | r67: builds-routes.ts:237 replaceSet error mapped to conflict | build-sets-routes.test.ts:399 |
| build-sets-api.test.ts:38 test | a01: pages/build-sets/[id].ts:24 route passes `'development'` | build-sets-api.test.ts:41 |
| build-sets-api.test.ts:41 assertion | a01: pages/build-sets/[id].ts:24 route passes `'development'` | build-sets-api.test.ts:41 |
| build-sets-api.test.ts:42 assertion | a02: pages/build-sets/[id].ts:12 route deletes on DELETE before the reply | build-sets-api.test.ts:42 |
| build-sets-api.test.ts:45 test | a03: pages/build-sets/[id].ts:24 route drops VERCEL from deploymentEnv | build-sets-api.test.ts:48 |
| build-sets-api.test.ts:48 assertion | a03: pages/build-sets/[id].ts:24 route drops VERCEL from deploymentEnv | build-sets-api.test.ts:48 |
| build-sets-api.test.ts:51 test | a04: pages/build-sets/[id].ts:24 route passes `'production'` | build-sets-api.test.ts:56 |
| build-sets-api.test.ts:56 assertion | a04: pages/build-sets/[id].ts:24 route passes `'production'` | build-sets-api.test.ts:56 |
| build-sets-api.test.ts:57 assertion | r38: builds-routes.ts:189 DELETE does not remove | build-sets-api.test.ts:57 |
| build-sets-api.test.ts:62 test | a06: pages/build-sets/index.ts:9 index sizeLimit 17kb | build-sets-api.test.ts:66 |
| build-sets-api.test.ts:63 row | a06: pages/build-sets/index.ts:9 index sizeLimit 17kb | build-sets-api.test.ts:66 |
| build-sets-api.test.ts:64 row | a07: pages/build-sets/[id].ts:10 [id] sizeLimit 17kb | build-sets-api.test.ts:66 |
| build-sets-api.test.ts:66 assertion | a07: pages/build-sets/[id].ts:10 [id] sizeLimit 17kb | build-sets-api.test.ts:66 |
| build-store.test.ts:254 test | s04: build-store.ts:88 etag compare inverted | build-store.test.ts:255 |
| build-store.test.ts:213 SET_ROWS row createSet (memory) | s01: build-store.ts:131 memory create overwrites | build-store.test.ts:255 |
| build-store.test.ts:213 SET_ROWS row createSet (file) | s02: build-store.ts:183 file create flag `w` | build-store.test.ts:255 |
| build-store.test.ts:218 SET_ROWS row getSet absent (memory, file) | s03: build-store.ts:83 absent get returns {value:null} | build-store.test.ts:255 |
| build-store.test.ts:219 SET_ROWS row replaceSet current etag (memory, file) | s04: build-store.ts:88 etag compare inverted | build-store.test.ts:255 |
| build-store.test.ts:226 SET_ROWS row replaceSet stale etag (memory, file) | r64: build-store.ts:88 editable replace ignores the etag, memory and file (CAS missing, alternative) | build-store.test.ts:255 |
| build-store.test.ts:235 SET_ROWS row replaceSet absent (memory, file) | s06b: build-store.ts:88 absent key replace answers replaced | build-store.test.ts:255 |
| build-store.test.ts:239 SET_ROWS row deleteSet (memory, file) | s07: build-store.ts:92 editable remove is a no-op | build-store.test.ts:255 |
| build-store.test.ts:244 SET_ROWS row separate prefix (memory, file) | b26: build-sets.ts:68 buildSetKey prefix to `named-builds` (shared prefix, alternative) | build-store.test.ts:255 |
| build-store.test.ts:255 assertion | s04: build-store.ts:88 etag compare inverted | build-store.test.ts:255 |
| build-store.test.ts:260 test | b25: build-sets.ts:68 buildSetKey prefix `build-sets` to `build-set` | build-store.test.ts:262 |
| build-store.test.ts:262 assertion | b25: build-sets.ts:68 buildSetKey prefix `build-sets` to `build-set` | build-store.test.ts:262 |
| build-store.test.ts:265 test | s10: build-store.ts:179 file create skips fileFor (alternative: no plain-path check) | build-store.test.ts:270 |
| build-store.test.ts:266 row | s10: build-store.ts:179 file create skips fileFor (alternative: no plain-path check) | build-store.test.ts:270 |
| build-store.test.ts:267 row | s10: build-store.ts:179 file create skips fileFor (alternative: no plain-path check) | build-store.test.ts:270 |
| build-store.test.ts:270 assertion | s10: build-store.ts:179 file create skips fileFor (alternative: no plain-path check) | build-store.test.ts:270 |
| build-store.test.ts:271 assertion | s11: build-store.ts:179 file create writes before fileFor | build-store.test.ts:271 |
| blob-build-store.test.ts:294 test | l01: blob-build-store.ts:77 blob create answers exists | blob-build-store.test.ts:296 |
| blob-build-store.test.ts:296 assertion | l01: blob-build-store.ts:77 blob create answers exists | blob-build-store.test.ts:296 |
| blob-build-store.test.ts:297 assertion | l02: blob-build-store.ts:77 blob create allowOverwrite true | blob-build-store.test.ts:297 |
| blob-build-store.test.ts:298 assertion | l03: blob-build-store.ts:77 create put body + space | blob-build-store.test.ts:298 |
| blob-build-store.test.ts:301 test | l04: blob-build-store.ts:53 absent read returns {value:null} | blob-build-store.test.ts:303 |
| blob-build-store.test.ts:303 assertion | l04: blob-build-store.ts:53 absent read returns {value:null} | blob-build-store.test.ts:303 |
| blob-build-store.test.ts:305 assertion | l05: blob-build-store.ts:56 etag replaced by 'x' | blob-build-store.test.ts:305 |
| blob-build-store.test.ts:306 assertion | l06: blob-build-store.ts:88 set get not fresh | blob-build-store.test.ts:306 |
| blob-build-store.test.ts:309 test | l07: blob-build-store.ts:97 ifMatch etag+'x' | blob-build-store.test.ts:312 |
| blob-build-store.test.ts:312 assertion | l07: blob-build-store.ts:97 ifMatch etag+'x' | blob-build-store.test.ts:312 |
| blob-build-store.test.ts:313 assertion | l08: blob-build-store.ts:97 ifMatch dropped | blob-build-store.test.ts:313 |
| blob-build-store.test.ts:314 assertion | l09: blob-build-store.ts:101 precondition error still writes | blob-build-store.test.ts:314 |
| blob-build-store.test.ts:317 test | l10: blob-build-store.ts:101 not-found maps to replaced | blob-build-store.test.ts:319 |
| blob-build-store.test.ts:319 assertion | l10: blob-build-store.ts:101 not-found maps to replaced | blob-build-store.test.ts:319 |
| blob-build-store.test.ts:320 assertion | l11: blob-build-store.ts:101 not-found creates then conflicts | blob-build-store.test.ts:320 |
| blob-build-store.test.ts:323 test | l12: blob-build-store.ts:108 del dropped | blob-build-store.test.ts:327 |
| blob-build-store.test.ts:327 assertion | l12: blob-build-store.ts:108 del dropped | blob-build-store.test.ts:327 |
| blob-build-store.test.ts:328 assertion | l13: blob-build-store.ts:110 not-found del rethrown | blob-build-store.test.ts:328 |
| blob-build-store.test.ts:331 test | l01: blob-build-store.ts:77 blob create answers exists | blob-build-store.test.ts:335 |
| blob-build-store.test.ts:335 assertion | l01: blob-build-store.ts:77 blob create answers exists | blob-build-store.test.ts:335 |
| blob-build-store.test.ts:337 assertion | l15: blob-build-store.ts:108 set delete hits the named key | blob-build-store.test.ts:337 |
| blob-build-store.test.ts:340 test | l16: blob-build-store.ts:80 create landed read-back dropped (alternative) | blob-build-store.test.ts:350 |
| blob-build-store.test.ts:341 row | l16: blob-build-store.ts:80 create landed read-back dropped (alternative) | blob-build-store.test.ts:350 |
| blob-build-store.test.ts:342 row | l07: blob-build-store.ts:97 ifMatch etag+'x' | blob-build-store.test.ts:350 |
| blob-build-store.test.ts:350 assertion | l16: blob-build-store.ts:80 create landed read-back dropped (alternative) | blob-build-store.test.ts:350 |
| blob-build-store.test.ts:351 assertion | l03b: blob-build-store.ts:97 replace put body + space | blob-build-store.test.ts:351 |
| blob-build-store.test.ts:354 test | l17: blob-build-store.ts:55 weak-etag throw dropped | blob-build-store.test.ts:358 |
| blob-build-store.test.ts:358 assertion | l17: blob-build-store.ts:55 weak-etag throw dropped | blob-build-store.test.ts:358 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:28 assertion | c01: builds-routes.ts:163 create answers 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:28 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:38 test | c02: docs/api/openapi.json:3565 operationId createSet | acceptance/aoe4-build-sets-api-contract.spec.ts:39 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:39 assertion | c02: docs/api/openapi.json:3565 operationId createSet | acceptance/aoe4-build-sets-api-contract.spec.ts:39 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:40 assertion | c03: docs/api/openapi.json:3563 GET added on the index path | acceptance/aoe4-build-sets-api-contract.spec.ts:40 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:41 assertion | c04: docs/api/openapi.json:3805 PATCH added on the id path | acceptance/aoe4-build-sets-api-contract.spec.ts:41 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:42 assertion | c05: docs/api/openapi.json:2674 id parameter pattern {21,22} | acceptance/aoe4-build-sets-api-contract.spec.ts:42 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:45 test | c06: docs/api/openapi.json:4316 DELETE documents 410 | acceptance/aoe4-build-sets-api-contract.spec.ts:52 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:55 test | c07: docs/api/openapi.json:3955 PUT security removed | acceptance/aoe4-build-sets-api-contract.spec.ts:56 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:56 assertion | c07: docs/api/openapi.json:3955 PUT security removed | acceptance/aoe4-build-sets-api-contract.spec.ts:56 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:57 assertion | c08: docs/api/openapi.json:2851 If-Match required false | acceptance/aoe4-build-sets-api-contract.spec.ts:57 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:58 assertion | c09: docs/api/openapi.json:2966 401 header const Basic | acceptance/aoe4-build-sets-api-contract.spec.ts:58 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:60 assertion | c10: docs/api/openapi.json:3827 Cache-Control const no-cache | acceptance/aoe4-build-sets-api-contract.spec.ts:60 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:63 test | c11: docs/api/openapi.json:3567 4096 removed from POST prose | acceptance/aoe4-build-sets-api-contract.spec.ts:65 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:65 assertion | c11: docs/api/openapi.json:3567 4096 removed from POST prose | acceptance/aoe4-build-sets-api-contract.spec.ts:65 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:66 assertion | c12: docs/api/openapi.json:3567 Invalid JSON lower-cased | acceptance/aoe4-build-sets-api-contract.spec.ts:66 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:67 assertion | c13: docs/api/openapi.json:3567 16 kb to 16 KB in prose | acceptance/aoe4-build-sets-api-contract.spec.ts:67 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:68 assertion | c14: docs/api/openapi.json:3722 413 description drops 'with no schema' | acceptance/aoe4-build-sets-api-contract.spec.ts:68 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:72 test | c15: docs/api/openapi.json:4010 PUT 200 refs UpdateNamedBuildResponse | acceptance/aoe4-build-sets-api-contract.spec.ts:75 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:75 assertion | c15: docs/api/openapi.json:4010 PUT 200 refs UpdateNamedBuildResponse | acceptance/aoe4-build-sets-api-contract.spec.ts:75 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:76 assertion | c16: docs/api/openapi.json:6873 BuildSet additionalProperties true | acceptance/aoe4-build-sets-api-contract.spec.ts:76 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:77 assertion | c17: docs/api/openapi.json:6873 BuildSet required drops id | acceptance/aoe4-build-sets-api-contract.spec.ts:77 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:80 assertion | c18: docs/api/openapi.json:6873 BuildSet gains secretHash | acceptance/aoe4-build-sets-api-contract.spec.ts:80 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:83 test | c19: docs/api/openapi.json:3653 three 400 examples removed from POST and PUT | acceptance/aoe4-build-sets-api-contract.spec.ts:86 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:86 assertion | c19: docs/api/openapi.json:3653 three 400 examples removed from POST and PUT | acceptance/aoe4-build-sets-api-contract.spec.ts:86 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:90 assertion | c20: docs/api/openapi.json:4365 production DELETE example text | acceptance/aoe4-build-sets-api-contract.spec.ts:90 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:95 test | c01: builds-routes.ts:163 create answers 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:97 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:97 assertion | c01: builds-routes.ts:163 create answers 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:97 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:98 assertion | c22: builds-routes.ts:163 POST ETag "01" | acceptance/aoe4-build-sets-api-contract.spec.ts:98 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:104 assertion | c21: builds-routes.ts:196 GET status 203 | acceptance/aoe4-build-sets-api-contract.spec.ts:104 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:105 assertion | c23: builds-routes.ts:197 Cache-Control no-cache | acceptance/aoe4-build-sets-api-contract.spec.ts:105 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:108 assertion | c24: builds-routes.ts:198 GET members reversed | acceptance/aoe4-build-sets-api-contract.spec.ts:108 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:112 assertion | c25: builds-routes.ts:242 PUT status 201 | acceptance/aoe4-build-sets-api-contract.spec.ts:112 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:113 assertion | c26: builds-routes.ts:243 PUT ETag revision+1 | acceptance/aoe4-build-sets-api-contract.spec.ts:113 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:117 test | c27: builds-routes.ts:189 DELETE status 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:123 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:123 assertion | c27: builds-routes.ts:189 DELETE status 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:123 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:127 test | c28: docs/api/openapi.json:3654 extra 400 example | acceptance/aoe4-build-sets-api-contract.spec.ts:136 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:136 assertion | c28: docs/api/openapi.json:3654 extra 400 example | acceptance/aoe4-build-sets-api-contract.spec.ts:136 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:141 test | c29: builds-routes.ts:210 WWW-Authenticate Basic | acceptance/aoe4-build-sets-api-contract.spec.ts:143 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:143 assertion | c29: builds-routes.ts:210 WWW-Authenticate Basic | acceptance/aoe4-build-sets-api-contract.spec.ts:143 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:148 test | c30: build-sets-routes.ts:37 404 text changed | acceptance/aoe4-build-sets-api-contract.spec.ts:149 (expectBody; failure reported at openapi-schemas.ts:53) |
| acceptance/aoe4-build-sets-api-contract.spec.ts:155 test | c31: build-sets-routes.ts:51 index Allow adds PUT | acceptance/aoe4-build-sets-api-contract.spec.ts:157 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:157 assertion | c31: build-sets-routes.ts:51 index Allow adds PUT | acceptance/aoe4-build-sets-api-contract.spec.ts:157 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:160 assertion | c32: build-sets-routes.ts:62 id route allows PATCH | acceptance/aoe4-build-sets-api-contract.spec.ts:160 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:164 test | c33: build-sets.ts:24 BUILD_SET_MAX_BYTES 8192 | acceptance/aoe4-build-sets-api-contract.spec.ts:165 (expectBody; failure reported at openapi-schemas.ts:52) |
| acceptance/aoe4-build-sets-api-contract.spec.ts:169 test | c34: pages/build-sets/index.ts:9 index bodyParser false | acceptance/aoe4-build-sets-api-contract.spec.ts:172 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:172 assertion | c34: pages/build-sets/index.ts:9 index bodyParser false | acceptance/aoe4-build-sets-api-contract.spec.ts:172 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:174 assertion | c35: pages/build-sets/index.ts:9 index sizeLimit 64kb | acceptance/aoe4-build-sets-api-contract.spec.ts:174 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:177 test | c36: builds-routes.ts:45 Retry-After header renamed | acceptance/aoe4-build-sets-api-contract.spec.ts:181 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:181 assertion | c36: builds-routes.ts:45 Retry-After header renamed | acceptance/aoe4-build-sets-api-contract.spec.ts:181 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:184 assertion | c37: builds-routes.ts:226 PUT 429 drops headers | acceptance/aoe4-build-sets-api-contract.spec.ts:184 |
| acceptance/aoe4-builds-api-contract.spec.ts:27 test | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-builds-api-contract.spec.ts:28 assertion | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-gathered-resources.spec.ts:67 test | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-gathered-resources.spec.ts:69 assertion | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:29 test | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-named-builds-api-contract.spec.ts:30 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:30 assertion | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-named-builds-api-contract.spec.ts:30 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 test | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 assertion | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |

## Codegen, build, lint

- `codegen`: not set.
- `build` (`link-node-modules.sh . && npx next build`): passes; both `/api/aoe4-build-order/build-sets` routes listed.
- `lint` (`npx tsc --noEmit && npm run lint:dup`): zero issues, 0 clones in both jscpd configs, at tip.
- `git diff --stat origin/main`: 27 files; every file beyond the ticket's named ones is listed above (`editable-store.ts`, `acceptance/openapi-schemas.ts`); no lockfile, cache or reformatting changes.
- Every acceptance spec I added or edited ran; none blocked.

## Invariant check

- A1 (game numbers from data files): no game number touched. Upheld.
- A2 (resources never negative): no resource spend touched. Upheld.
- A3 (same input, same timings): no simulation output touched; set ids and secrets are random, which A3 does not cover. Upheld.
- S3 (bounded requests): set bodies capped at 4,096 bytes by the handler and 16 kb by the parser; members at most 3; writes share the 30/h budget. Upheld.

## Unverified assumptions added

None. The set store methods rest on the three `@vercel/blob` behaviors and the Next parser behavior the ticket already lists; the Blob tests drive `blob-fake-test-helpers.ts`, and the parser's 16 kb plain-text 413 was exercised for real by the contract spec under `next dev`.

## Out-of-scope findings

- `acceptance:setup` needs `cdn.playwright.dev` and `storage.googleapis.com` reachable to install chromium v1248 (the cache held only v1255 for this lockfile's playwright); a sandboxed agent without those hosts cannot provision the harness. Evidence: the first `npm run acceptance:setup` run in this checkout failed with "Connection blocked by network allowlist".
- `CONTEXT.md` Key surfaces still needs the On merge entry for the build-sets routes (factory edit, left to the manager per the ticket).

## Verdict
verdict: needs_review
tip: ab3749624a9633624ec8d67faeb718576e4315da
