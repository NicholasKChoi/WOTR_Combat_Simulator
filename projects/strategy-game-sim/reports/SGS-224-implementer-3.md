# SGS-224 implementer report 3

- Ticket: SGS-224, branch `sgs-224-build-set-client`, tip `4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd` (two commits on `origin/main` eea5393)
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-224-build-set-client`
- Checkout was newly created by `checkout.sh task`, so no pre-call record or own-commit check applied.

## Files touched (all under `components/apps/aoe4-build-order/`)

- `build-set-client.ts` (new): `createBuildSet`, `updateBuildSet`, `loadBuildSet`, `BuildSetFailure`; failure messages by status.
- `build-fetch.ts`: new `fetchJson` (result `{ok, value} | {ok:false, status: number|'network'}`); `loadJson` now built on it with the same results.
- `list-storage.ts` (new): shared parameterized core (key, backup key, list field, entry schema, cap) with `read` and `upsert`.
- `my-builds-storage.ts`: `readMyBuilds` and `upsertMyBuild` delegate to the core; key, backup key, shape, exports unchanged.
- `my-sets-storage.ts` (new): `MY_SETS_STORAGE_KEY`, `MY_SETS_MAX`, `MY_SETS_BACKUP_KEY`, `MySetEntry`, `readMySets`, `upsertMySet`.
- `named-build-client.ts`: `isCreateResponse` and `isUpdateResponse` exported so the set client reuses them (lint:dup).
- `save-build-client.ts`: `firstIssueMessage` exported; `saveFailureMessage` unchanged.
- `storage-test-helpers.ts`: `recorded` and `writesOf` moved here from `my-builds-storage.test.ts`.
- `build-set-client.test.ts`, `my-sets-storage.test.ts` (new); `build-fetch.test.ts` (added a `fetchJson` table).
- `my-builds-storage.test.ts`: only the import line and removal of the two moved helpers; no assertion changed.

## Tests

- `npm test`: 104 files passed, 1 skipped (the pre-existing live blob file); 3407 passed, 15 skipped. `save-build-client.test.ts`, `named-build-client.test.ts`, `build-fetch.test.ts` loadJson rows, and `my-builds-storage.test.ts` pass with no edited assertion.
- Invariants encoded: create succeeds only on 201 with `revision` 1; update only on 200 with numeric `revision`; bearer header and quoted `If-Match`; status by HTTP code (401/403/412/404 told apart, 'network' on throw); 429/503 text equals `saveFailureMessage`; load returns the HTTP status (404 vs 500), a 200 with a bad body is status 200 (never 404), no `secretHash` returned, malformed id is 404 without a request; storage sorts by instant, dedupes later-wins, caps to 50 keeping the new entry, backs up unreadable values once and never overwrites when the backup fails; My sets and My builds keys and backups are independent.
- No acceptance spec added or edited, so no single-file acceptance run.

## Pre-existing tests edited

- `my-builds-storage.test.ts`: the `recorded` and `writesOf` helpers moved to `storage-test-helpers.ts` and imported; no test, row or assertion changed. Allowed by the ticket's Q5 / lint:dup rule that shared test helpers go in `storage-test-helpers.ts`.
- `build-fetch.test.ts`: added a `fetchJson` describe; existing rows untouched.

## Doc claims

None added (no docs, no new comments in code).

## Pinned outputs

None pinned from an engine. Message texts are the implementer's wording, fixed in `build-set-client.test.ts`, except 412 (`This set changed elsewhere`) and 429/503 (computed through `saveFailureMessage`).

## Mutation checks

Source line: `at 4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd 45bfc6d0f2ce63c0` (also the hash at the final tip; no test file changed after it).

Ran in the `mutate-sgs-224` scratch (made from the committed branch). `tree-record.sh` of the task checkout before and after: status listing empty, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times (match). Provisioning: `link-node-modules.sh .` in the scratch. Each break was made, `npx vitest run <test file>` run via `run.sh`, then `git checkout -- .` and `git diff --exit-code` verified. The scratch was removed. Test lines below are those of the `*.test.ts` named in each group. Where a row says "any row", the break fails that row's own assertion at the line given.

### build-set-client.test.ts (production breaks in `build-set-client.ts` unless noted; `N` = `named-build-client.ts`, `F` = `build-fetch.ts`)

| item (test line) | break | failing line |
|---|---|---|
| 34 test, 37 | create returns `{...body, id:'x'}` (`created`) | 37 |
| 38 | create sends the POST twice | 38 |
| 40 | create URL `.../build-sets/x` | 40 |
| 41 | create method PUT | 41 |
| 42 | create body `{}` | 42 |
| 43 | create drops the signal | 43 |
| 52 row 200 | create accepts 200 as well as 201 | 52 |
| 52 row no editSecret | N `isCreateResponse` drops the editSecret check | 52 |
| 52 row revision 2 | N `isCreateResponse` accepts any numeric revision | 52 |
| 57 test, 60 | update returns altered body | 60 |
| 61 | update sends the PUT twice | 61 |
| 64 | update URL is the collection route | 64 |
| 65 | update method POST | 65 |
| 66 | `Authorization` without `Bearer ` | 66 |
| 67 | `If-Match: String(revision)` (unquoted) | 67 |
| 68 | update body `{}` | 68 |
| 69 | update drops the signal | 69 |
| 78 row 201 | update accepts 201 as well as 200 | 78 |
| 78 row revision string | N `isUpdateResponse` accepts any defined revision | 78 |
| 78 row no path | N `isUpdateResponse` drops the path check | 78 |
| 100 test, 102 row 400 with issue | 400 message drops the issue | 102 |
| 102 row 400 without issue | null-issue message changed | 102 |
| 102 row 413 | 413 text changed | 102 |
| 102 row 412 | 412 text changed | 102 |
| 102 row 401 | `case 401` removed | 102 |
| 102 row 403 | `case 403` removed | 102 |
| 102 row 404 | 404 text changed | 102 |
| 102 row 429 with Retry-After 90 (rejected alternative: wait text ignores Retry-After) | `saveFailureMessage(status, null, body)` | 102 |
| 102 row 429 without Retry-After | `case 429` removed | 102 |
| 102 row 503 | `case 503` removed | 102 |
| 102 row 500 | default message changed | 102 |
| 102 rows 401 and 403 (rejected alternative: collapse into 412's status) | status mapped to 412 for 401/403 | 102 |
| 102 row 403 | 403 status mapped to 401 | 102 |
| 105 test, 107 | network status `0`; also network message changed | 107 |
| 111 test, 114 | covered by the 429 Retry-After break above | 114 |
| 119 test, 121 | malformed-id guard replaced with `false`; also returns 500 | 121 |
| 122 | malformed id still fetches before returning 404 | 122 |
| 125 test, 128 | load returns altered set | 128 |
| 130 | load URL is the collection route | 130 |
| 131 | load drops the signal | 131 |
| 134 test, 136 (rejected alternative: keep `secretHash`) | body schema `partial({secretHash:true})` instead of `omit` | 136 |
| 148 row server 404 | F maps 404 to 500 | 148 |
| 148 row 500 | all failures reported as 404 | 148 |
| 148 row 0 members | loose schema without `.min(1)` | 148 |
| 148 row 4 members | loose schema without `.max(3)` | 148 |
| 148 row no revision | loose schema, optional revision | 148 |
| 148 row non-string name | loose schema `z.any()` name | 148 |
| 148 (200 body failing the schema is not 404) | F schema failure reported as 400 (non-404 alternative covered by the 148 rows above) | 148 |
| 151 test, 153 | load network result mapped to 500 | 153 |

### build-fetch.test.ts:53 (`fetchJson`, breaks in `build-fetch.ts`)

| row | break | failing line |
|---|---|---|
| 200 valid | `value: {} as T` | 53 |
| 404 | 404 reported as 500 | 53 |
| 503 | 503 reported as 500 | 53 |
| schema fail | status 400 instead of 200 | 53 |
| not JSON | status 'network' instead of 200 | 53 |
| rejecting fetch | status 0 instead of 'network' | 53 |

### my-sets-storage.test.ts (breaks in `list-storage.ts` unless noted; `S` = `my-sets-storage.ts`, `M` = `my-builds-storage.ts`)

| item (line) | break | failing line |
|---|---|---|
| 26 test, 29 (rejected alternative: sort by text) | `localeCompare` on `updatedAt` | 29 |
| 35 | dedupe keeps the earlier `updatedAt` (also keep-last-stored) | 35 |
| 36 | dedupe keeps the first stored element | 36 |
| 41 | dedupe replaces on equal `updatedAt` | 41 |
| 55 rows revision 0 / secret 42 / id 21 / empty name / name 101 / updatedAt / null | S schema loosened per field (`min(0)`, `z.string()`, ...); null element accepted | 55 |
| 60 rows version 2, builds list | version check dropped; fallback to `builds` field | 60 |
| 60 rows non-JSON, missing list | no read-level break can fail 60 (read returns `[]` either way); they fail 61 and 101 below | 61 |
| 61 all rows | read backs up an unreadable value | 61 |
| 65 | read without try/catch | 65 |
| 74 | replaced id kept (filter removed); entry placed last; persisted false | 74 |
| 75 | writes version 2; writes wrong field | 75 |
| 85 | slice(0, max+1) | 85 |
| 86 | slice(1, max+1) drops the newest | 86 |
| 87 | keeps the oldest instead of the second-oldest | 87 |
| 88 | writes a truncated list | 88 |
| 94 | `persisted: true` on setItem throw; entries dropped | 94 |
| 100 rows | persisted false after a backup | 100 |
| 101 rows (non-JSON, version 2, missing list, builds list, invalid element) | backup written empty; missing list treated as empty (rows missing/builds) | 101 |
| 102 rows | backup written twice | 102 |
| 104 rows | backup overwritten on every upsert | 104 |
| 108 row missing / 112 | absent value backed up; persisted false | 113 / 112 |
| 109 row intact / 112 | intact value backed up | 113 |
| 118 | persisted false | 118 |
| 119 | existing backup overwritten | 119 |
| 127 | backup failure ignored | 127 |
| 128 | backup failure still overwrites the list | 128 |
| 129 | backup failure rewrites the raw value | 129 |
| 137 test, 139 | S config `key` literal is the builds key | 139 |
| 140 | M key constant set to the sets key | 140 |
| 146 | S key constant set to the builds key | 146 |
| 147 | S backup constant set to the builds backup key (shared backup key) | 147 |
| 148 | S config backup key literal changed | 148 |
| 152 | M config `key` literal is the sets key | 152 |
| 153 | M config backup literal is the sets backup and backup check dropped | 153 |
| 154 | M config backup literal is the sets backup | 154 |

Gaps closed during the work: a precondition assertion on string order, an "absent key returns []" assertion, a "build" wording assertion in the failure table, and a weak "unreadable" data set were removed or strengthened because no break could fail them.

## Codegen, build, lint

- codegen: not set.
- `npx next build`: succeeded.
- `npx tsc --noEmit`: clean. `npm run lint:dup` (both jscpd configs): 0 clones.

## Invariant check

A1, A2, A3 untouched: no game number, resource spend or simulation output changed (browser client and storage only). My builds behavior unchanged (its test file passes with no assertion edit).

## Unverified assumptions added

None beyond the ticket's field (all server replies are stubbed `fetch`).

## Out-of-scope findings

None.

## Verdict
verdict: needs_review
tip: 4c6ce7c754282a3ccd8b72731c727ae6ae82ddfd
