# SGS-241 review 6

- Ticket: SGS-241 (Feature, risk high): record the game patch on saved builds, named builds and sets; OpenAPI 2.9.0
- Branch `sgs-241-record-data-patch`, tip `852aff3b0613dc3726f14b19567152a186f98c2e`, base `origin/main` 7e92950 (not stacked)
- Full review (first review of this ticket; no delta mode)
- Scratch: `worktrees/review-sgs-241-record-data-patch`, removed after this report

## Blocking findings

None.

## Acceptance criteria

1. `buildOrderCatalog(data).dataPatch` equals `data.source.patch`: **pass**. `schema.ts:223`; `schema.test.ts:1063` checks the shipped data and a re-patched GameData (`99.0.1`), so a literal fails.
2. `checkSaveBuildRequest` stamps the catalog patch as the last JSON key, ignores a body `dataPatch`, same id on one patch and different on two: **pass**. `saved-builds.ts:140-145`; `saved-builds.test.ts:186` (body sends `0.0.1`), `:194` (two catalogs differing only in `dataPatch`).
3. Stored saved build, named build and set parse with and without `dataPatch`, no key when absent, `''`/33 chars/number fail: **pass**. `storedDataPatchSchema` (`saved-builds.ts:20`) used by `savedBuildSchema` (inherited by `storedNamedBuildSchema`) and `storedBuildSetSchema` (`build-sets.ts:53`); `saved-builds.test.ts:320, 326, 333` over all three schemas.
4. POST /builds, named create, named PUT over older/no patch store the catalog patch and bump the revision: **pass**. `builds-routes.test.ts:187`, `named-builds-routes.test.ts:805, 812` (precondition at 814 asserts the stored starting value).
5. Named PATCH rename keeps an older patch and leaves none absent: **pass**. `renameNamedBuild` change is `{ buildOrder }` only (`named-builds-routes.ts:90-92`); `named-builds-routes.test.ts:819` compares the `dataPatch` entries, so an added `undefined`/`''` or a re-stamp fails.
6. Set create stores `deps.dataPatch`; PUT over older/none stores it and only the request members; a body with `dataPatch` is 400 naming the field: **pass**. `build-sets-routes.ts:53, 70`; `buildSetRequestSchema` still strict; `build-sets-routes.test.ts:147, 430, 443`.
7. GET of each kind returns `dataPatch` when stored and no key otherwise: **pass**. `builds-routes.test.ts:294`, `named-builds-routes.test.ts:828`, `build-sets-routes.test.ts:437` (`toStrictEqual`, which distinguishes an `undefined` key).
8. Set route files pass the English catalog's patch: **pass**. `pages/api/aoe4-build-order/build-sets/index.ts:15`, `[id].ts:25`; `build-sets-api.test.ts:67` mocks `english-catalog` (`99.0.1`, then `99.0.2`), so a literal or a missing value fails.
9. OpenAPI 2.9.0; `SavedBuild` and `BuildSet` have optional `dataPatch` string 1..32 with a description, not required; request schemas lack it: **pass** (read from `docs/api/openapi.json` lines 5, 6660, 6919; asserted by `aoe4-builds-api-contract.spec.ts:58-63` and `aoe4-build-sets-api-contract.spec.ts:79-84`).
10. Four pinned specs at 2.9.0; live named-build and set contract specs check `dataPatch` against `english.json`: **pass** by reading the specs and the implementer's single-file runs (22, 15, 15, 6, 3 passed).
11. (respec 1) Whole-body/key-list live specs expect the stamp from `english.json`: **pass**. `aoe4-builds-api.spec.ts:48`, `aoe4-build-sets-behavior.spec.ts:106-107`; implementer runs 14 and 20 passed.
12. (respec 1) Builds contract spec live comparison passes with re-derived examples: **pass** on the implementer's run (22 passed); examples `created`/`exists`/`saved` carry `vAjXAkXDzOf` and `saved` carries `dataPatch: "17.1.12388"`, which the unit test at `saved-builds.test.ts:292` recomputes and which passed in my run.
13. (respec 1) Unit test ties examples to `english.json` and `savedBuildId`: **pass**. `saved-builds.test.ts:286, 292` (plus `:301` for the 413 byte counts); the record shows D2 (saved `dataPatch`) and D3 (`created` id) each failing.
14. (respec 1) Data README refresh step: **pass**. `data/aoe4-build-order/README.md` step 5 names the examples, the `savedBuildId` rule and the 413 counts, matching what `saved-builds.test.ts:286-306` checks.
15. Record version stays 1, and a record stored without `dataPatch` still opens through GET: **pass**. `SAVED_BUILD_VERSION`/`BUILD_SET_VERSION` unchanged; no-patch rows of the three GET tests.
16. Patch policy and format-doc sections no longer claim no per-patch information or the old field list: **pass** (read against the code; see Doc claims below).
17. `npx tsc --noEmit` passes: **pass** (my run).
18. No INVARIANTS.md regressions: **pass** (below).

