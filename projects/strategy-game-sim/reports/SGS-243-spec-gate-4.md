# SGS-243 spec gate (report 4)

Read at origin/main (fetched). Depends-on SGS-239, SGS-241 and SGS-242 have no branch and are not integrated; I read
the SGS-241 ticket for the record shape (`dataPatch` last key, 2.9.0). ticket-lint: 0 errors, 1 warning (criterion 8,
review-only). Judged: criterion 8 is about doc prose, which a reviewer may confirm, and `openapi.json` is covered by the
contract-spec criterion 7, so the warning stands as accepted.

## Notes

- The re-spec 1 gaps from report 2 are closed: worst-case build and simulate build are defined (Scope 2, 6), the six
  `repeat` descriptions (openapi lines 4857..5100) are in Scope 7 with a contract-spec criterion, and
  `aoe4-build-order-client-check.spec.ts:65` and the `aoe4-simulate-api.spec.ts:121` removed-text row are in Scope 9.
- Searched the unit and acceptance tests and the docs for the changed values (200/201 steps, 20000/20001, 65536,
  128 kb, 2.8.0). Every site found is in Scope 8 or 9: `schema.test.ts` (104-106, 468, 481-554, 1023, 1042),
  `text-to-build.test.ts` (102-112), `saved-builds.test.ts` (169, 227-228), `parse-text*.test.ts`,
  `aoe4-simulate-api-edges.spec.ts:169`, `aoe4-simulate-api-repeat-checks.spec.ts:77-86`,
  `aoe4-simulate-api.spec.ts:162,121`, the three `200 * 1024` filler specs, `aoe4-builds-api-contract.spec.ts:46`, the
  `2.8.0` pins, and the two doc files and two spec comments. `schema.test.ts:1042` already pins the whole
  `SIM_INPUT_BOUNDS` table, so criterion 2 is that test updated, not a new guess. No stale doc outside Scope 8 found.
  `aoe4-simulate-api-edges.spec.ts:228` (`[200, 100]`) is an issue-count case, not the step cap; it stays.
- Item 13: Chore type is covered by the PROJECT.md decision "(standalone chore) stays a Chore" (owner 2026-11-18).
  Items 7, 9, 12, 14, 17 clean; Risk `high` is right (a bound enforcing S3). Names quoted from code (`runInstant`,
  `offerSteps`, `offerReactions`, `waitingOn`, `reaction`, `roundTripIssues`, `formatStart`, the three 128kb routes, the
  16kb build-set routes) exist at the base. The simulate route sets no `sizeLimit`.
- Criterion 7's contract spec must tell a step-cap sentence from the `1..200` range in the same `repeat` description;
  it can key on the "-step cap" / "after repeats" wording. Left to the implementer.
- The record bytes are measured on the record; a request body can be larger than its record (whitespace, key order), and
  the body limit only has to clear the cap. The old 128 kb versus 64 kb ratio gave headroom; keep a comparable margin
  when choosing the limit.

## Spec gaps

- Scope 2 (worst-case build, `start` line) / criterion 3 - "every node ref given a villager count at its bound" cannot pass `checkBuildOrder`: `start.villagers` must sum to the catalog's start total (`schema.ts:507-509`, "start.villagers sums to N, the civ starts with 6"), so a count of 200 on any ref is rejected and the worst-case build the criteria require to pass the check would not exist; the implementer would guess a count pattern - state the start rule as: every `NODE_REFS` entry present in `start.villagers` (`formatStart` prints zero counts too), counts that sum to the catalog's start total, plus a rally, measured as the longest `formatStart` line over those. [mechanical]
- Scope 6 / criterion 6 (high-risk hotspot: the S3 time decision) - "slow enough that S3 would not hold" has no threshold, and the test's time bound is "set from the measured time with headroom", so the bound comes from the same run it checks and any speed passes; two implementers stop at different points and a superlinear regression (the `offerReactions` scan per instant) is not caught by a test that fails when the logic breaks - state the rule: a fixed ceiling for the worst-case simulate request (tied to the deployed function's time limit, recorded in the report), and a scaling check in the test that runs the worst-case build at 200 and 1000 steps after repeats and fails when time(1000) exceeds a stated multiple of time(200) (linear is 5x; name the allowed factor), so a quadratic change fails it; the stop-and-report condition is the ceiling or the factor being exceeded.

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=1
