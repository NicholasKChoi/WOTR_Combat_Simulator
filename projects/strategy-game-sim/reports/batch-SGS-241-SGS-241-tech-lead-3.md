# Tech-lead gate: batch SGS-241

## Decision

No blockers and no untested hotspots. Pushed the branch and opened a stacked draft PR.

## PRs (bottom to top)

- https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/249, base `main`, **new**, head `92dd8908c7133e3c6088bc0dec99df579793f937` (SGS-241, branch `sgs-241-record-data-patch`). Draft, title `feat: Record the game patch on saved builds, named builds and sets; OpenAPI 2.9.0`.

### Merge risk (verbatim)

**medium** - public API surface (OpenAPI 2.9.0: GET replies of three closed schemas gain an optional field, and `POST /builds` ids for the same build change with the patch), backward-compatible and undone by a revert, since the old schemas strip the extra field.

### Review focus (verbatim)

- [`lib/aoe4-build-order/saved-builds.ts:140-148`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/249/files#diff-50a49070e32cf266a0cf7ea96a8356cf9eaeb26b93cbf07d38ff6e5355010de5R140-R148) - the stamp goes into the record before the JSON, the byte cap and the content-addressed id; stamped after, or from the request body, two patches would share an id, or a client could forge the patch - check the record is built only from named fields and the catalog - pinned by [`lib/aoe4-build-order/saved-builds.test.ts`: gives one build the same id on one catalog patch and different ids on two](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/249/files#diff-ebfad9ff743cdb1e5664d7e7effd5b264a00e9c1fdd0a383d3a52d47756424c7R186-R202)
- [`lib/aoe4-build-order/build-sets-routes.ts:53-70`](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/249/files#diff-ef3f99ae64e69f7da45b9038c8b38f97fbad9702b88c39a19d48b9ef0a8b1167R53-R70) - set create and PUT add the patch after the strict request check; adding it to the request schema instead would let clients set it, and a PUT that kept the stored value would leave a set labelled with an older patch after an update - check both writes take `deps.dataPatch` - pinned by [`lib/aoe4-build-order/build-sets-routes.test.ts`: PUT over a set with %s stores deps.dataPatch and the request name and members](https://github.com/NicholasKChoi/WOTR_Combat_Simulator/pull/249/files#diff-a6660ec1371d424f2b84cecc9e52cfc3d0be83da1f70a5ac1c16e0de0e8a35c0R414-R450)

## What I reviewed

- Range: `7e92950` (origin/main = merge-base) to `92dd890`, 2 commits (`852aff3`, `92dd890`). The diff against origin/main holds only this task's commits, so the stack check passed. SGS-240 (dependency) is integrated (PR 248).
- 25 files, +480/-60 in total. Reviewable production logic: +44/-15 (`schema.ts`, `saved-builds.ts`, `build-sets.ts`, `build-sets-routes.ts`, the two set route files). I also read the OpenAPI, data README and test diffs.
- Checked against INVARIANTS A1 to A3, which the diff's paths make apply: there's no simulation change, and the patch label is read from the versioned snapshot. No criticalPaths symbol is touched. Checked the design's M15 `dataPatch` contract, caller table and behavior rules: they match. PROJECT.md has no open questions.
- Consumers traced:
  - The client parse schemas (`saved-build-loader.ts`, `named-build-client.ts`, `build-set-client.ts`) derive from the non-strict stored schemas, so they accept the new key, and old clients strip it.
  - The page builds set and named-build request bodies fresh from form fields (`pages/apps/aoe4-build-order.tsx` `saveNewSet`/`saveEditedSet`, `save-build.tsx`). A loaded `dataPatch` never reaches the strict set request schema.
  - Named-build rename goes through `writeNextRevision`, `{...stored, ...change(stored)}`, so the stored patch or its absence is kept.
- Hotspots and the tests that pin them, assertions read:
  - The stamp-before-id order is pinned by `saved-builds.test.ts` (same id on one patch, different ids on two; patch is the last key; a body value is ignored).
  - Set create and PUT stamping is pinned by `build-sets-routes.test.ts` (`toStrictEqual` on the stored record after create and after PUT over older and absent patches; a body with `dataPatch` gives a 400) and by `build-sets-api.test.ts` (route files pass `englishCatalog().dataPatch`, mocked to two values).
  - Named-build keep-on-rename and stamp-on-PUT are pinned by `named-builds-routes.test.ts`.

## Non-blocking notes

- Adding the stamp makes every saved record about 25 bytes larger. A build within about 25 bytes of the 65536-byte cap that saved before now gets a 413, and so does a PUT of an existing named build of that size. This is a negligible edge, and the design accepts the stamp before the byte check.
- After the deploy, saving a build that was already saved before gets a new `?b=` id instead of the old one, because the content-addressed id now includes the patch. Old links still resolve. This is the intended behavior, and the format doc and OpenAPI description state it.
- The PR body footer is a single entry: no other open PR is in this task's dependency chain.

## Verdict
verdict: OPENED
pr: SGS-241 249 92dd8908c7133e3c6088bc0dec99df579793f937 new
