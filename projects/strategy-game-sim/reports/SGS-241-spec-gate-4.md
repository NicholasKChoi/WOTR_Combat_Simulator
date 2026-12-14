# SGS-241 spec gate (round 4)

Base: origin/main (SGS-240 not integrated; it only changes data and README text this ticket reads, so main was read). Ticket lint: no errors; 2 warnings (review-only, criteria on the data README and on doc sections), judged below.

## Notes

- Review-only warnings: the data README "Refreshing the snapshot" step and the two doc sections are text no test runs, so reviewer confirmation is allowed. The behavior that step describes is itself tested by the OpenAPI example unit test criterion.
- Round 2 gaps are closed. Scope 9 now has the whole-body and key-list rule and names `aoe4-builds-api.spec.ts:47` and `aoe4-build-sets-behavior.spec.ts:105`, which I confirmed at the base. Scope 8 rewrites the `created`, `exists` and `saved` examples (id `Mp3W3nzWigC` at `openapi.json:2022,2041,2289`), ties them to `english.json` `source.patch` and `savedBuildId` through a unit test, and the dependency on SGS-240 orders the README edits.
- Grounding checked at the base: `savedBuildSchema`, `SaveBuildRequest = Omit<SavedBuild, 'version'>`, `checkSaveBuildRequest` building `record` before `JSON.stringify`, `buildSetRequestSchema` as `z.strictObject`, `createBuildSetReply` and `buildSetReply` deps without `dataPatch`, `writeNextRevision` with `() => checked.record`, and the set route files. The ticket matches all of them and the design Contracts (M15.md lines 102-134, 168).
- Existing acceptance specs that depend on the change, and are all covered by Scope 8 or 9: the four version pins at 2.8.0; builds contract `required` equals all keys (line 60) and the sets `SET_SCHEMAS` loop (line 77); the builds-api GET `toEqual`; the build-sets-behavior key list. The named-builds contract spec derives its property lists from `SavedBuild` (lines 77-79), so it needs no edit beyond the version. No hardcoded saved-build ids in other acceptance or component tests.
- Stale docs the search finds are all named in Scope 10: `docs/aoe4-build-order.md:137`, `docs/aoe4-build-order-format.md:273` and `:341`, `lib/aoe4-build-order/README.md:93`, `saved-builds.ts:57`.
- Item 16 hotspots (stamp before id, PUT re-stamp, rename keeps, request `dataPatch` ignored, set request still 400, route files pass the catalog patch, example drift) each have a failing-test criterion. No rule exceptions added (item 17). The only later tickets that touch this code (SGS-242, SGS-243) build on it, so there is no throwaway work.

## Verdict
verdict: READY
