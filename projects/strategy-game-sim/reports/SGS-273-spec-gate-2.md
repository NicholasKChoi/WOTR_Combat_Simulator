# SGS-273 spec gate (round 2)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-273-set-listing-api.md`. Read at `origin/main`, Depends-on none.

Lint: no errors. The `review-only` warning on the docs criterion is fine, since it is on doc text no test can run. The `sibling-overlap` warnings (`ARCHITECTURE.md` and `lib/aoe4-build-order/README.md` with SGS-275, 276, 277 and 279) are doc-index edits whose conflicts are mechanical, so the tickets can run in parallel.

Checked and fine:
- Grounding: `build-store.ts`, `blob-build-store.ts`, `blob-fake-test-helpers.ts`, `build-sets-routes.ts`, `save-rate-limit.ts`, `builds-routes.ts` (`errorReply`, `storageUnavailable`) and `api-route.ts` (`issuesError`, `methodNotAllowed`) exist. So do `rateCounterKey`, `BUILD_SET_ID_PATTERN`, `CIV_IDS`, `DEFAULT_CIV` and `@vercel/blob` `list` with `prefix`, `cursor` and `hasMore`. The route file `pages/api/aoe4-build-order/build-sets/index.ts` exists too.
- `installBlobFake(` has call sites in `blob-build-store.test.ts` (2), `blob-fake-test-helpers.test.ts` (2), `blob-lost-writes.acceptance.test.ts` and `named-build-store.acceptance.test.ts`. All are covered by "every call".
- The tests the change inverts are covered by Scope's rule. The search found these:
  - `build-sets-routes.test.ts:83`: 405 with `Allow: POST`.
  - `acceptance/aoe4-build-sets-api-contract.spec.ts`: the operation ids, the `['post']` path-key assertion, the documented statuses, and the 405 test at line 160.
  - The four specs that pin `2.13.0`.
  - No other test GETs the collection and expects 405, and no test builds a full `BuildStore` literal.
- Risk `high` is right, since the change adds a method to a store interface that all three stores implement and changes a route contract.
- The hotspots are covered by named failing tests:
  - Secret leak: a test asserts on the serialized body.
  - Cache fill on error, and clear only on success.
  - 400 before any store access or slot.
  - Separate list and save counters.
  - 405 without store access.
  - Scan cap boundaries.
  - Blob paging order.
  - Skip and null cases.

Notes (non-blocking):
- The file store's counter file becomes `<env>/rate-limit/list:<client>.json`. A colon in a file name is fine on Linux and WSL but not on Windows. Say so in a code comment, or use a separator that is valid in a file name.
- A cold fill reads up to 500 sets and 3 members each, 2000 fresh reads, with no concurrency rule. On Blob a slow sequential fill could pass the function timeout, and a parallel one could hit the SDK's `BlobServiceRateLimited`. Either becomes a 503. Scope should let the implementer pick a bounded concurrency and say so in the docs.
- The cache is per instance. Another serverless instance shows a new set up to 60 s late. The docs bullet should say so; the design already accepts it.
- Several concurrent GETs on an empty cache each fill it, with no single-flight. This is acceptable at the 120 per hour limit.

## Spec gaps

- Docs - the ticket corrects three statements in the format doc but leaves three more it makes untrue: the Named builds routes bullet "Creates, updates, renames, build-set creates and updates, and `POST /builds` saves share one per-client write budget ... Reads and deletes cost nothing" (`docs/aoe4-build-order-format.md` ~line 371); the Storage intro sentence `<env>/rate-limit/<client>.json` "for save counters" (~line 422), since list counters are now stored under `list:<client>` in the same prefix; and the "Save limit" paragraph (~line 467), which says `save-rate-limit.ts` owns "the per-client save limit" and its counter, and now also owns the list limit and counter - an implementer fixes only the three named statements and leaves these contradicting the code - add the three sites to the Docs bullet in Scope: the reads-cost-nothing sentence says a list costs a list slot, the key sentence names the list counter key, and the Save limit paragraph mentions `LIST_RATE_LIMIT` and `takeListSlot` [mechanical]
- Cache and acceptance criterion 66 - a list that started before a create or PUT can finish after `clearBuildSetListCache` ran and then fill the cache with a list that lacks the new or renamed set, so "the next list shows the new or renamed set at once" fails for up to 60 s, and the ticket says nothing on it - an implementer would write the plain fill-after-read and ship the race - add a rule to the `build-set-list.ts` cache bullet: a fill that began before a clear of that store does not populate the cache (for example a per-store generation checked at fill time), and add a criterion with a test that gates `listSetIds` or `getSet`, runs a create or PUT through its route to completion, releases the gate, and asserts the next list shows the change and read the store again

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
