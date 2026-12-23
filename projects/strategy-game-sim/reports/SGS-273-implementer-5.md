# SGS-273 implementer report 5

- Ticket: SGS-273, list build sets (`BuildStore.listSetIds`, `listBuildSets`, GET on the build-sets collection)
- Branch: `sgs-273-set-listing-api`, tip `6626b6c3a24691d62f9f94ccc73a5e4ae0b7b6db`, base `origin/main` (`d758cfe`)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-273-set-listing-api`

A previous run stopped without writing a report. It had left three commits (`5bbb6ce`, `c96168f`, `6b85f1b`). I picked
up in that checkout. I did not call `checkout.sh task` again because the manager named this checkout and it already
had the branch. The branch has no `origin/sgs-273-set-listing-api` ref, so the own-commit check had nothing to
compare against. I checked every acceptance criterion against the code and tests. That check found one defect,
against criterion 5, which I fixed. I also corrected the doc sentence that covers it and ran the full mutation
record, which the earlier run never finished. I made two new commits (`5e6a8f6`, `6626b6c`).

## Criteria check

Each criterion maps to code and tests on the branch:

1. `listSetIds` on the memory, file and Blob stores: `build-store.ts` `createMemoryBuildStore`/`createFileBuildStore` `listSetIds`, `blob-build-store.ts` `listSetIds`, shared `build-sets.ts` `buildSetIdOfKey`/`setIdsNewestFirst`. Tests: `build-store.test.ts` "%s listSetIds" and "listSetIds over keys that are not a set", `blob-build-store.test.ts` "listSetIds".
2. GET 200 with no-store, and the empty body: `build-sets-routes.ts` `listReply`. Tests: `build-sets-routes.test.ts` "answers 200 with no-store ..." and "answers an empty list ...".
3. Order, id tiebreak and paging, with the cursor counted after the filters: `build-set-list.ts` `newestFirst`, `listBuildSets`. Tests: "listBuildSets order and paging".
4. `q` and `civ` filters, the 400s before any store access or slot, unknown parameters ignored: `buildSetListQuerySchema`, `matches`, `listReply`. Tests: "listBuildSets filters", "checkBuildSetListQuery", and the route 400 tests.
5. A member's civ is the stored civ, or `english` when the build has none; `civs` is in `CIV_IDS` order: `memberSummary`, `withDefaultCiv`, `setSummary`. Tests: "summarizes a set ..." and the new "lists a member whose stored build has no civ as english". This criterion was not met when I picked up the branch:
   - `storedNamedBuildSchema` requires `buildOrder.civ`, so a stored build with no civ failed the schema and was listed as `name: null, civ: null`;
   - the `?? DEFAULT_CIV` never ran (the type already made it dead), and no test covered the case.
   `withDefaultCiv` now adds `civ: DEFAULT_CIV` to a stored build that has no `civ` key, before the schema check.
6. Read failures are skipped or nulled, and other errors give 503 with nothing cached: `readParsable`, `setSummary`, `memberSummary`, `fill`. Tests: "listBuildSets read failures" and the route 503 rows.
7. No secret fields in any body: `setSummary` builds the summary from named fields. Tests: "carries no secret hash ..." (on the serialized body) and the route 200 test.
8. Scan cap and `truncated`: `fill`. Test: "listBuildSets scan cap", with 501 and 500 sets.
9. Cache, its clear on create and PUT, no clear on a refused write, and one entry per store: `filledLists`, `clearBuildSetListCache`, `clearingListOn`. Tests: "listBuildSets cache" and "the set list cache and set writes".
10. A fill that a clear raced is not stored, on a cold cache too: `clearCounts` and `fill`. Test: "does not cache a cold fill held in %s while %s clears the cache", four rows (listSetIds or getSet, create or PUT).
11. The list limit sits on its own counter: `save-rate-limit.ts` `LIST_RATE_LIMIT`, `takeListSlot`, `takeSlot`. Tests: `save-rate-limit.test.ts` "takeListSlot" and the route 429 tests.
12. 405 with `Allow: GET, POST`, and POST ignores the query: `createBuildSetReply`. Tests: the route 405 rows and "ignores a query on a POST URL ...".
13. OpenAPI 2.14.0, `listBuildSets`, both schemas, and the 405 with no `getOnCreate`: `docs/api/openapi.json`. Specs: the contract specs (all pass, listed below).
14. Playwright API case on the file store: `acceptance/aoe4-build-sets-list.spec.ts` (passes).
15. Docs: `docs/aoe4-build-order-format.md`, `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md` were corrected. A grep for the stale phrases finds none left in a set-route context; the one `Allow: POST` that remains is the `/simulate` route's, which is correct.
16. Invariants: see Invariant check below.

## Files touched (branch vs base)

- `lib/aoe4-build-order/build-set-list.ts` (new): the query schema, summaries, filters, paging, scan cap, and the per-store cache with its stale-fill guard.
- `lib/aoe4-build-order/build-sets.ts`: adds `buildSetPrefix`, `buildSetIdOfKey`, `setIdsNewestFirst`, and `requestIssuesError`, which is now shared with the set request check.
- `lib/aoe4-build-order/build-store.ts`: `listSetIds` on the memory store (writes keep map order) and the file store; comment fixes.
- `lib/aoe4-build-order/blob-build-store.ts`: `listSetIds` over `list({ prefix, cursor, storeId })`.
- `lib/aoe4-build-order/save-rate-limit.ts`: `LIST_RATE_LIMIT`, `takeListSlot`, a shared `takeSlot`, and `SlotResult`.
- `lib/aoe4-build-order/saved-builds.ts`: corrects the `rateCounterKey` doc comment.
- `lib/aoe4-build-order/build-sets-routes.ts`: the GET branch, `Allow: GET, POST`, and the cache clear after a successful create or PUT.
- `pages/api/aoe4-build-order/build-sets/index.ts`: passes `req.query` and widens the response type.
- `lib/aoe4-build-order/blob-fake-test-helpers.ts`: a `list` mock with prefix, cursor and `hasMore` paging, `uploadedAt`, `listPageSize`, `setUploadedAt`.
- `docs/api/openapi.json`: `listBuildSets`, `BuildSetSummary`, `BuildSetListResponse`, the create 405 change, version 2.14.0.
- `docs/aoe4-build-order-format.md`, `ARCHITECTURE.md`, `lib/aoe4-build-order/README.md`: doc corrections and the new list section.
- Tests: `build-set-list.test.ts` (new), `build-sets-routes.test.ts`, `build-store.test.ts`, `blob-build-store.test.ts`, `blob-fake-test-helpers.test.ts`, `save-rate-limit.test.ts`, `build-store.acceptance.test.ts`, `blob-lost-writes.acceptance.test.ts`, `named-build-store.acceptance.test.ts`.
- Acceptance: `acceptance/aoe4-build-sets-list.spec.ts` (new), `aoe4-build-sets-api-contract.spec.ts`, and the four specs that pin the version.

This run's own changes:

- `5e6a8f6`, `docs/aoe4-build-order-format.md`: the listed member's civ sentence now also states the `english` default.
- `6626b6c`, `lib/aoe4-build-order/build-set-list.ts` and `build-set-list.test.ts`: `withDefaultCiv` before the member schema check, plus the new test, which is appended at the end of the file so no existing item line moved.

## Tests run

- Touched unit files (`build-set-list`, `build-sets-routes`, `build-store`, `blob-build-store`, `save-rate-limit`, `blob-fake-test-helpers`): 6 files, 340 passed, 0 failed, at the final tip.
- `commands.unit` (`npm test`), at the final tip: 142 files passed and 1 skipped; 4749 tests passed and 2 skipped. The skips are `blob-build-store.live.test.ts`, which needs `BLOB_LIVE=1` and a real Blob store. REPO.md Tooling gaps accepts that skip as pre-existing.
- What the tests encode:
  - every listed id is one of this env's well-formed set keys, newest write first;
  - no list body carries a secret field;
  - an unreadable set is skipped, and an unreadable member is nulled while its set stays;
  - every other read failure is a 503 and leaves nothing cached;
  - the list and save counters never move each other;
  - a 400 takes no slot and reads no store;
  - a fill that started before a clear is never cached.
- Acceptance spec files, each run alone, at the final tip. Every command ran from the task checkout through `run-command.py` as `bash .../bin/link-node-modules.sh . && npm run acceptance:setup && npx playwright test <spec> --reporter=line`:
  - `acceptance/aoe4-build-sets-list.spec.ts`: 1 passed
  - `acceptance/aoe4-build-sets-api-contract.spec.ts`: 19 passed
  - `acceptance/aoe4-builds-api-contract.spec.ts`: 22 passed
  - `acceptance/aoe4-gathered-resources.spec.ts`: 6 passed
  - `acceptance/aoe4-named-builds-api-contract.spec.ts`: 15 passed
  - `acceptance/aoe4-simulate-api-issue-shape.spec.ts`: 3 passed
  - None was skipped.

## Pre-existing tests edited

All of these fall under the ticket's Scope rule "Existing tests the change inverts": a test of the changed behavior gets the new expected value.

- `lib/aoe4-build-order/build-sets-routes.test.ts`: "answers 405 with Allow: POST for any other method" is now a table over PUT, DELETE and PATCH that expects `Allow: GET, POST` and `use GET or POST`. The `postSet` helper passes `query`. This test is named in Scope.
- `acceptance/aoe4-build-sets-api-contract.spec.ts`:
  - the operation id list now has `listBuildSets`;
  - the collection path keys are `['get', 'post']`;
  - the documented statuses include `listBuildSets`;
  - the header test covers the list 429, 200 and 405;
  - the schema test covers the two new schemas;
  - the 405 test uses DELETE on the collection with `Allow: GET, POST` and the `deleteOnCollection` example.
  All of these are named in Scope.
- `acceptance/aoe4-builds-api-contract.spec.ts:27`, `aoe4-gathered-resources.spec.ts:67`, `aoe4-named-builds-api-contract.spec.ts:30`, `aoe4-simulate-api-issue-shape.spec.ts:13`: `2.13.0` became `2.14.0`, in the test name and the assertion. Named in Scope.
- `lib/aoe4-build-order/build-store.acceptance.test.ts:30`: the export list of `save-rate-limit.ts` gains `LIST_RATE_LIMIT` and `takeListSlot`, which is the changed behavior.
- `lib/aoe4-build-order/blob-build-store.test.ts`, `blob-fake-test-helpers.test.ts`, `blob-lost-writes.acceptance.test.ts`, `named-build-store.acceptance.test.ts`: the mocks gain `list`. Scope requires this: "every call of `installBlobFake` passes it".

## Doc claims

Each sentence was reread against the code it describes.

- Format doc, Listing sets: "`members` keeps the set's member order, each `{ id, name, civ }` from the member's stored named build: its `buildOrder.name` and `buildOrder.civ`, or `english` (`DEFAULT_CIV`) for a stored build with no `civ`." Source: `build-set-list.ts:memberSummary`, `model.ts:DEFAULT_CIV = 'english'`.
- "A member the store no longer holds, whose stored text is not JSON, or that fails its schema is listed with `name: null` and `civ: null`, and the set stays." Source: `memberSummary` and `readParsable` (a `SyntaxError` reads as absent).
- "A set deleted between the key listing and its read, a set whose stored text is not JSON and a set that fails its schema are left out. Any other failure to list the keys or to read a set or a member is a 503 `{ error }`." Source: `setSummary`, `readParsable`, and the `listReply` catch with `storageUnavailable`.
- "A bad query is 400 with an issue per bad parameter, before the store is read or a list slot is taken." Source: `listReply` (the check comes before `deps.store()`) and `requestIssuesError` (first issue per path).
- "Sets are ordered by `updatedAt`, newest first, then by id." Source: `newestFirst`. "A cursor at or past the end gives `sets: []` and `nextCursor: null`." Source: `listBuildSets`.
- "The server summarizes at most `BUILD_SET_LIST_MAX_SCANNED` (500) sets, the first ones `listSetIds` returns ..., and `truncated` is true when the store holds more." Source: `fill`. "The store holds more" means `listSetIds` returned more than 500 ids.
- "Each server instance keeps the full summary list ... for `BUILD_SET_LIST_CACHE_MS` (60 s) from the time it was filled ... A successful set create or update clears it on the instance that served the write ... A delete does not clear it ... A list whose reads were already in flight when a write cleared the list does not fill it. A failed list fills nothing." Source: the module-level `filledLists`/`clearCounts` WeakMaps, `clearingListOn(201|200, ...)`, and `fill`, which stores its result only after every read succeeds and only when the clear count is unchanged. `readOrDeleteEditable` has no clear call.
- "A list costs one slot of `LIST_RATE_LIMIT`, 120 lists per client per hour, counted on its own counter ..." Source: `takeListSlot` (key `list:<clientKey>`) and `LIST_RATE_LIMIT.windowSeconds = SAVE_RATE_LIMIT.windowSeconds` (3600).
- Storage: "`<env>/rate-limit/list:<client>.json` for set-list counters". Source: `rateCounterKey(env, 'list:' + key)`.
- Storage: the `listSetIds` bullet (memory store in reverse write order, where a replace counts as a write; file store by mtime; Blob store by `uploadedAt`; the malformed-key skip; `[]` for a missing directory; Blob `cursor` paging, then a sort). Source: `writeNow` (delete, then set), the file `listSetIds` (readdir with ENOENT giving `[]`, then `stat().mtimeMs`), the Blob `listSetIds` loop, and `buildSetIdOfKey`.
- "Save and list limits. `save-rate-limit.ts` owns ... both fixed windows of one hour". Source: `takeSlot` with `WINDOW_MS`.
- Named builds bullet: "a build-set list costs a slot of its own list limit". Build sets bullets: "A create, a read and an update never read the members ... Only the list reads them", "reads of one set and deletes cost nothing, and a list costs a slot of the list limit", "On the collection route, any method but `GET` and `POST` is 405 with `Allow: GET, POST`." Source: `createBuildSetReply` and `buildSetReply`.
- `ARCHITECTURE.md` rows and the `lib/aoe4-build-order/README.md` module map: these list the module contents named above (`build-set-list.ts`, the list limit in `save-rate-limit.ts`, `listSetIds` on each store).
- Code comments:
  - `build-set-list.ts`: "Bumped by every clear. A fill keeps its result only when no clear ran since it began, even one that found no entry." (`clearBuildSetListCache` and `fill`)
  - "Sets summarized at once, so a full scan does not open hundreds of store reads together." (`READ_BATCH = 25`)
  - "A record whose stored text is not JSON reads as absent; any other failure is a storage error." (`readParsable`)
  - "The stored-build schema requires a civ, so a build stored with none would fail it; such a build is English." (`withDefaultCiv`; `schema.ts` `orderObject` declares `civ: text<CivId>(...)` with no `.optional()`)
  - `blob-build-store.ts`: "A list page is not in upload order, so every page is read before sorting."
  - `build-store.ts`: "Deleting first moves the key to the end of the map, so map order stays write order for listSetIds."
  - `save-rate-limit.ts`: the Windows file-name note on the `list:` key, which Scope requires.
  - The header comments of `build-store.ts`, `save-rate-limit.ts` and `build-sets-routes.ts`, and the doc comments `CounterUpdate`, `BuildStore` and `rateCounterKey`, now name the list counter. Scope requires these.
- The OpenAPI descriptions restate these same rules. The contract specs check their structure and examples against the real responses.

## Pinned outputs

None. The ticket pins no engine output.

## Mutation checks

I built the table from this run of `mutation-items.sh <task checkout> origin/main`:

at 6626b6c3a24691d62f9f94ccc73a5e4ae0b7b6db 517e5652879f9eeb

How the checks ran:

- Scratch: every break ran in the `mutate-SGS-273` scratch (`checkout.sh scratch "$PROJECT_DIR" mutate-SGS-273 sgs-273-set-listing-api sgs-273-set-listing-api`), never in the task checkout.
- The final run was on a scratch at `6626b6c`. I made the scratch three times; the earlier two (at `5e6a8f6`) served the first full pass and one extra break. The task checkout had no uncommitted or untracked files at any point, so nothing had to be copied into the scratch.
- Provisioning, through `run-command.py <scratch>` each time: `bash .../bin/link-node-modules.sh . && npm run acceptance:setup`. No codegen is set.
- How each break ran:
  1. A driver applied one break in the scratch.
  2. It ran either every touched unit file (`npx vitest run <7 files> --reporter=json`), or the named acceptance spec file alone, setup first: `bash .../link-node-modules.sh . && npm run acceptance:setup && npx playwright test <spec> [-g <test>] --reporter=json`.
  3. It recorded each failing test with the test-file `file:line` of its first failure.
  4. It reset with `git checkout -- <file>` and `git diff --exit-code`.
- Rerun: at `6626b6c` I reran every break, unit and acceptance. The table cites that run.
- Break line numbers are the scratch file's line at the break. OpenAPI breaks are edits of the parsed document; their line is that of the node changed.
- Tree records, from `tree-record.py` on the task checkout. Before each scratch: an empty status listing with `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After each removal: the same empty listing and the same hash. They match.
- One break, L1 (last-page `nextCursor` set to the offset), makes `allPages` in `build-set-list.test.ts` loop forever and crash its worker. The table therefore cites L1 only for the route-file assertions it fails, and the build-set-list items use other breaks.
- Item rows: first cell is the item, then the break (id: file:line and the change), then the failing assertion. Claim rows come after, one per claim a test name makes. A claim that names a choice gives the rejected alternative in its claim words.

