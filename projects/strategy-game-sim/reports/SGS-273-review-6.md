# SGS-273 review 6

- Ticket: SGS-273, list build sets (`BuildStore.listSetIds`, `listBuildSets`, GET on the build-sets collection). Type Feature, risk high.
- Branch `sgs-273-set-listing-api`, tip `6626b6c3a24691d62f9f94ccc73a5e4ae0b7b6db`, base `origin/main` (`d758cfe`). Full review: this is the first review.
- Scratch: `worktrees/review-sgs-273-set-listing-api` (`checkout.sh scratch`, exit 0).

## Blocking findings

None.

## Acceptance criteria

1. pass. The memory, file and Blob `listSetIds` all go through `build-sets.ts` `buildSetIdOfKey` and `setIdsNewestFirst`. The memory store's `writeNow` now deletes and then sets, so map order is write order (`build-store.ts:140`). Tests: `build-store.test.ts` "%s listSetIds" covers memory and file, with sets in two envs and named and saved builds in the shared backing. "listSetIds over keys that are not a set" covers malformed keys, a wrong extension, a subfolder and a folder. "lists nothing" covers a missing directory. `blob-build-store.test.ts` "listSetIds" checks 3 pages at page size 2, `uploadedAt` order unlike the page order, the prefix in every `list` call, and an overwrite listed first.
2. pass. `build-sets-routes.test.ts` "answers 200 with no-store and the listed sets" (`toStrictEqual` on the whole reply) and "answers an empty list".
3. pass. `build-set-list.test.ts` "orders by updatedAt newest first, then by id": an equal-time tie in two text forms pins the id tiebreak and the time compare. Paging is checked at 45 sets, a cursor at and past the end, and "offsets the cursor into the filtered list" (40 sets, 30 kept).
4. pass. The filters table covers set name in another case, member name only, spaces only (through the parser), civ kept and civ dropped (a set with only unreadable members), and q with civ. "refuses %s with one issue" covers 101 characters, a bad civ, a non-digit cursor, a negative cursor and a repeated q. The route test "answers %s with 400 and issues before asking for the store" and "takes no list slot" cover the 400s. Unknown parameters: the parser test and the route test "ignores an unknown query parameter".
5. pass. "summarizes a set ... in CIV_IDS order" (abbasid, english, abbasid gives `['english','abbasid']`) and "lists a member whose stored build has no civ as english" (`withDefaultCiv`, `build-set-list.ts:75`).
6. pass. "skips %s and lists the rest" (deleted between list and read, not JSON, fails schema), "lists a member %s with a null name and civ" (absent, not JSON, fails schema), and "rejects when %s throws, caching nothing". The route test "answers 503 when %s throws and caches nothing" has a row each for listSetIds, getSet and getNamed. A skipped case makes `listBuildSets` reject, and the route turns that into a 503, so each test fails on a 5xx.
7. pass. "carries no secret hash, edit secret, revision or game patch anywhere in the body" checks the serialized body of a record holding all four. `setSummary` (`build-set-list.ts:98`) builds the summary from named fields. The acceptance list spec checks the response text too.
8. pass. "listBuildSets scan cap": with 501 and 500 sets, the oldest write is excluded only past the cap, `getSet` is called 500 times, and `truncated` is true and false.
9. pass. "answers every query from one fill until BUILD_SET_LIST_CACHE_MS has passed" (read counts stay flat at 59,999 ms and refill at 60,000), and "clears only the store it is given, and stores never share an entry". Route tests: "shows a created set and a renamed set" and "keeps the cached list after %s" (429, 403, 412).
10. pass. "does not cache a cold fill held in %s while %s clears the cache" has 4 rows: held in listSetIds or getSet, cleared by a create or a PUT. `clearCounts` (`build-set-list.ts:117`) bumps on every clear, even with no entry, and `fill` stores only when the count is unchanged (`:135`).
11. pass. `save-rate-limit.test.ts` "takeListSlot": 120 allowed, the 121st refused, the counter `list:c`, and the two counters kept apart in both directions. The route test "answers 429 with Retry-After past LIST_RATE_LIMIT" then creates and PUTs as the same client, and "lists for a client that spent its save budget".
12. pass. The 405 table covers PUT, DELETE and PATCH with `Allow: GET, POST`, and the store is never asked for. "ignores a query on a POST URL" gives 201.
13. pass, judged from the specs and the implementer's run (19, 22, 6, 15 and 3 passed). The OpenAPI document has `listBuildSets`, `BuildSetSummary` and `BuildSetListResponse` (both closed), `info.version` 2.14.0, and the create 405 with `deleteOnCollection` and `GET, POST`. The contract spec validates every list 400 example against a real request.
14. pass, judged from the spec and the implementer's run (1 passed). `acceptance/aoe4-build-sets-list.spec.ts` uses a per-test client from `gatedTest`, a name unique to that client, `createSetAs`, a q filter, civ abbasid, a q that matches nothing, and a check for secret fields.
15. pass. I read the format doc's Build sets routes (Listing sets), Named builds bullet, Storage intro, `listSetIds` bullet and Save and list limits, plus `ARCHITECTURE.md` (both rows) and `lib/aoe4-build-order/README.md` against the code. A grep finds no stale "Allow: POST" on the set collection, no "never read the members" and no "save counters only". The remaining `Allow: POST` at `docs/aoe4-build-order-format.md:308` belongs to `/simulate`, and the remaining `getOnCreate` at `docs/api/openapi.json:5207` belongs to named builds. Both are correct. The comments the ticket names (`save-rate-limit.ts` header, `build-store.ts` header, `CounterUpdate`, `BuildStore`, `rateCounterKey`, `build-sets-routes.ts` header) now cover the list counter.
16. pass. See Invariants.

