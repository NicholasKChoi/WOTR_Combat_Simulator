# SGS-270 acceptance-test 15

Branch `sgs-270-golden-age-orchard`, tip 66ba0c09a8f2dfa42d6d2414976960cf43e31129 (merge of main; I committed nothing).

## Tests

No new tests written. The merge added no behavior needing new coverage beyond the existing specs.

## Results

Harness ran: one `run.sh` command, `link-node-modules.sh . && npm run acceptance:setup && timeout 560 npx playwright test acceptance/aoe4-abbasid --reporter=line`, in the task checkout.

- All seven Abbasid specs: 40 passed, 0 failed, 0 skipped. They are api, cost-effects, documented-api, golden-age, shipped-build, wing-age-up and wing-gating.
- Main's `aoe4-abbasid-cost-effects.spec.ts` and `aoe4-abbasid-wing-gating.spec.ts` pass with ABBASID_RULES (golden age and orchard) in effect.
- `commands.lint` (`npx tsc --noEmit && npm run lint:dup`): clean.
- Skipped tests: none.
- No server or browser is left running.

## Mutation checks

None run. I added no tests, and the specs from report 12 are unchanged since their mutation checks. The merge only combined main's specs with them. I made no scratch checkout, and the task checkout is clean.

## Criteria not expressed in this harness

Unchanged from report 12. Tier 2 construction time and the planner horizon are covered only by unit tests. `civ-rules.ts` exports, rules-file schema rejections, `buildGameData` load errors and hook state are not reachable through the HTTP boundary.

## Verdict
verdict: PASS
tip: 66ba0c09a8f2dfa42d6d2414976960cf43e31129
