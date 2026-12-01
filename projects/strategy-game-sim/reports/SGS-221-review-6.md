# SGS-221 review 6

- Ticket: SGS-221 (build set record, store and API, OpenAPI 2.8.0), Feature, risk high. Full review (not delta).
- Branch `sgs-221-build-set-api`, tip `ab3749624a9633624ec8d67faeb718576e4315da`, base `origin/main` 648951e (the merge base).
- Scratch: `worktrees/review-sgs-221-build-set-api` (removed after this report).

## Blocking findings

1. `lib/aoe4-build-order/build-sets.ts:87-89` - contract (text) - the doc comment says "any body the schema accepts is far below the limit, so a 413 after the schema could never be reached". The code contradicts it: the schema trims `name` before its length checks (`build-sets.ts:32-34`), so `{ name: ' '.repeat(5000) + 'x', members: [A] }` passes the schema yet is 5,000+ bytes. The size check comes first for the reason the design gives (413 for a body over 4,096 bytes even when a field is also invalid), not because the 413 is otherwise unreachable. A reader who trusts the comment could move the size check after the schema. Direction: replace lines 86-90 with the text in Required fixes. Facts kept: it returns the record and its JSON, a 400 with issues, or a 413 over `BUILD_SET_MAX_BYTES` (Build sets routes); the size is checked before the schema. Fact dropped (the defect): "any body the schema accepts is far below the limit ... could never be reached".

2. `docs/aoe4-build-order-format.md:331-334` - contract (text) - "The body is measured before its fields are checked: when the UTF-8 bytes of its JSON ... are over 4,096 ..., it is 413 ... Then a bad body is 400 with ... `request body` for unknown fields or a body that is not an object." The code (`build-sets.ts:92-94`) checks for a non-object body first, so a JSON array body of 5,000 bytes gets 400 `request body: must be a JSON object`, not 413. The ticket's Scope gives the code's order (object 400, then size 413, then schema 400). The doc does not. Direction: the exact bullet in Required fixes. Facts kept: measured before the fields; UTF-8 bytes of `JSON.stringify` of the parsed body; over 4,096 (`BUILD_SET_MAX_BYTES`) is 413 `{ error }` naming the size, even when a field is also invalid; then 400 with the first issue of each bad field, whose message starts with the field (`name`, `members`, `members[1]`), or `request body` for unknown fields and for a body that is not an object.

3. `docs/api/openapi.json:3567` (`createBuildSet` description) - contract (text) - "The body is checked for size before its fields: a body whose JSON is over 4096 UTF-8 bytes is a 413, even when a field is also invalid." This has the same contradiction: a non-object body over 4096 bytes is a 400. Direction: replace that sentence with the text in Required fixes. The rest of the description stays as it is (the contract spec asserts `4096`, `Invalid JSON` and the 16 kb sentence, and all three remain). Facts kept: size before fields, over 4096 UTF-8 bytes is 413, even when a field is also invalid.

4. `docs/api/openapi.json:3955` (`updateBuildSet` description) - contract (text) - "...a missing or malformed If-Match is 428; a body over 4096 bytes is 413 and an invalid body 400; then one rate-limit slot is taken..." This has the same contradiction for a non-object PUT body over 4096 bytes, which gets 400. Direction: replace only the clause "a body over 4096 bytes is 413 and an invalid body 400;" with the text in Required fixes. Facts kept: this step sits between 428 and the slot; over 4096 bytes is 413; an invalid body is 400.

5. `lib/aoe4-build-order/build-sets.test.ts:39-44` - test - the test name "accepts %s in the order given" claims that member order is kept. Every row lists members already in sorted order (`A` < `B` < `C`: `[A]`, `[A, B]`, `[A, B, C]`). The realistic wrong implementation, sorting the members, therefore passes every row. The implementer's breaks for this test (b12-b14) only change min and max. Member order is part of the contract: the design's "positions" rule keeps a member's position for styling and column order. Direction: give the 3-member row (`:42`) an unsorted list, e.g. `['3 members', [C, A, B]]`, and record the rejected alternative as a break. Production change it must fail on: `build-sets.ts:101`, return `record: { ...parsed.data, members: [...parsed.data.members].sort() }` (or append `.transform((members) => [...members].sort())` after the refine at `:41`). Precondition: the row's input is not already sorted. Before the break, `record.members` is `[C, A, B]`; after it, `[A, B, C]`, so the `toStrictEqual` at `:44` fails.

## Acceptance criteria

1. POST 201 with 1, 2 and 3 members, body, ETag, 22-char id, `?s=` path, key `<env>/build-sets/<id>.json`, hash only: **pass** (`build-sets-routes.test.ts:133-146`, a strict equality on the reply, the key list and the stored object).
2. POST 400 cases, trimmed name: **pass** (`build-sets.test.ts:16-35` covers every listed case with an issue naming the field; `build-sets-routes.test.ts:148-152` checks that the stored name is trimmed).
3. (respec 1) 413 before the schema, measured in UTF-8 bytes, limit boundary, framework 413 over 16 kb: **pass** for object bodies (`build-sets.test.ts:54-75`, contract spec `:164-175`). The docs wrongly put a non-object body under the 413 rule (findings 2-4).
4. Members never read: **pass** (`build-sets-routes.test.ts:154-159`; `createBuildSetReply` and `writeNextRevision` read only the set key).
5. Shared budget, 429 with Retry-After on POST and PUT, an invalid body spends no slot: **pass** (`build-sets-routes.test.ts:87-98`, `:166-195`, `:334-343`; contract spec `:177-186`).
6. Collision 500 with a log, id failure 500 before any store call, throwing store 503: **pass** (`build-sets-routes.test.ts:100-131`).
7. GET 200 fields, no `secretHash`, `no-store`, ETag; same 404 for a malformed or unknown id; 500 with a log for a stored value that fails the schema: **pass** (`:224-246`).
8. PUT check order, one test per adjacent pair, slot costs: **pass** (`:271-343`; each pair has a row that a swap fails, and the implementer's record shows each break failing).
9. PUT replaces name and members, revision + 1, keeps `createdAt`, `secretHash` and the id; a no-op PUT still writes: **pass** (`:347-369`, unsorted `[C, A, UNKNOWN]`).
10. Two PUTs at one revision: one 200, one 412, winner kept: **pass** (`:371-393`, both reads held until both happen).
11. (respec 1) DELETE outside production 204 (absent 204, malformed 404, no slot); production and VERCEL-without-VERCEL_ENV 405 `Allow: GET, PUT` through the route file; `16kb` config: **pass** (`build-sets-api.test.ts:38-66`, `build-sets-routes.test.ts:199-220`, `:254-267`).
12. (respec 1) 405 and Allow on both routes and in each env: **pass** (`build-sets-routes.test.ts:81-85`, `:199-213`; contract spec `:155-162`).
13. (respec 1) Store set methods on the memory, file and Blob stores, separate prefix, file plain-path rejection: **pass** (`build-store.test.ts` SET_ROWS over both factories, `:260-272`; `blob-build-store.test.ts:287-360` with the landed read-back and weak-etag rows).
14. (respec 1) Named routes unchanged: **pass**. `named-builds-routes.test.ts` is not in the diff and passes. I compared the `NAMED_BUILD` kind texts and log lines with the removed code: they are identical. The order of the create, read, delete and write checks is unchanged. The only named spec edit is the version pin the ticket allows.
15. (respec 1) OpenAPI 2.8.0, paths equal the route files, four schemas, contract spec: **pass** on structure and on the implementer's single-file runs (15 passed in the contract spec, plus the pin and surface specs). I did not run them (review runs no acceptance tests).
16. (respec 1) Docs: **pass** on the required statements (every listed section updated), with findings 1-4 against wording the diff adds.
17. (respec 1) `npm test`, typecheck, `lint:dup`: **pass** (run here: 99 files passed and 1 skipped, 3278 tests passed; tsc clean; 0 clones in both jscpd configs).

## Invariants

- A1, A2, A3 (paths `lib/aoe4-build-order/**`, `pages/api/aoe4-build-order/**`): **hold**. No game number, resource spend or simulation path is touched. The ids and secrets are random, but they are outside the simulation.
- S3 (`pages/api/**`): **holds**. The body is capped at 4,096 bytes by the handler and 16 kb by the parser, members at 3, writes at the shared 30/h budget. The issue list is bounded by the body cap.

## Mutation record

- `mutation-items.sh <task checkout> origin/main` printed `at ab3749624a9633624ec8d67faeb718576e4315da 2be31a4aede273dd`, which equals the hash in `SGS-221-implementer-5.md`. No acceptance-test report exists for SGS-221.
- Every item the script printed has a row. No row is empty, and each assertion row fails on its own line. The c30 and c33 rows fail inside `expectBody` called at the test's own line.
- Finding 5 concerns a claimed choice the record never broke, not a missing row.

## Pre-existing tests edited

- Version pins 2.7.0 to 2.8.0 (assertion and title) in four specs, plus `AOE4_SCHEMA_NAMES` gaining four names. Both are allowed by the ticket's Existing tests rule, and I checked the diff: no other change.

## Bot reconciliation

`reviewBot.cli` and `rulesFile` are empty, so there is no bot run and nothing to reconcile.

## Non-blocking notes

- `build-sets.ts:34`: the name-length message `${n} characters, more than ${SAVED_NAME_MAX_CHARS}` repeats the template of `nameLengthIssue` (`saved-builds.ts:96-98`) inside the zod `.max` error. If one wording changes, the other drifts. It could be built from `nameLengthIssue` in a `superRefine`, but the `name: ` prefix that `requestIssue` adds makes that awkward. Worth a follow-up if the wording ever changes.
- `acceptance/helpers.ts:445-452`: `postBuildSet` and `putBuildSet` take the client from the context's `extraHTTPHeaders` (gatedTest). The sibling `postNamedBuild` and `putNamedBuild` (`:434-439`) take an explicit `client` argument. This works, since the ticket asks for gatedTest, but a later spec that uses these helpers without gatedTest would share one rate budget across tests.
- `checkBuildSetRequest` returns `json` (as the design's signature does), but no caller reads it: `createEditable` and `writeNextRevision` serialize the full record themselves.

## Coverage

- Reviewed every file in `git diff origin/main...HEAD` (27 files). The OpenAPI set paths and schemas were read through a JSON dump, and the named operation edits from the diff's removed lines.
- Ran `commands.lint` (tsc and `lint:dup`: clean), `npm test` (pass) and `npx next build` (pass; both set routes are listed). Per the REPO.md "Every diff" checklist I loaded no page: the diff touches no page or component, only API routes, whose behavior the unit tests cover through the route-file handler.
- UI inspection: not run. The diff changes no UI.
- No LSP tool was available. Callers of the moved functions were checked by tsc (clean) and by grep.
- REPO.md "AoE4 build order" checklist: I found no copied helper or constant, apart from the message template note above. The id, secret, header parsers and revision and timestamp shapes are imported from `named-builds.ts`. No engine rule changed.
- Not reviewed by running: the acceptance specs (judged by reading them and by the implementer's run record).

## Required fixes

- [ ] lib/aoe4-build-order/build-sets.ts:86-90 - (text) replace the doc comment with:
  /**
   * Checks a set body into the record and its JSON, or a 400 with issues or a 413 over BUILD_SET_MAX_BYTES (Build sets
   * routes). A body that is not an object is a 400 first; then the size is checked before the schema, so a body over the
   * limit is a 413 even when a field is also invalid.
   */
- [ ] docs/aoe4-build-order-format.md:331-334 - (text) replace the bullet "The body is measured before its fields are checked: ..." with:
  - A body that is not a JSON object is 400 with `request body: must be a JSON object`. Any other body is measured
    before its fields are checked: when the UTF-8 bytes of its JSON (`JSON.stringify` of the parsed body) are over
    4,096 (`BUILD_SET_MAX_BYTES`), it is 413 `{ error }` naming the size, even when a field is also invalid. Then a
    bad body is 400 with the first issue of each bad field, whose message starts with the field (`name`, `members`,
    `members[1]`), or `request body` for unknown fields.
- [ ] docs/api/openapi.json:3567 - (text) in the `createBuildSet` description, replace "The body is checked for size before its fields: a body whose JSON is over 4096 UTF-8 bytes is a 413, even when a field is also invalid." with "A body that is not a JSON object is a 400; any other body is checked for size before its fields: one whose JSON is over 4096 UTF-8 bytes is a 413, even when a field is also invalid."
- [ ] docs/api/openapi.json:3955 - (text) in the `updateBuildSet` description, replace "a body over 4096 bytes is 413 and an invalid body 400;" with "a body that is not a JSON object is 400, any other body over 4096 bytes is 413, and any other invalid body 400;"
- [ ] lib/aoe4-build-order/build-sets.test.ts:42 - make the '3 members' row unsorted, `['3 members', [C, A, B]]`, so "in the order given" can fail. Record the break "build-sets.ts:101 return members sorted (`[...parsed.data.members].sort()`), the rejected alternative", which fails at build-sets.test.ts:44 (`[C, A, B]` expected, `[A, B, C]` received).

## Verdict
verdict: REQUEST_CHANGES
tip: ab3749624a9633624ec8d67faeb718576e4315da
text-only: no
