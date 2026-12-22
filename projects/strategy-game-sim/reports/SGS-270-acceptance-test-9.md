# SGS-270 acceptance-test 9

Branch `sgs-270-golden-age-orchard`, tested tip c02a0a894037979c38802e1b76faaa431909d143, now at f0b170bc139562546ca61078c3b44e494a8565b9 (one commit, the new spec only). Harness: Playwright through `npm run acceptance` (starts its own next dev), run after `link-node-modules.sh` and `npm run acceptance:setup` in one `run.sh` command.

## Tests written

The diff added no acceptance spec for the Golden Age or the orchard (the one acceptance edit is in `aoe4-abbasid-wing-age-up.spec.ts`, which passes). New file `acceptance/aoe4-abbasid-golden-age.spec.ts`, all through `POST /api/aoe4-build-order/simulate` on Abbasid builds (19 counted buildings: capital town center, House of Wisdom, 17 mining camps). Wood income per gatherer is read from the last sample of `gatherRates` and `gatherers`.

1. First tier raises the wood rate per villager by more than 1.05x and at most the tier's 1.15 (share 1 against share 0).
2. Share 0.5 on 19 counted buildings gives no bonus (floor to 9 points, not round to 10), while the default share does give it.
3. No tier applies without a House of Wisdom, however many buildings are counted.
4. Houses and farms are not counted (12 extra houses leave a 7-camp build below the tier).
5. Administration Wing: rate after research exceeds the tier 1 rate, stays at or below `1 + 0.15 x 1.5` times the unbonused rate (bonus part only), and with share 0 the research changes nothing.
6. Share of 1.5 is still a 400 issue naming `house-of-wisdom`.
7. Orchard: finite berry stock goes 300 to 1100 and runs out over 100 s later than with no mill.
8. Orchard: a second mill adds nothing (amount stays 1100).
9. Orchard: an unlimited berry stock stays unlimited (`amount` null).
10. Orchard: a stock that ran out before the mill (100 food, mill at 400 s) is not topped up.

## Results

- New spec: 10 of 10 pass.
- Existing Abbasid specs (`acceptance/aoe4-abbasid-*.spec.ts`) plus the new one, run together at the tip: 31 passed, 1 failed (below), 0 skipped.
- `commands.lint` (`npx tsc --noEmit && npm run lint:dup`): clean, 0 clones.
- Skipped tests: none.
- No server or browser is left running.

## Mutation checks

Run in scratch `mutate-270` (branch checked out at f0b170b, provisioned with `link-node-modules.sh .` and `npm run acceptance:setup`). Each break was applied in the scratch, the new spec run, then `git checkout -- <file>` and `git diff --exit-code` (clean each time). Script at `/tmp/claude-1000/acceptance-test-270/mut.py`.

| Break (file) | Test failed on its own check |
|---|---|
| `abbasid-rules.ts:57` gather modifier returns the rate unchanged | tests 1, 2, 5 |
| `abbasid-rules.ts:26` `Math.round` instead of `Math.floor` (the rejected alternative) | test 2 only |
| `abbasid-rules.ts:17` House of Wisdom check disabled | test 3 |
| `abbasid-rules.ts:22` every building counted, not the count class | tests 2 and 4 |
| `abbasid-rules.ts:51` boost multiplies the whole rate (`rate * boost`) | test 5 |
| `abbasid-rules.ts:50` boost applied before the research | tests 1, 5 |
| `abbasid-rules.ts:26` share ignored (always 1) | tests 1, 2, 3, 5 |
| `abbasid-rules.ts:66` `instance !== 1` dropped (every mill adds food) | test 8 |
| `abbasid-rules.ts:69` `remaining === 0` dropped (run-out stock topped up) | test 10 |
| `abbasid-rules.ts:69-73` unlimited stock converted to a finite one (`?? 0` plus food) | test 9 |
| `abbasid-rules.ts:72` orchard food not added | tests 7, 8 |
| `schema.ts:53` share bound raised to 100 | test 6 |

One break did not fail a test: removing only `berry.amount === null` from the early return (line 69). It is equivalent, because `amount` and `remaining` are null together and the `remaining === null` check still returns. It matches no test item, so the unlimited case is pinned by the stronger break above.

Task checkout record (`tree-record.sh`) taken after the commit and again after the scratch was removed: status listing empty both times, `hash 6d9b3f285ef4cb73bf050b5c44bc358bfe4a646f` both times. They match.

## Failure

- `acceptance/aoe4-abbasid-documented-api.spec.ts:48`, "every Abbasid age-up technology > researching administration-wing answers 200 and validates": expects a research note for `administration-wing` (`toContainEqual([steps.length - 1, 'administration-wing'])`); observed `notes` is `[]`. The ticket makes the administration wing `supported` with no `tech-effect-unmodeled` note, so the spec asserts behavior the ticket changes. The ticket's rule for existing tests (an Abbasid acceptance spec under `acceptance/aoe4-abbasid-*.spec.ts` that asserts changed behavior gets the new expected value) covers it, so it is an impl-defect. I did not edit it, because it is a pre-existing test the implementer updates.

## Criteria not expressed in this harness

- Tier 2 construction time (walk excluded, started-before keeps duration) and the planner horizon: no API output exposes construction durations directly, and tier 2 needs 20 counted buildings with exact timing. The unit tests `golden-age.test.ts` cover them.
- `civ-rules.ts` exports, schema rejections and `buildGameData` load errors, `constructionModifier` throwing, hook `state` contents: not reachable through the HTTP boundary (unit-level).

## Required fixes

- [ ] acceptance/aoe4-abbasid-documented-api.spec.ts:48 - the loop over `WING_IDS` requires a research note for every age-up tech; the administration wing now yields none. Exclude it from the note assertion (assert `notes` has no entry for its step) and keep the 200 and schema validation for it.

## Verdict
verdict: IMPL_DEFECT
tip: f0b170bc139562546ca61078c3b44e494a8565b9
