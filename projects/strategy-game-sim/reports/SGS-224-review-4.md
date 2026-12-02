# SGS-224 review 4

- Ticket: SGS-224 (Feature, risk standard), branch `sgs-224-build-set-client`, tip `4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd`.
- Base: `origin/main` (SGS-221 is integrated; not stacked). Full review (first review, not delta mode).
- Scratch: `worktrees/review-sgs-224-build-set-client`.

## Blocking findings

None.

## Acceptance criteria

1. pass - `createBuildSet` POSTs once to `/api/aoe4-build-order/build-sets` with the request as body (`build-set-client.test.ts:37-43`); the table at :46-53 rejects a 201 without `editSecret` (JSON drops the `undefined` key, so it is missing), a 201 with revision 2, and a 200 with a valid body. Code: `build-set-client.ts:53-54` requires 201 and `isCreateResponse` (string id/path/editSecret/updatedAt, `revision === 1`).
2. pass - `updateBuildSet` PUT, `Bearer` header, `If-Match` `"2"` through `revisionEtag`, body, signal (`:60-69`); string revision, missing path and a 201 rejected (`:72-79`).
3. pass - failure table `:85-103` runs every row through both create and update with `toStrictEqual({ok:false,status,message})`: 400 with and without an issue, 413, 412 (`This set changed elsewhere` exactly), 401, 403 (distinct statuses, so collapsing to 412 or to each other fails), 404, 429 with `Retry-After: 90` (expected computed by `saveFailureMessage`, and `:111-115` pins "2 minutes"), 429 without, 503, 500, thrown fetch -> `'network'`. All set messages are exact strings naming the set; the 429/503 texts from `saveFailureMessage` name no build.
4. pass - `:125-131` checks route, signal and the returned set; `:134-136` returns the set without `secretHash` when the body carries one (schema is `storedBuildSetSchema.omit({secretHash}).extend({id})`, and zod strips the unknown key).
5. pass - malformed ids (21, 23, 11 chars) answer 404 with no fetch (`:119-123`); server 404 -> 404, 500 -> 500, 0/4 members, missing revision, non-string name -> 200 (`:139-149`); thrown fetch -> `'network'` (`:151-154`).
6. pass - `loadJson` now wraps `fetchJson` and maps 404 -> `not-found`, everything else -> `failed`, same as before (non-JSON 200 and abort included). `build-fetch.test.ts` loadJson rows untouched (diff adds only an import and a new `fetchJson` describe); `named-build-client.test.ts` untouched; both pass.
7. pass - `my-sets-storage.test.ts:26-66`: parsed-instant sort with a case where text order differs (`18:00:00Z` vs `18:00:00.500Z`), later `updatedAt` wins in both stored orders, earlier stored wins on a tie, invalid elements (revision 0 and six others) dropped, `[]` for non-JSON, version 2, missing `sets`, `builds` in place of `sets`, and throwing storage.
8. pass - `:70-89`: newest first, replaced id appears once, `{version:1, sets}` persisted under the key, cap keeps 50 with the new entry first and the oldest dropped.
9. pass - `:91-130`: backup once for each unreadable kind and a partly invalid list; existing backup kept (`:116-120`, the realistic "always overwrite the backup" break); backup write throwing overwrites nothing and returns `persisted:false`; list `setItem` throwing returns the entry with `persisted:false`.
10. pass - `:133-155`: one storage with both keys reads each list from its own key; upserting either leaves the other list and its backup unchanged.
11. pass - `my-builds-storage.test.ts` diff is only the import line and removal of `recorded`/`writesOf`, moved verbatim to `storage-test-helpers.ts`; no test, row or assertion changed. `lint:dup` (both jscpd configs) 0 clones.
12. pass - `npm test`: 104 files passed, 1 skipped (the accepted live-blob file); 3407 passed, 15 skipped. `npx tsc --noEmit` clean. `lint:dup` exit 0. `npx next build` exit 0. No invariant regression (below).

## Invariants touched

- A1, A2, A3 (Paths match `components/apps/aoe4-build-order/**`): hold. The diff adds browser fetch calls and localStorage lists only; no game number, spend or simulation path is touched; `Date.parse` is used only for list ordering, not simulation.
- S1-S3: the diff touches no `pages/**`, `utils/**` or `styles/**`; imports stay within the AoE4 app and its `lib/`. Hold.

## Contract