## Invariants touched

- A1 (game numbers from data files): holds. No simulation or game number is touched.
- A2 (resources never negative): holds. No payment code is touched.
- A3 (same input, same timings): holds. `Date.now()` is used only in the route's `nowMs` for the cache and the rate limit, never on the simulation path.
- S3 (bounded requests; checklist: every returned list capped): holds. The scan stops at 500 ids, read in batches of 25. A page holds 20 sets of at most 3 members, `civs` holds at most 2 entries, a 400 has at most 3 issues (one per parameter), and q is at most 100 characters.

## Spec checklist

- Contracts: the names match design/M20.md Set listing (`listSetIds`, `buildSetListQuerySchema`, `BuildSetListQuery`, `BuildSetSummary`, `BuildSetListResponse`, `listBuildSets(store, query, nowMs)`, `clearBuildSetListCache`, the three constants, `LIST_RATE_LIMIT`, `takeListSlot`, the `list:<clientKey>` counter, operationId `listBuildSets`). `checkBuildSetListQuery` and `SlotResult` are extra exports, which is additive. CONTEXT.md Key surfaces does not list the set routes, so nothing there conflicts.
- Design seams kept: summaries go through one `setSummary(store, id)` step that an index lookup can replace, and filtering is one `matches` predicate.
- Scope: no item from the ticket's Out of scope list is built (no dialog, no client fetch, no named-build list, no index, no clear on DELETE). Nothing under `golang/` is touched.
- No open question is answered with an invented constant. The numbers 20, 500, 60000 and 120 are the design's. The other two are new: `READ_BATCH = 25` is a concurrency limit, not a contract value, and `QUERY_MAX_CHARS = 100` is the design's.
- Naming: no dead or aspirational values.

## Pre-existing tests edited

Each edit falls under the ticket's "Existing tests the change inverts" rule, or under the Scope line requiring every `installBlobFake` call to pass `list`:

- `build-sets-routes.test.ts`: the 405 test is now a table expecting `GET, POST`, and `postSet` passes `query`.
- `aoe4-build-sets-api-contract.spec.ts`: the operation ids, path keys, statuses and headers, and the 405 on DELETE.
- The four specs that pin `2.13.0` now expect `2.14.0`.
- `build-store.acceptance.test.ts:30`: the export list.
- The four Blob mocks gain `list`.

No other assertion changed.

## Mutation record

`mutation-items.sh check <task checkout> origin/main SGS-273-implementer-5.md` printed nothing (exit 0). Every item has an item row with a failing line, and the hash is current. No `--skip-hash` was needed, since no acceptance-test report exists. I read the claim rows against every test name in the diff. Each name's claims have a row, and each row's failing line is an assertion on that claim. Some examples:

- The race test has rows for both rejected alternatives: L62 (the clear records only when it found an entry) and L63 (a fill always caches).
- The Blob overwrite claim cites a break in the fake (F1). Line 360 can also fail for a production change that 358 does not catch, for example ids memoized across calls.

## Linter

`commands.lint` in the scratch (after `link-node-modules.sh`): `tsc --noEmit` reported 0 errors, and jscpd found 0 clones in 267 TypeScript files. No ESLint config exists (REPO.md Tooling gaps).

## Build and tests run

- `npx next build`: compiled. The route list includes `/api/aoe4-build-order/build-sets` and `/build-sets/[id]`.
- The 9 touched unit files (`build-set-list`, `build-sets-routes`, `build-store`, `blob-build-store`, `blob-fake-test-helpers`, `save-rate-limit`, `build-store.acceptance`, `blob-lost-writes.acceptance`, `named-build-store.acceptance`): 385 passed.
- No acceptance or browser tests were run, as the role requires.

## Bot reconciliation

