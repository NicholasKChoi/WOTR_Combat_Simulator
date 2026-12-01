# SGS-221 spec-gate report 4

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-221-build-set-api.md` (risk high, base main, read at origin/main after `git fetch`; no scratch checkout, file reads only).

Lint (`ticket-lint.py --graph --spec`): no errors. Warnings judged:
- sibling-overlap with SGS-222 on `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md`, and with SGS-223 on `design/M14.md`: same finding as report 2 (SGS-222 only names those files to say nothing there is untrue; SGS-223 only cites the design). Parallel is fine; a textual conflict is a mechanical rebase.
- review-only on the docs criterion: text no test can run, allowed.

## Re-spec 1 gaps from report 2: all closed

- Contract spec limited to statuses reachable under `next dev`; 500, 503 and production DELETE 405 checked by examples; over-16-kb raw request added.
- Criteria "same generic functions" and the INVARIANTS clause are gone.
- File-store plain-path rejection for `createSet` has a criterion (104).
- `[id].ts` handler unit test under `VERCEL_ENV=production` and `VERCEL` without `VERCEL_ENV`, plus the `16kb` config check, is in Scope and criterion 102. The set-still-readable check covers the non-reversible delete.
- The three Blob store doc statements are in the format-doc list (checked: lines 349 and 354 of `docs/aoe4-build-order-format.md` exist at base).
- The over-16-kb framework 413 is stated in Scope, criterion 94, the OpenAPI text and Unverified assumptions.

## Checks at base

- Every named file and helper exists: `builds-routes.ts` (`errorReply`, `storageUnavailable`, `idFailure`, `refusedSaveSlot`, `disallowedMethod`), `named-builds.ts` (`newNamedBuildId`, `newEditSecret`, `editSecretHash`, `parseEditSecret`, `parseIfMatchRevision`, `revisionEtag`, `NAMED_BUILD_ID_PATTERN`), `saved-builds.ts` (`SAVED_NAME_MAX_CHARS`, `deploymentEnv`, the `TextEncoder` byte measure), `api-route.ts` `issuesError`, `named-builds-routes.ts` `readStored`/`writeNextRevision`/`checkWriteCredentials`, `build-store.ts` `buildMethods` and `fileFor`, `simulate-api.acceptance.test.ts` (calls the route default handler with a fake `res`).
- Version pins at 2.7.0 are exactly the four named specs plus `openapi.json`; `AOE4_SCHEMA_NAMES` is in `fight-api-spec-surface.spec.ts`.
- No hand-written full-literal `BuildStore` double; tests use spreads (`withBroken`, `racedStore`, `countingStore`). `build-store.acceptance.test.ts` pins module exports only. The `blob-build-store.test.ts` method table gains rows, which is not a break.
- Contracts match `design/M14.md` (names, key, statuses, `createSet`/`getSet`/`replaceSet`/`deleteSet`, 16kb limit). The 413-before-schema order and the DELETE 204-for-absent behavior are explained and consistent with the named routes.
- Stale docs: the Scope list covers the format-doc statements (line 4 intro, 312 write budget, 322 keys, 328 and 277 503 statements, 349 and 354 Blob store), `ARCHITECTURE.md` row 26, `lib/aoe4-build-order/README.md`, and the `save-rate-limit.ts` and `build-store.ts` comments. The format doc line 280 and the "Save limit" paragraph (365) stay true. `openapi.json` has no write-budget text to fix.
- Risk high is right (shared write path, an irreversible DELETE gate, a CAS). Every hotspot has a failing test: DELETE gate in the route file, the CAS race, the order of the PUT checks per adjacent pair, set versus other-kind keys, the plain-path check.
- Rule exceptions: the DELETE-outside-production exception follows the existing named rule and is tested at the route file. No new exception clause against a rule stated elsewhere.
- Unverified assumptions list the Blob happy path and the Next parser replies. On merge is well formed. Open questions: none. No overlap with another open M14 ticket's removals.

## Notes

- The "30 combined writes" figure in criterion 96 comes from `SAVE_RATE_LIMIT` and the design's "30/h save budget", so it is fine; a test may read the constant rather than hard-code 30.

## Verdict
verdict: READY
