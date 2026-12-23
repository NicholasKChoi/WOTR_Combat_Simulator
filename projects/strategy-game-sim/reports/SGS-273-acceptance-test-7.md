# SGS-273 acceptance-test 7

Branch `sgs-273-set-listing-api`, task checkout `worktrees/sgs-273-set-listing-api`. Reviewed tip 6626b6c; new tip 4b9bb90ae70f9f665f31ea8916a55fc1068d5756 (one test file added).

## Already covered (not duplicated)

The implementer's `acceptance/aoe4-build-sets-list.spec.ts` (create, list by set name, member civ, no-match, no secret fields, `BuildSetListResponse` validity) and `acceptance/aoe4-build-sets-api-contract.spec.ts` (list 200, the three 400 examples, 429 with Retry-After and create still working, operation and status documentation, DELETE on the collection gives 405 `GET, POST`) cover those criteria through the real routes. I wrote tests only for what they leave out.

## Tests written

New file `acceptance/aoe4-build-sets-list-paging.spec.ts` (3 tests, API only, file store, unique client per test):

- Paging by cursor over a filtered list: 21 matching sets (plus 2 newer non-matching decoys), page one holds 20 with `nextCursor` "20", page two holds 1 with `nextCursor: null`, every created id appears once, the order is `updatedAt` descending then `id` ascending, and a cursor past the end gives `sets: []`, `nextCursor: null`. Pins the cursor indexing the filtered list.
- `q` matches a member name separately from the set name, and a `q` of only spaces filters nothing.
- PUT on the collection is 405 with `Allow: GET, POST`.

## Results

Harness ran (`run-command.py`, Chromium via `npm run acceptance:setup`, Playwright starts its own `next dev`). All pass: the new spec, `aoe4-build-sets-list.spec.ts` and `aoe4-build-sets-api-contract.spec.ts` (23 passed in the final run); an earlier run of those plus `aoe4-build-sets.spec.ts` was 77 passed. `npx tsc --noEmit` and `npm run lint:dup` clean. Commit 4b9bb90ae70f9f665f31ea8916a55fc1068d5756.

Skipped tests: none in the runs.

## Mutation checks

Run in scratch `mutate-SGS-273` (branch checked out, my spec committed there, `link-node-modules.sh` and `npm run acceptance:setup` as provisioning); each break reset with `git checkout -- <file>` and `git diff --exit-code` before the next; scratch removed afterwards. `tree-record.py` of the task checkout before the scratch listed only the new spec, hash 037a5662...; after it lists the same file with hash 062bd2ca.... The two differ only because I edited my own new spec (added the decoy sets) between the two records; no other file changed (status listing identical).

- `build-set-list.ts` `matches`, member-name branch replaced by `false`: failed "q matches a member name..." on the member-name `toEqual`.
- `build-set-list.ts` `listBuildSets`, filter applied after slicing the unfiltered list (the rejected alternative to cursor-into-filtered-list): failed the paging test `toHaveLength(20)` on page one.
- `build-set-list.ts` `newestFirst`, `updatedAt` ascending: failed the paging test's order assertion (and the member-name test's containment).
- `build-set-list.ts` query schema `.trim()` removed (the rejected alternative to a trimmed `q`): failed the spaces assertion in the second test.
- `build-sets-routes.ts:82` Allow list `['POST']`: failed the 405 test on `GET, POST`.
- `build-set-list.ts` cursor clamped to the last page (past-end alternative): failed the paging test's `sets: []` assertion.
- `build-set-list.ts` `kept.slice(0, PAGE_SIZE)` (cursor ignored): failed the paging test page-two length (expected 1, received 20).

An earlier draft without decoy sets survived a "next page counts unfiltered sets" break; I added the decoys and replaced that break with the filter-after-paging one above. The id tiebreak of the sort is not exercised here (the shared file store gives distinct millisecond `updatedAt` values); the implementer's unit tests pin it.

## Failures

None.

## Criteria not expressible in this harness

The Playwright file store cannot make a stored set unreadable or throw from the store, and the 60 s cache, its clear on create and PUT, and the in-flight fill rule cannot be driven at a controlled clock over HTTP. Those criteria (read failures, 503, scan cap, cache, stale fill, ids across envs and the Blob store) rest on the implementer's unit tests, which review read.

## Verdict
verdict: PASS
tip: 4b9bb90ae70f9f665f31ea8916a55fc1068d5756
