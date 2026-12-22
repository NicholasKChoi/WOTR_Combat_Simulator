# SGS-266 acceptance-test report

Branch `sgs-266-wing-age-up`, task checkout `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/worktrees/sgs-266-wing-age-up`. Reviewed tip `106b7d6`; tests committed on top; new tip `ff9a156d817939c3103c8f7c1c6bb11ee622a7ad`. No production file edited.

## Tests written

One new file, `acceptance/aoe4-abbasid-wing-age-up.spec.ts`, through the real `/api/aoe4-build-order/simulate` route. Every response is validated against `SimulationResult`. The existing specs the diff edited already cover a single Dark Age wing advancing to Feudal, the 200 and schema check for each wing, and the version and enum text. I did not duplicate those.

- Two different wings researched in a row each advance one age at their own completion. `ages` and the `age-up` markers (Feudal, Castle) sit at each wing's completion instant.
- A step that needs an age 2 building (`archery-range`) starts at the wing's completion instant, not earlier.
- The age wait of that step names the wing in research: `{ kind: 'age', age: 2, landmark: { baseId: 'economic-wing', name: 'Economic Wing' } }`, with seconds greater than 0.
- The same wing twice answers 400 with exactly one issue, `invalid` on the second step (already researched).
- Four wings in a row reach age 4 and advance nothing after that: `ages` is `[1,2,3,4]`, the age 4 entry is stamped at the third wing's completion, and there are exactly 3 `age-up` markers.
- Research notes, four rows:
  - economic, military and culture wings each give exactly one `tech-effect-ignored` note, severity `debug`, `properties` `['hitpoints']`.
  - the administration wing gives exactly one `tech-effect-unmodeled` note.

## Results

- The harness ran: `link-node-modules.sh` plus `npm run acceptance:setup`, then Playwright starting its own `next dev`.
- New spec: 9 of 9 passed.
- Combined run of the new spec, `aoe4-abbasid-api`, `aoe4-abbasid-documented-api`, `aoe4-abbasid-shipped-build` and `aoe4-simulate-api-contract`: 102 of 102 passed.
- `npx tsc --noEmit` and `npm run lint:dup` are clean (0 clones).
- Skipped tests: none in the runs above.

## Mutation checks

All breaks ran in the `mutate-266` scratch, provisioned with `link-node-modules.sh` and `npm run acceptance:setup` and removed afterward. Each break was reset with `git checkout -- <file>` followed by `git diff --exit-code`.

- `tree-record.sh` on the task checkout before and after (clean tree, tests committed): `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. The status listing was empty both times.
- The second commit only deleted assertions in the spec file. The tracked diff and untracked set were still empty, so the hash is unchanged.

Breaks and the check each one failed:

1. `research.ts:24`, the age-up advance disabled with `false &&`. The two-wings test failed on its `ages` equality (age 2 and 3 entries missing). The age 2 building test failed (`range.startedAt` was null, expected 1180). The last-age test failed on its `ages` equality.
2. `research.ts:24`, the `state.age < LAST_AGE` guard removed. The last-age test failed with a 500 (`advanceAge: age 4 is already the last age`) at the 200 status check.
3. `research.ts:24` guard removed and the `age-up.ts` throw removed, with `state.age` clamped (`Math.min`). The last-age test failed on `ages` (extra age 4 entry).
4. Same as 3 but `ages` pushed only below the last age and the marker still pushed. The last-age test failed on `ageUps` length (4, expected 3).
5. `age-up.ts` `reachedAt` set to `state.time + 1`. The two-wings test failed on `ages` (1181 against 1180). The last-age test failed on its `reachedAt` equality (1381 against 1380).
6. `age-up.ts` marker time set to `state.time + 1`. The two-wings test failed on the markers (`at` 1181 against 1180).
7. `wait-detail.ts` `nextLandmark` searching only buildings (the techs source removed). The age wait test failed (`landmark` null, expected Economic Wing).
8. `research.ts` `researchNotes`, `properties: []` in place of `support.properties`. The economic, military and culture rows failed on `properties`.
9. `research.ts:124` severity `info` and `research.ts:129` code `tech-effect-ignored` in the unmodeled branch. The three ignored rows failed on severity. The administration row failed on its code.
10. `schema.ts` `crossStepProblems`, the already-researched issue removed. The same-wing-twice test failed (status 200, expected 400).
11. Rejected alternative: the age advanced when the wing is paid for (research start) instead of when it completes, moved to `researchHandler`. The two-wings test failed (`reachedAt` 1080 against 1180). The age 2 building test failed (`range.startedAt` 1080 against 1180). The age wait test failed (no age entry). The last-age test failed (`reachedAt` 1280 against 1380).

I deleted the following assertions because no break failed them on their own check. They had been added then dropped:
- the second wing's `startedAt` equal to the first's `completedAt`;
- the second wing's duration greater than 0;
- the last wing's `status` completed;
- `reachedAt` less than the last wing's `completedAt`.

## Not expressible in this harness

- The wing price at the new age's tier (a second wing paid at the age 2 tier). The route exposes no bank or paid amount, and a break to the price did not move any observable timing in a rich economy. The Vitest tests own it.
- The `entry.age === state.age` guard and `advanceAge` ordering relative to `onBuildingComplete` and `markCompleted`. These need edited game data or hooks, so they belong to the unit tests, not the route.
- The second wing starting exactly at the first's completion. In this economy it is limited by the House of Wisdom queue, and no break moved it.

## Failures

None.

## Out-of-scope findings

None.

## Verdict
verdict: PASS
tip: ff9a156d817939c3103c8f7c1c6bb11ee622a7ad