## Invariants touched

- A1 (game numbers from versioned data): holds. The patch label is read from `english.json` `source.patch` via `buildOrderCatalog`; no number is written into code. Test fixture literals are test-only.
- A2 (resources never go negative): holds; no simulation code changed.
- A3 (same input gives same timings): holds; no simulation input changed. `savedBuildId` stays a pure hash of the record.
- S3 (bounded inputs, `pages/api/**` touched): holds; no new numeric input; the stored label is capped at 32 characters on read.

## Spec checklist

- Contracts: names match the design exactly (`BuildOrderCatalog.dataPatch`, record field `dataPatch`, set `deps.dataPatch`); no CONTEXT.md Key surface renamed. The design lists `NamedBuild` for the OpenAPI field; it inherits it through `allOf` on `SavedBuild`, as the ticket specifies.
- Scope: no page changes (`DataPatchLine`, `OlderPatchNotice` untouched), no cost-key guard, no simulate-response field, nothing under `golang/`. No open question answered with an invented constant (32 is the design's bound).
- Naming: `storedDataPatchSchema`, `DATA_PATCH_MAX_CHARS` state intent.
- S1-S3, A1-A3: as above.

## Pre-existing tests edited

Each edit is covered by the ticket's rules: `saved-builds.test.ts` byte-cap test (Scope 11, a whole stored record), `build-sets-routes.test.ts:147` and the `postSet`/`onSet` deps (Scope 11, named), `build-sets-api.test.ts` helper refactor with no assertion change, and the acceptance-spec edits (Scope 9 version rule and whole-body rule, criterion 10's contract additions). The `aoe4-gathered-resources.spec.ts:70` assertion is an addition that checks the test title's existing "closed" claim; no existing assertion was weakened.

## Mutation record

- `mutation-items.sh` over `origin/main..852aff3`: `at 852aff3b0613dc3726f14b19567152a186f98c2e cd17d8e9ab77e733`, equal to the hash in `SGS-241-implementer-5.md`. No acceptance-test report exists for this ticket.
- Every item the script prints has a row, and every assertion row's failing `file:line` is the item's own line. Every test row has claim rows for the claims its name makes, each pointing at an assertion that checks that claim (for example `builds-api.spec.ts:41` "with the version" fails at `:46` `expectValid`, whose `SavedBuild.version` is `const 1`). Rejected alternatives are present: trusting the client value (B4), patch not last (B5), id ignoring the patch (B6), required field (B11), defaulting old records (B12f), PUT keeping the stored patch (B16), request accepting the field (B18), rename re-stamping (B19), route files passing a literal (B24a/b).

## Doc claims checked

- `schema.ts` field comment, `saved-builds.ts` comments on `storedDataPatchSchema`, `savedBuildSchema`, `SaveBuildRequest`, `savedBuildId`, `checkSaveBuildRequest`, `build-sets.ts` `storedBuildSetSchema`, `build-sets-routes.ts` handler comments: each matches the code it describes.
- `docs/aoe4-build-order-format.md` Builds, Named builds and Build sets routes: last key, body value ignored, GET omits for old records, id per patch, create/update stamp, rename keeps, set request 400, GET field list. All true at the tip.
- `docs/aoe4-build-order.md` Patch policy, `docs/aoe4-build-order-ui.md:449`, `data/aoe4-build-order/README.md` step 5, OpenAPI `saveBuild` description and both `dataPatch` descriptions: true at the tip. `docs/aoe4-build-order-ui.md:489` ("a second run saves the same content, so it reuses the same link") still holds within one deployment.

