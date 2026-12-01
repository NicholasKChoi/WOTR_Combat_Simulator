# SGS-221 acceptance-test 9

Branch `sgs-221-build-set-api`, reviewed tip `ea332a4931125b7ce19f8b202a2af5b124174991`. No earlier acceptance-test report exists for this ticket. Checkout: the task checkout.

## Tests written

One new file, `acceptance/aoe4-build-sets-behavior.spec.ts` (20 tests), through the real `next dev` routes with the file store, using `gatedTest` (a unique client per test). The implementer's `aoe4-build-sets-api-contract.spec.ts` already covers the spec structure, schema validation, every reachable status, `Allow`, `WWW-Authenticate`, `Retry-After` and the over-16-kb request, so none of that is repeated. The new file covers what the contract spec leaves out:

- POST with 1, 2 and 3 unstored members (3 rows): 201 with a 22-char id, the `?s=` path, a 43-char secret and revision 1. The stored file `development/build-sets/<id>.json` holds only the secret hash and never the secret. The members are not read, since none of them is a stored build.
- A name is stored trimmed and the members keep the order given (unsorted input).
- A name of 100 characters after trimming is accepted; 101 is a 400 naming `name`.
- A 4th member, a member that is not an id and 0 members are each a 400 naming `members`.
- Body size: a body under 4,096 characters but over 4,096 bytes (multi-byte) gets 413. A body with an unknown field over 4,096 bytes gets 413. A body of exactly 4,096 bytes gets the schema 400 (not 413). A body of 4,097 bytes gets 413.
- GET returns the exact field set with no `secretHash`. A malformed id and an unknown id give the same 404 body.
- PUT replaces the whole name and members, answers `ETag "2"` with `{id, path, revision, updatedAt}` only, bumps `updatedAt`, keeps `createdAt` and `secretHash`, and a following GET shows the new members.
- A PUT of unchanged name and members still writes revision 2.
- Eight concurrent PUTs on the same revision: exactly one 200, seven 412, and the stored set is the winner's.
- A PUT with a duplicate member is a 400.
- DELETE: 204, then GET 404, then 204 again for the absent id; a malformed id is 404.
- Write budget: 29 named-build writes plus one set POST refuse the next set POST with 429 and `Retry-After` (the budget is shared). 35 invalid POSTs and 5 DELETEs spend no slot. A PUT refused for unknown id (404), wrong secret (403) or stale revision (412) each costs a slot (3 rows). A PUT refused for a missing secret (401) or a missing If-Match (428) spends no slot (2 rows).

The two production-`DELETE` 405 checks and the route files' `config` check are the implementer's unit test (`build-sets-routes.test.ts`). The acceptance harness runs under `next dev` and cannot reach them.

## Results

- Run: `acceptanceSetup` then `npm run acceptance` with the new spec, `aoe4-build-sets-api-contract`, `aoe4-named-builds-api-contract`, `aoe4-builds-api-contract` and `fight-api-spec-surface`: **104 passed**, 0 failed, 0 skipped (Playwright under `next dev`, harness ran). The new spec was also run alone 3 times with the same result.
- Existing component tests: `npx vitest run lib/aoe4-build-order pages`: 2124 passed, 15 skipped.
- `commands.lint` (`tsc --noEmit` and `lint:dup`) is clean.
- Commits, in order: `c9ab839`, `9254e8e`, `418911a`, `0b05a21`, `2cda75f` (final tip). Only the new test file was committed.

## Skipped tests

All 15 skipped tests are in `lib/aoe4-build-order/blob-build-store.live.test.ts`, which runs only with `BLOB_LIVE=1` against a real Vercel Blob store. No factory config (`acceptanceSetup` or `shellSetup`) can provide a Blob credential, so this is a stated, permitted condition and not a setup skip. The Blob store's set methods are tested over `blob-fake-test-helpers.ts` in `blob-build-store.test.ts`, which passed.

## Mutation checks

The checks ran in the scratch `mutate-sgs-221`, never in the task checkout. Provisioning: `link-node-modules.sh .` and `npm run acceptance:setup` through `run.sh <scratch>`. Each break ran the behavior spec through `run.sh`, so the setup exports are set the same way as in the real run. Each break was reset with `git checkout -- .` and `git diff --exit-code` printed clean (a `reset diff: 0` line after every break). The scratch was removed.

