# SGS-273 spec gate (round 4)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-273-set-listing-api.md` (Re-spec 1). Read at `origin/main`; Depends-on none.

Lint: no errors. Warnings: `sibling-overlap` (ARCHITECTURE.md and lib/aoe4-build-order/README.md with SGS-275, 276, 277, 279) is doc-index edits with mechanical conflicts, so the tickets can run in parallel. `review-only` on the docs criterion is on text no test can run, so reviewer confirmation is allowed.

## Round 2 gaps, now closed

- Stale-fill race: the `build-set-list.ts` cache bullet has the rule, including the cold-cache case (a per-store generation). Criterion 67 gates the store, runs create and PUT to completion, releases the gate, and asserts the next list shows the change and re-reads the store. A plain fill-after-read, or a clear that only deletes an existing entry, fails it.
- Docs sites: the Named builds budget bullet, the Storage intro `for save counters`, and the Save limit paragraph are all in Scope and criterion 72. I grepped `docs`, `ARCHITECTURE.md`, `lib/aoe4-build-order` and `pages/api` for the same wording at `origin/main`. Every hit is covered:
  - format doc lines 372, 388, 410-411, 414, 422 and 467;
  - `ARCHITECTURE.md` line 25;
  - README line 116;
  - the comments in `build-store.ts` (header, `CounterUpdate`, `BuildStore`), `save-rate-limit.ts`, `saved-builds.ts` (line 85) and `build-sets-routes.ts` (line 2).

  `docs/aoe4-build-order-search.md:194` ("per-client save limit" for named-build saves) stays true. Format doc line 308 (`Allow: POST` on the save route) is unaffected.

## Other checks

- Grounding: every named file, function and constant exists at base (`BuildStore`, the three stores, `editableStoreMethods`, `rateCounterKey`, `BUILD_SET_ID_PATTERN`, `storedBuildSetSchema.updatedAt`, `issuesError`, `methodNotAllowed`, `takeSaveSlot`, `blob-fake-test-helpers.ts`). `getSet` and `getNamed` return `null` when absent and `JSON.parse` throws `SyntaxError` on non-JSON text, which matches the skip and null rules.
- Tests the change inverts: the Scope rule covers them.
  - The 405 `Allow: POST` test in `build-sets-routes.test.ts`.
  - The operation id list, the `['post']` path-key assertion, the documented statuses and the 405 test in `acceptance/aoe4-build-sets-api-contract.spec.ts`.
  - The four specs that pin 2.13.0.
  - `aoe4-named-builds-create.spec.ts` is correctly called unaffected.
  - Nothing else GETs the build-sets collection and expects 405.
  - `blob-build-store.test.ts` line 14 only reads the counter key; the key format of the save counter does not change.
- Risk `high` is right (a store interface grows by a method on all three stores, and a route contract changes). Hotspots each have a failing test: secret leak (serialized body), stale-fill, no caching on a storage error, 400 before store or slot, separate counters, 405 without store access, scan-cap boundaries, Blob paging order, and no clear on a refused write.
- Input validation uses zod (`schemaLibrary`). Diagram present. `On merge: none` is correct. Open questions: none. Unverified assumptions list the Blob `list` behavior and the fake's limits.

## Notes (non-blocking)

- Memory store order: Scope says "reverse of the order its map holds the keys", and the design says insertion order reversed. But `writeNow` on an existing key is `Map.set`, which keeps the key's original position, so a PUT-renamed set does not become the newest in the memory store. The file store (mtime) and the Blob store (`uploadedAt`) do move it. Criterion 58 says "newest write first". Only creates are tested there, so this is harmless. The implementer should read "newest write" as "newest create" for the memory store, or make `writeNow` delete before set.
- Cold fill concurrency: a cold fill reads up to 500 sets and their members (up to 2000 reads). On Blob that could pass the function timeout or hit SDK rate limiting; either becomes a 503. The ticket leaves the concurrency choice to the implementer. Not folded, and the owner or manager may route it.
- Concurrent cold GETs each fill the cache (no single-flight), which is acceptable at 120 per hour.

## Verdict
verdict: READY