| item | break | failing line |
|---|---|---|
| acceptance/aoe4-build-sets-api-contract.spec.ts:41 | A1: docs/api/openapi.json:6198 listBuildSets operationId -> listSets | acceptance/aoe4-build-sets-api-contract.spec.ts:42 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:42 | A1: docs/api/openapi.json:6198 listBuildSets operationId -> listSets | acceptance/aoe4-build-sets-api-contract.spec.ts:42 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:43 | A2: docs/api/openapi.json:6196 collection path gains a put operation | acceptance/aoe4-build-sets-api-contract.spec.ts:43 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:59 | A4: docs/api/openapi.json:6808 updateBuildSet security -> [] | acceptance/aoe4-build-sets-api-contract.spec.ts:60 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:68 | A10: docs/api/openapi.json:6212 civ parameter required -> true | acceptance/aoe4-build-sets-api-contract.spec.ts:69 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:69 | A10: docs/api/openapi.json:6212 civ parameter required -> true | acceptance/aoe4-build-sets-api-contract.spec.ts:69 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:85 | A11: docs/api/openapi.json:6196 list 200 schema inlined, BuildSetListResponse unreferenced | acceptance/aoe4-build-sets-api-contract.spec.ts:88 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:96 | A15: docs/api/openapi.json:9997 BuildSetSummary member additionalProperties -> true | acceptance/aoe4-build-sets-api-contract.spec.ts:96 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:179 | PR1: lib/aoe4-build-order/build-sets-routes.ts:82 405 names only POST | acceptance/aoe4-build-sets-api-contract.spec.ts:179 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:181 | A16: docs/api/openapi.json:6359 list 405 example summary changed | acceptance/aoe4-build-sets-api-contract.spec.ts:181 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:187 | PR4: lib/aoe4-build-order/build-sets-routes.ts:66 list answers 201 | acceptance/aoe4-build-sets-api-contract.spec.ts:191 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:191 | PR4: lib/aoe4-build-order/build-sets-routes.ts:66 list answers 201 | acceptance/aoe4-build-sets-api-contract.spec.ts:191 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:192 | PR5: lib/aoe4-build-order/build-sets-routes.ts:66 list has no Cache-Control | acceptance/aoe4-build-sets-api-contract.spec.ts:192 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:194 | PL65: lib/aoe4-build-order/build-set-list.ts:153 list answers no sets | acceptance/aoe4-build-sets-api-contract.spec.ts:194 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:199 | A17: docs/api/openapi.json:6302 an extra list 400 example | acceptance/aoe4-build-sets-api-contract.spec.ts:205 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:205 | A17: docs/api/openapi.json:6302 an extra list 400 example | acceptance/aoe4-build-sets-api-contract.spec.ts:205 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:211 | PR16: lib/aoe4-build-order/build-sets-routes.ts:65 list 429 without Retry-After | acceptance/aoe4-build-sets-api-contract.spec.ts:214 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:214 | PR16: lib/aoe4-build-order/build-sets-routes.ts:65 list 429 without Retry-After | acceptance/aoe4-build-sets-api-contract.spec.ts:214 |
| acceptance/aoe4-build-sets-list.spec.ts:14 | PR4: lib/aoe4-build-order/build-sets-routes.ts:66 list answers 201 | acceptance/aoe4-build-sets-list.spec.ts:14 |
| acceptance/aoe4-build-sets-list.spec.ts:15 | PR5: lib/aoe4-build-order/build-sets-routes.ts:66 list has no Cache-Control | acceptance/aoe4-build-sets-list.spec.ts:15 |
| acceptance/aoe4-build-sets-list.spec.ts:22 | PL2: lib/aoe4-build-order/build-set-list.ts:102 civs in first-seen member order | acceptance/aoe4-build-sets-list.spec.ts:30 |
| acceptance/aoe4-build-sets-list.spec.ts:30 | PL2: lib/aoe4-build-order/build-set-list.ts:102 civs in first-seen member order | acceptance/aoe4-build-sets-list.spec.ts:30 |
| acceptance/aoe4-build-sets-list.spec.ts:38 | PL34: lib/aoe4-build-order/build-set-list.ts:140 civ filter inverted | acceptance/aoe4-build-sets-list.spec.ts:38 |
| acceptance/aoe4-build-sets-list.spec.ts:39 | PL32: lib/aoe4-build-order/build-set-list.ts:150 a filter matching nothing falls back to every set | acceptance/aoe4-build-sets-list.spec.ts:39 |
| acceptance/aoe4-builds-api-contract.spec.ts:27 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-builds-api-contract.spec.ts:28 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-gathered-resources.spec.ts:67 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-gathered-resources.spec.ts:69 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:30 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:31 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| lib/aoe4-build-order/blob-build-store.test.ts:339 | S1: lib/aoe4-build-order/build-sets.ts:87 ids sorted oldest first | lib/aoe4-build-order/blob-build-store.test.ts:347 |
| lib/aoe4-build-order/blob-build-store.test.ts:347 | S1: lib/aoe4-build-order/build-sets.ts:87 ids sorted oldest first | lib/aoe4-build-order/blob-build-store.test.ts:347 |
| lib/aoe4-build-order/blob-build-store.test.ts:348 | BB3: lib/aoe4-build-order/blob-build-store.ts:151 list called without the prefix | lib/aoe4-build-order/blob-build-store.test.ts:348 |
| lib/aoe4-build-order/blob-build-store.test.ts:355 | S1: lib/aoe4-build-order/build-sets.ts:87 ids sorted oldest first | lib/aoe4-build-order/blob-build-store.test.ts:358 |
| lib/aoe4-build-order/blob-build-store.test.ts:358 | S1: lib/aoe4-build-order/build-sets.ts:87 ids sorted oldest first | lib/aoe4-build-order/blob-build-store.test.ts:358 |
| lib/aoe4-build-order/blob-build-store.test.ts:359 | BB6: lib/aoe4-build-order/blob-build-store.ts:97 replace sends a wrong etag | lib/aoe4-build-order/blob-build-store.test.ts:359 |
| lib/aoe4-build-order/blob-build-store.test.ts:360 | F1: lib/aoe4-build-order/blob-fake-test-helpers.ts:91 overwrite keeps the first uploadedAt | lib/aoe4-build-order/blob-build-store.test.ts:360 |
| lib/aoe4-build-order/blob-build-store.test.ts:363 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/blob-build-store.test.ts:371 |
| lib/aoe4-build-order/blob-build-store.test.ts:364 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/blob-build-store.test.ts:371 |
| lib/aoe4-build-order/blob-build-store.test.ts:365 | S5: lib/aoe4-build-order/build-sets.ts:77 any file extension stripped | lib/aoe4-build-order/blob-build-store.test.ts:371 |
| lib/aoe4-build-order/blob-build-store.test.ts:366 | S6: lib/aoe4-build-order/build-sets.ts:78 id is the base name of any key under the prefix | lib/aoe4-build-order/blob-build-store.test.ts:371 |
| lib/aoe4-build-order/blob-build-store.test.ts:371 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/blob-build-store.test.ts:371 |
| lib/aoe4-build-order/blob-build-store.test.ts:374 | BB5: lib/aoe4-build-order/blob-build-store.ts:151 list error reads as no blobs | lib/aoe4-build-order/blob-build-store.test.ts:377 |
| lib/aoe4-build-order/blob-build-store.test.ts:377 | BB5: lib/aoe4-build-order/blob-build-store.ts:151 list error reads as no blobs | lib/aoe4-build-order/blob-build-store.test.ts:377 |
| lib/aoe4-build-order/blob-fake-test-helpers.test.ts:124 | F3: lib/aoe4-build-order/blob-fake-test-helpers.ts:162 cursor one short | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:128 |
| lib/aoe4-build-order/blob-fake-test-helpers.test.ts:128 | F3: lib/aoe4-build-order/blob-fake-test-helpers.ts:162 cursor one short | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:128 |
| lib/aoe4-build-order/blob-fake-test-helpers.test.ts:129 | F4: lib/aoe4-build-order/blob-fake-test-helpers.ts:158 page starts one past the cursor | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:129 |
| lib/aoe4-build-order/blob-fake-test-helpers.test.ts:132 | F1: lib/aoe4-build-order/blob-fake-test-helpers.ts:91 overwrite keeps the first uploadedAt | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:136 |
| lib/aoe4-build-order/blob-fake-test-helpers.test.ts:136 | F1: lib/aoe4-build-order/blob-fake-test-helpers.ts:91 overwrite keeps the first uploadedAt | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:136 |
| lib/aoe4-build-order/blob-fake-test-helpers.test.ts:138 | F2: lib/aoe4-build-order/blob-fake-test-helpers.ts:97 setUploadedAt does nothing | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:138 |
| lib/aoe4-build-order/blob-fake-test-helpers.test.ts:141 | F8: lib/aoe4-build-order/blob-fake-test-helpers.ts:122 reset keeps the page size | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:145 |
| lib/aoe4-build-order/blob-fake-test-helpers.test.ts:145 | F8: lib/aoe4-build-order/blob-fake-test-helpers.ts:122 reset keeps the page size | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:145 |
| lib/aoe4-build-order/build-set-list.test.ts:69 | L1b: lib/aoe4-build-order/build-set-list.ts:134 an empty store reads as truncated | lib/aoe4-build-order/build-set-list.test.ts:70 |
| lib/aoe4-build-order/build-set-list.test.ts:70 | L1b: lib/aoe4-build-order/build-set-list.ts:134 an empty store reads as truncated | lib/aoe4-build-order/build-set-list.test.ts:70 |
| lib/aoe4-build-order/build-set-list.test.ts:73 | L2: lib/aoe4-build-order/build-set-list.ts:102 civs in first-seen member order instead of CIV_IDS order | lib/aoe4-build-order/build-set-list.test.ts:79 |
| lib/aoe4-build-order/build-set-list.test.ts:79 | L2: lib/aoe4-build-order/build-set-list.ts:102 civs in first-seen member order instead of CIV_IDS order | lib/aoe4-build-order/build-set-list.test.ts:79 |
| lib/aoe4-build-order/build-set-list.test.ts:96 | L6: lib/aoe4-build-order/build-set-list.ts:103 summary copies secretHash | lib/aoe4-build-order/build-set-list.test.ts:102 |
| lib/aoe4-build-order/build-set-list.test.ts:101 | L5: lib/aoe4-build-order/build-set-list.ts:100 set name emptied | lib/aoe4-build-order/build-set-list.test.ts:101 |
| lib/aoe4-build-order/build-set-list.test.ts:118 | L10: lib/aoe4-build-order/build-set-list.ts:91 an absent set throws instead of being skipped | lib/aoe4-build-order/build-set-list.test.ts:135 |
| lib/aoe4-build-order/build-set-list.test.ts:119 | L10: lib/aoe4-build-order/build-set-list.ts:91 an absent set throws instead of being skipped | lib/aoe4-build-order/build-set-list.test.ts:135 |
| lib/aoe4-build-order/build-set-list.test.ts:126 | L10: lib/aoe4-build-order/build-set-list.ts:91 an absent set throws instead of being skipped | lib/aoe4-build-order/build-set-list.test.ts:135 |
| lib/aoe4-build-order/build-set-list.test.ts:129 | L12: lib/aoe4-build-order/build-set-list.ts:93 a set failing its schema is not skipped | lib/aoe4-build-order/build-set-list.test.ts:135 |
| lib/aoe4-build-order/build-set-list.test.ts:135 | L10: lib/aoe4-build-order/build-set-list.ts:91 an absent set throws instead of being skipped | lib/aoe4-build-order/build-set-list.test.ts:135 |
| lib/aoe4-build-order/build-set-list.test.ts:138 | L14: lib/aoe4-build-order/build-set-list.ts:85 a member failing its schema is not nulled | lib/aoe4-build-order/build-set-list.test.ts:151 |
| lib/aoe4-build-order/build-set-list.test.ts:139 | L64: lib/aoe4-build-order/build-set-list.ts:97 an unreadable member is dropped instead of nulled | lib/aoe4-build-order/build-set-list.test.ts:153 |
| lib/aoe4-build-order/build-set-list.test.ts:140 | L64: lib/aoe4-build-order/build-set-list.ts:97 an unreadable member is dropped instead of nulled | lib/aoe4-build-order/build-set-list.test.ts:153 |
| lib/aoe4-build-order/build-set-list.test.ts:143 | L64: lib/aoe4-build-order/build-set-list.ts:97 an unreadable member is dropped instead of nulled | lib/aoe4-build-order/build-set-list.test.ts:153 |
| lib/aoe4-build-order/build-set-list.test.ts:152 | L68: lib/aoe4-build-order/build-set-list.ts:98 a set with an unreadable member is dropped | lib/aoe4-build-order/build-set-list.test.ts:152 |
| lib/aoe4-build-order/build-set-list.test.ts:153 | L16: lib/aoe4-build-order/build-set-list.ts:85 unreadable member gets the default civ | lib/aoe4-build-order/build-set-list.test.ts:153 |
| lib/aoe4-build-order/build-set-list.test.ts:156 | L17: lib/aoe4-build-order/build-set-list.ts:127 listSetIds failure reads as no sets | lib/aoe4-build-order/build-set-list.test.ts:165 |
| lib/aoe4-build-order/build-set-list.test.ts:157 | L17: lib/aoe4-build-order/build-set-list.ts:127 listSetIds failure reads as no sets | lib/aoe4-build-order/build-set-list.test.ts:165 |
| lib/aoe4-build-order/build-set-list.test.ts:158 | L18: lib/aoe4-build-order/build-set-list.ts:68 every read error reads as absent | lib/aoe4-build-order/build-set-list.test.ts:165 |
| lib/aoe4-build-order/build-set-list.test.ts:159 | L18: lib/aoe4-build-order/build-set-list.ts:68 every read error reads as absent | lib/aoe4-build-order/build-set-list.test.ts:165 |
| lib/aoe4-build-order/build-set-list.test.ts:165 | L17: lib/aoe4-build-order/build-set-list.ts:127 listSetIds failure reads as no sets | lib/aoe4-build-order/build-set-list.test.ts:165 |
| lib/aoe4-build-order/build-set-list.test.ts:167 | L19: lib/aoe4-build-order/build-set-list.ts:126 an empty entry is cached before the reads, so a failed fill leaves it | lib/aoe4-build-order/build-set-list.test.ts:167 |
| lib/aoe4-build-order/build-set-list.test.ts:172 | L20: lib/aoe4-build-order/build-set-list.ts:107 id tiebreak descending | lib/aoe4-build-order/build-set-list.test.ts:178 |
| lib/aoe4-build-order/build-set-list.test.ts:178 | L20: lib/aoe4-build-order/build-set-list.ts:107 id tiebreak descending | lib/aoe4-build-order/build-set-list.test.ts:178 |
| lib/aoe4-build-order/build-set-list.test.ts:187 | L22: lib/aoe4-build-order/build-set-list.ts:153 page holds one set more than the page size | lib/aoe4-build-order/build-set-list.test.ts:191 |
| lib/aoe4-build-order/build-set-list.test.ts:191 | L22: lib/aoe4-build-order/build-set-list.ts:153 page holds one set more than the page size | lib/aoe4-build-order/build-set-list.test.ts:191 |
| lib/aoe4-build-order/build-set-list.test.ts:192 | L23: lib/aoe4-build-order/build-set-list.ts:153 nextCursor one short | lib/aoe4-build-order/build-set-list.test.ts:192 |
| lib/aoe4-build-order/build-set-list.test.ts:194 | L24: lib/aoe4-build-order/build-set-list.ts:153 later pages skip their first set | lib/aoe4-build-order/build-set-list.test.ts:194 |
| lib/aoe4-build-order/build-set-list.test.ts:195 | L25: lib/aoe4-build-order/build-set-list.ts:153 later pages reversed | lib/aoe4-build-order/build-set-list.test.ts:195 |
| lib/aoe4-build-order/build-set-list.test.ts:198 | L26: lib/aoe4-build-order/build-set-list.ts:153 later pages repeat the previous page last set | lib/aoe4-build-order/build-set-list.test.ts:203 |
| lib/aoe4-build-order/build-set-list.test.ts:199 | L28: lib/aoe4-build-order/build-set-list.ts:153 a cursor at the end still gets a nextCursor | lib/aoe4-build-order/build-set-list.test.ts:203 |
| lib/aoe4-build-order/build-set-list.test.ts:200 | L27: lib/aoe4-build-order/build-set-list.ts:153 a cursor past the end answers the last page | lib/aoe4-build-order/build-set-list.test.ts:203 |
| lib/aoe4-build-order/build-set-list.test.ts:203 | L26: lib/aoe4-build-order/build-set-list.ts:153 later pages repeat the previous page last set | lib/aoe4-build-order/build-set-list.test.ts:203 |
| lib/aoe4-build-order/build-set-list.test.ts:206 | L22: lib/aoe4-build-order/build-set-list.ts:153 page holds one set more than the page size | lib/aoe4-build-order/build-set-list.test.ts:209 |
| lib/aoe4-build-order/build-set-list.test.ts:209 | L22: lib/aoe4-build-order/build-set-list.ts:153 page holds one set more than the page size | lib/aoe4-build-order/build-set-list.test.ts:209 |
| lib/aoe4-build-order/build-set-list.test.ts:210 | L25: lib/aoe4-build-order/build-set-list.ts:153 later pages reversed | lib/aoe4-build-order/build-set-list.test.ts:210 |
| lib/aoe4-build-order/build-set-list.test.ts:225 | L16: lib/aoe4-build-order/build-set-list.ts:85 unreadable member gets the default civ | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:226 | L30: lib/aoe4-build-order/build-set-list.ts:143 set-name match is case-sensitive | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:227 | L31: lib/aoe4-build-order/build-set-list.ts:143 q ignores member names | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:228 | L32: lib/aoe4-build-order/build-set-list.ts:150 a filter matching nothing falls back to every set | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:229 | L33: lib/aoe4-build-order/build-set-list.ts:26 q not trimmed | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:230 | L34: lib/aoe4-build-order/build-set-list.ts:140 civ filter inverted | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:231 | L35: lib/aoe4-build-order/build-set-list.ts:140 a set with no known civ matches every civ | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:232 | L36: lib/aoe4-build-order/build-set-list.ts:140 civ ignored when q is given | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:234 | L16: lib/aoe4-build-order/build-set-list.ts:85 unreadable member gets the default civ | lib/aoe4-build-order/build-set-list.test.ts:234 |
| lib/aoe4-build-order/build-set-list.test.ts:245 | L33: lib/aoe4-build-order/build-set-list.ts:26 q not trimmed | lib/aoe4-build-order/build-set-list.test.ts:246 |
| lib/aoe4-build-order/build-set-list.test.ts:246 | L33: lib/aoe4-build-order/build-set-list.ts:26 q not trimmed | lib/aoe4-build-order/build-set-list.test.ts:246 |
| lib/aoe4-build-order/build-set-list.test.ts:249 | L40: lib/aoe4-build-order/build-set-list.ts:27 q limit 99 | lib/aoe4-build-order/build-set-list.test.ts:250 |
| lib/aoe4-build-order/build-set-list.test.ts:250 | L40: lib/aoe4-build-order/build-set-list.ts:27 q limit 99 | lib/aoe4-build-order/build-set-list.test.ts:250 |
| lib/aoe4-build-order/build-set-list.test.ts:253 | L41: lib/aoe4-build-order/build-set-list.ts:27 q limit 101 | lib/aoe4-build-order/build-set-list.test.ts:260 |
| lib/aoe4-build-order/build-set-list.test.ts:254 | L41: lib/aoe4-build-order/build-set-list.ts:27 q limit 101 | lib/aoe4-build-order/build-set-list.test.ts:260 |
| lib/aoe4-build-order/build-set-list.test.ts:255 | L42: lib/aoe4-build-order/build-set-list.ts:29 civ any string | lib/aoe4-build-order/build-set-list.test.ts:260 |
| lib/aoe4-build-order/build-set-list.test.ts:256 | L43: lib/aoe4-build-order/build-set-list.ts:30 cursor needs only a leading digit | lib/aoe4-build-order/build-set-list.test.ts:260 |
| lib/aoe4-build-order/build-set-list.test.ts:257 | L44: lib/aoe4-build-order/build-set-list.ts:30 cursor may be negative | lib/aoe4-build-order/build-set-list.test.ts:260 |
| lib/aoe4-build-order/build-set-list.test.ts:258 | L45: lib/aoe4-build-order/build-set-list.ts:25 q coerced from any value | lib/aoe4-build-order/build-set-list.test.ts:260 |
| lib/aoe4-build-order/build-set-list.test.ts:260 | L41: lib/aoe4-build-order/build-set-list.ts:27 q limit 101 | lib/aoe4-build-order/build-set-list.test.ts:260 |
| lib/aoe4-build-order/build-set-list.test.ts:265 | L28: lib/aoe4-build-order/build-set-list.ts:153 a cursor at the end still gets a nextCursor | lib/aoe4-build-order/build-set-list.test.ts:274 |
| lib/aoe4-build-order/build-set-list.test.ts:266 | L47: lib/aoe4-build-order/build-set-list.ts:134 truncated only past cap + 1 | lib/aoe4-build-order/build-set-list.test.ts:274 |
| lib/aoe4-build-order/build-set-list.test.ts:267 | L48: lib/aoe4-build-order/build-set-list.ts:134 truncated at exactly the cap | lib/aoe4-build-order/build-set-list.test.ts:274 |
| lib/aoe4-build-order/build-set-list.test.ts:274 | L28: lib/aoe4-build-order/build-set-list.ts:153 a cursor at the end still gets a nextCursor | lib/aoe4-build-order/build-set-list.test.ts:274 |
| lib/aoe4-build-order/build-set-list.test.ts:275 | L30: lib/aoe4-build-order/build-set-list.ts:143 set-name match is case-sensitive | lib/aoe4-build-order/build-set-list.test.ts:275 |
| lib/aoe4-build-order/build-set-list.test.ts:276 | L49: lib/aoe4-build-order/build-set-list.ts:128 every id is read, then the first cap kept | lib/aoe4-build-order/build-set-list.test.ts:276 |
| lib/aoe4-build-order/build-set-list.test.ts:290 | L20: lib/aoe4-build-order/build-set-list.ts:107 id tiebreak descending | lib/aoe4-build-order/build-set-list.test.ts:298 |
| lib/aoe4-build-order/build-set-list.test.ts:292 | L51: lib/aoe4-build-order/build-set-list.ts:98 summary id lowercased | lib/aoe4-build-order/build-set-list.test.ts:292 |
| lib/aoe4-build-order/build-set-list.test.ts:293 | L52: lib/aoe4-build-order/build-set-list.ts:127 fill calls listSetIds twice | lib/aoe4-build-order/build-set-list.test.ts:293 |
| lib/aoe4-build-order/build-set-list.test.ts:295 | L30: lib/aoe4-build-order/build-set-list.ts:143 set-name match is case-sensitive | lib/aoe4-build-order/build-set-list.test.ts:295 |
| lib/aoe4-build-order/build-set-list.test.ts:296 | L53: lib/aoe4-build-order/build-set-list.ts:149 the cache never hits | lib/aoe4-build-order/build-set-list.test.ts:296 |
| lib/aoe4-build-order/build-set-list.test.ts:297 | L54: lib/aoe4-build-order/build-set-list.ts:115 cache kept per query instead of shared | lib/aoe4-build-order/build-set-list.test.ts:297 |
| lib/aoe4-build-order/build-set-list.test.ts:298 | L20: lib/aoe4-build-order/build-set-list.ts:107 id tiebreak descending | lib/aoe4-build-order/build-set-list.test.ts:298 |
| lib/aoe4-build-order/build-set-list.test.ts:299 | L57: lib/aoe4-build-order/build-set-list.ts:126 a refill reuses the cached summaries of ids it already holds | lib/aoe4-build-order/build-set-list.test.ts:299 |
| lib/aoe4-build-order/build-set-list.test.ts:302 | L20: lib/aoe4-build-order/build-set-list.ts:107 id tiebreak descending | lib/aoe4-build-order/build-set-list.test.ts:307 |
| lib/aoe4-build-order/build-set-list.test.ts:307 | L20: lib/aoe4-build-order/build-set-list.ts:107 id tiebreak descending | lib/aoe4-build-order/build-set-list.test.ts:307 |
| lib/aoe4-build-order/build-set-list.test.ts:309 | L52: lib/aoe4-build-order/build-set-list.ts:127 fill calls listSetIds twice | lib/aoe4-build-order/build-set-list.test.ts:309 |
| lib/aoe4-build-order/build-set-list.test.ts:312 | L52: lib/aoe4-build-order/build-set-list.ts:127 fill calls listSetIds twice | lib/aoe4-build-order/build-set-list.test.ts:320 |
| lib/aoe4-build-order/build-set-list.test.ts:319 | L53: lib/aoe4-build-order/build-set-list.ts:149 the cache never hits | lib/aoe4-build-order/build-set-list.test.ts:319 |
| lib/aoe4-build-order/build-set-list.test.ts:320 | L52: lib/aoe4-build-order/build-set-list.ts:127 fill calls listSetIds twice | lib/aoe4-build-order/build-set-list.test.ts:320 |
| lib/aoe4-build-order/build-set-list.test.ts:325 | L69: lib/aoe4-build-order/build-set-list.ts:78 a stored build with no civ is not given one | lib/aoe4-build-order/build-set-list.test.ts:331 |
| lib/aoe4-build-order/build-set-list.test.ts:331 | L69: lib/aoe4-build-order/build-set-list.ts:78 a stored build with no civ is not given one | lib/aoe4-build-order/build-set-list.test.ts:331 |
| lib/aoe4-build-order/build-sets-routes.test.ts:87 | R1: lib/aoe4-build-order/build-sets-routes.ts:82 405 names only POST | lib/aoe4-build-order/build-sets-routes.test.ts:89 |
| lib/aoe4-build-order/build-sets-routes.test.ts:89 | R1: lib/aoe4-build-order/build-sets-routes.ts:82 405 names only POST | lib/aoe4-build-order/build-sets-routes.test.ts:89 |
| lib/aoe4-build-order/build-sets-routes.test.ts:93 | R3: lib/aoe4-build-order/build-sets-routes.ts:83 POST checks the list query | lib/aoe4-build-order/build-sets-routes.test.ts:95 |
| lib/aoe4-build-order/build-sets-routes.test.ts:95 | R3: lib/aoe4-build-order/build-sets-routes.ts:83 POST checks the list query | lib/aoe4-build-order/build-sets-routes.test.ts:95 |
| lib/aoe4-build-order/build-sets-routes.test.ts:426 | R4: lib/aoe4-build-order/build-sets-routes.ts:66 list answers 201 | lib/aoe4-build-order/build-sets-routes.test.ts:426 |
| lib/aoe4-build-order/build-sets-routes.test.ts:432 | L6: lib/aoe4-build-order/build-set-list.ts:103 summary copies secretHash | lib/aoe4-build-order/build-sets-routes.test.ts:436 |
| lib/aoe4-build-order/build-sets-routes.test.ts:436 | L6: lib/aoe4-build-order/build-set-list.ts:103 summary copies secretHash | lib/aoe4-build-order/build-sets-routes.test.ts:436 |
| lib/aoe4-build-order/build-sets-routes.test.ts:447 | L1b: lib/aoe4-build-order/build-set-list.ts:134 an empty store reads as truncated | lib/aoe4-build-order/build-sets-routes.test.ts:448 |
| lib/aoe4-build-order/build-sets-routes.test.ts:448 | L1b: lib/aoe4-build-order/build-set-list.ts:134 an empty store reads as truncated | lib/aoe4-build-order/build-sets-routes.test.ts:448 |
| lib/aoe4-build-order/build-sets-routes.test.ts:451 | L41: lib/aoe4-build-order/build-set-list.ts:27 q limit 101 | lib/aoe4-build-order/build-sets-routes.test.ts:458 |
| lib/aoe4-build-order/build-sets-routes.test.ts:452 | L42: lib/aoe4-build-order/build-set-list.ts:29 civ any string | lib/aoe4-build-order/build-sets-routes.test.ts:458 |
| lib/aoe4-build-order/build-sets-routes.test.ts:453 | R7: lib/aoe4-build-order/build-sets-routes.ts:60 store asked for before the query check | lib/aoe4-build-order/build-sets-routes.test.ts:460 |
| lib/aoe4-build-order/build-sets-routes.test.ts:454 | L41: lib/aoe4-build-order/build-set-list.ts:27 q limit 101 | lib/aoe4-build-order/build-sets-routes.test.ts:458 |
| lib/aoe4-build-order/build-sets-routes.test.ts:458 | L41: lib/aoe4-build-order/build-set-list.ts:27 q limit 101 | lib/aoe4-build-order/build-sets-routes.test.ts:458 |
| lib/aoe4-build-order/build-sets-routes.test.ts:459 | R6: lib/aoe4-build-order/build-sets.ts:111 each issue reported twice | lib/aoe4-build-order/build-sets-routes.test.ts:459 |
| lib/aoe4-build-order/build-sets-routes.test.ts:460 | R7: lib/aoe4-build-order/build-sets-routes.ts:60 store asked for before the query check | lib/aoe4-build-order/build-sets-routes.test.ts:460 |
| lib/aoe4-build-order/build-sets-routes.test.ts:463 | L44: lib/aoe4-build-order/build-set-list.ts:30 cursor may be negative | lib/aoe4-build-order/build-sets-routes.test.ts:466 |
| lib/aoe4-build-order/build-sets-routes.test.ts:465 | R4: lib/aoe4-build-order/build-sets-routes.ts:66 list answers 201 | lib/aoe4-build-order/build-sets-routes.test.ts:465 |
| lib/aoe4-build-order/build-sets-routes.test.ts:466 | L44: lib/aoe4-build-order/build-set-list.ts:30 cursor may be negative | lib/aoe4-build-order/build-sets-routes.test.ts:466 |
| lib/aoe4-build-order/build-sets-routes.test.ts:467 | R8: lib/aoe4-build-order/build-sets-routes.ts:61 a 400 list takes a slot | lib/aoe4-build-order/build-sets-routes.test.ts:467 |
| lib/aoe4-build-order/build-sets-routes.test.ts:470 | L68: lib/aoe4-build-order/build-set-list.ts:98 a set with an unreadable member is dropped | lib/aoe4-build-order/build-sets-routes.test.ts:473 |
| lib/aoe4-build-order/build-sets-routes.test.ts:473 | L68: lib/aoe4-build-order/build-set-list.ts:98 a set with an unreadable member is dropped | lib/aoe4-build-order/build-sets-routes.test.ts:473 |
| lib/aoe4-build-order/build-sets-routes.test.ts:476 | R10: lib/aoe4-build-order/build-sets-routes.ts:65 list never refused | lib/aoe4-build-order/build-sets-routes.test.ts:479 |
| lib/aoe4-build-order/build-sets-routes.test.ts:479 | R10: lib/aoe4-build-order/build-sets-routes.ts:65 list never refused | lib/aoe4-build-order/build-sets-routes.test.ts:479 |
| lib/aoe4-build-order/build-sets-routes.test.ts:480 | R12: lib/aoe4-build-order/build-sets-routes.ts:31 a list also takes a save slot | lib/aoe4-build-order/build-sets-routes.test.ts:480 |
| lib/aoe4-build-order/build-sets-routes.test.ts:482 | R13: lib/aoe4-build-order/build-sets-routes.ts:103 a PUT is refused at the list limit | lib/aoe4-build-order/build-sets-routes.test.ts:482 |
| lib/aoe4-build-order/build-sets-routes.test.ts:485 | L23: lib/aoe4-build-order/build-set-list.ts:153 nextCursor one short | lib/aoe4-build-order/build-sets-routes.test.ts:489 |
| lib/aoe4-build-order/build-sets-routes.test.ts:488 | RL2: lib/aoe4-build-order/save-rate-limit.ts:36 save limit 31 | lib/aoe4-build-order/build-sets-routes.test.ts:488 |
| lib/aoe4-build-order/build-sets-routes.test.ts:489 | L23: lib/aoe4-build-order/build-set-list.ts:153 nextCursor one short | lib/aoe4-build-order/build-sets-routes.test.ts:489 |
| lib/aoe4-build-order/build-sets-routes.test.ts:492 | L17: lib/aoe4-build-order/build-set-list.ts:127 listSetIds failure reads as no sets | lib/aoe4-build-order/build-sets-routes.test.ts:501 |
| lib/aoe4-build-order/build-sets-routes.test.ts:493 | L17: lib/aoe4-build-order/build-set-list.ts:127 listSetIds failure reads as no sets | lib/aoe4-build-order/build-sets-routes.test.ts:501 |
| lib/aoe4-build-order/build-sets-routes.test.ts:494 | L18: lib/aoe4-build-order/build-set-list.ts:68 every read error reads as absent | lib/aoe4-build-order/build-sets-routes.test.ts:501 |
| lib/aoe4-build-order/build-sets-routes.test.ts:495 | L18: lib/aoe4-build-order/build-set-list.ts:68 every read error reads as absent | lib/aoe4-build-order/build-sets-routes.test.ts:501 |
| lib/aoe4-build-order/build-sets-routes.test.ts:501 | L17: lib/aoe4-build-order/build-set-list.ts:127 listSetIds failure reads as no sets | lib/aoe4-build-order/build-sets-routes.test.ts:501 |
| lib/aoe4-build-order/build-sets-routes.test.ts:503 | L19: lib/aoe4-build-order/build-set-list.ts:126 an empty entry is cached before the reads, so a failed fill leaves it | lib/aoe4-build-order/build-sets-routes.test.ts:503 |
| lib/aoe4-build-order/build-sets-routes.test.ts:508 | L58: lib/aoe4-build-order/build-set-list.ts:121 clear leaves the cached entry | lib/aoe4-build-order/build-sets-routes.test.ts:513 |
| lib/aoe4-build-order/build-sets-routes.test.ts:511 | L68: lib/aoe4-build-order/build-set-list.ts:98 a set with an unreadable member is dropped | lib/aoe4-build-order/build-sets-routes.test.ts:511 |
| lib/aoe4-build-order/build-sets-routes.test.ts:513 | L58: lib/aoe4-build-order/build-set-list.ts:121 clear leaves the cached entry | lib/aoe4-build-order/build-sets-routes.test.ts:513 |
| lib/aoe4-build-order/build-sets-routes.test.ts:514 | R17: lib/aoe4-build-order/build-sets-routes.ts:103 PUT compares the wrong revision | lib/aoe4-build-order/build-sets-routes.test.ts:514 |
| lib/aoe4-build-order/build-sets-routes.test.ts:515 | R18: lib/aoe4-build-order/build-sets-routes.ts:104 a PUT does not clear the cache | lib/aoe4-build-order/build-sets-routes.test.ts:515 |
| lib/aoe4-build-order/build-sets-routes.test.ts:518 | L53: lib/aoe4-build-order/build-set-list.ts:149 the cache never hits | lib/aoe4-build-order/build-sets-routes.test.ts:533 |
| lib/aoe4-build-order/build-sets-routes.test.ts:519 | R19: lib/aoe4-build-order/build-sets-routes.ts:54 a 429 write clears the cache | lib/aoe4-build-order/build-sets-routes.test.ts:533 |
| lib/aoe4-build-order/build-sets-routes.test.ts:523 | R20: lib/aoe4-build-order/build-sets-routes.ts:54 a 403 write clears the cache | lib/aoe4-build-order/build-sets-routes.test.ts:533 |
| lib/aoe4-build-order/build-sets-routes.test.ts:524 | R21: lib/aoe4-build-order/build-sets-routes.ts:54 a 412 write clears the cache | lib/aoe4-build-order/build-sets-routes.test.ts:533 |
| lib/aoe4-build-order/build-sets-routes.test.ts:531 | RL2: lib/aoe4-build-order/save-rate-limit.ts:36 save limit 31 | lib/aoe4-build-order/build-sets-routes.test.ts:531 |
| lib/aoe4-build-order/build-sets-routes.test.ts:533 | L53: lib/aoe4-build-order/build-set-list.ts:149 the cache never hits | lib/aoe4-build-order/build-sets-routes.test.ts:533 |
| lib/aoe4-build-order/build-sets-routes.test.ts:536 | L52: lib/aoe4-build-order/build-set-list.ts:127 fill calls listSetIds twice | lib/aoe4-build-order/build-sets-routes.test.ts:569 |
| lib/aoe4-build-order/build-sets-routes.test.ts:537 | L62: lib/aoe4-build-order/build-set-list.ts:121 clear records itself only when it found an entry | lib/aoe4-build-order/build-sets-routes.test.ts:569 |
| lib/aoe4-build-order/build-sets-routes.test.ts:538 | L62: lib/aoe4-build-order/build-set-list.ts:121 clear records itself only when it found an entry | lib/aoe4-build-order/build-sets-routes.test.ts:568 |
| lib/aoe4-build-order/build-sets-routes.test.ts:539 | L62: lib/aoe4-build-order/build-set-list.ts:121 clear records itself only when it found an entry | lib/aoe4-build-order/build-sets-routes.test.ts:569 |
| lib/aoe4-build-order/build-sets-routes.test.ts:540 | L62: lib/aoe4-build-order/build-set-list.ts:121 clear records itself only when it found an entry | lib/aoe4-build-order/build-sets-routes.test.ts:569 |
| lib/aoe4-build-order/build-sets-routes.test.ts:564 | R17: lib/aoe4-build-order/build-sets-routes.ts:103 PUT compares the wrong revision | lib/aoe4-build-order/build-sets-routes.test.ts:564 |
| lib/aoe4-build-order/build-sets-routes.test.ts:568 | L62: lib/aoe4-build-order/build-set-list.ts:121 clear records itself only when it found an entry | lib/aoe4-build-order/build-sets-routes.test.ts:568 |
| lib/aoe4-build-order/build-sets-routes.test.ts:569 | L52: lib/aoe4-build-order/build-set-list.ts:127 fill calls listSetIds twice | lib/aoe4-build-order/build-sets-routes.test.ts:569 |
| lib/aoe4-build-order/build-store.acceptance.test.ts:30 | RL11: lib/aoe4-build-order/save-rate-limit.ts:40 takeListSlot not exported | lib/aoe4-build-order/build-store.acceptance.test.ts:30 |
| lib/aoe4-build-order/build-store.test.ts:271 | BS2: lib/aoe4-build-order/build-store.ts:154 memory store lists oldest write first | lib/aoe4-build-order/build-store.test.ts:277 |
| lib/aoe4-build-order/build-store.test.ts:277 | BS2: lib/aoe4-build-order/build-store.ts:154 memory store lists oldest write first | lib/aoe4-build-order/build-store.test.ts:277 |
| lib/aoe4-build-order/build-store.test.ts:280 | BS4: lib/aoe4-build-order/build-store.ts:140 memory overwrite keeps its map position | lib/aoe4-build-order/build-store.test.ts:280 |
| lib/aoe4-build-order/build-store.test.ts:283 | BS6: lib/aoe4-build-order/build-store.ts:229 missing directory throws | lib/aoe4-build-order/build-store.test.ts:284 |
| lib/aoe4-build-order/build-store.test.ts:284 | BS6: lib/aoe4-build-order/build-store.ts:229 missing directory throws | lib/aoe4-build-order/build-store.test.ts:284 |
| lib/aoe4-build-order/build-store.test.ts:289 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/build-store.test.ts:298 |
| lib/aoe4-build-order/build-store.test.ts:290 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/build-store.test.ts:298 |
| lib/aoe4-build-order/build-store.test.ts:291 | S4: lib/aoe4-build-order/build-sets.ts:79 id checked by length only | lib/aoe4-build-order/build-store.test.ts:298 |
| lib/aoe4-build-order/build-store.test.ts:292 | S5: lib/aoe4-build-order/build-sets.ts:77 any file extension stripped | lib/aoe4-build-order/build-store.test.ts:298 |
| lib/aoe4-build-order/build-store.test.ts:293 | S6: lib/aoe4-build-order/build-sets.ts:78 id is the base name of any key under the prefix | lib/aoe4-build-order/build-store.test.ts:298 |
| lib/aoe4-build-order/build-store.test.ts:298 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/build-store.test.ts:298 |
| lib/aoe4-build-order/build-store.test.ts:301 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/build-store.test.ts:311 |
| lib/aoe4-build-order/build-store.test.ts:302 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/build-store.test.ts:311 |
| lib/aoe4-build-order/build-store.test.ts:303 | S5: lib/aoe4-build-order/build-sets.ts:77 any file extension stripped | lib/aoe4-build-order/build-store.test.ts:311 |
| lib/aoe4-build-order/build-store.test.ts:304 | BS7: lib/aoe4-build-order/build-store.ts:227 folders listed as sets | lib/aoe4-build-order/build-store.test.ts:311 |
| lib/aoe4-build-order/build-store.test.ts:311 | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/build-store.test.ts:311 |
| lib/aoe4-build-order/save-rate-limit.test.ts:89 | RL3: lib/aoe4-build-order/save-rate-limit.ts:10 LIST_RATE_LIMIT 121 | lib/aoe4-build-order/save-rate-limit.test.ts:91 |
| lib/aoe4-build-order/save-rate-limit.test.ts:91 | RL3: lib/aoe4-build-order/save-rate-limit.ts:10 LIST_RATE_LIMIT 121 | lib/aoe4-build-order/save-rate-limit.test.ts:91 |
| lib/aoe4-build-order/save-rate-limit.test.ts:92 | RL4: lib/aoe4-build-order/save-rate-limit.ts:43 list limit applied as 119 | lib/aoe4-build-order/save-rate-limit.test.ts:92 |
| lib/aoe4-build-order/save-rate-limit.test.ts:93 | RL5: lib/aoe4-build-order/save-rate-limit.ts:31 Retry-After the whole window | lib/aoe4-build-order/save-rate-limit.test.ts:93 |
| lib/aoe4-build-order/save-rate-limit.test.ts:94 | BS1: lib/aoe4-build-order/build-store.ts:60 a counter never resets in a later window | lib/aoe4-build-order/save-rate-limit.test.ts:94 |
| lib/aoe4-build-order/save-rate-limit.test.ts:97 | RL1: lib/aoe4-build-order/save-rate-limit.ts:43 list counts on the save counter key | lib/aoe4-build-order/save-rate-limit.test.ts:100 |
| lib/aoe4-build-order/save-rate-limit.test.ts:100 | RL1: lib/aoe4-build-order/save-rate-limit.ts:43 list counts on the save counter key | lib/aoe4-build-order/save-rate-limit.test.ts:100 |
| lib/aoe4-build-order/save-rate-limit.test.ts:103 | RL1: lib/aoe4-build-order/save-rate-limit.ts:43 list counts on the save counter key | lib/aoe4-build-order/save-rate-limit.test.ts:106 |
| lib/aoe4-build-order/save-rate-limit.test.ts:106 | RL1: lib/aoe4-build-order/save-rate-limit.ts:43 list counts on the save counter key | lib/aoe4-build-order/save-rate-limit.test.ts:106 |
| lib/aoe4-build-order/save-rate-limit.test.ts:107 | RL2: lib/aoe4-build-order/save-rate-limit.ts:36 save limit 31 | lib/aoe4-build-order/save-rate-limit.test.ts:107 |
| lib/aoe4-build-order/save-rate-limit.test.ts:110 | RL9: lib/aoe4-build-order/save-rate-limit.ts:43 a list is refused once the save budget is spent | lib/aoe4-build-order/save-rate-limit.test.ts:113 |
| lib/aoe4-build-order/save-rate-limit.test.ts:113 | RL9: lib/aoe4-build-order/save-rate-limit.ts:43 a list is refused once the save budget is spent | lib/aoe4-build-order/save-rate-limit.test.ts:113 |
| lib/aoe4-build-order/save-rate-limit.test.ts:116 | RL10: lib/aoe4-build-order/save-rate-limit.ts:29 contended counts as a taken slot | lib/aoe4-build-order/save-rate-limit.test.ts:117 |
| lib/aoe4-build-order/save-rate-limit.test.ts:117 | RL10: lib/aoe4-build-order/save-rate-limit.ts:29 contended counts as a taken slot | lib/aoe4-build-order/save-rate-limit.test.ts:117 |