`tree-record.sh` of the task checkout: before the scratch (after my first commit) the status listing was empty and the hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. After the checks and removal, the status listing was empty and the hash was `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. The two match. No commit was added between the two records.

Each break and the test or assertion it failed (all failures were on the assertion named, not on setup or timeouts):

- `builds-routes.ts` createEditable stores `secretHash: editSecret`: the POST rows, at the hash equality.
- `builds-routes.ts` createEditable also stores `editSecret` in the record: the POST rows, at `not.toContain(editSecret)`.
- `build-sets.ts` `buildSetKey` uses `named-builds/`: the POST rows, because the stored file is not found under `build-sets/`. The test reads a literal path, so the key is not mirrored.
- `build-sets.ts` `.trim()` removed: the trimmed-name test, and the 100-character test at its 201 check.
- `build-sets.ts` returns members sorted (the rejected alternative to "the order given"): the trimmed-name and order test, at the stored members.
- `build-sets.ts` size counted in characters (the rejected alternative to bytes): the byte-limit test, at the multi-byte 413.
- `build-sets.ts` size checked only after the schema passes (the rejected alternative to size first): the byte-limit test, at the multi-byte 413.
- `BUILD_SET_MAX_BYTES` 4,095: the byte-limit test, at the 4,096-byte 400.
- `BUILD_SET_MAX_BYTES` 4,097: the byte-limit test, at the 4,097-byte 413. This break first passed, so I added the 4,097-byte case.
- Name max 101 and name max 99: the 100/101 name test, at its 400 and at its 201.
- Member max 4, member min 0 and no member id regex: the members 400 test, at the matching row.
- Reject exactly 1, 2 or 3 members: the matching POST row at its 201 each time.
- A 400 message without the field name: the name and members 400 tests, at the `toContain` of the field.
- `buildSetPath` changed, a 21-character id, a 42-character secret, and create revision 2: the POST rows, at their path, id, secret and revision assertions.
- `builds-routes.ts` GET keeps `secretHash`: the GET test, at the exact key set.
- GET body id changed: the GET test, at `toMatchObject` of the id.
- Malformed id gives a different 404 text: the GET test, at the body equality.
- PUT sets `createdAt` to now: the PUT replace test, at `createdAt`.
- PUT stores a different `secretHash`: the PUT replace test, at `secretHash`.
- PUT replaces only the name, or only the members: the PUT replace test at the stored object, and the race test at the winner's body.
- PUT unchanged body keeps the revision: the no-op PUT test, at revision 2.
- PUT `ETag` fixed to revision 1: the PUT replace test, at `etag "2"`.
- PUT response gains `createdAt`: the PUT replace test, at the key list.
- PUT response path changed: the PUT replace test, at `path`.
- PUT `updatedAt` not refreshed: the PUT replace test, at `updatedAt` greater.
- Revision check removed (last write wins): the race test, at the status list, and the 412-slot row.
- PUT validation bypassed: the duplicate-member PUT test, at its 400 status.
- `deleteNamed`-style remove does nothing: the DELETE test, at the GET 404 after DELETE.
- DELETE answers 404 for a stored id: the DELETE test, at the 204; the budget test at its 204.
- `rm` without `force` (DELETE of an absent id throws): the DELETE test at the second 204, and the budget test at its 204.
- DELETE of a malformed id skips the pattern check: the DELETE test, at the 404.
- Sets use their own rate key (`clientKey:set`) on POST: the shared-budget test at the 429, plus the three PUT slot rows.
- An invalid POST spends a slot: the "invalid bodies and DELETEs spend no slot" test, at the later 201 (it fails inside `createSet` with the 429 body, the visible effect of the spent budget).
- DELETE takes a slot: the same test, at the 204.
- A 404, a 403 or a 412 refusal made free of the slot (one break each): the matching row, at its final 429.
- A 401 or a 428 refusal takes a slot (one break each): the matching row, at its final 201.

Two checked-and-removed items. The compare-and-swap in the file store's replace (the etag condition removed) is not failable here: `next dev` runs the requests serially enough that the revision check answers 412 first (8 racers), so the race test pins "exactly one wins" through the revision check only. The CAS rule is covered by the implementer's `racedStore` unit test. My separate "stored set unchanged after an invalid PUT" assertion had no break that failed it on its own, so I deleted it.

## Failures

None.

## Criteria not expressible in this harness

- Production `DELETE` 405 and `VERCEL` set without `VERCEL_ENV`: `next dev` always allows `DELETE`; the implementer's unit test calls the route handler.
- 500 and 503 replies and the CAS lost-race 412: need a faked store. Covered by the implementer's unit tests.
- A set written to a real Blob store: only the live test, skipped as above.

## Verdict
verdict: PASS
tip: 2cda75f8180ff0a1313835dd449b3b1061607ae9
