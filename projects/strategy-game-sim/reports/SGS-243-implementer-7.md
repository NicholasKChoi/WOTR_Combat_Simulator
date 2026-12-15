# SGS-243 implementer report

- Ticket: SGS-243, "Raise the AoE4 build order step limit from 200 to 1000" (Chore)
- Branch: `sgs-243-raise-build-step-limit-to-1000`. Base: `origin/main` d1d700b.
- Tip: `fbb88482fc54162472e91b0f8bbfbde3a1c2f127`. The branch has three commits: 4c3cf67 feat, fbbc96f test (renames and tighter checks), fbb8848 test (drops a fixture-only guard).
- Checkout: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-243-raise-build-step-limit-to-1000`

## Files touched

Production and docs:
- `lib/aoe4-build-order/schema.ts`: `textChars: bound(0, 100000)`, `steps: bound(0, 1000)`.
- `lib/aoe4-build-order/saved-builds.ts`: `SAVED_BUILD_MAX_BYTES = 262_144`.
- `pages/api/aoe4-build-order/builds/index.ts`, `named-builds/index.ts`, `named-builds/[id].ts`: `bodyParser.sizeLimit` goes from `'128kb'` to `'512kb'`.
- `docs/api/openapi.json`:
  - Version 2.10.0 and `maxItems` 1000.
  - Every step-cap wording reads 1000, including the six repeat descriptions.
  - The saved-build byte cap reads 262144 and the body limit reads 512 kb.
  - The three 413 examples read "saved build: 270370 bytes, more than 262144" (the request example with a 90000 three-byte source).
- `docs/aoe4-build-order.md`: the bounds table (100,000 chars, 1000 steps) and the cap sentences.
- `docs/aoe4-build-order-format.md`: the step-cap paragraph and its example, the flowchart's 100,000-char cap node, and SimulateRequest's "at most 1000 steps".

New test support and tests:
- `lib/aoe4-build-order/cap-test-helpers.ts` (new): worst-case build, start, name and save body generators, plus the costly simulate build. It does not import vitest, so specs can import it.
- `lib/aoe4-build-order/cap-test-helpers.test.ts` (new): checks that the generators really give the worst case (oracles over every trigger, every action and every start split).
- `lib/aoe4-build-order/simulate-step-cap.test.ts` (new): the cost ratio of the cap build against the 200-step cut, determinism, and no negative stock.
- `acceptance/aoe4-step-cap-saves.spec.ts` (new): the worst-case build through POST builds and POST named-builds; the JSON 413 and plain-text 413 on all three save routes.
- `acceptance/aoe4-simulate-step-cap.spec.ts` (new): a costly 1000-step, 3600 s simulate request answers 200 within 5 s.
- `acceptance/aoe4-request-caps-contract.spec.ts` (new): every OpenAPI step-cap, byte-cap and body-limit statement equals the constant in code.
- `acceptance/openapi-schemas.ts`: adds `routeBodyLimitBytes(routeFile)`.

Edited pre-existing tests (listed below): `schema.test.ts`, `text-to-build.test.ts`, `saved-builds.test.ts`, `route-test-support.ts`, `parse-text.test.ts`, `parse-text.acceptance.test.ts`, and 13 acceptance specs.

## Tests

- `npm test` at the tip: 113 files passed and 1 skipped; 3601 tests passed and 2 skipped. The 2 skips are the pre-existing `BLOB_LIVE` gated live-store tests, a permitted, stated skip.
- Invariants these encode:
  - The step cap is enforced at exactly the bound, both written and after repeats, and so is the text cap.
  - The byte cap counts UTF-8 bytes.
  - The worst-case build fits the text cap, the byte cap and every route body limit.
  - At the cap, simulate costs no more than linearly more than at the 200-step cut, stays deterministic and never shows a negative stock.

Each acceptance spec was run alone, one `run.sh` call each:
`bash /home/choin/git/code-factory/scripts/run.sh <checkout> "bash $FACTORY_DIR/bin/link-node-modules.sh . && npm run acceptance:setup && npx playwright test acceptance/<spec> --reporter=line"`
All runs below passed, at fbbc96f. The only later commit touches `saved-builds.test.ts` alone, which is a unit test.

| Spec | Tests passed |
|---|---|
| aoe4-request-caps-contract | 5 |
| aoe4-step-cap-saves | 5 |
| aoe4-simulate-step-cap | 1 |
| aoe4-builds-api | 14 |
| aoe4-named-builds-api | 13 |
| aoe4-named-builds-create | 5 |
| aoe4-builds-api-contract | 22 |
| aoe4-named-builds-api-contract | 15 |
| aoe4-simulate-api-issue-shape | 3 |
| aoe4-gathered-resources | 6 |
| aoe4-simulate-api-checks | 23 |
| aoe4-simulate-api | 46 |
| aoe4-build-order-client-check | 14 |
| aoe4-simulate-api-repeat-checks | 19 |
| aoe4-simulate-api-edges | 31 |

Measured values:
- Worst-case step: "whenever gold#2 runs out build cathedral-of-st-thomas with 200 from gold#2 then gold#2 walk 60s", 95 characters.
- Worst-case paste text: 96,137 characters, against the 100,000 cap.
- Worst-case saved record: 181,927 bytes. It has a 32-character dataPatch and a name of 100 `\u0001` characters, 6 bytes each in JSON.
- The JSON-widest step variant (a produce villager with a rally) comes to about 196 KB, also under the 262,144 cap.
- Body limit: 524,288 bytes.
- Simulate at the cap:
  - Unit: 321.5 ms at the cap against 334.9 ms for the cut, a ratio of 0.96 against a bound of 5.
  - Route: 427 ms against the 5 s ceiling.
  - Request body: 56,022 bytes, under Next's 1 MB default.

## Pre-existing tests edited

Every edit below pins a limit this ticket changes, under ticket Scope item 9 and the Chore criterion that existing tests pinning the old caps move to the new ones.

`lib/aoe4-build-order/schema.test.ts` now derives its numbers from `STEP_CAP = SIM_INPUT_BOUNDS.steps.max`:
- 'caps the step count at the steps bound'.
- 'reports only the step cap when the steps over the cap are also bad'.
- The `capMessage` helper.
- 'accepts written steps at the cap that expand to the cap and caps an expansion of one more'.
- The sort, start-issue and skip tests at :542, :547, :551 and :552.
- 'reports only the written step count when more steps than the cap are written'.
- The bounds rows now read `textChars 0 100000 int` and `steps 0 1000 int`.

`lib/aoe4-build-order/text-to-build.test.ts`:
- The issues-without-a-line case uses STEP_CAP+1 steps, and its syntax line is STEP_CAP+3.
- 'accepts text of exactly the text cap' and the over-cap text test now use TEXT_CAP.

`lib/aoe4-build-order/saved-builds.test.ts`:
- The UTF-8 byte-cap test (:175) uses a source of ceil(cap/3) € characters, and its message uses the constant.
- The mocked text length is textChars.max+1.
- The 413 example test uses a 90000 source and is renamed 'give the 413 examples the byte count of the request example order with a 90000 three-byte source'.
- A new describe, 'the worst-case record', is added.

Other unit-side files:
- `lib/aoe4-build-order/route-test-support.ts`: `bigSource` is ceil(SAVED_BUILD_MAX_BYTES/3) € characters.
- `lib/aoe4-build-order/parse-text.test.ts`:'parses a long valid paste quickly' and the long-input rows (:710 to :713) now use TEXT_CAP.
- `lib/aoe4-build-order/parse-text.acceptance.test.ts`:'parses text of valid lines and of one non-matching line quickly' now runs at max length.

Acceptance specs:
- `aoe4-builds-api.spec.ts`: the € source is 90_000 characters and is checked to be under 512*1024 bytes; the filler is 600*1024; the test is renamed to the 512 kb limit.
- `aoe4-named-builds-api.spec.ts`: the PUT test now covers the 512 kb limit.
- `aoe4-named-builds-create.spec.ts`: the test now covers the 512 kb limit.
- `aoe4-builds-api-contract.spec.ts`: version 2.10.0, '512 kb', and the 90_000 413 example.
- `aoe4-named-builds-api-contract.spec.ts`, `aoe4-gathered-resources.spec.ts` and `aoe4-simulate-api-issue-shape.spec.ts`: version 2.10.0.
- `aoe4-simulate-api-checks.spec.ts`: a comment only.
- `aoe4-simulate-api.spec.ts`: the removed-text row uses textChars.max+1, and the test is renamed 'out-of-range: one step over the step cap'.
- `aoe4-build-order-client-check.spec.ts`: it fills textChars.max+1 characters.
- `aoe4-simulate-api-repeat-checks.spec.ts`: the STEP_CAP tests; the split uses STEP_CAP/repeat.max copies.
- `aoe4-simulate-api-edges.spec.ts`: 'a JSON order with exactly the step cap of steps is accepted'.

## Doc claims

- openapi.json, the BuildOrder steps description: "The steps, at most 1000 written and at most 1000 after repeats. ..." The source is `schema.ts` `SIM_INPUT_BOUNDS.steps` (`bound(0, 1000)`) and the written and expanded checks in `checkBuildOrder`.
- openapi.json, the six repeat descriptions: "...and the 1000-step cap counts the steps after repeats." The source is `schema.ts`, where the expanded check compares `expandedStepCount` against `max`.
- openapi.json, the save operations: "The saved record is over 262144 bytes." and "a body over the 512 kb body limit is a 413 with a plain-text body." The sources are `saved-builds.ts` `SAVED_BUILD_MAX_BYTES` and the routes' `sizeLimit: '512kb'`. `aoe4-request-caps-contract.spec.ts` checks both.
- openapi.json, the 413 examples: "saved build: 270370 bytes, more than 262144". The source is `saved-builds.test.ts`:'give the 413 examples the byte count ...', which recomputes it.
- `docs/aoe4-build-order.md`: the bounds table reads 100,000 chars and 1000 steps, and the cap sentences read 1000 written / 1000 after repeats. The source is `SIM_INPUT_BOUNDS`.
- `docs/aoe4-build-order-format.md`: "steps: 1001 steps after repeats, more than 1000", the "100,000-char cap" node, and "at most 1000 steps". The sources are the `schema.ts` expanded-cap message format and `SIM_INPUT_BOUNDS`.
- The comment in `aoe4-simulate-api-issue-shape.spec.ts`: "The paste-text cap is the page-side conversion's". The source is `text-to-build.ts`, where `textToBuildOrder` checks `maxChars`; the simulate route takes no text.

## Pinned outputs

- The OpenAPI 413 example byte count is 270370. Inputs: the request example order plus a source of 90000 € characters. Test: `saved-builds.test.ts`:'give the 413 examples the byte count of the request example order with a 90000 three-byte source'.

## Mutation checks

Item list: `at fbb88482fc54162472e91b0f8bbfbde3a1c2f127 7fa8bd7d8f296eb4`. I re-ran it at the final tip and got the same hash.

Earlier breaks ran at fbbc96f (item hash f56ae044c80c4c61). The only test change since is `saved-builds.test.ts`: the fixture-only guard `expect(json.length).toBeLessThanOrEqual(...)` is deleted, because no production break can fail it. All saved-builds breaks (V1 to V10) were re-run at fbb8848 against the new line numbers. No other item's line or text changed.

Where the checks ran:
- All breaks ran in the `mutate-SGS-243` scratch, created with `checkout.sh scratch "$PROJECT_DIR" mutate-SGS-243 <branch> <branch>`.
- Provisioning was `bash $FACTORY_DIR/bin/link-node-modules.sh . && npm run acceptance:setup`, run through `run.sh`.
- Each break was reset with `git checkout -- .`, and `git status` was confirmed clean after it.
- `tree-record.sh` on the task checkout gave an empty status listing and `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` before the breaks and the same after. The two match.

In the table, C/H/P/S/T/V/A are break ids. Claim rows are marked "claim".

| Item | Break (file:line, change) | Alternative | Failing assertion |
|---|---|---|---|
| builds-api-contract.spec.ts:27 test | openapi.json version → 2.9.0 | | builds-api-contract.spec.ts:28 |
| claim :27 "documents exactly the route files" | new pages/api/aoe4-build-order/extra.ts | | builds-api-contract.spec.ts:29 |
| builds-api-contract.spec.ts:28 | openapi.json version → 2.9.0 | | :28 |
| builds-api-contract.spec.ts:46 | openapi.json save description 512 kb → 128 kb | | :46 |
| builds-api.spec.ts:80 | spec source → 200_000 € (fixture guard) | | :80 |
| builds-api.spec.ts:86 test | builds/index.ts:9 sizeLimit → 1mb | | builds-api.spec.ts:88 |
| claim :86 "gives 413" | builds/index.ts:9 sizeLimit → 1mb | | :88 |
| claim :86 "plain-text body" | 1mb plus a handler JSON 413 | JSON 413 | :90 |
| gathered-resources.spec.ts:67 test | version → 2.9.0 | | gathered-resources.spec.ts:69 |
| claim :67 "closed SimulationResult" | additionalProperties true | | :70 |
| claim :67 "documented required" | drop gathered from required | | :71 |
| claim :67 "at version 2.10.0" | version → 2.9.0 | | :69 |
| gathered-resources.spec.ts:69 | version → 2.9.0 | | :69 |
| named-builds-api-contract.spec.ts:30 test | version → 2.9.0 | | :31 |
| claim :30 "version 2.10.0" | version → 2.9.0 | | :31 |
| claim :30 "has both named-builds paths" | rename the {id} path | | :33 |
| claim :30 "operationId non-empty" | empty operationId | | :35 |
| claim :30 "unique" | duplicate operationId | | :36 |
| named-builds-api-contract.spec.ts:31 | version → 2.9.0 | | :31 |
| named-builds-api.spec.ts:82 test | [id].ts sizeLimit → 1mb | | named-builds-api.spec.ts:85 |
| claim :82 "gives 413" | [id].ts sizeLimit → 1mb | | :85 |
| claim :82 "plain-text body" | 1mb plus a JSON 413 | JSON 413 | :87 |
| named-builds-create.spec.ts:36 test | named-builds/index.ts sizeLimit → 1mb | | named-builds-create.spec.ts:39 |
| request-caps-contract.spec.ts:28 test | repeat sentence → 200-step | | request-caps-contract.spec.ts:35 |
| claim :28 "names SIM_INPUT_BOUNDS.steps.max" | repeat sentence → 200-step | | :35 |
| claim :28 "the repeat descriptions included" | repeat sentence reworded "cap of 1000 steps" | | :33 |
| claim :28 "every description" | BuildOrder steps description → "The steps." | | :34 |
| request-caps-contract.spec.ts:33 | repeat sentence reworded | | :33 |
| request-caps-contract.spec.ts:34 | steps description → "The steps." | | :34 |
| request-caps-contract.spec.ts:35 | repeat sentence → 200-step | | :35 |
| request-caps-contract.spec.ts:39 test | named "over 262144 bytes" → "too large" | | :43 |
| claim :39 "states the saved-build byte cap" | builds "over 262144" → 65536 | | :45 |
| claim :39 "its route's body limit" | builds/index.ts sizeLimit → 256kb | | :46 |
| request-caps-contract.spec.ts:43 | "over 262144 bytes" → "too large" | | :43 |
| request-caps-contract.spec.ts:44 | drop "512 kb" from the builds statements | | :44 |
| request-caps-contract.spec.ts:45 | "over 262144" → 65536 | | :45 |
| request-caps-contract.spec.ts:46 | builds sizeLimit → 256kb | | :46 |
| request-caps-contract.spec.ts:50 test | example key error → message | | :52 |
| claim :50 "a byte count over SAVED_BUILD_MAX_BYTES" | example bytes → 200000 | | :56 |
| claim :50 "and that cap" | example cap → 65536 | | :55 |
| request-caps-contract.spec.ts:52 | example key error → message | | :52 |
| request-caps-contract.spec.ts:55 | example cap → 65536 | | :55 |
| request-caps-contract.spec.ts:56 | example bytes → 200000 | | :56 |
| simulate-api-edges.spec.ts:170 test | schema.ts written cap `>` → `>=` | | helpers okBody :31 via simulate-api-edges.spec.ts:172 |
| claim :170 "exactly the step cap of steps" | the route slices steps to 200 | | :173 |
| simulate-api-edges.spec.ts:173 | the route slices steps to 200 | | :173 |
| simulate-api-issue-shape.spec.ts:13 test | version → 2.9.0 | | :16 |
| claim :13 "suggestion optional" | suggestion required | | :15 |
| claim :13 "string property" | suggestion type integer | | :14 |
| claim :13 "version is 2.10.0" | version → 2.9.0 | | :16 |
| simulate-api-issue-shape.spec.ts:16 | version → 2.9.0 | | :16 |
| repeat-checks.spec.ts:80 test | schema.ts expanded cap `>` → `>=` | | helpers.ts:86 via repeat-checks.spec.ts:81 |
| claim :80 "exactly the step cap" | the route slices steps to 200 | | :82 |
| repeat-checks.spec.ts:82 | the route slices steps to 200 | | :82 |
| repeat-checks.spec.ts:88 test | expanded cap → `> max + 1` | | rejectedIssues :24 via :89 |
| claim :88 "one out-of-range issue" | the code becomes invalid | | :90 |
| claim :88 "on steps with no step" | simulate.ts adds `step: 0` to out-of-range issues | | :90 |
| claim :88 "no line" | simulate.ts adds `line: 1` to out-of-range issues | | :90 |
| repeat-checks.spec.ts:90 | the code becomes invalid | | :90 |
| simulate-api.spec.ts:163 test | written and expanded caps → `> max + 1` | | expectIssues :39/:47 via simulate-api.spec.ts:166 |
| claim :163 "one step over the step cap" | the message drops the count | | :167 |
| simulate-api.spec.ts:167 | the message drops the count | | :167 |
| simulate-step-cap.spec.ts:18 test | the expanded cap `>` → `>=` | | :27 |
| claim :18 "at the step cap" | cap-test-helpers loop stops one short | | :19 |
| claim :18 "the longest duration" | the route ignores body.inputs | | :29 |
| claim :18 "answers 200" | the expanded cap `>=` | | :27 |
| claim :18 "every step" | the route slices steps to 200 | | :31 |
| claim :18 "within the ceiling" | a 5.5 s busy wait for over 500 steps | | :35 |
| simulate-step-cap.spec.ts:19 | the loop stops one short | | :19 |
| simulate-step-cap.spec.ts:20 | the helper strips reaction | | :20 |
| simulate-step-cap.spec.ts:21 | the block barracks loses repeat | | :21 |
| simulate-step-cap.spec.ts:22 | the helper skips produce steps | | :22 |
| simulate-step-cap.spec.ts:27 | the expanded cap `>=` | | :27 |
| simulate-step-cap.spec.ts:29 | the route ignores body.inputs | | :29 |
| simulate-step-cap.spec.ts:31 | the route slices steps to 200 | | :31 |
| simulate-step-cap.spec.ts:33 | waitSeconds becomes 0 | | :33 |
| simulate-step-cap.spec.ts:34 | startedAt null → 0 | | :34 |
| simulate-step-cap.spec.ts:35 | 5.5 s busy wait | | :35 |
| step-cap-saves.spec.ts:22 test | SAVED_BUILD_MAX_BYTES → 150_000 | | :26 |
| claim :22 "the worst-case build" | worstCaseBuild with max−1 steps | | :23 |
| claim :22 "answers 201" | SAVED_BUILD_MAX_BYTES → 150_000 | | :26 |
| claim :22 "GET returns it unchanged" | saved-builds.ts durationSeconds −1 | | :29 |
| step-cap-saves.spec.ts:23 | max−1 steps | | :23 |
| step-cap-saves.spec.ts:24 | name one character short | | :24 |
| step-cap-saves.spec.ts:26 | cap → 150_000 | | :26 |
| step-cap-saves.spec.ts:28 | builds-routes.ts read 404s a stored build | | :28 |
| step-cap-saves.spec.ts:29 | durationSeconds −1 | | :29 |
| step-cap-saves.spec.ts:32 test | named-builds-routes 413 over 150_000 | | :34 |
| claim :32 "answers 201" | named 413 over 150_000 | | :34 |
| claim :32 "GET returns it unchanged" | named create stores durationSeconds −1 | | :38 |
| step-cap-saves.spec.ts:34 | named 413 over 150_000 | | :34 |
| step-cap-saves.spec.ts:37 | builds-routes.ts named read returns 404 | | :37 |
| step-cap-saves.spec.ts:38 | named durationSeconds −1 | | :38 |
| step-cap-saves.spec.ts:51 test (POST builds) | builds sizeLimit → 200kb | | :53 |
| step-cap-saves.spec.ts:51 test (POST named-builds) | named-builds/index.ts sizeLimit → 200kb | | :53 |
| step-cap-saves.spec.ts:51 test (PUT) | [id].ts sizeLimit → 200kb | | :53 |
| claim :51 "a record over the byte cap" | SAVED_BUILD_MAX_BYTES → 524_280 | | :54 |
| claim :51 "with a JSON 413" | saved-builds.ts check `bytes > 2 * cap` | | :56 |
| claim :51 "JSON 413" (error body) | the error names the cap as the byte count | | :59 |
| claim :51 "a body over its limit with a plain-text 413" | builds sizeLimit `'2mb' /* '512kb' */` | | :61 |
| claim :51 "plain-text" | that plus a handler JSON 413 | JSON 413 | :63 |
| step-cap-saves.spec.ts:53 | builds sizeLimit → 200kb | | :53 |
| step-cap-saves.spec.ts:54 | SAVED_BUILD_MAX_BYTES → 524_280 | | :54 |
| step-cap-saves.spec.ts:56 | `bytes > 2 * cap` | | :56 |
| step-cap-saves.spec.ts:59 | the error names the cap as bytes | | :59 |
| step-cap-saves.spec.ts:61 | sizeLimit `'2mb' /* '512kb' */` | | :61 |
| step-cap-saves.spec.ts:63 | that plus a JSON 413 | JSON 413 | :63 |
| cap-test-helpers.test.ts:71 test | the helper builds max−1 steps | | :72 |
| claim :71 "the step cap of written steps" | max−1 steps | | :72 |
| claim :71 "passes the check" | start split total+1 | | :73 |
| cap-test-helpers.test.ts:72 | max−1 steps | | :72 |
| cap-test-helpers.test.ts:73 | start total+1 | | :73 |
| cap-test-helpers.test.ts:76 test | drop the first node | | :77 |
| claim :76 "every node ref" | drop the first node | | :77 |
| claim :76 "a rally" | drop the rally | | :78 |
| cap-test-helpers.test.ts:77 | drop the first node | | :77 |
| cap-test-helpers.test.ts:78 | drop the rally | | :78 |
| cap-test-helpers.test.ts:81 test | schema textChars → 90000 | | :83 |
| claim :81 "within the text cap" | textChars → 90000 | | :83 |
| claim :81 "converts it back with no issue" | parse-text.ts formats `walk 60 s` | | :84 |
| cap-test-helpers.test.ts:83 | textChars → 90000 | | :83 |
| cap-test-helpers.test.ts:84 | `walk 60 s` | | :84 |
| cap-test-helpers.test.ts:89 test | rally on non-villager steps | | :94 |
| claim :89 "valid" | rally on non-villager steps | | :94 |
| claim :89 "longest" | node chosen shortest | shortest node | :95 |
| claim :89 "any trigger" | drop the depleted triggers | | :95 |
| claim :89 "any action" | drop the build candidates | | :95 |
| cap-test-helpers.test.ts:94 | rally on non-villager steps | | :94 |
| cap-test-helpers.test.ts:95 | node chosen shortest | | :95 |
| cap-test-helpers.test.ts:100 test | startVillagerTotal +20 | | :102 |
| claim :100 "of any start" (enumeration bound) | startVillagerTotal +20 | | :102 |
| claim :100 "passes the check" | start split total+1 | | :109 |
| claim :100 "the longest start line" | rally chosen shortest | shortest rally | :110 |
| cap-test-helpers.test.ts:102 | startVillagerTotal +20 | | :102 |
| cap-test-helpers.test.ts:109 | split total+1 | | :109 |
| cap-test-helpers.test.ts:110 | rally chosen shortest | | :110 |
| parse-text.acceptance.test.ts:155 test | parse-text.ts drops steps.push | | :161 |
| claim :155 "valid lines" | drops steps.push | | :161 |
| claim :155 "one non-matching line" (dash run) | skip `a-a-` lines | | :163 |
| claim :155 "one non-matching line" (id#) | skip `#111` lines | | :164 |
| claim :155 "quickly" | a 150 ms busy wait over 50k chars | | :165 |
| parse-text.acceptance.test.ts:161 | drops steps.push | | :161 |
| parse-text.acceptance.test.ts:163 | skip `a-a-` | | :163 |
| parse-text.acceptance.test.ts:164 | skip `#111` | | :164 |
| parse-text.test.ts:702 test | drops steps.push | | :705 |
| claim :702 "valid paste" | drops steps.push | | :705 |
| claim :702 "quickly" | a 1100 ms busy wait | | :706 |
| parse-text.test.ts:710 row | skip a long `aaaa…!` token | | `issues()` throw :18 via :715 |
| parse-text.test.ts:711 row | skip `a-a-` | | :18 via :715 |
| parse-text.test.ts:712 row | skip `@111` | | :18 via :715 |
| parse-text.test.ts:713 row | skip `xxxx` | | :18 via :715 |
| saved-builds.test.ts:175 | the message cap → 65536 | | :175 |
| saved-builds.test.ts:279 | SAVED_BUILD_MAX_BYTES → 150_000 | | :279 via :288 |
| saved-builds.test.ts:284 test | cap → 150_000 | | :279 via :288 |
| claim :284 "accepts" | cap → 150_000 | | :279 via :288 |
| claim :284 "the worst-case build" | max−1 steps | | :285 |
| claim :284 "name at the cap" | name one short | | :286 |
| claim :284 "no source" | the helper adds `source: ''` | | :287 |
| claim :284 "within the byte cap" | constant 150_000 with the check kept at 262_144 | | :289 |
| saved-builds.test.ts:285 | max−1 steps | | :285 |
| saved-builds.test.ts:286 | name one short | | :286 |
| saved-builds.test.ts:287 | `source: ''` | | :287 |
| saved-builds.test.ts:289 | constant 150_000, check 262_144 | | :289 |
| saved-builds.test.ts:292 test | saved-builds.ts:147 `bytes = json.length` | count characters | :298 |
| claim :292 "answers 413 by UTF-8 bytes" | `bytes = json.length` | count characters | :298 |
| claim :292 "but not its characters" | `bytes = json.length` | count characters | :298 |
| claim :292 "pushes its bytes over the cap" | saved-builds.ts:146 json + 12 spaces | | :297 |
| saved-builds.test.ts:297 | json + 12 spaces | | :297 |
| saved-builds.test.ts:298 | `bytes = json.length` | count characters | :298 |
| saved-builds.test.ts:333 test | openapi.json first example → 270373 | | :338 |
| schema.test.ts:106 test | written cap `>=` | | :107 |
| claim :106 "at the steps bound" (at) | `>=` | | :107 |
| claim :106 "caps" (one over) | `> max + 1` | | :108 |
| schema.test.ts:107 | `>=` | | :107 |
| schema.test.ts:108 | `> max + 1` | | :108 |
| schema.test.ts:469 test | message "over" | | :470 |
| claim :469 "only the step cap" | also check each step over the cap | | onlyIssue :40 via :470 |
| claim :469 "steps over the cap are also bad" | also check each step over the cap | | :40 via :470 |
| schema.test.ts:470 | message "over" | | :470 |
| schema.test.ts:530 test | expanded `>=` | | :531 |
| claim :530 "written steps at the cap that expand to the cap" | expanded `>=` | | :531 |
| claim :530 "expand to the cap" (repeat 100) | repeat.ts counts repeats +1 | | :532 |
| claim :530 "caps an expansion of one more" | `> max + 1` | | :534 |
| schema.test.ts:531 | `>=` | | :531 |
| schema.test.ts:532 | repeats +1 | | :532 |
| schema.test.ts:534 | `> max + 1` | | :534 |
| schema.test.ts:542 | ORDER_KEYS reordered | | :542 |
| schema.test.ts:547 | skip start when over the cap | | :547 |
| schema.test.ts:551 | the expanded check ignores failed steps | | :551 |
| schema.test.ts:552 | skipWholeOrderRules ignored | | :552 |
| schema.test.ts:555 test | written `> max + 1` | | :556 |
| claim :555 "more than the cap are written" | `> max + 1` | | :556 |
| schema.test.ts:556 | `> max + 1` | | :556 |
| simulate-step-cap.test.ts:30 test | helper drops a step at 1000 | | :34 |
| claim :30 "passes the check" | produce from stable | | :35 |
| claim :30 "with its steps after repeats" | drop a step at 1000 | | :34 |
| claim :30 "holds reaction" | strip reaction | | :36 |
| claim :30 "repeated build" | barracks without repeat | | :37 |
| claim :30 "produce steps" | skip produce | | :38 |
| simulate-step-cap.test.ts:31 row (full) | drop a step only when the request is 1000 | | :34 (full row only) |
| simulate-step-cap.test.ts:32 row (cut) | add a pause only when the request is 200 | | :34 (cut row only) |
| simulate-step-cap.test.ts:34 | drop a step at 1000 | | :34 |
| simulate-step-cap.test.ts:35 | produce from stable | | :35 |
| simulate-step-cap.test.ts:36 | strip reaction | | :36 |
| simulate-step-cap.test.ts:37 | barracks without repeat | | :37 |
| simulate-step-cap.test.ts:38 | skip produce | | :38 |
| simulate-step-cap.test.ts:41 test | simulate.ts filters every step per offer (quadratic), ratio 7.19 | quadratic | :43 |
| claim :41 "at most the step ratio" | quadratic per-step scan | quadratic | :43 |
| simulate-step-cap.test.ts:43 | quadratic scan | quadratic | :43 |
| simulate-step-cap.test.ts:46 test | durationSeconds +1 per run | | :48 |
| claim :46 "same result twice" | durationSeconds +1 per run | | :48 |
| claim :46 "never a negative stock" | engine-common affords anything without clamping | | test-helpers.ts:78 (noneNegative) via :49 |
| simulate-step-cap.test.ts:48 | durationSeconds +1 | | :48 |
| text-to-build.test.ts:77 | written `> max + 1` | | :77 |
| text-to-build.test.ts:78 | parse-text.ts line numbers +2 after index 3 | | :78 |
| text-to-build.test.ts:104 test | text-to-build.ts `>=` maxChars | | :107 |

Note: S13, a bounds-table break at schema.test.ts:1045, also failed at :1045. That row is not in the item list.

## Codegen, build, lint

- Codegen: not set in REPO.md.
- Build: `next build` passes, at 4c3cf67. Later commits change tests only.
- Lint: `npx tsc --noEmit && npm run lint:dup` gives 0 errors and 0 clones, at the tip.
- Every acceptance spec I added or edited ran alone (results above).

## Invariant check

- Caps are enforced at the bound: checked by the step, text and byte cap tests and their mutation rows.
- The constants live in code, and the OpenAPI and doc numbers equal them: `aoe4-request-caps-contract.spec.ts`.
- No negative stock at the cap: `simulate-step-cap.test.ts`, noneNegative.
- Deterministic simulation: the same test.
- Simulation logic is unchanged; no engine file is in the diff.

## Unverified assumptions

None added.

## Defects fixed in code this ticket adds or changes

None found.

## Out-of-scope findings

- Stale `mutbatch.py` and `mutdrive.py` scratch files from another ticket sit in `$FACTORY_DIR`. They are not part of this diff.

## Verdict

verdict: needs_review
tip: fbb88482fc54162472e91b0f8bbfbde3a1c2f127