| claim | claim words | break | failing line |
|---|---|---|---|
| claim lib/aoe4-build-order/build-set-list.test.ts:69 | an empty page: no sets, null nextCursor, not truncated | L1b: lib/aoe4-build-order/build-set-list.ts:134 an empty store reads as truncated | lib/aoe4-build-order/build-set-list.test.ts:70 |
| claim lib/aoe4-build-order/build-set-list.test.ts:73 | summarizes a set (its name) | L5: lib/aoe4-build-order/build-set-list.ts:100 set name emptied | lib/aoe4-build-order/build-set-list.test.ts:79 |
| claim lib/aoe4-build-order/build-set-list.test.ts:73 | members in set order | L3: lib/aoe4-build-order/build-set-list.ts:97 members reversed | lib/aoe4-build-order/build-set-list.test.ts:79 |
| claim lib/aoe4-build-order/build-set-list.test.ts:73 | distinct civs | L4: lib/aoe4-build-order/build-set-list.ts:102 civs not distinct (one per member) | lib/aoe4-build-order/build-set-list.test.ts:79 |
| claim lib/aoe4-build-order/build-set-list.test.ts:73 | civs in CIV_IDS order (alternative: first-seen member order) | L2: lib/aoe4-build-order/build-set-list.ts:102 civs in first-seen member order instead of CIV_IDS order | lib/aoe4-build-order/build-set-list.test.ts:79 |
| claim lib/aoe4-build-order/build-set-list.test.ts:96 | no secret hash | L6: lib/aoe4-build-order/build-set-list.ts:103 summary copies secretHash | lib/aoe4-build-order/build-set-list.test.ts:102 |
| claim lib/aoe4-build-order/build-set-list.test.ts:96 | no edit secret | L7: lib/aoe4-build-order/build-set-list.ts:103 summary copies editSecret | lib/aoe4-build-order/build-set-list.test.ts:102 |
| claim lib/aoe4-build-order/build-set-list.test.ts:96 | no revision | L8: lib/aoe4-build-order/build-set-list.ts:103 summary copies revision | lib/aoe4-build-order/build-set-list.test.ts:102 |
| claim lib/aoe4-build-order/build-set-list.test.ts:96 | no game patch | L9: lib/aoe4-build-order/build-set-list.ts:103 summary copies dataPatch | lib/aoe4-build-order/build-set-list.test.ts:102 |
| claim lib/aoe4-build-order/build-set-list.test.ts:118 | skips the broken set | L12: lib/aoe4-build-order/build-set-list.ts:93 a set failing its schema is not skipped | lib/aoe4-build-order/build-set-list.test.ts:135 |
| claim lib/aoe4-build-order/build-set-list.test.ts:118 | and lists the rest | L10: lib/aoe4-build-order/build-set-list.ts:91 an absent set throws instead of being skipped | lib/aoe4-build-order/build-set-list.test.ts:135 |
| claim lib/aoe4-build-order/build-set-list.test.ts:138 | member with a null name and civ | L16: lib/aoe4-build-order/build-set-list.ts:85 unreadable member gets the default civ | lib/aoe4-build-order/build-set-list.test.ts:153 |
| claim lib/aoe4-build-order/build-set-list.test.ts:138 | keeping the set | L68: lib/aoe4-build-order/build-set-list.ts:98 a set with an unreadable member is dropped | lib/aoe4-build-order/build-set-list.test.ts:152 |
| claim lib/aoe4-build-order/build-set-list.test.ts:156 | rejects when the read throws | L17: lib/aoe4-build-order/build-set-list.ts:127 listSetIds failure reads as no sets | lib/aoe4-build-order/build-set-list.test.ts:165 |
| claim lib/aoe4-build-order/build-set-list.test.ts:156 | caching nothing, so the next list reads the store | L19: lib/aoe4-build-order/build-set-list.ts:126 an empty entry is cached before the reads, so a failed fill leaves it | lib/aoe4-build-order/build-set-list.test.ts:167 |
| claim lib/aoe4-build-order/build-set-list.test.ts:172 | updatedAt newest first | L15: lib/aoe4-build-order/build-set-list.ts:107 oldest updatedAt first | lib/aoe4-build-order/build-set-list.test.ts:178 |
| claim lib/aoe4-build-order/build-set-list.test.ts:172 | then by id | L20: lib/aoe4-build-order/build-set-list.ts:107 id tiebreak descending | lib/aoe4-build-order/build-set-list.test.ts:178 |
| claim lib/aoe4-build-order/build-set-list.test.ts:172 | comparing times, not their text (alternative: text compare) | L21: lib/aoe4-build-order/build-set-list.ts:107 updatedAt compared as text instead of as times | lib/aoe4-build-order/build-set-list.test.ts:178 |
| claim lib/aoe4-build-order/build-set-list.test.ts:187 | pages by BUILD_SET_LIST_PAGE_SIZE | L22: lib/aoe4-build-order/build-set-list.ts:153 page holds one set more than the page size | lib/aoe4-build-order/build-set-list.test.ts:191 |
| claim lib/aoe4-build-order/build-set-list.test.ts:187 | by following nextCursor | L23: lib/aoe4-build-order/build-set-list.ts:153 nextCursor one short | lib/aoe4-build-order/build-set-list.test.ts:192 |
| claim lib/aoe4-build-order/build-set-list.test.ts:187 | visits every set exactly once | L26: lib/aoe4-build-order/build-set-list.ts:153 later pages repeat the previous page last set | lib/aoe4-build-order/build-set-list.test.ts:194 |
| claim lib/aoe4-build-order/build-set-list.test.ts:198 | no sets | L27: lib/aoe4-build-order/build-set-list.ts:153 a cursor past the end answers the last page | lib/aoe4-build-order/build-set-list.test.ts:203 |
| claim lib/aoe4-build-order/build-set-list.test.ts:198 | no next cursor | L28: lib/aoe4-build-order/build-set-list.ts:153 a cursor at the end still gets a nextCursor | lib/aoe4-build-order/build-set-list.test.ts:203 |
| claim lib/aoe4-build-order/build-set-list.test.ts:206 | cursor offsets the filtered list (alternative: the unfiltered list) | L29: lib/aoe4-build-order/build-set-list.ts:153 cursor offsets the unfiltered list | lib/aoe4-build-order/build-set-list.test.ts:209 |
| claim lib/aoe4-build-order/build-set-list.test.ts:225 | keeps the matching sets | L34: lib/aoe4-build-order/build-set-list.ts:140 civ filter inverted | lib/aoe4-build-order/build-set-list.test.ts:234 |
| claim lib/aoe4-build-order/build-set-list.test.ts:245 | trims q | L33: lib/aoe4-build-order/build-set-list.ts:26 q not trimmed | lib/aoe4-build-order/build-set-list.test.ts:246 |
| claim lib/aoe4-build-order/build-set-list.test.ts:245 | keeps civ | L38: lib/aoe4-build-order/build-set-list.ts:29 parsed civ dropped | lib/aoe4-build-order/build-set-list.test.ts:246 |
| claim lib/aoe4-build-order/build-set-list.test.ts:245 | keeps cursor | L39: lib/aoe4-build-order/build-set-list.ts:30 parsed cursor dropped | lib/aoe4-build-order/build-set-list.test.ts:246 |
| claim lib/aoe4-build-order/build-set-list.test.ts:245 | ignores an unknown parameter (alternative: keep it in the parsed query) | L37: lib/aoe4-build-order/build-set-list.ts:22 unknown parameters kept in the parsed query | lib/aoe4-build-order/build-set-list.test.ts:246 |
| claim lib/aoe4-build-order/build-set-list.test.ts:249 | accepts a q of 100 characters | L40: lib/aoe4-build-order/build-set-list.ts:27 q limit 99 | lib/aoe4-build-order/build-set-list.test.ts:250 |
| claim lib/aoe4-build-order/build-set-list.test.ts:253 | refuses the query | L41: lib/aoe4-build-order/build-set-list.ts:27 q limit 101 | lib/aoe4-build-order/build-set-list.test.ts:260 |
| claim lib/aoe4-build-order/build-set-list.test.ts:253 | with one issue | R6: lib/aoe4-build-order/build-sets.ts:111 each issue reported twice | lib/aoe4-build-order/build-set-list.test.ts:260 |
| claim lib/aoe4-build-order/build-set-list.test.ts:265 | summarizes the newest written (alternative: the oldest) | L50: lib/aoe4-build-order/build-set-list.ts:128 the last (oldest) ids are scanned | lib/aoe4-build-order/build-set-list.test.ts:275 |
| claim lib/aoe4-build-order/build-set-list.test.ts:265 | truncated true past the cap | L47: lib/aoe4-build-order/build-set-list.ts:134 truncated only past cap + 1 | lib/aoe4-build-order/build-set-list.test.ts:274 |
| claim lib/aoe4-build-order/build-set-list.test.ts:265 | truncated false at exactly the cap | L48: lib/aoe4-build-order/build-set-list.ts:134 truncated at exactly the cap | lib/aoe4-build-order/build-set-list.test.ts:274 |
| claim lib/aoe4-build-order/build-set-list.test.ts:290 | answers every query from one fill (alternative: a cache per query) | L54: lib/aoe4-build-order/build-set-list.ts:115 cache kept per query instead of shared | lib/aoe4-build-order/build-set-list.test.ts:297 |
| claim lib/aoe4-build-order/build-set-list.test.ts:290 | until BUILD_SET_LIST_CACHE_MS has passed | L53: lib/aoe4-build-order/build-set-list.ts:149 the cache never hits | lib/aoe4-build-order/build-set-list.test.ts:296 |
| claim lib/aoe4-build-order/build-set-list.test.ts:290 | then reads again | L56: lib/aoe4-build-order/build-set-list.ts:149 the cache never expires | lib/aoe4-build-order/build-set-list.test.ts:298 |
| claim lib/aoe4-build-order/build-set-list.test.ts:302 | reads the store again after clearBuildSetListCache | L58: lib/aoe4-build-order/build-set-list.ts:121 clear leaves the cached entry | lib/aoe4-build-order/build-set-list.test.ts:307 |
| claim lib/aoe4-build-order/build-set-list.test.ts:302 | the refill is cached | L59: lib/aoe4-build-order/build-set-list.ts:135 a store cleared once never caches again | lib/aoe4-build-order/build-set-list.test.ts:309 |
| claim lib/aoe4-build-order/build-set-list.test.ts:312 | clears only the store it is given | L60: lib/aoe4-build-order/build-set-list.ts:115 clear empties every store cache | lib/aoe4-build-order/build-set-list.test.ts:319 |
| claim lib/aoe4-build-order/build-set-list.test.ts:312 | stores never share an entry | L61: lib/aoe4-build-order/build-set-list.ts:148 one cache entry shared by every store | lib/aoe4-build-order/build-set-list.test.ts:319 |
| claim lib/aoe4-build-order/build-set-list.test.ts:325 | a member whose stored build has no civ is listed (not nulled) | L69: lib/aoe4-build-order/build-set-list.ts:78 a stored build with no civ is not given one | lib/aoe4-build-order/build-set-list.test.ts:331 |
| claim lib/aoe4-build-order/build-set-list.test.ts:325 | as english | L70: lib/aoe4-build-order/build-set-list.ts:79 a stored build with no civ gets abbasid | lib/aoe4-build-order/build-set-list.test.ts:331 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:87 | answers 405 with Allow: GET, POST | R1: lib/aoe4-build-order/build-sets-routes.ts:82 405 names only POST | lib/aoe4-build-order/build-sets-routes.test.ts:89 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:87 | never asking for the store | R2: lib/aoe4-build-order/build-sets-routes.ts:82 405 asks for the store first | lib/aoe4-build-order/build-sets-routes.test.ts:90 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:93 | ignores a query on a POST URL that a list would refuse | R3: lib/aoe4-build-order/build-sets-routes.ts:83 POST checks the list query | lib/aoe4-build-order/build-sets-routes.test.ts:95 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:432 | answers 200 | R4: lib/aoe4-build-order/build-sets-routes.ts:66 list answers 201 | lib/aoe4-build-order/build-sets-routes.test.ts:436 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:432 | with no-store | R5: lib/aoe4-build-order/build-sets-routes.ts:66 list has no Cache-Control | lib/aoe4-build-order/build-sets-routes.test.ts:436 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:432 | the listed sets | L3: lib/aoe4-build-order/build-set-list.ts:97 members reversed | lib/aoe4-build-order/build-sets-routes.test.ts:436 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:432 | never revealing a secret field | L6: lib/aoe4-build-order/build-set-list.ts:103 summary copies secretHash | lib/aoe4-build-order/build-sets-routes.test.ts:436 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:447 | an empty list | L1b: lib/aoe4-build-order/build-set-list.ts:134 an empty store reads as truncated | lib/aoe4-build-order/build-sets-routes.test.ts:448 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:451 | answers 400 | L41: lib/aoe4-build-order/build-set-list.ts:27 q limit 101 | lib/aoe4-build-order/build-sets-routes.test.ts:458 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:451 | and issues | R6: lib/aoe4-build-order/build-sets.ts:111 each issue reported twice | lib/aoe4-build-order/build-sets-routes.test.ts:459 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:451 | before asking for the store | R7: lib/aoe4-build-order/build-sets-routes.ts:60 store asked for before the query check | lib/aoe4-build-order/build-sets-routes.test.ts:460 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:463 | no list slot for a query refused with 400 | R8: lib/aoe4-build-order/build-sets-routes.ts:61 a 400 list takes a slot | lib/aoe4-build-order/build-sets-routes.test.ts:467 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:470 | ignores an unknown query parameter (alternative: refuse it) | R9: lib/aoe4-build-order/build-set-list.ts:22 unknown parameters refused | lib/aoe4-build-order/build-sets-routes.test.ts:473 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:476 | answers 429 past LIST_RATE_LIMIT | R10: lib/aoe4-build-order/build-sets-routes.ts:65 list never refused | lib/aoe4-build-order/build-sets-routes.test.ts:479 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:476 | with Retry-After | R11: lib/aoe4-build-order/build-sets-routes.ts:65 Retry-After one second long | lib/aoe4-build-order/build-sets-routes.test.ts:479 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:476 | at LIST_RATE_LIMIT, not past it | RL6: lib/aoe4-build-order/save-rate-limit.ts:43 list limit applied as 121 | lib/aoe4-build-order/build-sets-routes.test.ts:479 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:476 | on the list counter only (alternative: one shared counter) | RL1: lib/aoe4-build-order/save-rate-limit.ts:43 list counts on the save counter key | lib/aoe4-build-order/build-sets-routes.test.ts:480 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:485 | lists for a client that spent its save budget | R14: lib/aoe4-build-order/build-sets-routes.ts:64 a list is refused once the save budget is spent | lib/aoe4-build-order/build-sets-routes.test.ts:489 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:492 | answers 503 when the read throws | R15: lib/aoe4-build-order/build-sets-routes.ts:68 a storage error answers an empty 200 | lib/aoe4-build-order/build-sets-routes.test.ts:501 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:492 | caches nothing, so the next list reads the store | L19: lib/aoe4-build-order/build-set-list.ts:126 an empty entry is cached before the reads, so a failed fill leaves it | lib/aoe4-build-order/build-sets-routes.test.ts:503 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:508 | shows a created set on the next list | R16: lib/aoe4-build-order/build-sets-routes.ts:86 a create does not clear the cache | lib/aoe4-build-order/build-sets-routes.test.ts:513 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:508 | shows a renamed set on the next list | R18: lib/aoe4-build-order/build-sets-routes.ts:104 a PUT does not clear the cache | lib/aoe4-build-order/build-sets-routes.test.ts:515 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:518 | keeps the cached list after a refused write | R19: lib/aoe4-build-order/build-sets-routes.ts:54 a 429 write clears the cache | lib/aoe4-build-order/build-sets-routes.test.ts:533 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:536 | does not cache a cold fill a clear raced (alternative: the clear records only when it found an entry) | L62: lib/aoe4-build-order/build-set-list.ts:121 clear records itself only when it found an entry | lib/aoe4-build-order/build-sets-routes.test.ts:568 |
| claim lib/aoe4-build-order/build-sets-routes.test.ts:536 | does not cache a cold fill a clear raced (alternative: a fill always caches) | L63: lib/aoe4-build-order/build-set-list.ts:135 a fill always caches its result | lib/aoe4-build-order/build-sets-routes.test.ts:569 |
| claim lib/aoe4-build-order/build-store.test.ts:271 | the ids of this env only | S2: lib/aoe4-build-order/build-sets.ts:76 a set key of any env is listed | lib/aoe4-build-order/build-store.test.ts:277 |
| claim lib/aoe4-build-order/build-store.test.ts:271 | newest write first | S1: lib/aoe4-build-order/build-sets.ts:87 ids sorted oldest first | lib/aoe4-build-order/build-store.test.ts:277 |
| claim lib/aoe4-build-order/build-store.test.ts:271 | a replace counting as a write | BS4: lib/aoe4-build-order/build-store.ts:140 memory overwrite keeps its map position | lib/aoe4-build-order/build-store.test.ts:280 |
| claim lib/aoe4-build-order/build-store.test.ts:283 | nothing for a store with no sets | BS6: lib/aoe4-build-order/build-store.ts:229 missing directory throws | lib/aoe4-build-order/build-store.test.ts:284 |
| claim lib/aoe4-build-order/build-store.test.ts:289 | skips a malformed key on the memory store | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/build-store.test.ts:298 |
| claim lib/aoe4-build-order/build-store.test.ts:301 | skips a malformed entry in the file store directory | BS7: lib/aoe4-build-order/build-store.ts:227 folders listed as sets | lib/aoe4-build-order/build-store.test.ts:311 |
| claim lib/aoe4-build-order/blob-build-store.test.ts:339 | follows the cursor across pages | BB1: lib/aoe4-build-order/blob-build-store.ts:153 only the first list page read | lib/aoe4-build-order/blob-build-store.test.ts:347 |
| claim lib/aoe4-build-order/blob-build-store.test.ts:339 | of this env prefix | BB3: lib/aoe4-build-order/blob-build-store.ts:151 list called without the prefix | lib/aoe4-build-order/blob-build-store.test.ts:348 |
| claim lib/aoe4-build-order/blob-build-store.test.ts:339 | orders the ids by uploadedAt (alternative: trust the list order) | BB2: lib/aoe4-build-order/blob-build-store.ts:152 list order trusted instead of uploadedAt | lib/aoe4-build-order/blob-build-store.test.ts:347 |
| claim lib/aoe4-build-order/blob-build-store.test.ts:339 | newest first | S1: lib/aoe4-build-order/build-sets.ts:87 ids sorted oldest first | lib/aoe4-build-order/blob-build-store.test.ts:347 |
| claim lib/aoe4-build-order/blob-build-store.test.ts:355 | puts an overwritten set first, since the overwrite sets its uploadedAt again | F1: lib/aoe4-build-order/blob-fake-test-helpers.ts:91 overwrite keeps the first uploadedAt | lib/aoe4-build-order/blob-build-store.test.ts:360 |
| claim lib/aoe4-build-order/blob-build-store.test.ts:363 | skips a malformed key | S3: lib/aoe4-build-order/build-sets.ts:79 id not checked against the pattern | lib/aoe4-build-order/blob-build-store.test.ts:371 |
| claim lib/aoe4-build-order/blob-build-store.test.ts:374 | propagates a list error | BB5: lib/aoe4-build-order/blob-build-store.ts:151 list error reads as no blobs | lib/aoe4-build-order/blob-build-store.test.ts:377 |
| claim lib/aoe4-build-order/blob-fake-test-helpers.test.ts:124 | the keys under the prefix | F5: lib/aoe4-build-order/blob-fake-test-helpers.ts:157 prefix ignored | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:129 |
| claim lib/aoe4-build-order/blob-fake-test-helpers.test.ts:124 | in pages of listPageSize | F6: lib/aoe4-build-order/blob-fake-test-helpers.ts:159 listPageSize ignored | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:128 |
| claim lib/aoe4-build-order/blob-fake-test-helpers.test.ts:124 | each with a cursor until the last | F7: lib/aoe4-build-order/blob-fake-test-helpers.ts:162 last page has a cursor too | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:129 |
| claim lib/aoe4-build-order/blob-fake-test-helpers.test.ts:132 | stamps an overwrite with a later uploadedAt | F1: lib/aoe4-build-order/blob-fake-test-helpers.ts:91 overwrite keeps the first uploadedAt | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:136 |
| claim lib/aoe4-build-order/blob-fake-test-helpers.test.ts:132 | setUploadedAt replaces it | F2: lib/aoe4-build-order/blob-fake-test-helpers.ts:97 setUploadedAt does nothing | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:138 |
| claim lib/aoe4-build-order/blob-fake-test-helpers.test.ts:141 | restores the default page size on reset | F8: lib/aoe4-build-order/blob-fake-test-helpers.ts:122 reset keeps the page size | lib/aoe4-build-order/blob-fake-test-helpers.test.ts:145 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:89 | allows 120 lists in a window | RL4: lib/aoe4-build-order/save-rate-limit.ts:43 list limit applied as 119 | lib/aoe4-build-order/save-rate-limit.test.ts:92 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:89 | refuses the 121st | RL6: lib/aoe4-build-order/save-rate-limit.ts:43 list limit applied as 121 | lib/aoe4-build-order/save-rate-limit.test.ts:93 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:89 | with the seconds left in the window | RL5: lib/aoe4-build-order/save-rate-limit.ts:31 Retry-After the whole window | lib/aoe4-build-order/save-rate-limit.test.ts:93 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:97 | counts on list:<clientKey> | RL1: lib/aoe4-build-order/save-rate-limit.ts:43 list counts on the save counter key | lib/aoe4-build-order/save-rate-limit.test.ts:100 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:97 | with the list limit | RL7: lib/aoe4-build-order/save-rate-limit.ts:43 list limit is the save limit | lib/aoe4-build-order/save-rate-limit.test.ts:100 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:97 | and the window start | RL8: lib/aoe4-build-order/save-rate-limit.ts:28 counter window start is the request time | lib/aoe4-build-order/save-rate-limit.test.ts:100 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:103 | leaves the save budget untouched | RL1: lib/aoe4-build-order/save-rate-limit.ts:43 list counts on the save counter key | lib/aoe4-build-order/save-rate-limit.test.ts:106 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:110 | stays open for a client that spent its save budget | RL9: lib/aoe4-build-order/save-rate-limit.ts:43 a list is refused once the save budget is spent | lib/aoe4-build-order/save-rate-limit.test.ts:113 |
| claim lib/aoe4-build-order/save-rate-limit.test.ts:116 | refuses for one second when contended | RL10: lib/aoe4-build-order/save-rate-limit.ts:29 contended counts as a taken slot | lib/aoe4-build-order/save-rate-limit.test.ts:117 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:41 | both build-sets paths | A2: docs/api/openapi.json:6196 collection path gains a put operation | acceptance/aoe4-build-sets-api-contract.spec.ts:43 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:41 | their five operations | A1: docs/api/openapi.json:6198 listBuildSets operationId -> listSets | acceptance/aoe4-build-sets-api-contract.spec.ts:42 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:41 | the id pattern | A3: docs/api/openapi.json:6666 set id path pattern -> ^x$ | acceptance/aoe4-build-sets-api-contract.spec.ts:45 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:59 | PUT needs the edit secret | A4: docs/api/openapi.json:6808 updateBuildSet security -> [] | acceptance/aoe4-build-sets-api-contract.spec.ts:60 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:59 | and If-Match | A5: docs/api/openapi.json:6815 If-Match required -> false | acceptance/aoe4-build-sets-api-contract.spec.ts:61 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:59 | 401 carries its header | A6: docs/api/openapi.json:6953 401 WWW-Authenticate const -> Basic | acceptance/aoe4-build-sets-api-contract.spec.ts:62 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:59 | 429 carries Retry-After | A7: docs/api/openapi.json:6372 list 429 Retry-After header removed | acceptance/aoe4-build-sets-api-contract.spec.ts:63 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:59 | the 200 of each GET carries no-store | A8: docs/api/openapi.json:6239 list 200 Cache-Control const -> max-age=60 | acceptance/aoe4-build-sets-api-contract.spec.ts:64 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:59 | the collection 405 carries Allow | A9: docs/api/openapi.json:6345 list 405 Allow const -> GET | acceptance/aoe4-build-sets-api-contract.spec.ts:65 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:68 | q, civ and cursor in the query, none required | A10: docs/api/openapi.json:6212 civ parameter required -> true | acceptance/aoe4-build-sets-api-contract.spec.ts:69 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:85 | the six schemas exist and are referenced | A11: docs/api/openapi.json:6196 list 200 schema inlined, BuildSetListResponse unreferenced | acceptance/aoe4-build-sets-api-contract.spec.ts:88 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:85 | closed | A12: docs/api/openapi.json:10057 BuildSetListResponse additionalProperties -> true | acceptance/aoe4-build-sets-api-contract.spec.ts:89 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:85 | every property has a description | A13: docs/api/openapi.json:10050 BuildSetSummary.updatedAt description removed | acceptance/aoe4-build-sets-api-contract.spec.ts:92 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:85 | no list schema has a secret field | A14: docs/api/openapi.json:9976 BuildSetSummary gains a required secretHash property | acceptance/aoe4-build-sets-api-contract.spec.ts:98 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:187 | 200 for a list | PR4: lib/aoe4-build-order/build-sets-routes.ts:66 list answers 201 | acceptance/aoe4-build-sets-api-contract.spec.ts:191 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:187 | valid against the spec | PL66: lib/aoe4-build-order/build-set-list.ts:103 summary gains an undocumented field | acceptance/aoe4-build-sets-api-contract.spec.ts:196 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:187 | with no secret field | PL6: lib/aoe4-build-order/build-set-list.ts:103 summary copies secretHash | acceptance/aoe4-build-sets-api-contract.spec.ts:195 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:199 | every list 400 example has a query | A17: docs/api/openapi.json:6302 an extra list 400 example | acceptance/aoe4-build-sets-api-contract.spec.ts:205 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:199 | that reproduces it | PL43: lib/aoe4-build-order/build-set-list.ts:30 cursor message changed | acceptance/aoe4-build-sets-api-contract.spec.ts:207 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:211 | 429 with Retry-After once the list limit is spent | PR16: lib/aoe4-build-order/build-sets-routes.ts:65 list 429 without Retry-After | acceptance/aoe4-build-sets-api-contract.spec.ts:214 |
| claim acceptance/aoe4-build-sets-api-contract.spec.ts:211 | while it can still create a set | PR17: lib/aoe4-build-order/build-sets-routes.ts:85 a create is refused at the list limit | acceptance/aoe4-build-sets-api-contract.spec.ts:31 |
| claim acceptance/aoe4-build-sets-list.spec.ts:22 | listed by its name | PL30: lib/aoe4-build-order/build-set-list.ts:143 set-name match is case-sensitive | acceptance/aoe4-build-sets-list.spec.ts:30 |
| claim acceptance/aoe4-build-sets-list.spec.ts:22 | and by a member civ | PL34: lib/aoe4-build-order/build-set-list.ts:140 civ filter inverted | acceptance/aoe4-build-sets-list.spec.ts:38 |
| claim acceptance/aoe4-build-sets-list.spec.ts:22 | with its member names | PL67: lib/aoe4-build-order/build-set-list.ts:86 member name is its id | acceptance/aoe4-build-sets-list.spec.ts:30 |
| claim acceptance/aoe4-build-sets-list.spec.ts:22 | and civs | PL2: lib/aoe4-build-order/build-set-list.ts:102 civs in first-seen member order | acceptance/aoe4-build-sets-list.spec.ts:30 |
| claim acceptance/aoe4-builds-api-contract.spec.ts:27 | is version 2.14.0 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| claim acceptance/aoe4-builds-api-contract.spec.ts:27 | documents exactly the route files | A19: docs/api/openapi.json paths gain /api/aoe4-build-order/nothing | acceptance/aoe4-builds-api-contract.spec.ts:29 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 | documented property | A20: docs/api/openapi.json:8494 gathered.wood property removed | acceptance/aoe4-gathered-resources.spec.ts:72 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 | required | A21: docs/api/openapi.json:8295 SimulationResult required drops gathered | acceptance/aoe4-gathered-resources.spec.ts:71 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 | of the closed SimulationResult | A22: docs/api/openapi.json:8295 SimulationResult additionalProperties -> true | acceptance/aoe4-gathered-resources.spec.ts:70 |
| claim acceptance/aoe4-gathered-resources.spec.ts:67 | at version 2.14.0 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-gathered-resources.spec.ts:69 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 | is version 2.14.0 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-named-builds-api-contract.spec.ts:31 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 | every operationId is non-empty | A23: docs/api/openapi.json:6198 listBuildSets operationId -> empty | acceptance/aoe4-named-builds-api-contract.spec.ts:35 |
| claim acceptance/aoe4-named-builds-api-contract.spec.ts:30 | and unique | A24: docs/api/openapi.json:6198 listBuildSets operationId -> createBuildSet | acceptance/aoe4-named-builds-api-contract.spec.ts:36 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 | suggestion is optional | A25: docs/api/openapi.json:8846 BuildOrderIssue required gains suggestion | acceptance/aoe4-simulate-api-issue-shape.spec.ts:15 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 | a string property | A26: docs/api/openapi.json:8884 suggestion type -> number | acceptance/aoe4-simulate-api-issue-shape.spec.ts:14 |
| claim acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 | the document version is 2.14.0 | A18: docs/api/openapi.json:5 info.version -> 2.13.0 | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |

