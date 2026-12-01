# SGS-224 spec-gate report 2

Ticket: `tickets/SGS-224-build-set-client.md`. Base `origin/main` after `git fetch`. SGS-221 was read from its ticket, since it is not built. Report 1 was `SGS-224-ticket-1.md`, a ticket-agent report, so this is n=2.

`ticket-lint.py` printed one warning and no errors. The warning is sibling-overlap with SGS-223, which also names `design/M14.md`. It does not apply. SGS-223 is the charts ticket and touches no file here. SGS-224 only reads the design doc, so the two can run in parallel.

## Checks

1. **Grounded scope.** The base holds every file the ticket names as existing:
   - `named-build-client.ts`, `build-fetch.ts`, `my-builds-storage.ts` and `save-build-client.ts`.
   - `fetch-test-helpers.ts` and `storage-test-helpers.ts`.
   - `myBuildsAvailable`, `MY_BUILDS_BACKUP_KEY`, `saveFailureMessage`, `loadJson`, `sendJson` and `namedBuildBodySchema`.
   - The `aoe4-my-builds*` acceptance specs.

   The new files are marked new.
2. **Testable criteria.** Each criterion is observable through a stubbed `fetch` or a fake storage.
   - No criterion pins a count or list that goes stale.
   - The expected values have sources. The `This set changed elsewhere` text is in `design/M14.md` (Edit set, 412 row). The 50-entry cap, the key `aoe4-build-order.my-sets` and the entry shape are in the design Browser contract.
   - The existing tests that depend on the change are named, with the rule "keep every expectation". My search agreed. Acceptance specs import `MY_BUILDS_STORAGE_KEY` and `MY_BUILDS_BACKUP_KEY`. Those exports stay. `loadJson` is also used by `saved-build-loader.ts`, which the unchanged `loadJson` result protects.
3. **Open questions.** None in the ticket or the design.
4. **Invariants.** A1 to A3 are listed and none is touched.
5. **Contracts.**
   - The names match the design Browser contract and the SGS-221 ticket: `BuildSetRequest`, `BuildSet`, `CreateBuildSetResponse`, `UpdateBuildSetResponse`, `storedBuildSetSchema` and `BUILD_SET_ID_PATTERN`.
   - The response shapes match: create is 201 with `revision: 1`, update is 200.
   - `updateBuildSet(id, request, secret, revision, signal?)` matches the design order.
   - SGS-221's `storedBuildSetSchema` is a plain `z.object` per the design, so `.omit({secretHash}).extend({id})` works as in `namedBuildBodySchema`.
6. **Dependencies and size.** `Depends on: SGS-221` matches the graph. The LOC estimate is 160.
7. **Diagrams.** No trigger fires.
8. **Decisions.** The body agrees with the design.
9. **On merge.** `none` is valid.
10. **Risk.** `standard` is right. No `criticalPaths` symbol is touched.
11. **Docs.** I grepped `README.md`, `ARCHITECTURE.md`, `docs/`, both module READMEs and `CONTEXT.md` for `my-builds-storage`, `build-fetch`, `named-build-client`, `save-build-client` and `saveFailureMessage`. None is named, so no doc goes stale. The ticket's claim holds.
12. **Input validation.** The loaded set is nested and uses zod. The create and update responses have 5 or fewer flat fields and are hand-checked, as at the base.
13. **Correct as written.**
    - The My builds rules the ticket restates match `dedupeById`: the later `updatedAt` wins and the earlier element wins a tie.
    - Newest first sorts by `Date.parse`.
    - Backup happens once.
    - The ticket's backup rules match `upsertMyBuild`.
    - The status mapping is feasible. `sendJson` returns `status: null` on a thrown fetch, and the client maps that to `'network'`.
    - `loadJson` folds 404, other statuses and bad bodies into `'not-found'` or `'failed'`. The ticket's requirement for a separate status-bearing helper is correct.
    - The Type is Feature, which is right for a milestone ticket.
14. **No throwaway work.** No other open M14 ticket rewrites these files.
15. **Unverified assumptions.** The happy path (201, 200, GET body, secret-free responses) and the storage throw behavior are listed.
16. Not applicable at `standard` risk.
17. **Rule exceptions.** The ticket adds no exception clause against a rule stated elsewhere.

## Notes (non-blocking)

- The ticket never writes the route paths. They are `/api/aoe4-build-order/build-sets` and `/api/aoe4-build-order/build-sets/{id}`, from SGS-221. A client test asserting the URL should take them from there.
- The `GET` body spreads the stored record, so it includes `version: 1`. SGS-221's GET criterion lists the fields without `version`. A `loadBuildSet` test body should include `version`, because the schema omits only `secretHash`. Otherwise the happy-path test fails at the schema.
- A 200 whose body is not JSON at all is unspecified. Treat it like a failed schema and return status 200, not `'network'`.
- The criterion 48 clause "401 and 403 collapse into ... each other's missing status" is garbled. The intent is clear: 401 and 403 are told apart from each other and from 412.
- `CONTEXT.md` Key surfaces could name `createBuildSet`, `loadBuildSet`, `updateBuildSet` and `readMySets`/`upsertMySet`. Consider adding them under `On merge`, though it is not required.

## Verdict
verdict: READY
