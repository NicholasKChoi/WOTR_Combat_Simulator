# SGS-241 spec gate (round 2)

Base: origin/main. Ticket lint: no errors; 4 warnings (3 sibling-overlap, 1 review-only), judged below.

## Notes

- Sibling-overlap warnings (SGS-239, SGS-240): SGS-241 only reads `data/aoe4-build-order/aoe4world/english.json` (the contract specs read `source.patch`), so there is no write overlap. SGS-239 edits the "Game data snapshot" paragraph of `docs/aoe4-build-order.md` and SGS-241 edits "Patch policy", a different paragraph; a rebase handles it. SGS-240 says its Patch policy edit belongs to a later M15 ticket. Parallel is fine except for the example-id coupling in the gap below.
- Review-only warning (criterion on the docs sections): the text is a doc no test runs, so reviewer confirmation is allowed.
- Scope was checked against the base and is grounded: `BuildOrderCatalog` is built only through `buildOrderCatalog` (no hand-built catalog literal in `.ts` or `.tsx`), `named-builds.ts` extends `savedBuildSchema`, `writeNextRevision` spreads `{...stored, ...change(stored)}` so rename keeps the stored patch, and `() => checked.record` makes PUT replace it. Docs the search found stale are all named in Scope: `docs/aoe4-build-order.md:137`, `docs/aoe4-build-order-format.md:273` and `:341`, `lib/aoe4-build-order/README.md:93`.
- Optional: the `NamedBuild` and `BuildSet` GET examples in `openapi.json` may also carry a `dataPatch`, so the docs show the field. Valid either way, since both schemas are closed and the field is optional.
- Risk high is right (changes an existing public API response). Item 16 hotspots (stamp order before the id, PUT re-stamp, rename keeps, request `dataPatch` ignored, set request still a 400, route files pass the catalog patch) each have a failing-test criterion.

## Spec gaps

- Scope 9 / acceptance criteria - live acceptance specs that pin a whole GET body or key list are not named: `acceptance/aoe4-builds-api.spec.ts:47` (`expect(saved).toEqual({ version, buildOrder, durationSeconds, id })` on the GET after a POST, which now also has `dataPatch`) and `acceptance/aoe4-build-sets-behavior.spec.ts:105` (`Object.keys(body).sort()` on the GET equals the closed field list, which now gains `dataPatch`). An implementer who follows item 9's list leaves these two failing in the suite. Fix: add both files to Scope 9 and have item 9 (or 11) say a live acceptance spec that pins a whole GET body or key list for a saved build, named build or set takes the stamp; the expected `dataPatch` is read from `english.json` `source.patch`, not a literal. [mechanical]
- Scope 8 / 9 - the OpenAPI examples the live builds contract spec compares to real responses are not in Scope. `docs/api/openapi.json` `POST /builds` 201 `created` and 200 `exists` carry the content-addressed id `Mp3W3nzWigC` and its path, and the GET `saved` example is a whole record. `acceptance/aoe4-builds-api-contract.spec.ts:127-130` asserts the live POST body `toEqual` those examples and `expectBody`s the live GET against the `saved` example. Stamping `dataPatch` before the id changes that id and adds a key to the GET body, so the spec fails unless the examples are rewritten. The expected id depends on the patch, so SGS-240 (refresh to 17.1) breaks it again, and SGS-241 and SGS-240 have no ordering. The implementer would have to guess both the rewrite and how to keep it from going stale. Proposed fix: Scope says the `created`, `exists` and `saved` examples are updated for the stamp (new id and path, `dataPatch` in the `saved` record), and states a rule that survives the refresh. For example, the live spec computes the expected id by stamping the example record with `english.json` `source.patch` and calling `savedBuildId`, or SGS-240 lists the example id and `saved` example among the things it re-derives and depends on SGS-241 (this ticket then owns only the 17.0 values).

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