## Codegen, build, lint

- `codegen`: not set in REPO.md.
- `build` (`link-node-modules.sh . && npx next build`): passes. The route list includes `/api/aoe4-build-order/build-sets`.
- `lint` (`npx tsc --noEmit && npm run lint:dup`): tsc reports 0 errors, and jscpd finds 0 clones in 267 files.
- I could reproduce every stage. No acceptance spec is blocked.
- Diff review: I read `git diff --stat origin/main` and the diff of every file the ticket does not name explicitly. Those are `build-sets.ts` (key prefix helpers and the shared issue builder), `saved-builds.ts` (a doc comment Scope requires) and the acceptance store tests (the `list` mock). No tool made a change of its own: no lockfile, formatting or cache edits.

## Invariant check

- A1 (game numbers only from data files): upheld. No game number is touched.
- A2 (resources never go negative): upheld. No simulation code is touched.
- A3 (same input, same timings): upheld. The list cache uses `nowMs`, and only on the route, never in a simulation.
- S3 (bounded requests): the list reads at most 500 sets per fill, in batches of 25. `q` has at most 100 characters and the cursor is digits only.

## Unverified assumptions

I added none. The ticket's existing entries cover what the fakes stand in for: the `@vercel/blob` `list` paging and `uploadedAt` behavior is modeled by `blob-fake-test-helpers.ts`, and the memory store's `JSON.parse` `SyntaxError` stands in for the Blob store's `Response.json()` one.

## Defects fixed in code this ticket adds or changes

- `lib/aoe4-build-order/build-set-list.ts` `memberSummary`. Case: a member whose stored build has no `civ` failed `storedNamedBuildSchema`, which requires `civ`, and was listed as `name: null, civ: null` instead of with its name and `english`. The fix is `withDefaultCiv` before the schema check. Test: `build-set-list.test.ts` "lists a member whose stored build has no civ as english".
- `docs/aoe4-build-order-format.md`, Listing sets: the member civ sentence now states the `english` default.

## Out-of-scope findings

- `lib/aoe4-build-order/builds-routes.ts` `readStored` (line 172) parses a stored named build with `storedNamedBuildSchema`, which requires `buildOrder.civ` (`schema.ts` `orderObject`). If a named build was ever stored without a `civ`, which Q5 assumes can happen for an English build, `GET /named-builds/{id}` and the set open path answer 500 for it. The list now shows such a member. I have not checked whether any stored record lacks `civ`.

## Verdict
verdict: needs_review
tip: 6626b6c3a24691d62f9f94ccc73a5e4ae0b7b6db
