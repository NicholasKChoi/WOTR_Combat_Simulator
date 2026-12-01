# SGS-221 ticket report 3 (re-spec 1)

Ticket: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-221-build-set-api.md`

## Summary

Re-spec 1 of "Add the build set record, store methods and build-sets API (OpenAPI 2.8.0)", component aoe4-build-order, M14, Risk high, ~300 business-logic lines, Depends on none. It folds in all 6 gaps of `reports/SGS-221-spec-gate-2.md` (5 `[mechanical]`, 1 untagged) and both of its Notes. Read at `origin/main` after `git fetch`. No scratch checkout was made.

- Gap 1 (contract spec statuses) [mechanical]: Scope and the OpenAPI criterion now require real requests only for the statuses `next dev` can produce with the file store (201, 200, 204, 400, 401, 403, 404, 405 for an undocumented method, 412, 413, 428, 429). 500, 503 and the production DELETE 405 are checked only through their documented examples validating against the schema, and the spec never fakes the store.
- Gap 2 (unobservable criteria) [mechanical]: dropped the "same generic functions" sentence from the named-routes criterion and the INVARIANTS clause from the last criterion. The last criterion now says what `lint:dup` catches.
- Gap 3 (plain-path check on set keys) [mechanical]: the store criterion now requires that file-store `createSet` with an id that leaves the root rejects with the plain-path error and writes no file, as `putBuild` does. Scope points at `fileFor` in `createFileBuildStore` and the existing "rejects ... that leaves the directory" test.
- Gap 4 (DELETE env wiring) [mechanical]: the DELETE criterion now needs a unit test that calls the `build-sets/[id].ts` default handler, in the style of `simulate-api.acceptance.test.ts`. The test runs under `VERCEL_ENV=production` and under `VERCEL` set without `VERCEL_ENV`, and expects 405 with `Allow: GET, PUT`. In the production case the stored set must still be readable afterwards, and the test must fail on a constant or wrong env. The same file asserts that both route files export `config.api.bodyParser.sizeLimit` `'16kb'`. Scope states the `deploymentEnv` wiring.
- Gap 5 (format doc Blob store statements) [mechanical]: Docs made untrue now lists three Blob store statements to extend to the set methods: "Its fresh reads (`getNamed` and the counter read)", "The build writes are `create`, behind `putBuild` and `createNamed`, and `replaceNamed`", and the `replaceNamed` outcome sentence. The pattern search also found the "Choosing the store" statement that every builds route answers 503 when `VERCEL` is set without `VERCEL_ENV`, so it is added too. The docs criterion covers all of them.
- Gap 6 (over-16 kb framework reply) [untagged]: I re-explored the code it points at.
  - Next 16.4.x `api-utils/node/parse-body.js` `parseBody` throws `ApiError(413, "Body exceeded <limit> limit")` for an oversized body. `api-resolver.js` sends it through `sendError` as plain text.
  - The repo already documents this framework reply for the named routes. The 413 descriptions in `openapi.json` say "a body over the 128 kb body limit is a 413 with a plain-text body, from the framework, with no schema", and `aoe4-named-builds-api.spec.ts` has an over-limit plain-text test.
  - The ticket follows that convention and keeps the design's `16kb`. Bodies from 4,097 bytes up to 16 kb get the route's `{error}` 413, and bodies over 16 kb get Next's plain-text 413.
  - Criterion 3 now covers only bodies that reach the handler. The POST/PUT 413 response description and the POST/PUT prose state the framework replies, and the contract spec sends one raw body over 16 kb and expects a non-JSON 413.
  - The parser behavior is now in Unverified assumptions, noting that only the acceptance requests exercise it. The diagram shows the parser step.
  - The cause: the first version described the route's own 413 but never read where Next answers before the handler.
- Notes: the `Allow` lists are now stated (index `POST`; `[id]` `GET, PUT, DELETE` outside production, `GET, PUT` in production), with a test that fails on the wrong list. The size measure is now the UTF-8 bytes of `JSON.stringify` of the parsed body, measured the way `checkSaveBuildRequest` does, with a byte-versus-character case that a test must catch.

Changed criteria carry `(respec 1)`. Appended `## Re-spec 1 - 2026-12-01`. There is no branch, so no branch work is affected.

Diagrams: the PUT state-machine flowchart is kept and now starts with Next's parser step (plain-text 413 over 16 kb, plain-text 400 for invalid JSON).

Open questions: none.

Overlap: none new. The lint left three `sibling-overlap` warnings standing:
- SGS-222 on `ARCHITECTURE.md` and `lib/aoe4-build-order/README.md`: SGS-222 only cites them and does not edit them, as spec-gate 2 judged.
- SGS-223 on `design/M14.md`: SGS-223 only cites it.

The `review-only` warning is on the docs criterion. That is doc text no test can run, so it is allowed.

Self-check: skipped, as the rules say for a `high` ticket; spec-gate runs it. The searches behind items 2, 11 and 17 were run:
- Tests: `413`/`sizeLimit`/route-file imports in `acceptance/` and `*.test.ts`.
- Docs: the format doc's Route, Builds, Named builds and Storage sections, and the OpenAPI 413 descriptions.
- No rule exception is introduced.

Lint (`ticket-lint.py --graph --spec ... origin/main`): no errors; only the warnings explained above.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-221-build-set-api.md
risk: high
questions: 0
