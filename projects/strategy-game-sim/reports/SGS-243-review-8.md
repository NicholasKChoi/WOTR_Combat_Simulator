# SGS-243 review 8

- Ticket: SGS-243, "Raise the AoE4 build order step limit from 200 to 1000" (Chore, risk high, Milestone none)
- Branch `sgs-243-raise-build-step-limit-to-1000`, tip `fbb88482fc54162472e91b0f8bbfbde3a1c2f127`, base `origin/main` d1d700b (merge base equals origin/main)
- Mode: full review (first review of this ticket). Scratch: `worktrees/review-sgs-243-raise-build-step-limit-to-1000`.

## Blocking findings

1. `lib/aoe4-build-order/README.md:109` - convention (text) - The README's module map says it maps the code in the directory, and it lists every non-test `.ts` module there, with only `*.test.ts` / `*.acceptance.test.ts` left out ("Test files ... are not listed"). The new `lib/aoe4-build-order/cap-test-helpers.ts` is not a test file by that rule and is now the one module in the directory the map leaves out. I checked by looping over every non-test `.ts` file in the directory and looking for its name in the README. Its siblings `test-helpers.ts`, `route-test-support.ts` and `blob-fake-test-helpers.ts` are all in the "Test support" paragraph. Why it matters: CONTEXT.md names this module map as a surface the docs search covers, so the docs scanner or a maintainer would file the gap after merge. Direction: replace the paragraph at lines 109-111 with this exact text:
   "`test-helpers.ts`, `route-test-support.ts`, `blob-fake-test-helpers.ts`, `cap-test-helpers.ts` and `production-floors.ts` are used only by tests and acceptance specs: engine run helpers, route reply fakes, the in-memory Blob fake, the orders at the request caps (the build with the longest paste text and saved record, and a costly build for the simulate time limits), and the production floor checks for the prebuilt orders."
   The new text must keep these facts from the current paragraph: the four files it already names; that they are used only by tests and acceptance specs; and the descriptions "engine run helpers", "route reply fakes", "the in-memory Blob fake" and "the production floor checks for the prebuilt orders". I checked the replacement against the code. A grep shows `cap-test-helpers.ts` is imported only by `cap-test-helpers.test.ts`, `simulate-step-cap.test.ts`, `saved-builds.test.ts`, `acceptance/aoe4-simulate-step-cap.spec.ts` and `acceptance/aoe4-step-cap-saves.spec.ts`. Its header comment describes it as "the build whose paste text and saved record are the longest a valid order can have, and a costly build for the simulate time limits".

## Acceptance criteria

1. pass - The step cap holds written and after repeats. `schema.test.ts:106-108` checks `STEP_CAP` written steps pass and `STEP_CAP+1` fail with one issue naming the count and the cap. `:530-534` checks an expansion to the cap is accepted and one more is the "after repeats" issue. Neither test can pass if the cap stays at 200, because the bounds row `steps 0 1000 int` (`schema.test.ts:1025`) pins 1000. The expansion case built from `pauses(STEP_CAP-100)` plus `repeat: 100` fails if the after-repeats cap differs from the written cap.
2. pass - `keeps the request bounds` pins every `SIM_INPUT_BOUNDS` row. Only the `textChars` and `steps` rows changed, and every other row keeps its base value (diff of `schema.test.ts:1025-1026` and `schema.ts:36-37`).
3. pass - The worst-case build and its step and start checks pass:
   - `cap-test-helpers.test.ts:71-85`: the build has 1000 written steps and passes the check. Its start names every `NODE_REFS` entry and a rally. Its text is within `textChars.max` (96,137 chars against 100,000) and converts with no issue.
   - `:89-96`: an oracle over every trigger and every action/id combination, research included, shows the helper's step is the longest valid line.
   - `:100-111`: an exhaustive split enumeration shows no valid start gives a longer `formatStart` line.
   - The over-cap issue is in `text-to-build.test.ts:110-116`, and the parse-time bounds run at the max length (`parse-text.test.ts:702-717`, `parse-text.acceptance.test.ts:155-166`). The time bounds are unchanged.
