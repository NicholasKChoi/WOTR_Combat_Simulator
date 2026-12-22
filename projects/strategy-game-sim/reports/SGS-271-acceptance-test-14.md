# SGS-271 acceptance-test report (14)

Branch `sgs-271-eco-wing-2tc`, task checkout `worktrees/sgs-271-eco-wing-2tc`, tip `e2fffd6cb8a8377fca90adcc7936c6211eedbb34`.

## Tests written

None. The branch already adds `acceptance/aoe4-abbasid-wing.spec.ts` and edits `acceptance/aoe4-abbasid-shipped-build.spec.ts`. Between them they cover the ticket's browser and API criteria: build order, Feudal marker, `Age up` badge, the Dark Age control, and the simulate API result with a Feudal entry. I added nothing and committed nothing. The tip is unchanged and the tree is clean.

## Harness run

Each run was one `run.sh` command: `link-node-modules.sh` and `npm run acceptance:setup`, then `npm run acceptance -- <files>`. Playwright started its own `next dev`.

1. Ticket specs, 7 of 7 passed.
   - `aoe4-abbasid-shipped-build.spec.ts`, 5 tests:
     - Dark Age opening then Eco Wing 2TC, after every English build.
     - Eco Wing 2TC simulates past Feudal and returns a valid result with a Feudal entry in `ages`.
     - The 150 s Dark Age run passes with autoHouses on and with it off.
     - The same build named english is rejected.
   - `aoe4-abbasid-wing.spec.ts`, 2 tests:
     - Eco Wing 2TC runs as Abbasid, shows the Feudal chart marker and the `Age up` badge on the Economic Wing row.
     - Dark Age opening shows no age marker and no `Age up` badge.
2. Page specs the ticket lists, 258 of 258 passed in 3.0 min (`aoe4-build-order-from`, `aoe4-build-order-client-check`, `aoe4-save-open`, `aoe4-my-builds`, `aoe4-auto-run`, `aoe4-step-annotations`, `aoe4-build-sets`, `aoe4-page-search`, `aoe4-save-status`).
3. `lib/aoe4-build-order/builds.test.ts` (unit, the touched component): 78 of 78 passed.

## Skipped tests

None in these runs.

## Mutation checks

No test, row or assertion was added or changed by me, so no break was run and no `mutate-<id>` scratch was created. The implementer's mutation rows for this branch are recorded in `SGS-271-implementer-12.md`. Review 13 approved them.

## Failures

None.

## Criteria not expressible in this harness

None.

## Verdict
verdict: PASS
tip: e2fffd6cb8a8377fca90adcc7936c6211eedbb34
