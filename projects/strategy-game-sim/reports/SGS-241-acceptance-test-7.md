# SGS-241 acceptance-test 7

Branch `sgs-241-record-data-patch`, base tip `852aff3b0613dc3726f14b19567152a186f98c2e`, tip after my work `92dd8908c7133e3c6088bc0dec99df579793f937`.

## Tests written

One new live-API spec, `acceptance/aoe4-record-data-patch.spec.ts`, committed as 92dd890. The implementer's specs already pin the GET body, the contract schemas and the examples. These tests cover what they leave open: the write paths, run against a real server, with older or missing stored patches planted in the dev store file.

1. `POST /builds` ignores a body `dataPatch`: a save that forges `0.0.1` is the same content-addressed save as the plain one (200 exists, not 201), and GET returns the `english.json` `source.patch`.
2. Named build: create stamps the current patch. PATCH rename of a record stored on an older patch keeps it (revision 2). PUT then stamps the current patch (revision 3). Rename of a record with no patch leaves it with no `dataPatch` key (revision 4). PUT stamps it (revision 5).
3. Set: a body carrying `dataPatch` is a 400 whose message names `dataPatch`.
4. Set: create stores the current patch. PUT over a set stored on an older patch, and over one with none, stamps the current patch and stores only the request's members (revisions 2 and 3).

## Results

- New spec: 4 passed, with the harness running (Playwright starts its own `next dev`).
- The new spec plus the touched specs, run together (`aoe4-builds-api*`, `aoe4-named-builds-api*`, `aoe4-build-sets-behavior`, `aoe4-build-sets-api-contract`, `aoe4-gathered-resources`, `aoe4-simulate-api-issue-shape`): 117 passed.
- `npx vitest run lib/aoe4-build-order`: 62 files passed, 1 skipped; 2185 tests passed, 2 skipped.
- `npx tsc --noEmit` and `npm run lint:dup`: clean.
- Setup: `link-node-modules.sh` and `npm run acceptance:setup` (Chromium).

## Skipped tests

The 2 skips are the live blob-store tests in `lib/aoe4-build-order/blob-build-store.live.test.ts`. They skip because `BLOB_LIVE=1` and `BUILDS_STORE_ID` (a real Vercel Blob store) are not set. This is the permitted condition: `REPO.md` Tooling gaps names it as an accepted pre-existing skip. It does not block.

## Mutation checks

All breaks ran in the `mutate-sgs-241` scratch, which held the committed task branch plus the new spec. Each break was reset with `git checkout -- <path>` and `git diff --exit-code` before the next, then the scratch was removed. Provisioning in the scratch: `link-node-modules.sh .`. `commands.codegen` is empty.

- `saved-builds.ts:144` (trust the client's body `dataPatch`, the rejected alternative). Test 1 failed at the `forged.status()` 200 check (got 201). I deleted the redundant id-equality assertion that this break reached first, and checked the remaining assertions with the next break.
- `builds-routes.ts:88` (GET replies a wrong patch). Test 1 failed at `read.dataPatch` toBe snapshot patch (got `0.0.1`).
- `named-builds-routes.ts:90` (rename always re-stamps). Test 2 failed at the rename `toMatchObject` (got `17.1.12388`, expected `1.0.0`).
- `named-builds-routes.ts:90` (rename stamps only when absent). Test 2 failed at `not.toContain('dataPatch')`.
- `named-builds-routes.ts:66` (PUT keeps the stored patch when present). Test 2 failed at the revision 3 `toMatchObject` (got `1.0.0`).
- `named-builds-routes.ts:66` (PUT stamps only when a patch was stored). Test 2 failed at the revision 5 `toMatchObject` (no `dataPatch`).
- `named-builds-routes.ts:55` (create unstamped). Test 2 failed at the post-create `dataPatch` check (got `undefined`).
- `build-sets-routes.ts:53` (set create unstamped). Test 4 failed at the post-create `dataPatch` check (got `undefined`).
- `build-sets-routes.ts:70` (PUT no stamp). Test 4 failed at the revision 2 `toMatchObject` (got `1.0.0`).
- `build-sets-routes.ts:70` (PUT stamps only when a patch was stored). Test 4 failed at the revision 3 `toMatchObject` (no `dataPatch`).
- `build-sets-routes.ts:70` (PUT keeps the stored members). Test 4 failed at the members check (`[A, B]` instead of `[B]`).
- `build-sets.ts:27` (request schema accepts `dataPatch`). Test 3 failed at the 400 check (got 201).
- `build-sets.ts:81` (unknown-field message drops the key name). Test 3 failed at `toContain('dataPatch')`.
- `pages/api/aoe4-build-order/build-sets/[id].ts:25` (literal patch). Test 4 failed at the PUT `toMatchObject` (got `1.0.0`).
- `pages/api/aoe4-build-order/build-sets/index.ts:15` (literal patch). Test 4 failed at the post-create `dataPatch` check (got `1.0.0`).

The assertions `OLDER_PATCH !== snapshot patch`, the planted-patch read-backs, and the 200 status checks on the writes are data preconditions and harness checks (common.md Tests). They are not production-behavior claims. Every behavior claim in the four test names matches a break above.

Tree record of the task checkout, `tree-record.sh` before the scratch (spec still carrying the redundant assertion):

```
?? acceptance/aoe4-record-data-patch.spec.ts
hash 4bea953b088541d4d5cc8a9aa31fde9aa50dfa3e
```

After the scratch was removed:

```
?? acceptance/aoe4-record-data-patch.spec.ts
hash 7299ff016a43127ae1c9909ef6d84d1f7937136a
```

The two hashes differ because I edited the spec between them, which deleted the redundant id assertion (and a title phrase) before the final run. The scratch never wrote to the task checkout. After the commit, `git status` is clean and the tree-record hash is `6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`.

## Failures

None.

## Criteria not expressible

None. The older-patch and no-patch stored states are planted by rewriting the dev store file under `test-results/builds-local`, because the API cannot write them.

## Verdict
verdict: PASS
tip: 92dd8908c7133e3c6088bc0dec99df579793f937