## Linter

`npx tsc --noEmit && npm run lint:dup`: tsc clean; jscpd 0 clones (sources and tests). No ESLint config in the repo (REPO.md Tooling gaps).

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty; no bot ran.

## Conventions

- `storedDataPatchSchema` is defined once in `saved-builds.ts` and imported by `build-sets.ts`, the same way `SAVED_NAME_MAX_CHARS` already is (`build-sets.ts:15`); no copied schema or tolerance (AoE4 checklist).
- Field comment style in `BuildOrderCatalog` follows the `//` comments beside it (`schema.ts:167`).
- New tests use `it.each` tables and helpers (`storedWithPatch`, `createdWithPatch`, `STORED_PATCHES`), following the nearby route tests (`build-sets-routes.test.ts` `postSet`/`onSet`, `named-builds-routes.test.ts` `created`/`storedValue`).
- Route files pass `englishCatalog()` the same way the builds and named-builds route files pass the catalog.

## Correctness

- PUT re-stamp: named PUT uses `() => checked.record` (stamped) and set PUT `() => ({ ...checked.record, dataPatch })` over `{...stored, ...change}`, so the stored value is replaced; rename's change omits the key, so it is kept or stays absent. No `undefined` key can be written.
- GET of a saved build: `readSavedBuild` returns `parsed.data`, so the field is returned when stored and absent otherwise; the immutable cache header stays correct because the id now covers the patch.
- Page clients build write bodies from named fields (`save-build.tsx:155`, `set-form.tsx:27`), never from a GET body, so the strict set request schema cannot now reject a page PUT. The client read schemas derive from the stored schemas and accept the field.
- No swallowed errors, leaked resources or ordering assumptions introduced.

## Review checklist (REPO.md)

- Every diff: `npx next build` passed in the scratch. No page or component changed, so there is no UI to load; the touched surfaces are API routes, covered by the route unit tests (my run: 49 files, 2032 tests passed for the six touched `lib/` test files plus `components/apps/aoe4-build-order`) and the implementer's single-file live acceptance runs of all seven edited specs.
- AoE4 build order: no copied helper or constant; engine rules unchanged; every doc sentence the diff adds is true at the tip. No UI or layout change, so no screenshots.
- Shared code: not touched.

## UI inspection

Not run: the diff changes no UI (no component, style, markup or page file).

## Non-blocking notes

- `lib/aoe4-build-order/build-sets-api.test.ts:70,78`: `vi.doMock('./english-catalog', ...)` is never undone (`vi.resetModules` keeps the mock registry), so the later "the build-sets route files" describe imports the route files under the mock. Harmless today (it reads only `config`), but a `vi.doUnmock('./english-catalog')` in `afterEach` would stop a future test in this file from getting a catalog with only `dataPatch`.
- `docs/api/openapi.json:6664` `SavedBuild.dataPatch` says "a request never sends it", while `SaveBuildRequest` documents "Unknown extra keys are ignored" and the code ignores a sent value. Not contradicted (the field is not part of the request), but "a dataPatch in a request is ignored" would be the exact statement.
- `docs/aoe4-build-order.md` Patch policy says records carry "the patch of the data they were saved on"; for a named build or set that is the patch of its last create or update (a rename keeps it). The format doc states this precisely, so this is wording only.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD` (24 files): the five production modules, two set route files, six unit test files, seven acceptance specs, OpenAPI and four docs. Also read `named-builds-routes.ts`, `builds-routes.ts` (save and GET), `english-catalog.ts`, `build-set-client.ts`, `named-build-client.ts` and the page's write paths for callers the diff could affect.
- Not run by me (per role): acceptance specs; their pass is the implementer's recorded single-file runs.
- I did not probe the API against `next dev`: each sandboxed command has its own network, and the live behavior is already exercised by the implementer's recorded acceptance runs of the builds, named-build and set specs.
- LSP tool not available; callers found by grep.

## Verdict
verdict: APPROVE
tip: 852aff3b0613dc3726f14b19567152a186f98c2e
