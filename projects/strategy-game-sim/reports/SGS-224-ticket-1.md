# SGS-224 ticket report

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-224-build-set-client.md`

## Summary

"Add the browser build-set client and My sets storage": Feature, M14 (M14.1), component aoe4-build-order, risk standard, ~160 business lines, Depends on SGS-221 (end state read from its ticket; its names `BuildSetRequest`, `BuildSet`, `Create/UpdateBuildSetResponse`, `storedBuildSetSchema`, `BUILD_SET_ID_PATTERN` are imported, not redeclared). Branch `sgs-224-build-set-client`.

Scope: new `build-set-client.ts` (`createBuildSet`, `updateBuildSet`, `loadBuildSet` with the design's signatures and failure shapes); an additive status helper in `build-fetch.ts` (so `loadBuildSet` can tell 404, other statuses and 'network'; `loadJson` results unchanged); new `my-sets-storage.ts` (`MY_SETS_STORAGE_KEY`, `MY_SETS_MAX`, `MY_SETS_BACKUP_KEY`, `MySetEntry`, `readMySets`, `upsertMySet`); and the Q5 extraction of the shared read/dedupe/backup/upsert core in `my-builds-storage.ts`, behavior unchanged. Tests are shared-table so `lint:dup` (including the tests config) does not flag copies. Criteria cover create/update request shape and success guards, the failure status and message table (412 text fixed by the design, 429/503 equal to `saveFailureMessage`), load statuses (malformed id makes no request, 404 vs 500 vs network, malformed 200 is never 404, secret hash dropped), My sets read and upsert rules (instant sort, dedupe, cap 50, backup once, persisted false), isolation from My builds, and unchanged existing tests.

Diagrams: none (single-component, no control loop; the one-line sentence is used).

Overlap: none. SGS-222 (`use-set-runs.ts`, `auto-run.ts`) and SGS-223 (charts) touch no file this ticket touches; `ticket-lint --graph` printed no `sibling-overlap` warning. Lint exit 0, no errors or warnings.

Open questions: none.

## Decisions the ticket makes that later tickets will read

- `upsertMySet` returns `{sets, persisted}` (mirrors `upsertMyBuild`'s `{builds, persisted}`); `readMySets(storage)` mirrors `readMyBuilds`. The design names only the functions.
- `updateBuildSet` parameter order is the design's: `(id, request, editSecret, revision, signal?)`.
- Create/update failures are `{ok:false, status, message}` with `status` the HTTP status or `'network'`, so D2 can branch on 401/403/412/404 without parsing text.
- `MY_SETS_BACKUP_KEY` is a name the design does not list (the design only says "backs up an unreadable value once"); it is the analog of the My builds backup key and no other ticket needs it beyond tests.
- A malformed set id returns `{ok:false, status:404}` with no request, as `loadNamedBuild` does.
- No new storage availability probe: callers reuse `myBuildsAvailable`.

## Docs search

Searched `ARCHITECTURE.md`, `README.md`, `docs/`, both module READMEs for `named-build-client`, `my-builds-storage`, `build-fetch`, `save-build-client`: no hit, and My builds' documented behavior is unchanged, so no doc is made untrue. The Build sets UI doc and ARCHITECTURE component rows are the page ticket's (D1).

## Commands run

`git fetch --no-auto-maintenance origin`; reads of origin/main sources; `code-repo.sh`; `ticket-lint.py --graph ... --spec` (first run flagged `my-sets-storage.ts` named as an existing path in Scope, fixed; second run exit 0). No scratch checkout made.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-224-build-set-client.md
risk: standard
questions: 0