- Names and signatures match `design/M14.md` Browser contract (lines 100-104): `createBuildSet(req, signal?)`, `loadBuildSet(id, signal?)` with `{ok:false, status: 404|'network'|number}`, `updateBuildSet(id, req, secret, revision, signal?)`, `MY_SETS_STORAGE_KEY = 'aoe4-build-order.my-sets'`, `MY_SETS_MAX = 50`, `MySetEntry` `{id, name, editSecret, revision, updatedAt}`. Types imported from `lib/aoe4-build-order/build-sets.ts`, none redeclared (`CreateBuildSetResponse`/`UpdateBuildSetResponse` are aliases of the named-build responses, so reusing `isCreateResponse`/`isUpdateResponse` is type-exact).
- Shared core: `list-storage.ts` (beside My builds, as Q5 allows) is parameterized by key, backup key, field, entry schema and cap. My builds keeps its key, backup key, shape and exports; the old zod `storedShapeSchema` (2 fields) became the hand check `listField`, which accepts exactly the same values (version 1 and an array under the field; extra keys allowed) and stays under the input-validation threshold. Entries are still parsed with zod.
- Scope: no page, `?s=`, select, form, storage-event or `docs/` change. No open question answered with a constant (`MY_SETS_BACKUP_KEY` = `aoe4-build-order.my-sets.backup` mirrors the My builds backup key form, as the ticket directs).
- Pre-existing test edits: `my-builds-storage.test.ts` (helpers moved, allowed by the ticket's Tests bullet that shared helpers go in `storage-test-helpers.ts` and every assertion is kept); `build-fetch.test.ts` (addition only). No assertion changed.
- Mutation record: `mutation-items.sh` over `origin/main` prints `at 4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd 45bfc6d0f2ce63c0`, equal to the hash in `SGS-224-implementer-3.md`. No acceptance-test report exists for this ticket. Every printed assertion and row item has a row in the record whose failing line is its own; for `my-sets-storage.test.ts:60` the non-JSON and missing-list rows are recorded as failing at `:61` (same row, the writes assertion) while the version-2 and builds-list rows fail at `:60`, so the assertion is live.
- Doc claims: none added; the diff adds no comments or docs.

## Linter

- `npx tsc --noEmit`: clean.
- `npm run lint:dup` (`jscpd && jscpd --config .jscpd.tests.json`): 0 clones in both, exit 0.

## Review bot

`reviewBot.cli` and `rulesFile` are empty; section skipped. No bot findings to reconcile.

## Conventions

- `build-set-client.ts` follows `named-build-client.ts:20-90` (body schema built as `namedBuildBodySchema` is at :20, `sendJson` + status + guard ternary at :59-60 and :71-72, malformed id short-circuit at :88). The 412/401/403/404 switch mirrors `failureOf` at :41-53.
- `my-sets-storage.ts` mirrors `my-builds-storage.ts:7-26` (constants, zod entry schema, inferred type).
- Tests follow `named-build-client.test.ts` / `my-builds-storage.test.ts` table style (`it.each` tables, `describe.each` over create and update) and reuse `fetch-test-helpers.ts` and `storage-test-helpers.ts`; no local fake re-written.
- No exemplar applies (no acceptance spec, no blob store test).

## Correctness

Checked: success gates (`=== 201`, `=== 200`) not inverted; `reply.status ?? 'network'` maps only the thrown-request `null`; `fetchJson` returns `'network'` only for a thrown fetch, 200 for an unparsable or schema-failing body (never 404); dedupe tie keeps the earlier element (`>` strict); cap slices after sort so the new newest entry is never dropped; an unreadable value is never overwritten when the backup write throws; every storage call that can throw is in a try. No timers, subscriptions or handles.

REPO.md Review checklist: Every diff - `npx next build` passed; no page or component renders differently (nothing imports the new modules yet), so there is no page to load. AoE4 build order - no helper, constant or tolerance copied (the storage core was extracted, the response guards and `firstIssueMessage` are imported); no engine rule or doc sentence changed; no UI change.

UI inspection: not run. The diff changes no rendered UI (only `.ts` modules no page imports yet).

## Non-blocking notes

- `SGS-224-implementer-3.md` Mutation checks list most `my-sets-storage.test.ts` tests only through their assertion rows (e.g. `35`, `36` for the test at `:32`), not with an explicit "test" row as in the client table. Each such row fails on an assertion inside that test, so every test item is matched; listing the test line would make the record easier to check.
- `build-set-client.test.ts:111-115` restates what the 429-with-Retry-After row at `:93` already checks; it does add a guard that the shared wait text reads in minutes, so it is not dead.

## Coverage

Reviewed every file in `git diff origin/main...HEAD`: `build-fetch.ts`, `build-fetch.test.ts`, `build-set-client.ts`, `build-set-client.test.ts`, `list-storage.ts`, `my-builds-storage.ts`, `my-builds-storage.test.ts`, `my-sets-storage.ts`, `my-sets-storage.test.ts`, `named-build-client.ts`, `save-build-client.ts`, `storage-test-helpers.ts`. Also read `lib/aoe4-build-order/build-sets.ts` (contract types), `fetch-test-helpers.ts`, `design/M14.md` Browser contract. No LSP tool available; callers of the newly exported `isCreateResponse`, `isUpdateResponse`, `firstIssueMessage` were checked by reading (behavior unchanged, export only). No acceptance, browser or end-to-end tests run (gate rule).

## Verdict
verdict: APPROVE
tip: 4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd
