# SGS-221 implementer report 7 (rework 1, review bounce)

- Ticket: SGS-221 (build set record, store and API, OpenAPI 2.8.0), Feature, risk high. Corrective pass for `## Rework 1 - 2026-12-01 (review)`; only its Required-fixes checklist was implemented, all five boxes ticked in the ticket.
- Branch: `sgs-221-build-set-api`, base `origin/main`.
- Tip: `ea332a4931125b7ce19f8b202a2af5b124174991` (one new commit on top of the bounced tip ab37496).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-221-build-set-api` (reused by `checkout.sh task`; tip unchanged by the call at ab37496. The checkout held no `origin/sgs-221-build-set-api` ref before the call, so the own-commit check was skipped per common.md Checkouts Skips.)

## Files touched (this pass)

- `lib/aoe4-build-order/build-sets.ts`: `checkBuildSetRequest` doc comment replaced with the review's text verbatim.
- `docs/aoe4-build-order-format.md`: Build sets routes body-check bullet replaced with the review's text verbatim.
- `docs/api/openapi.json`: `createBuildSet` and `updateBuildSet` description sentences replaced with the review's text verbatim.
- `lib/aoe4-build-order/build-sets.test.ts`: the '3 members' row is now `[C, A, B]` (unsorted).

The rest of the branch is as reported in `reports/SGS-221-implementer-5.md` and is unchanged.

## Tests run

- `npx vitest run lib/aoe4-build-order/build-sets.test.ts`: 21 passed.
- `npm test` (full, at tip ea33...): 99 files passed, 1 skipped (the `BLOB_LIVE` live test, pre-existing); 3278 tests passed, 15 skipped (pre-existing skips).
- Invariant the changed row encodes: an accepted set keeps its members in the order the client sent (`checkBuildSetRequest` returns `parsed.data` as is; a sort is caught).
- No acceptance spec added or edited in this pass. The contract spec's prose test (`aoe4-build-sets-api-contract.spec.ts:63-68`) reads the two edited descriptions; I checked with `node` against the new `openapi.json` that both still contain `4096`, `Invalid JSON` and match `/16 kb body limit is a 413 with a plain-text body/` (all true). I did not run the spec itself (not edited; acceptance-test owns the suite run).

## Pre-existing tests edited

None in this pass. `build-sets.test.ts` is a file this branch added; the row change is the review's Required fix.

## Doc claims

- `lib/aoe4-build-order/build-sets.ts` `checkBuildSetRequest` doc: "Checks a set body into the record and its JSON, or a 400 with issues or a 413 over BUILD_SET_MAX_BYTES (Build sets routes). A body that is not an object is a 400 first; then the size is checked before the schema, so a body over the limit is a 413 even when a field is also invalid." True by `build-sets.ts:92` (`!isPlainObject(body)` returns 400), `:93-94` (byte count, 413), then `:95` schema.
- `docs/aoe4-build-order-format.md` Build sets routes: "A body that is not a JSON object is 400 with `request body: must be a JSON object`. Any other body is measured before its fields are checked: when the UTF-8 bytes of its JSON (`JSON.stringify` of the parsed body) are over 4,096 (`BUILD_SET_MAX_BYTES`), it is 413 `{ error }` naming the size, even when a field is also invalid. Then a bad body is 400 with the first issue of each bad field, whose message starts with the field (`name`, `members`, `members[1]`), or `request body` for unknown fields." True by `build-sets.ts:92` (`notAnObjectError()`, message pinned at `build-sets.test.ts:17-18`), `:93-94`, `:96-99` (first issue per path, `requestIssue` prefixes the path or `request body`).
- `docs/api/openapi.json` `createBuildSet`: "A body that is not a JSON object is a 400; any other body is checked for size before its fields: one whose JSON is over 4096 UTF-8 bytes is a 413, even when a field is also invalid." Same code as above, via `createBuildSetReply` calling `checkBuildSetRequest`.
- `docs/api/openapi.json` `updateBuildSet`: "a body that is not a JSON object is 400, any other body over 4096 bytes is 413, and any other invalid body 400;" Same code, via `buildSetReply` PUT calling `checkBuildSetRequest`.

## Pinned outputs

None new.

## Mutation checks

`mutation-items.sh` run the table was built from: `at ea332a4931125b7ce19f8b202a2af5b124174991 676e3a7a35a7b601`. Rerun at the final tip: same line (no commit after it).

The previous table (implementer-5, `at ab37496... 2be31a4aede273dd`) was rebuilt for this hash. The only test line whose text changed is `build-sets.test.ts:42` (the '3 members' row); no test line moved (the edit is in place, and the doc and OpenAPI edits replace text within existing lines). So only that row's break was re-run; every other row is carried over from implementer-5 with its recorded break and failing line.

Re-run break for `build-sets.test.ts:42` (the stated choice "in the order given"; the rejected alternative as a working implementation): in `build-sets.ts:101`, replaced `return { ok: true, record: parsed.data, json: JSON.stringify(parsed.data) };` with `const sorted = { ...parsed.data, members: [...parsed.data.members].sort() }; return { ok: true, record: sorted, json: JSON.stringify(sorted) };`. Result: 1 failed, 20 passed; the one failure is `checkBuildSetRequest, accepted > accepts 3 members in the order given` at `build-sets.test.ts:44:64` (expected `[C, A, B]`, received `[A, B, C]`). The 1- and 2-member rows pass under it (already sorted), so the break fails only this row. Then `git checkout -- lib/aoe4-build-order/build-sets.ts` and `git diff --exit-code` (clean).

Scratch: `checkout.sh scratch ... mutate-SGS-221 sgs-221-build-set-api sgs-221-build-set-api` (created at ea332a4; the task checkout was fully committed, so nothing was copied in). Provisioning in the scratch: `bash /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/bin/link-node-modules.sh .` (run through `run.sh`, in the same command as the test). Scratch removed with `checkout.sh remove` (succeeded).

`tree-record.sh` on the task checkout before: empty status listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`; after the scratch was removed: empty listing, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f`. They match.

Notes carried from implementer-5: a stated choice's rejected alternative is marked "(alternative)" in the break cell. `blob-build-store.test.ts:342` (replaceSet row): its rejected alternative (l16b, landed read-back dropped) rejects the awaited write at `:350` with the fake's "response lost" error rather than an assertion mismatch, so the row's entry is l07, which fails `:350` as an assertion. Break c05 changes both id-parameter patterns (named and set) because the text is identical. Breaks c11-c14 target OpenAPI prose that this pass edited only in other sentences; the asserted substrings (`4096`, `Invalid JSON`, the 16 kb phrase, the 413 description) are unchanged.

| item | break (file:line, change) | failing assertion |
|---|---|---|
| build-sets.test.ts:16 test | b01: build-sets.ts:92 drop the not-an-object guard | build-sets.test.ts:34 |
| build-sets.test.ts:17 row | b01: build-sets.ts:92 drop the not-an-object guard | build-sets.test.ts:34 |
| build-sets.test.ts:18 row | b01: build-sets.ts:92 drop the not-an-object guard | build-sets.test.ts:34 |
| build-sets.test.ts:19 row | b02: build-sets.ts:31 default zod message for a non-string name | build-sets.test.ts:34 |
| build-sets.test.ts:20 row | b03: build-sets.ts:33 name `.min(1)` to `.min(0)` | build-sets.test.ts:34 |
| build-sets.test.ts:21 row | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets.test.ts:34 |
| build-sets.test.ts:22 row | b04: build-sets.ts:34 name max 100 to 101 | build-sets.test.ts:34 |
| build-sets.test.ts:27 row | b06: build-sets.ts:36 default zod message for non-array members | build-sets.test.ts:34 |
| build-sets.test.ts:28 row | b07: build-sets.ts:39 members min 1 to 0 | build-sets.test.ts:34 |
| build-sets.test.ts:29 row | b08: build-sets.ts:40 members max 3 to 4 | build-sets.test.ts:34 |
| build-sets.test.ts:30 row | b09: build-sets.ts:36 member pattern accepts 11-22 chars | build-sets.test.ts:34 |
| build-sets.test.ts:31 row | b10: build-sets.ts:41 duplicate refine always true | build-sets.test.ts:34 |
| build-sets.test.ts:32 row | b11: build-sets.ts:29 `z.strictObject` to `z.object` (strip unknown keys) | build-sets.test.ts:34 |
| build-sets.test.ts:34 assertion | b11: build-sets.ts:29 `z.strictObject` to `z.object` (strip unknown keys) | build-sets.test.ts:34 |
| build-sets.test.ts:39 test | b12: build-sets.ts:39 members min 1 to 2 | build-sets.test.ts:44 |
| build-sets.test.ts:40 row | b12: build-sets.ts:39 members min 1 to 2 | build-sets.test.ts:44 |
| build-sets.test.ts:41 row | b13: build-sets.ts:40 members max 3 to 1 | build-sets.test.ts:44 |
| build-sets.test.ts:42 row | b27: build-sets.ts:101 return members sorted (`[...parsed.data.members].sort()`) (alternative: sorted, not in the order given) | build-sets.test.ts:44 |
| build-sets.test.ts:44 assertion | b13: build-sets.ts:40 members max 3 to 1 | build-sets.test.ts:44 |
| build-sets.test.ts:47 test | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets.test.ts:50 |
| build-sets.test.ts:50 assertion | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets.test.ts:50 |
| build-sets.test.ts:55 test | b15: build-sets.ts:93 schema check before the size check (alternative: checkSaveBuildRequest order, 400 first) | build-sets.test.ts:60 |
| build-sets.test.ts:56 row | b15: build-sets.ts:93 schema check before the size check (alternative: checkSaveBuildRequest order, 400 first) | build-sets.test.ts:60 |
| build-sets.test.ts:57 row | b15: build-sets.ts:93 schema check before the size check (alternative: checkSaveBuildRequest order, 400 first) | build-sets.test.ts:60 |
| build-sets.test.ts:60 assertion | b15: build-sets.ts:93 schema check before the size check (alternative: checkSaveBuildRequest order, 400 first) | build-sets.test.ts:60 |
| build-sets.test.ts:63 test | b16: build-sets.ts:93 size in characters, not UTF-8 bytes (alternative) | build-sets.test.ts:67 |
| build-sets.test.ts:65 assertion | b18: build-sets.ts:24 BUILD_SET_MAX_BYTES 4096 to 1000 | build-sets.test.ts:65 |
| build-sets.test.ts:66 assertion | b17: build-sets.ts:24 BUILD_SET_MAX_BYTES 4096 to 8192 | build-sets.test.ts:66 |
| build-sets.test.ts:67 assertion | b16: build-sets.ts:93 size in characters, not UTF-8 bytes (alternative) | build-sets.test.ts:67 |
| build-sets.test.ts:70 test | b19: build-sets.ts:94 `>` to `>=` limit | build-sets.test.ts:73 |
| build-sets.test.ts:73 assertion | b19: build-sets.ts:94 `>` to `>=` limit | build-sets.test.ts:73 |
| build-sets.test.ts:74 assertion | b20: build-sets.ts:94 limit + 1 | build-sets.test.ts:74 |
| build-sets.test.ts:79 test | b21: build-sets.ts:66 id gets an extra char | build-sets.test.ts:82 |
| build-sets.test.ts:82 assertion | b21: build-sets.ts:66 id gets an extra char | build-sets.test.ts:82 |
| build-sets.test.ts:83 assertion | b22: build-sets.ts:66 id ignores the injected random | build-sets.test.ts:83 |
| build-sets.test.ts:84 assertion | b23: build-sets.ts:66 default random is a constant | build-sets.test.ts:84 |
| build-sets-routes.test.ts:76 assertion | r01: builds-routes.ts:163 create answers 200, not 201 | build-sets-routes.test.ts:76 |
| build-sets-routes.test.ts:81 test | r02: build-sets-routes.ts:51 create route Allow adds GET | build-sets-routes.test.ts:83 |
| build-sets-routes.test.ts:83 assertion | r02: build-sets-routes.ts:51 create route Allow adds GET | build-sets-routes.test.ts:83 |
| build-sets-routes.test.ts:84 assertion | r03: build-sets-routes.ts:51 store getter called before the method check | build-sets-routes.test.ts:84 |
| build-sets-routes.test.ts:87 test | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:88 row | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:89 row | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:90 row | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:91 row | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:96 assertion | r05: build-sets-routes.ts:53 create ignores the body check result | build-sets-routes.test.ts:96 |
| build-sets-routes.test.ts:97 assertion | r04: build-sets-routes.ts:52 store getter called before the body check | build-sets-routes.test.ts:97 |
| build-sets-routes.test.ts:100 test | r06: builds-routes.ts:145 id and secret fall back to a fixed random on error | build-sets-routes.test.ts:111 |
| build-sets-routes.test.ts:101 row | r06: builds-routes.ts:145 id and secret fall back to a fixed random on error | build-sets-routes.test.ts:111 |
| build-sets-routes.test.ts:104 row | r07: builds-routes.ts:146 secret only falls back to a fixed random | build-sets-routes.test.ts:111 |
| build-sets-routes.test.ts:111 assertion | r06: builds-routes.ts:145 id and secret fall back to a fixed random on error | build-sets-routes.test.ts:111 |
| build-sets-routes.test.ts:112 assertion | r08: builds-routes.ts:36 id-failure log text changed | build-sets-routes.test.ts:112 |
| build-sets-routes.test.ts:113 assertion | r09: builds-routes.ts:143 store getter called before the id is made | build-sets-routes.test.ts:113 |
| build-sets-routes.test.ts:116 test | r10: builds-routes.ts:159 collision `exists` ignored | build-sets-routes.test.ts:121 |
| build-sets-routes.test.ts:120 assertion | r01: builds-routes.ts:163 create answers 200, not 201 | build-sets-routes.test.ts:120 |
| build-sets-routes.test.ts:121 assertion | r10: builds-routes.ts:159 collision `exists` ignored | build-sets-routes.test.ts:121 |
| build-sets-routes.test.ts:122 assertion | r11: build-sets-routes.ts:39 collision log text changed | build-sets-routes.test.ts:122 |
| build-sets-routes.test.ts:125 test | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:130 |
| build-sets-routes.test.ts:126 row | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:130 |
| build-sets-routes.test.ts:127 row | r13: builds-routes.ts:159 createSet error swallowed as created | build-sets-routes.test.ts:130 |
| build-sets-routes.test.ts:130 assertion | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:130 |
| build-sets-routes.test.ts:133 test | b24: build-sets.ts:70 buildSetPath `?s=` to `?n=` | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:133 claimed row [A] | b12: build-sets.ts:39 members min 1 to 2 | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:133 claimed row [A, B] | b24: build-sets.ts:70 buildSetPath `?s=` to `?n=` | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:133 claimed row [A, B, C] | b14: build-sets.ts:40 members max 3 to 2 | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:139 assertion | b24: build-sets.ts:70 buildSetPath `?s=` to `?n=` | build-sets-routes.test.ts:139 |
| build-sets-routes.test.ts:144 assertion | b25: build-sets.ts:68 buildSetKey prefix `build-sets` to `build-set` | build-sets-routes.test.ts:144 |
| build-sets-routes.test.ts:145 assertion | r16: build-sets-routes.ts:54 stored set without `version` | build-sets-routes.test.ts:145 |
| build-sets-routes.test.ts:148 test | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets-routes.test.ts:151 |
| build-sets-routes.test.ts:151 assertion | b05: build-sets.ts:32 drop `.trim()` on the name | build-sets-routes.test.ts:151 |
| build-sets-routes.test.ts:154 test | r17: build-sets-routes.ts:54 create reads each member with getNamed | build-sets-routes.test.ts:158 |
| build-sets-routes.test.ts:158 assertion | r17: build-sets-routes.ts:54 create reads each member with getNamed | build-sets-routes.test.ts:158 |
| build-sets-routes.test.ts:166 test | r18: build-sets-routes.ts:54 set creates count under their own client key (alternative: own counter) | build-sets-routes.test.ts:170 |
| build-sets-routes.test.ts:170 assertion | r18: build-sets-routes.ts:54 set creates count under their own client key (alternative: own counter) | build-sets-routes.test.ts:170 |
| build-sets-routes.test.ts:171 assertion | r19: builds-routes.ts:157 createSet before the slot | build-sets-routes.test.ts:171 |
| build-sets-routes.test.ts:172 assertion | r20: build-store.ts:147 a refused bump still writes count limit+1 | build-sets-routes.test.ts:172 |
| build-sets-routes.test.ts:175 test | r22: build-sets-routes.ts:71 set PUTs count under their own client key (alternative) | build-sets-routes.test.ts:181 |
| build-sets-routes.test.ts:179 assertion | r21: builds-routes.ts:242 PUT answers 201 | build-sets-routes.test.ts:179 |
| build-sets-routes.test.ts:181 assertion | r22: build-sets-routes.ts:71 set PUTs count under their own client key (alternative) | build-sets-routes.test.ts:181 |
| build-sets-routes.test.ts:184 test | r23: builds-routes.ts:45 Retry-After + 1 | build-sets-routes.test.ts:189 |
| build-sets-routes.test.ts:189 assertion | r23: builds-routes.ts:45 Retry-After + 1 | build-sets-routes.test.ts:189 |
| build-sets-routes.test.ts:194 assertion | r24: builds-routes.ts:225 read before the slot (429 kept) | build-sets-routes.test.ts:194 |
| build-sets-routes.test.ts:199 test | r26: build-sets-routes.ts:62 id route allows PATCH | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:200 row | r28: builds-routes.ts:50 DELETE never allowed | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:201 row | r28: builds-routes.ts:50 DELETE never allowed | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:202 row | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:203 row | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:204 row | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:207 assertion | r26: build-sets-routes.ts:62 id route allows PATCH | build-sets-routes.test.ts:207 |
| build-sets-routes.test.ts:212 assertion | r29: build-sets-routes.ts:62 store getter called before the method check on the id route | build-sets-routes.test.ts:212 |
| build-sets-routes.test.ts:215 test | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:218 |
| build-sets-routes.test.ts:215 claimed row production | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:218 |
| build-sets-routes.test.ts:215 claimed row null | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:218 |
| build-sets-routes.test.ts:218 assertion | r27: builds-routes.ts:50 DELETE allowed in every env | build-sets-routes.test.ts:218 |
| build-sets-routes.test.ts:219 assertion | r30: build-sets-routes.ts:62 DELETE deletes before the method check | build-sets-routes.test.ts:219 |
| build-sets-routes.test.ts:224 test | r32: builds-routes.ts:197 Cache-Control `no-cache` | build-sets-routes.test.ts:229 |
| build-sets-routes.test.ts:228 assertion | r31: builds-routes.ts:147 secretHash gets an extra char | build-sets-routes.test.ts:228 |
| build-sets-routes.test.ts:229 assertion | r32: builds-routes.ts:197 Cache-Control `no-cache` | build-sets-routes.test.ts:229 |
| build-sets-routes.test.ts:232 test | r33: build-sets-routes.ts:64 malformed id answers 400 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:233 row | r33: build-sets-routes.ts:64 malformed id answers 400 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:234 row | r34: builds-routes.ts:171 absent set answers 410 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:235 row | r33: build-sets-routes.ts:64 malformed id answers 400 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:237 assertion | r34: builds-routes.ts:171 absent set answers 410 | build-sets-routes.test.ts:237 |
| build-sets-routes.test.ts:240 test | r35: builds-routes.ts:172 stored value not schema-checked | build-sets-routes.test.ts:244 |
| build-sets-routes.test.ts:244 assertion | r35: builds-routes.ts:172 stored value not schema-checked | build-sets-routes.test.ts:244 |
| build-sets-routes.test.ts:245 assertion | r36: build-sets-routes.ts:40 unreadable log text changed | build-sets-routes.test.ts:245 |
| build-sets-routes.test.ts:248 test | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:251 |
| build-sets-routes.test.ts:248 claimed row GET | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:251 |
| build-sets-routes.test.ts:248 claimed row DELETE | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:251 |
| build-sets-routes.test.ts:251 assertion | r12: builds-routes.ts:32 storageUnavailable status 503 to 500 | build-sets-routes.test.ts:251 |
| build-sets-routes.test.ts:254 test | r37: builds-routes.ts:189 DELETE answers 200 | build-sets-routes.test.ts:257 |
| build-sets-routes.test.ts:257 assertion | r37: builds-routes.ts:189 DELETE answers 200 | build-sets-routes.test.ts:257 |
| build-sets-routes.test.ts:258 assertion | r38: builds-routes.ts:189 DELETE does not remove | build-sets-routes.test.ts:258 |
| build-sets-routes.test.ts:259 assertion | r39: build-sets-routes.ts:65 DELETE takes a rate slot | build-sets-routes.test.ts:259 |
| build-sets-routes.test.ts:262 test | r40: builds-routes.ts:189 DELETE of an absent set answers 404 | build-sets-routes.test.ts:266 |
| build-sets-routes.test.ts:263 row | r40: builds-routes.ts:189 DELETE of an absent set answers 404 | build-sets-routes.test.ts:266 |
| build-sets-routes.test.ts:264 row | r33: build-sets-routes.ts:64 malformed id answers 400 | build-sets-routes.test.ts:266 |
| build-sets-routes.test.ts:266 assertion | r40: builds-routes.ts:189 DELETE of an absent set answers 404 | build-sets-routes.test.ts:266 |
| build-sets-routes.test.ts:271 test | r41: build-sets-routes.ts:64 credentials checked before the id | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:272 row | r41: build-sets-routes.ts:64 credentials checked before the id | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:273 row | r42: builds-routes.ts:209 If-Match checked before the bearer | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:274 row | r43: builds-routes.ts:209 any auth scheme accepted | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:275 row | r44: build-sets-routes.ts:67 body checked before credentials | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:276 row | r44: build-sets-routes.ts:67 body checked before credentials | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:277 row | r45: build-sets-routes.ts:70 PUT skips the body check | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:278 row | r45: build-sets-routes.ts:70 PUT skips the body check | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:281 assertion | r44: build-sets-routes.ts:67 body checked before credentials | build-sets-routes.test.ts:281 |
| build-sets-routes.test.ts:282 assertion | r47: build-sets-routes.ts:67 store getter called before credentials | build-sets-routes.test.ts:282 |
| build-sets-routes.test.ts:285 test | r48: builds-routes.ts:210 WWW-Authenticate `Basic` | build-sets-routes.test.ts:286 |
| build-sets-routes.test.ts:286 assertion | r48: builds-routes.ts:210 WWW-Authenticate `Basic` | build-sets-routes.test.ts:286 |
| build-sets-routes.test.ts:289 test | r25: builds-routes.ts:225 existence before the slot (alternative order) | build-sets-routes.test.ts:292 |
| build-sets-routes.test.ts:292 assertion | r25: builds-routes.ts:225 existence before the slot (alternative order) | build-sets-routes.test.ts:292 |
| build-sets-routes.test.ts:295 test | r49: builds-routes.ts:229 revision compared before the secret (alternative) | build-sets-routes.test.ts:299 |
| build-sets-routes.test.ts:299 assertion | r49: builds-routes.ts:229 revision compared before the secret (alternative) | build-sets-routes.test.ts:299 |
| build-sets-routes.test.ts:300 assertion | r50: builds-routes.ts:229 a 403 still writes | build-sets-routes.test.ts:300 |
| build-sets-routes.test.ts:303 test | r51: builds-routes.ts:230 revision check skipped | build-sets-routes.test.ts:308 |
| build-sets-routes.test.ts:308 assertion | r51: builds-routes.ts:230 revision check skipped | build-sets-routes.test.ts:308 |
| build-sets-routes.test.ts:309 assertion | r52: builds-routes.ts:231 a 412 still writes | build-sets-routes.test.ts:309 |
| build-sets-routes.test.ts:310 assertion | r53: build-sets-routes.ts:41 revision-mismatch log text changed | build-sets-routes.test.ts:310 |
| build-sets-routes.test.ts:313 test | r35: builds-routes.ts:172 stored value not schema-checked | build-sets-routes.test.ts:317 |
| build-sets-routes.test.ts:317 assertion | r35: builds-routes.ts:172 stored value not schema-checked | build-sets-routes.test.ts:317 |
| build-sets-routes.test.ts:321 test | r55: builds-routes.ts:225 PUT takes no slot | build-sets-routes.test.ts:331 |
| build-sets-routes.test.ts:322 row | r34: builds-routes.ts:171 absent set answers 410 | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:323 row | r54: builds-routes.ts:229 secret check skipped | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:324 row | r51: builds-routes.ts:230 revision check skipped | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:325 row | r21: builds-routes.ts:242 PUT answers 201 | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:330 assertion | r21: builds-routes.ts:242 PUT answers 201 | build-sets-routes.test.ts:330 |
| build-sets-routes.test.ts:331 assertion | r55: builds-routes.ts:225 PUT takes no slot | build-sets-routes.test.ts:331 |
| build-sets-routes.test.ts:334 test | r57: build-sets-routes.ts:67 slot taken before credentials | build-sets-routes.test.ts:342 |
| build-sets-routes.test.ts:335 row | r56: build-sets-routes.ts:67 no credential checks | build-sets-routes.test.ts:341 |
| build-sets-routes.test.ts:336 row | r56: build-sets-routes.ts:67 no credential checks | build-sets-routes.test.ts:341 |
| build-sets-routes.test.ts:337 row | r45: build-sets-routes.ts:70 PUT skips the body check | build-sets-routes.test.ts:341 |
| build-sets-routes.test.ts:341 assertion | r56: build-sets-routes.ts:67 no credential checks | build-sets-routes.test.ts:341 |
| build-sets-routes.test.ts:342 assertion | r57: build-sets-routes.ts:67 slot taken before credentials | build-sets-routes.test.ts:342 |
| build-sets-routes.test.ts:347 test | r14: builds-routes.ts:244 PUT reply path `?n=` | build-sets-routes.test.ts:354 |
| build-sets-routes.test.ts:352 assertion | r58: builds-routes.ts:152 create time + 120 s | build-sets-routes.test.ts:352 |
| build-sets-routes.test.ts:354 assertion | r14: builds-routes.ts:244 PUT reply path `?n=` | build-sets-routes.test.ts:354 |
| build-sets-routes.test.ts:359 assertion | r59: builds-routes.ts:236 createdAt overwritten by updatedAt | build-sets-routes.test.ts:359 |
| build-sets-routes.test.ts:360 assertion | r60: builds-routes.ts:198 GET id lower-cased | build-sets-routes.test.ts:360 |
| build-sets-routes.test.ts:363 test | r61: builds-routes.ts:235 no-op PUT keeps the old revision (alternative) | build-sets-routes.test.ts:367 |
| build-sets-routes.test.ts:367 assertion | r61: builds-routes.ts:235 no-op PUT keeps the old revision (alternative) | build-sets-routes.test.ts:367 |
| build-sets-routes.test.ts:368 assertion | r62: builds-routes.ts:235 no-op PUT reports the next revision without writing | build-sets-routes.test.ts:368 |
| build-sets-routes.test.ts:371 test | r63: builds-routes.ts:237 lost CAS retried with a fresh etag (alternative) | build-sets-routes.test.ts:389 |
| build-sets-routes.test.ts:389 assertion | r64: build-store.ts:88 editable replace ignores the etag, memory and file (CAS missing, alternative) | build-sets-routes.test.ts:389 |
| build-sets-routes.test.ts:391 assertion | r65: build-store.ts:88 editable replace writes on a stale etag but reports conflict | build-sets-routes.test.ts:391 |
| build-sets-routes.test.ts:392 assertion | r66: build-sets-routes.ts:42 etag-conflict log text changed | build-sets-routes.test.ts:392 |
| build-sets-routes.test.ts:395 test | r67: builds-routes.ts:237 replaceSet error mapped to conflict | build-sets-routes.test.ts:399 |
| build-sets-routes.test.ts:399 assertion | r67: builds-routes.ts:237 replaceSet error mapped to conflict | build-sets-routes.test.ts:399 |
| build-sets-api.test.ts:38 test | a01: pages/build-sets/[id].ts:24 route passes `'development'` | build-sets-api.test.ts:41 |
| build-sets-api.test.ts:41 assertion | a01: pages/build-sets/[id].ts:24 route passes `'development'` | build-sets-api.test.ts:41 |
| build-sets-api.test.ts:42 assertion | a02: pages/build-sets/[id].ts:12 route deletes on DELETE before the reply | build-sets-api.test.ts:42 |
| build-sets-api.test.ts:45 test | a03: pages/build-sets/[id].ts:24 route drops VERCEL from deploymentEnv | build-sets-api.test.ts:48 |
| build-sets-api.test.ts:48 assertion | a03: pages/build-sets/[id].ts:24 route drops VERCEL from deploymentEnv | build-sets-api.test.ts:48 |
| build-sets-api.test.ts:51 test | a04: pages/build-sets/[id].ts:24 route passes `'production'` | build-sets-api.test.ts:56 |
| build-sets-api.test.ts:56 assertion | a04: pages/build-sets/[id].ts:24 route passes `'production'` | build-sets-api.test.ts:56 |
| build-sets-api.test.ts:57 assertion | r38: builds-routes.ts:189 DELETE does not remove | build-sets-api.test.ts:57 |
| build-sets-api.test.ts:62 test | a06: pages/build-sets/index.ts:9 index sizeLimit 17kb | build-sets-api.test.ts:66 |
| build-sets-api.test.ts:63 row | a06: pages/build-sets/index.ts:9 index sizeLimit 17kb | build-sets-api.test.ts:66 |
| build-sets-api.test.ts:64 row | a07: pages/build-sets/[id].ts:10 [id] sizeLimit 17kb | build-sets-api.test.ts:66 |
| build-sets-api.test.ts:66 assertion | a07: pages/build-sets/[id].ts:10 [id] sizeLimit 17kb | build-sets-api.test.ts:66 |
| build-store.test.ts:254 test | s04: build-store.ts:88 etag compare inverted | build-store.test.ts:255 |
| build-store.test.ts:213 SET_ROWS row createSet (memory) | s01: build-store.ts:131 memory create overwrites | build-store.test.ts:255 |
| build-store.test.ts:213 SET_ROWS row createSet (file) | s02: build-store.ts:183 file create flag `w` | build-store.test.ts:255 |
| build-store.test.ts:218 SET_ROWS row getSet absent (memory, file) | s03: build-store.ts:83 absent get returns {value:null} | build-store.test.ts:255 |
| build-store.test.ts:219 SET_ROWS row replaceSet current etag (memory, file) | s04: build-store.ts:88 etag compare inverted | build-store.test.ts:255 |
| build-store.test.ts:226 SET_ROWS row replaceSet stale etag (memory, file) | r64: build-store.ts:88 editable replace ignores the etag, memory and file (CAS missing, alternative) | build-store.test.ts:255 |
| build-store.test.ts:235 SET_ROWS row replaceSet absent (memory, file) | s06b: build-store.ts:88 absent key replace answers replaced | build-store.test.ts:255 |
| build-store.test.ts:239 SET_ROWS row deleteSet (memory, file) | s07: build-store.ts:92 editable remove is a no-op | build-store.test.ts:255 |
| build-store.test.ts:244 SET_ROWS row separate prefix (memory, file) | b26: build-sets.ts:68 buildSetKey prefix to `named-builds` (shared prefix, alternative) | build-store.test.ts:255 |
| build-store.test.ts:255 assertion | s04: build-store.ts:88 etag compare inverted | build-store.test.ts:255 |
| build-store.test.ts:260 test | b25: build-sets.ts:68 buildSetKey prefix `build-sets` to `build-set` | build-store.test.ts:262 |
| build-store.test.ts:262 assertion | b25: build-sets.ts:68 buildSetKey prefix `build-sets` to `build-set` | build-store.test.ts:262 |
| build-store.test.ts:265 test | s10: build-store.ts:179 file create skips fileFor (alternative: no plain-path check) | build-store.test.ts:270 |
| build-store.test.ts:266 row | s10: build-store.ts:179 file create skips fileFor (alternative: no plain-path check) | build-store.test.ts:270 |
| build-store.test.ts:267 row | s10: build-store.ts:179 file create skips fileFor (alternative: no plain-path check) | build-store.test.ts:270 |
| build-store.test.ts:270 assertion | s10: build-store.ts:179 file create skips fileFor (alternative: no plain-path check) | build-store.test.ts:270 |
| build-store.test.ts:271 assertion | s11: build-store.ts:179 file create writes before fileFor | build-store.test.ts:271 |
| blob-build-store.test.ts:294 test | l01: blob-build-store.ts:77 blob create answers exists | blob-build-store.test.ts:296 |
| blob-build-store.test.ts:296 assertion | l01: blob-build-store.ts:77 blob create answers exists | blob-build-store.test.ts:296 |
| blob-build-store.test.ts:297 assertion | l02: blob-build-store.ts:77 blob create allowOverwrite true | blob-build-store.test.ts:297 |
| blob-build-store.test.ts:298 assertion | l03: blob-build-store.ts:77 create put body + space | blob-build-store.test.ts:298 |
| blob-build-store.test.ts:301 test | l04: blob-build-store.ts:53 absent read returns {value:null} | blob-build-store.test.ts:303 |
| blob-build-store.test.ts:303 assertion | l04: blob-build-store.ts:53 absent read returns {value:null} | blob-build-store.test.ts:303 |
| blob-build-store.test.ts:305 assertion | l05: blob-build-store.ts:56 etag replaced by 'x' | blob-build-store.test.ts:305 |
| blob-build-store.test.ts:306 assertion | l06: blob-build-store.ts:88 set get not fresh | blob-build-store.test.ts:306 |
| blob-build-store.test.ts:309 test | l07: blob-build-store.ts:97 ifMatch etag+'x' | blob-build-store.test.ts:312 |
| blob-build-store.test.ts:312 assertion | l07: blob-build-store.ts:97 ifMatch etag+'x' | blob-build-store.test.ts:312 |
| blob-build-store.test.ts:313 assertion | l08: blob-build-store.ts:97 ifMatch dropped | blob-build-store.test.ts:313 |
| blob-build-store.test.ts:314 assertion | l09: blob-build-store.ts:101 precondition error still writes | blob-build-store.test.ts:314 |
| blob-build-store.test.ts:317 test | l10: blob-build-store.ts:101 not-found maps to replaced | blob-build-store.test.ts:319 |
| blob-build-store.test.ts:319 assertion | l10: blob-build-store.ts:101 not-found maps to replaced | blob-build-store.test.ts:319 |
| blob-build-store.test.ts:320 assertion | l11: blob-build-store.ts:101 not-found creates then conflicts | blob-build-store.test.ts:320 |
| blob-build-store.test.ts:323 test | l12: blob-build-store.ts:108 del dropped | blob-build-store.test.ts:327 |
| blob-build-store.test.ts:327 assertion | l12: blob-build-store.ts:108 del dropped | blob-build-store.test.ts:327 |
| blob-build-store.test.ts:328 assertion | l13: blob-build-store.ts:110 not-found del rethrown | blob-build-store.test.ts:328 |
| blob-build-store.test.ts:331 test | l01: blob-build-store.ts:77 blob create answers exists | blob-build-store.test.ts:335 |
| blob-build-store.test.ts:335 assertion | l01: blob-build-store.ts:77 blob create answers exists | blob-build-store.test.ts:335 |
| blob-build-store.test.ts:337 assertion | l15: blob-build-store.ts:108 set delete hits the named key | blob-build-store.test.ts:337 |
| blob-build-store.test.ts:340 test | l16: blob-build-store.ts:80 create landed read-back dropped (alternative) | blob-build-store.test.ts:350 |
| blob-build-store.test.ts:341 row | l16: blob-build-store.ts:80 create landed read-back dropped (alternative) | blob-build-store.test.ts:350 |
| blob-build-store.test.ts:342 row | l07: blob-build-store.ts:97 ifMatch etag+'x' | blob-build-store.test.ts:350 |
| blob-build-store.test.ts:350 assertion | l16: blob-build-store.ts:80 create landed read-back dropped (alternative) | blob-build-store.test.ts:350 |
| blob-build-store.test.ts:351 assertion | l03b: blob-build-store.ts:97 replace put body + space | blob-build-store.test.ts:351 |
| blob-build-store.test.ts:354 test | l17: blob-build-store.ts:55 weak-etag throw dropped | blob-build-store.test.ts:358 |
| blob-build-store.test.ts:358 assertion | l17: blob-build-store.ts:55 weak-etag throw dropped | blob-build-store.test.ts:358 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:28 assertion | c01: builds-routes.ts:163 create answers 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:28 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:38 test | c02: docs/api/openapi.json:3565 operationId createSet | acceptance/aoe4-build-sets-api-contract.spec.ts:39 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:39 assertion | c02: docs/api/openapi.json:3565 operationId createSet | acceptance/aoe4-build-sets-api-contract.spec.ts:39 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:40 assertion | c03: docs/api/openapi.json:3563 GET added on the index path | acceptance/aoe4-build-sets-api-contract.spec.ts:40 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:41 assertion | c04: docs/api/openapi.json:3805 PATCH added on the id path | acceptance/aoe4-build-sets-api-contract.spec.ts:41 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:42 assertion | c05: docs/api/openapi.json:2674 id parameter pattern {21,22} | acceptance/aoe4-build-sets-api-contract.spec.ts:42 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:45 test | c06: docs/api/openapi.json:4316 DELETE documents 410 | acceptance/aoe4-build-sets-api-contract.spec.ts:52 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:55 test | c07: docs/api/openapi.json:3955 PUT security removed | acceptance/aoe4-build-sets-api-contract.spec.ts:56 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:56 assertion | c07: docs/api/openapi.json:3955 PUT security removed | acceptance/aoe4-build-sets-api-contract.spec.ts:56 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:57 assertion | c08: docs/api/openapi.json:2851 If-Match required false | acceptance/aoe4-build-sets-api-contract.spec.ts:57 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:58 assertion | c09: docs/api/openapi.json:2966 401 header const Basic | acceptance/aoe4-build-sets-api-contract.spec.ts:58 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:60 assertion | c10: docs/api/openapi.json:3827 Cache-Control const no-cache | acceptance/aoe4-build-sets-api-contract.spec.ts:60 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:63 test | c11: docs/api/openapi.json:3567 4096 removed from POST prose | acceptance/aoe4-build-sets-api-contract.spec.ts:65 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:65 assertion | c11: docs/api/openapi.json:3567 4096 removed from POST prose | acceptance/aoe4-build-sets-api-contract.spec.ts:65 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:66 assertion | c12: docs/api/openapi.json:3567 Invalid JSON lower-cased | acceptance/aoe4-build-sets-api-contract.spec.ts:66 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:67 assertion | c13: docs/api/openapi.json:3567 16 kb to 16 KB in prose | acceptance/aoe4-build-sets-api-contract.spec.ts:67 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:68 assertion | c14: docs/api/openapi.json:3722 413 description drops 'with no schema' | acceptance/aoe4-build-sets-api-contract.spec.ts:68 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:72 test | c15: docs/api/openapi.json:4010 PUT 200 refs UpdateNamedBuildResponse | acceptance/aoe4-build-sets-api-contract.spec.ts:75 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:75 assertion | c15: docs/api/openapi.json:4010 PUT 200 refs UpdateNamedBuildResponse | acceptance/aoe4-build-sets-api-contract.spec.ts:75 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:76 assertion | c16: docs/api/openapi.json:6873 BuildSet additionalProperties true | acceptance/aoe4-build-sets-api-contract.spec.ts:76 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:77 assertion | c17: docs/api/openapi.json:6873 BuildSet required drops id | acceptance/aoe4-build-sets-api-contract.spec.ts:77 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:80 assertion | c18: docs/api/openapi.json:6873 BuildSet gains secretHash | acceptance/aoe4-build-sets-api-contract.spec.ts:80 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:83 test | c19: docs/api/openapi.json:3653 three 400 examples removed from POST and PUT | acceptance/aoe4-build-sets-api-contract.spec.ts:86 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:86 assertion | c19: docs/api/openapi.json:3653 three 400 examples removed from POST and PUT | acceptance/aoe4-build-sets-api-contract.spec.ts:86 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:90 assertion | c20: docs/api/openapi.json:4365 production DELETE example text | acceptance/aoe4-build-sets-api-contract.spec.ts:90 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:95 test | c01: builds-routes.ts:163 create answers 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:97 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:97 assertion | c01: builds-routes.ts:163 create answers 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:97 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:98 assertion | c22: builds-routes.ts:163 POST ETag "01" | acceptance/aoe4-build-sets-api-contract.spec.ts:98 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:104 assertion | c21: builds-routes.ts:196 GET status 203 | acceptance/aoe4-build-sets-api-contract.spec.ts:104 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:105 assertion | c23: builds-routes.ts:197 Cache-Control no-cache | acceptance/aoe4-build-sets-api-contract.spec.ts:105 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:108 assertion | c24: builds-routes.ts:198 GET members reversed | acceptance/aoe4-build-sets-api-contract.spec.ts:108 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:112 assertion | c25: builds-routes.ts:242 PUT status 201 | acceptance/aoe4-build-sets-api-contract.spec.ts:112 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:113 assertion | c26: builds-routes.ts:243 PUT ETag revision+1 | acceptance/aoe4-build-sets-api-contract.spec.ts:113 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:117 test | c27: builds-routes.ts:189 DELETE status 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:123 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:123 assertion | c27: builds-routes.ts:189 DELETE status 200 | acceptance/aoe4-build-sets-api-contract.spec.ts:123 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:127 test | c28: docs/api/openapi.json:3654 extra 400 example | acceptance/aoe4-build-sets-api-contract.spec.ts:136 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:136 assertion | c28: docs/api/openapi.json:3654 extra 400 example | acceptance/aoe4-build-sets-api-contract.spec.ts:136 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:141 test | c29: builds-routes.ts:210 WWW-Authenticate Basic | acceptance/aoe4-build-sets-api-contract.spec.ts:143 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:143 assertion | c29: builds-routes.ts:210 WWW-Authenticate Basic | acceptance/aoe4-build-sets-api-contract.spec.ts:143 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:148 test | c30: build-sets-routes.ts:37 404 text changed | acceptance/aoe4-build-sets-api-contract.spec.ts:149 (expectBody; failure reported at openapi-schemas.ts:53) |
| acceptance/aoe4-build-sets-api-contract.spec.ts:155 test | c31: build-sets-routes.ts:51 index Allow adds PUT | acceptance/aoe4-build-sets-api-contract.spec.ts:157 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:157 assertion | c31: build-sets-routes.ts:51 index Allow adds PUT | acceptance/aoe4-build-sets-api-contract.spec.ts:157 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:160 assertion | c32: build-sets-routes.ts:62 id route allows PATCH | acceptance/aoe4-build-sets-api-contract.spec.ts:160 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:164 test | c33: build-sets.ts:24 BUILD_SET_MAX_BYTES 8192 | acceptance/aoe4-build-sets-api-contract.spec.ts:165 (expectBody; failure reported at openapi-schemas.ts:52) |
| acceptance/aoe4-build-sets-api-contract.spec.ts:169 test | c34: pages/build-sets/index.ts:9 index bodyParser false | acceptance/aoe4-build-sets-api-contract.spec.ts:172 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:172 assertion | c34: pages/build-sets/index.ts:9 index bodyParser false | acceptance/aoe4-build-sets-api-contract.spec.ts:172 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:174 assertion | c35: pages/build-sets/index.ts:9 index sizeLimit 64kb | acceptance/aoe4-build-sets-api-contract.spec.ts:174 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:177 test | c36: builds-routes.ts:45 Retry-After header renamed | acceptance/aoe4-build-sets-api-contract.spec.ts:181 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:181 assertion | c36: builds-routes.ts:45 Retry-After header renamed | acceptance/aoe4-build-sets-api-contract.spec.ts:181 |
| acceptance/aoe4-build-sets-api-contract.spec.ts:184 assertion | c37: builds-routes.ts:226 PUT 429 drops headers | acceptance/aoe4-build-sets-api-contract.spec.ts:184 |
| acceptance/aoe4-builds-api-contract.spec.ts:27 test | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-builds-api-contract.spec.ts:28 assertion | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-builds-api-contract.spec.ts:28 |
| acceptance/aoe4-gathered-resources.spec.ts:67 test | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-gathered-resources.spec.ts:69 assertion | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-gathered-resources.spec.ts:69 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:29 test | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-named-builds-api-contract.spec.ts:30 |
| acceptance/aoe4-named-builds-api-contract.spec.ts:30 assertion | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-named-builds-api-contract.spec.ts:30 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:13 test | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |
| acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 assertion | v: docs/api/openapi.json:5 openapi version 2.8.1 | acceptance/aoe4-simulate-api-issue-shape.spec.ts:16 |

## Codegen, build, lint

- `codegen`: not set.
- `build` (`link-node-modules.sh . && npx next build`): passes at ea332a4.
- `lint` (`npx tsc --noEmit && npm run lint:dup`): zero type errors, 0 clones in both jscpd configs, at ea332a4.
- `docs/api/openapi.json` parses as JSON after the edit.
- `git status` clean after commit; this pass changed only the four files listed, no lockfile, cache or reformatting changes.
- No acceptance spec added or edited this pass; none blocked.

## Invariant check

- A1, A2, A3: no game number, resource spend or simulation output touched. Upheld.
- S3 (bounded requests): unchanged; the edits are prose and a test row.

## Unverified assumptions added

None.

## Out-of-scope findings

- `CONTEXT.md` Key surfaces still needs the On merge entry for the build-sets routes (factory edit, left to the manager per the ticket).

## Verdict
verdict: needs_review
tip: ea332a4931125b7ce19f8b202a2af5b124174991
