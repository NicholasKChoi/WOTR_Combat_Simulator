# SGS-251 ticket report 1

No ticket written. Verdict NEEDS_DESIGN: the item is new behavior, not a fix, and it needs design decisions the owner has not made.

## Why no ticket

A standalone ticket (Milestone `none`) that adds new behavior has no Type that fits, and common rules say to report it. Launch Type was Bug. Nothing in the code is wrong today, so there is no cause to root-cause. The behavior is as M14 designed it.

Evidence at `origin/main`:

- Build sets are unlisted by design. `lib/aoe4-build-order/build-sets-routes.ts` has only create (POST `/build-sets`) and read, update and delete by id (`/build-sets/{id}`). `pages/api/aoe4-build-order/build-sets/` has only `index.ts` and `[id].ts`. There is no list or search route.
- `BuildStore` in `lib/aoe4-build-order/build-store.ts` has `createSet`, `getSet`, `replaceSet` and `deleteSet`, all by id. It has no way to list keys under `<env>/build-sets/`. Memory, file and Blob stores would each need one (`createMemoryBuildStore`, `createFileBuildStore`, `createBlobBuildStore`).
- In the UI the select groups come from `LIBRARY_GROUPS` in `components/apps/aoe4-build-order/build-library.ts`. "Build sets" holds only this browser's `readMySets` list, plus any set opened by `?s=<id>`. `design/M14.md` and `docs/aoe4-build-order-ui.md` "Build sets" describe this. "Listed" in M14.1 means the browser's My sets list.
- The item's "unowned" sets therefore live only behind their 22-character random id, which acts as a capability. A public list makes every set discoverable, which changes that model.

## Decisions the owner or designer must make

- owner: Should every build set become publicly listable? Today an id is the only way to a set. Options: list all sets; list only sets an owner marks public (a new stored field, with a way to set it in the set form); list by exact-name search only.
- designer: The list contract. Pagination or a hard cap, ordering (newest first by `updatedAt`), search semantics (case-insensitive substring of the name, run server-side or in the browser over one capped page), the response shape (id, name, member count, `updatedAt`, `dataPatch`, no `secretHash`), and the OpenAPI entry (`docs/api/openapi.json`, an operationId, a version bump).
- designer: The store contract. A `listSets` method on `BuildStore` and its three implementations. The Blob version needs `list({ prefix, cursor })` from `@vercel/blob` 2.9. That call and its behavior with `access: 'private'` stores are unverified, so it needs a live check, like `blob-build-store.live.test.ts`. Listing then reads each set's JSON for its name, or a name must be stored in blob metadata. The cost and rate limit (S3: bounded time) need a decision.
- designer: The UI surface. Where the browse and search surface lives: a dialog or panel opened from the run bar, or a new "Browse sets" group in the Build select. Also what picking a set does (the same path as `openBuildSet`, so the set joins Build sets as `<name> (shared)` and the address becomes `?s=<id>`).
- owner: Does the same gap apply to named builds the user does not own? The item says sets only.

## Size and split proposal

The estimate is about 350 to 500 business-logic lines across `build-store.ts`, `blob-build-store.ts`, a new list route and its page adapter, a schema, a browser client, the UI component, and page wiring. It also touches the OpenAPI spec and `docs/aoe4-build-order-ui.md`, `docs/aoe4-build-order-format.md` and `docs/api/openapi.json`. It crosses server, store and UI, so it is best planned as a small milestone with two tickets after the design:

1. A list route over a new `BuildStore` list method, with unit tests on the memory and file stores, a Blob check, an OpenAPI entry and the acceptance contract spec. Likely `high` risk, since it adds a public API contract.
2. The browse and search UI on the page, using the route above, with acceptance coverage that a set created by a second browser context appears and can be selected.

## Overlap

- SGS-246 to SGS-250 (M16, build search) touch `simulate.ts`, `schema.ts`, `parse-text.ts` and the search modules. They share no Scope file with this item, so no dependency is needed.
- `docs/aoe4-build-order-ui.md` and `docs/api/openapi.json` are shared with SGS-246 as docs, which a later ticket can handle with `Depends on`.

## Proposed docs item

Not applicable, since no ticket was written.

## Verdict
verdict: NEEDS_DESIGN
