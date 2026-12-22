# SGS-268 spec gate (report 2)

Ticket: `tickets/SGS-268-wing-gating-grants.md`, risk high, depends on SGS-266. Code read at `origin/main` after `git fetch`; SGS-266's end state taken from the ticket's own description (no branch exists yet). The Abbasid snapshot was read from `origin/main:data/aoe4-build-order/aoe4world/abbasid.json`.

Lint: `ticket-lint.py` printed no errors. Its warnings were the `sibling-overlap` set (SGS-267, SGS-269 and SGS-270 share files with this ticket and do not depend on it) and one `review-only` warning on the docs criterion (line 99). I judge both below.

## Checked and fine

- Grounded scope: `research.ts` (`researchHandler`, `researchItem`, `resolveUnitEntry`, `convertUnits`), `wait-detail.ts` (`named`, `nextLandmark`, `waitReasonOf`, `waitTargetKey`, `waitDetailText`), `simulate.ts` (`spawnUnit` is module-private; `stepHandlers` is built from `researchHandler` at load; `schedule` is set in `createEngine`) and `data.ts` (`checkStartingUnits`, `entryAgeOverrides`, `CivData`, `buildGameData`) all exist as the ticket describes. The doc sentences it quotes exist at the cited sites (`docs/aoe4-build-order.md` lines 186, 283, 302 and 112; `docs/aoe4-build-order-format.md` lines 623, 628, 654, 659; `docs/api/openapi.json` line 6959; `data/aoe4-build-order/README.md` lines 12 and 257).
- Data rows match the snapshot. All 12 gated baseIds and the four wing baseIds exist, with `producedBy: house-of-wisdom`. `military-wing-1..4` exist as entry ids. Spearman has tiers 1 to 4, so `resolveUnitEntry` gives `spearman-1`. Archer starts at age 2, so it gives `archer-2`. Camel-rider starts at age 3. Handcannoneer has only `handcannoneer-4`.
- The `abbasid-data.test.ts` hand-value walk counts every object with a `value` key, so the 12 and 4 new rows raise `toHaveLength(9)` as the ticket says. No other existing test researches a gated tech. The only wing tests are the `unmodeled-age-up` ones, which SGS-266 owns.
- Wait-kind pins: the ticket names `aoe4-simulate-api-contract.spec.ts` (kind list, `DetailKeys`, variant keys) and `wait-detail.test.ts`. `acceptance/aoe4-simulate-api-waits.spec.ts:255` maps kind to reason by hand, but it only meets a `research` detail if an Abbasid build waits on the gate, so it is not a dependent test.
- Contracts match `design/M19.md` Contracts and the Caller table (`techRequires`, `researchGrants`, the `research` wait detail, the engine-provided spawn member, the completion order). The load-error wording matches the design.
- Invariants A1 to A3 are named and respected: the grant counts and the gate are hand values with sources, and nothing adds randomness.
- No rule-exception clauses are added, so item 17 does not apply. The input-validation threshold is not crossed (two zod schemas, with `civRulesFileSchema` already on zod). Size is 120 lines of logic. Docs coverage is complete (my grep found no stale site beyond those listed). Open questions: none. No other open ticket removes the code this ticket extends.
- Sibling overlap: SGS-267, SGS-269 and SGS-270 touch the same data, schema and doc files. The edits are additive rows, fields and paragraphs, and the ticket already treats the `abbasid-data.test.ts` count conflict as mechanical. No Depends-on is needed.

## Notes

- Criterion 96 (a later unit upgrade converts the granted units) cannot run on shipped Abbasid data. `abbasid-data.test.ts` pins `upgradeTargets` to `{}`, and `resolveUnitEntry` and `convertUnits` need an upgrade target. The test needs a constructed `GameData` (`buildGameData` over a copy of the Abbasid `civData` with an added `upgradeTargets` row). The implementer can derive this, but Scope could say so.
- Completion order: grants before or after `advanceAge` and `markCompleted` has no effect any test can see. `resolveUnitEntry`, `recordUnits` and `spawnUnit` do not read `state.age`. The docs statement of the order is correct; do not add a criterion that pretends to pin it.
- A grant that pushes `spawnedPopulation` to `maxPopCap` (which sets `populationCapReachedAt`) has no criterion. This is an edge case, and the existing `noteCapReached` path handles it.
- Tech-lead's untested-hotspot list for this change (the gate's position between the age and building checks, the no-reserve return, the grant entry and count, no supply check, release at the completion instant, the load cycle) each has a failing-test criterion (90, 91, 88, 89, 94, 95, 3). Only the two wording defects below remain.

## Spec gaps

- Acceptance criteria 95 (Grants per entry) - the clause "a Feudal `military-wing-2` completion advances the age and grants its camel riders ... so the grant follows the age advance" claims an ordering that no test can fail on. `resolveUnitEntry`, `recordUnits` and `spawnUnit` do not read `state.age`, so the grant is identical before or after `advanceAge`. An implementer cannot tell what the test must pin. Fix: state the observable case instead, that a Feudal `military-wing-2` completion advances the age to Castle and adds its camel riders at that same instant, and drop the "follows the age advance" ordering claim. [mechanical]
- Acceptance criteria 97 (English is unchanged) - its second half requires the implementer's report to record that each shipped English build's result at the base and at the head is deep-equal. That is a report claim on runnable code that only a reviewer reading the report can confirm, and no test can compare base to head. Fix: replace that clause with the criterion's first half (every existing English test keeps its assertion) plus the criterion 1 data test that English `GameData` has no `techRequires` or `researchGrants`, and drop the recorded-comparison requirement. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