REPO.md `reviewBot.cli` and `rulesFile` are empty, so there are no bot findings.

## Conventions

- Error replies reuse `errorReply`, `storageUnavailable` and `methodNotAllowed` (`builds-routes.ts:30`, `api-route.ts:26`). `NAMED_BUILD_CACHE_CONTROL` is reused for `no-store`, and `requestIssuesError` is moved into `build-sets.ts`, not copied. Nothing is copied from another `lib/aoe4-build-order/` module (REPO.md AoE4 checklist).
- The Blob store test imports the one shared fake (exemplar `blob-fake-test-helpers.ts`), and the fake gains `list` rather than a local stub.
- Test layout follows `build-sets-routes.test.ts`: 4-space indent, no semicolons, `it.each` tables, `withBroken` and `getterFor` from `route-test-support.ts`. The new acceptance spec takes `gatedTest`, `createNamedFixture`, `createSetAs` and `saveBody` from `acceptance/helpers.ts`, as `aoe4-build-sets-api-contract.spec.ts` does.
- The query is a flat object of 3 fields, checked with zod (`schemaLibrary`), with the type inferred.

## UI inspection

Not run. The diff changes no UI that renders in a browser (API route, library code, docs and tests only).

## Non-blocking notes

- `build-set-list.ts:147-149`: concurrent fills are not shared. Every request that finds the cache cold or expired runs its own fill, which is up to 500 `getSet` and 1,500 `getNamed` Blob reads. A burst at expiry multiplies that. Sharing the pending fill promise per store would bound it. The ticket and design do not ask for this, so it is a follow-up candidate.
- `build-set-list.ts:69`: the unreadable-record log puts the id into the message text. Line 94 in the same file and `builds-routes.ts:231` and `:238` pass `{ id }` as a key instead. A member that fails its schema (`:85`) is nulled without a log, while a set that fails its schema is logged.
- `build-set-list.ts:134`: `filledAt` is the request's `nowMs`, taken before the reads. An entry therefore lasts 60 s from the start of the request that filled it, slightly less than "from the time it was filled" in the format doc. The function has no other clock, and the difference is not material.
- `save-rate-limit.ts:27`: `takeSlot` uses `WINDOW_MS` from `SAVE_RATE_LIMIT`, so `LIST_RATE_LIMIT.windowSeconds` is never read. The two are equal by construction (`:10`).
- `build-set-list.ts:86`: `buildOrderShape` is built without a catalog, so a stored member civ is not checked against `CIV_IDS`. A stored civ outside it would be listed and would break the OpenAPI member enum. No current write path can store one, because creates check civ against the catalog.
- `cursor` digits have no length cap. A huge value becomes `Infinity`, which gives `sets: []` and `nextCursor: null`. This is harmless.
- `SECRET_FIELDS` is defined in both `acceptance/aoe4-build-sets-list.spec.ts:9` and `aoe4-build-sets-api-contract.spec.ts:22`. It could live in `acceptance/helpers.ts` once a third spec needs it.
- Out of scope, carried from the implementer's report: `builds-routes.ts:172` `readStored` parses a stored named build with `storedNamedBuildSchema`, which requires `buildOrder.civ`. A named build stored without a civ, the case Q5 assumes can exist, would give 500 on `GET /named-builds/{id}` while the set list now shows it as english.

## Coverage

- Files reviewed: all 28 in `git diff --stat origin/main...HEAD`. Production code was read in full: `build-set-list.ts`, `build-sets-routes.ts`, `build-sets.ts`, `build-store.ts`, `blob-build-store.ts`, `save-rate-limit.ts`, `saved-builds.ts`, `pages/api/aoe4-build-order/build-sets/index.ts`. I also read all test diffs, both acceptance spec diffs, the OpenAPI diff and the three doc diffs.
- Also checked:
  - `buildStoreFromEnv` is memoized per process, so the `WeakMap` cache gets hits in production.
  - The `@vercel/blob` 2.x `list` returns `uploadedAt` as a `Date` (`dist/index.cjs:257`).
  - `NAMED_BUILD_CACHE_CONTROL` is `'no-store'`.
- REPO.md Review checklist:
  - "Every diff": `next build` ran. No page is touched, so I loaded none. Running `next dev` with requests was not possible in this sandbox (no cross-command networking), and the implementer's Playwright run against `next dev` stands in for it.
  - "AoE4 build order": applied (no copied helpers, docs checked against the code). The UI items do not apply.
- The LSP tool is not available. Callers of the changed signatures (`createBuildSetReply` `query`, `BuildStore.listSetIds`) are enforced by a clean `tsc`.

## Verdict
verdict: APPROVE
tip: 6626b6c3a24691d62f9f94ccc73a5e4ae0b7b6db