4. pass - `saved-builds.test.ts:272-300`: the worst-case record is accepted. It has the widest name at its cap, the longest `dataPatch` and no source. It measures 181,927 bytes against the 262,144-byte cap. A three-byte source that pushes the bytes, but not the characters, over the cap is a 413 counted in UTF-8 bytes. The record test fails if the cap is set below the record.
5. pass (by reading; acceptance run is the implementer's record) - `acceptance/aoe4-step-cap-saves.spec.ts`:
   - POST builds and POST named-builds each answer 201 for the worst-case body, and GET returns it.
   - On all three save routes, a record over the cap and under the limit gets a JSON `BuildsError` 413, and a body over the limit gets a plain-text 413.
   - The body limit read from each route file is above `SAVED_BUILD_MAX_BYTES`.
6. pass (by reading; implementer's run: 427 ms against 5 s) - `acceptance/aoe4-simulate-step-cap.spec.ts`:
   - Before timing, it asserts the request holds 1000 steps after repeats, a reaction step, a build with `repeat` above 1, and produce steps.
   - It asserts a 200 response with 1000 result steps at 3600 s, a non-reaction step with a non-zero wait, and an unstarted reaction step.
   - It asserts the elapsed time is under 5,000 ms. The route is compiled by the `beforeAll` warm-up first.
7. pass - `simulate-step-cap.test.ts`:
   - The `it.each` test checks both builds' sizes, the `checkBuildOrder` result, and that each holds reaction, repeated-build and produce steps.
   - The ratio test takes the fastest of 5 runs after a warm-up for each build. Its bound is 5, and the measured ratio is 0.96.
   - The implementer's quadratic `offerReactions` mutation gave a ratio of 7.19 and failed the test.
   - At the base, the `checkBuildOrder` assertion fails.
8. pass - No existing assertion about simulation results, timings or warnings was edited (diff read file by file), and no engine file is in the diff.
9. pass (by reading) - `acceptance/aoe4-request-caps-contract.spec.ts`:
   - It walks every description in the document. It fails when a description naming the step cap gives a number other than `steps.max`, and it requires exactly 6 `repeat` hits plus the two step-count descriptions.
   - The byte-cap and body-limit statements of each save path must equal `SAVED_BUILD_MAX_BYTES` and the route file's `sizeLimit`.
   - Each of the three 413 examples must name the cap and a byte count over it.
   - `maxItems` stays under the existing bounds contract spec.
   - The version is 2.10.0 and every spec that pins it is updated. `saved-builds.test.ts:333` recomputes the 270370 example.
10. pass - Review read each changed sentence against the code:
    - `docs/aoe4-build-order.md` gives 100,000 chars / 1000 steps and the written-and-after-repeats sentences.
    - `docs/aoe4-build-order-format.md` gives `steps: 1001 steps after repeats, more than 1000`, matching the message format in `schema.ts`, plus the 100,000-char node and "at most 1000 steps".
    - A grep of both docs finds no 200-step, 20,000, 65536 or 128 kb statement left.
    - Neither doc states the saved-build byte cap or body limit as a number.
11. pass - Chore: every edited pre-existing assertion pins one of the changed limits (step cap, text cap, byte cap, body limit, `info.version`) or is a test rename. The rest are a comment-only edit (`aoe4-simulate-api-checks.spec.ts`, `aoe4-simulate-api-issue-shape.spec.ts`) and a fixture resized to the cap (`route-test-support.ts` `bigSource`). The implementer's report lists every edited test.
12. pass - No INVARIANTS.md regressions (below).

## Invariants touched

- S3 (every simulation request is bounded): holds. Every cap is still checked before work starts: the step cap in `checkBuildOrder` (`schema.ts:476`, `:581`), the text cap in `textToBuildOrder` (`text-to-build.ts:20`), and the byte cap in `checkSaveBuildRequest` (`saved-builds.ts:148`). The body limits stay above the byte cap. Measured costs at the new cap are a route time of 427 ms and a unit ratio of 0.96.
- A1: holds. The caps are literals in `SIM_INPUT_BOUNDS` and `SAVED_BUILD_MAX_BYTES`, not data, and the `SIM_INPUT_BOUNDS` doc comment ("the 200 caps are fixed here...") stays true of the remaining 200-valued bounds.
- A2: holds. No engine change, and `simulate-step-cap.test.ts:46-50` asserts `noneNegative` at the cap.
- A3: holds. No engine change, and the same test asserts an identical result over two runs at the cap.
- `CROSS_STEP_RANK` (`schema.ts:603`) derives from `steps.max`, so issue sorting scales with the cap. The sort test (`schema.test.ts:540-543`) runs at the new cap.
- S1, S2, W*, H*: not touched.

## Mutation record check

- `mutation-items.sh` over `origin/main..HEAD` prints `at fbb88482fc54162472e91b0f8bbfbde3a1c2f127 7fa8bd7d8f296eb4`. The newest implementer report (`SGS-243-implementer-7.md`) quotes the same hash, so the record is not stale. No acceptance-test report exists for this ticket.
- Every item the script prints has a row whose failing `file:line` is the item's own assertion, or for a table row the test's own assertion reached through its helper (`parse-text.test.ts` rows fail in the `issues()` helper at `:18`, called from `:715`).
- The data-guard assertions fail on fixture or helper breaks: `aoe4-builds-api.spec.ts:80`, `aoe4-simulate-step-cap.spec.ts:19-22`, `aoe4-step-cap-saves.spec.ts:23-24`, `cap-test-helpers.test.ts:102`. These are the "first assert the condition" guards common.md asks for, which no production break can move, so I accepted them.

## Lint, build, tests

- `npx tsc --noEmit && npm run lint:dup` at the tip: tsc clean, jscpd found 0 clones in 219 files. The tests config matches the new `cap-test-helpers.ts` through `**/*test-helpers.ts`.
- `npx next build` at the tip passes.
- `npm test` at the tip: 113 files passed, 1 skipped; 3601 tests passed, 2 skipped (the pre-existing `BLOB_LIVE` skips). The timing tests (`parse-text.acceptance.test.ts`, 100 ms at 100,000 chars; `simulate-step-cap.test.ts`) passed under the full parallel suite.
- No acceptance specs were run (review rule). I judged acceptance coverage by reading the specs and the implementer's single-file runs.

## Bot reconciliation

- `REPO.md` `reviewBot.cli` and `rulesFile` are empty, so no bot ran and there was nothing to reconcile.

## UI inspection

- Not run. The diff changes no UI: no component, style or page file, only API route configs, lib constants, docs and tests. The `### Every diff` "load each touched page" step has no touched page.

## Non-blocking notes

- Some test names have claims without a separate claim row in the implementer record, though in each case the test row's own break already fails that claim on the item's own assertion:
  - `acceptance/aoe4-builds-api-contract.spec.ts:27`, the "is version 2.10.0" claim (test row: version to 2.9.0, fails `:28`).
  - `acceptance/aoe4-named-builds-create.spec.ts:36`, "a body over the 512 kb limit gives 413" (test row: sizeLimit to 1mb, fails `:39`).
  - `lib/aoe4-build-order/saved-builds.test.ts:333` (test row: example to 270373, fails `:338`).
  - `lib/aoe4-build-order/text-to-build.test.ts:104`, "accepts text of exactly the text cap" (test row: `>=` maxChars, fails `:107`).
  
  No claim is unchecked, so I did not raise a blocking finding. A later record should still give each named claim its own row.
- `acceptance/aoe4-step-cap-saves.spec.ts:42` (the POST builds sender) is a copy of `postBuildRaw` in `acceptance/helpers.ts:510`: a raw Buffer post with JSON Content-Type and `x-forwarded-for`. `postBuildRaw(request, data.toString(), from, WARM_UP_TIMEOUT_MS)` would reuse it. No raw POST helper exists for named-builds (`aoe4-named-builds-create.spec.ts:38` inlines one too), so the table shape is reasonable.
- `lib/aoe4-build-order/cap-test-helpers.ts`: `longest`, `widestNumber` and `widestName` are exported but used only inside the module.
- `simulate-step-cap.test.ts` ratio: the 1000-step build runs as fast as its 200-step cut (0.96). At 3600 s, per-instant work is dominated by the shared head and events, not the step walk. The quadratic mutation still separates the two cases clearly (7.19), so the test discriminates.

## Coverage

- Reviewed in full:
  - Every file in `git diff origin/main...HEAD` (33 files).
  - The consumers of `SIM_INPUT_BOUNDS.steps` / `textChars` (`schema.ts`, `text-to-build.ts`, `auto-run.ts`) and of `SAVED_BUILD_MAX_BYTES` (`saved-builds.ts`, `route-test-support.ts` and its users in `builds-routes.test.ts`).
  - The `bodyParser` configs of all five aoe4 routes (build-sets stay at 16 kb).
- Docs checked for stale caps: `docs/aoe4-build-order*.md`, `docs/api/openapi.json`, `lib/aoe4-build-order/README.md`, `ARCHITECTURE.md`, `README.md`, `data/aoe4-build-order/README.md`, `page-help.tsx`.
- Review checklist: ran "Every diff" (build; no page touched) and "AoE4 build order". Nothing was copied from another `lib/aoe4-build-order/` module, and the engine rules are unchanged, so the doc check is limited to the cap sentences above.
- Not reviewable here: the deployed function's real duration and memory (ticket's unverified assumption). Acceptance specs were judged by reading, not run.

## Required fixes

- [ ] lib/aoe4-build-order/README.md:109 - (text) Replace the "Test support" paragraph (lines 109-111) with exactly: "`test-helpers.ts`, `route-test-support.ts`, `blob-fake-test-helpers.ts`, `cap-test-helpers.ts` and `production-floors.ts` are used only by tests and acceptance specs: engine run helpers, route reply fakes, the in-memory Blob fake, the orders at the request caps (the build with the longest paste text and saved record, and a costly build for the simulate time limits), and the production floor checks for the prebuilt orders."

## Verdict

verdict: REQUEST_CHANGES
tip: fbb88482fc54162472e91b0f8bbfbde3a1c2f127
text-only: yes
