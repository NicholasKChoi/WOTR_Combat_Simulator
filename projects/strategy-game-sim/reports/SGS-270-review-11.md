# SGS-270 review 11 (delta)

- Branch `sgs-270-golden-age-orchard`, tip 5fd8a639ace0abe64073eb5c4694cdb0640b124c, base `origin/main`.
- Delta mode against the tip review 8 approved, c02a0a894037979c38802e1b76faaa431909d143. The delta is three commits:
  - f0b170b: acceptance-test's new spec `acceptance/aoe4-abbasid-golden-age.spec.ts`.
  - a845267: the Rework 2 fix to `acceptance/aoe4-abbasid-documented-api.spec.ts`.
  - 5fd8a63: the implementer's two edits to acceptance-test's spec. The test at `:73` is renamed to "houses are not counted", and an assertion at `:96` pins `['out-of-range']`.
- `git diff --stat c02a0a8..HEAD` shows two acceptance spec files and nothing else. No production code, data, docs or OpenAPI changed after the approved tip.
- Review scratch: `review-sgs-270-golden-age-orchard`.

## Blocking findings

None.

## Rework 2 Required fix

- [x] `acceptance/aoe4-abbasid-documented-api.spec.ts:48` (now `:52-53`): landed as directed.
  - For `GOLDEN_AGE_BOOST_ID` the assertion is now "no note on the research step" (`[]`). For each other wing it is exactly `[tech]`.
  - The 200 status check and `expectValid('SimulationResult', body)` still run for every wing.
  - The boost id comes from `data/aoe4-build-order/rules/abbasid.json`, where `goldenAge.boostedBy` is `"administration-wing"`. It is not written into the test.
  - The new guard at `:41`, `expect(WING_IDS).toContain(GOLDEN_AGE_BOOST_ID)`, keeps the no-note case from being skipped if the id stops matching an age-up baseId.
  - The ticket's Existing tests rule allows the change (ticket line 48: a test of the changed behavior gets the new expected value). The implementer's report names that rule.
  - The new expectation `[tech]` is stricter than the old `toContainEqual`. It matches `acceptance/aoe4-abbasid-wing-age-up.spec.ts:96-100` ("yields exactly one tech-effect-ignored note").

## Implementer edits to acceptance-test's spec

- `:73` rename, from "houses and farms are not counted" to "houses are not counted".
  - The test builds 12 houses and no farm, so the farm claim was one no break could fail. The rename removes it.
  - Claim row: `claim ...:73 houses are not counted`, break g76-house, failing at `:76`.
  - The farm case is still covered at unit level in `lib/aoe4-build-order/golden-age.test.ts:94`. Its name claims "no house or farm", and the review 8 record has a `count-farm` break failing at `:101`.
- `:96` assertion added: `expect(body.issues.map(...code)).toEqual(['out-of-range'])`.
  - Break g96-code (`schema.ts:inputNumber` emits `invalid`) fails `:96` alone.
  - This makes the name's "out-of-range" claim real. Before the edit, only `JSON.stringify(...)` containing `house-of-wisdom` (`:95`) and the 400 status (`:93`) were checked.

## Mutation record

- Command: `mutation-items.sh check --skip-hash <task checkout> origin/main` with reports implementer-5, implementer-7 and implementer-10. It printed nothing and exited 0.
  - `--skip-hash` is used because acceptance-test report 9 exists.
  - The listing's hash `a467fbfeb927afd3` also equals the one quoted in implementer report 10, so the record is not stale either way.
- I passed no `--skip-item` for the acceptance-test spec. The implementer's report 10 has an item row for every item of it, so the stricter check passed.
- By reading:
  - Every failing line is the item's own assertion. For the helper items (`:28`, `:36`, `:37`, `:39`, `:108`) the failing line is the helper line itself.
  - Claim rows exist for each claim in the names at `:53`, `:60`, `:67`, `:73`, `:79`, `:90`, `:115`, `:124`, `:129` and `:134`. Each one fails on an assertion that checks that claim, for example `:60` "floors ... to 9 points" fails on g63-round, the rejected rounding written as a working implementation.
  - The documented-api test name "researching ${tech} answers 200 and validates" is unchanged, so it needs no claim rows. Items `:41` and `:53` have rows (d41-boostid; d53-adminnote, the alternative where the boost tech is noted; d53-nonotes, where no wing is noted).
  - No production file changed after the breaks ran at 5fd8a63.

## Test files across the branch

- `git diff origin/main...HEAD` on test paths: no test was deleted or weakened in the delta.
- The only assertion removed is the documented-api `toContainEqual`. Its replacement is stricter for every wing other than the boost tech, and is the directed new value for the boost tech.
- The new golden-age spec holds no test that cannot fail:
  - acceptance-test's own mutation table (report 9) fails each test.
  - Each data-dependent rate test runs `finalWoodRate`, which first asserts that no step is waiting or not reached and that wood gatherers are above 0.

## Acceptance criteria

The delta changes no production file, so every criterion keeps the verdict review 8 gave at c02a0a8. The respec 1 criteria (1, 7, 8, 10) are re-checked against the delta, which does not touch their code.

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | (respec 1) `civRules` for Abbasid and English; English builds unchanged | pass | Unchanged since review 8. `abbasid-rules.test.ts:79-85` and `abbasid-data.test.ts:194-195`. |
| 2 | Golden Age points count `countClass` instances, the starting capital town center included, never houses or farms | pass | Unit `golden-age.test.ts:94-104`. New API coverage at `golden-age.spec.ts:53` and `:73` (houses). |
| 3 | Tier 2 construction: walk excluded, an already started build keeps its duration | pass | Unit `golden-age.test.ts:107-118`. Not reachable by API (acceptance-test report 9). |
| 4 | Share floored; absent key counts as 1; 0 gives no tier | pass | Unit `golden-age.test.ts:139-153`. API `golden-age.spec.ts:60` (floor against round). |
| 5 | No tier without a House of Wisdom | pass | Unit `golden-age.test.ts:121-126`. API `golden-age.spec.ts:67`. |
| 6 | Administration Wing boosts only the bonus part, from its completion | pass | Unit `golden-age.test.ts:129-150`. API `golden-age.spec.ts:79-87`. |
| 7 | (respec 1) The orchard | pass | Unit `abbasid-rules.test.ts:44-74`. API `golden-age.spec.ts:115-138`. |
| 8 | (respec 1) `constructionModifier` in the engine and `planAutoHouse`; throws on 0, negative or NaN | pass | Unit `golden-age.test.ts:165-191`. |
| 9 | Hook `state` at the instant of the call; `startingState` has no `state` | pass | Unit `golden-age.test.ts:196-228`. |
| 10 | (respec 1) Schema accepts and rejects; `buildGameData` load errors | pass | Unit `abbasid-data.test.ts:163-189`. |
| 11 | Administration wing `supported`, no note; `effects-unmodeled` without a `goldenAge` | pass | Unit `abbasid-rules.test.ts:94-102` and `age-up.test.ts:147`. API `wing-age-up.spec.ts:104` and the Rework 2 fix at `documented-api.spec.ts:53`. |
| 12 | Share 0 removes the bonus through `simulateBuildOrder`; share above 1 is still out-of-range | pass | Unit `golden-age.test.ts:245-255`. API `golden-age.spec.ts:53`, and `:90-96` with the new code pin. |
| 13 | Seam-name and literal tests unchanged | pass | Unchanged since review 8. The delta does not touch `simulate.test.ts`. |
| 14 | Docs | pass | Unchanged since review 8. The delta has no doc edits. |
| 15 | No INVARIANTS.md regressions | pass | See Invariants. |

## Invariants touched

- A1, A2 and A3 (AoE4 Build Order Simulator): the delta touches only `acceptance/` specs, outside their `Paths:`. No simulation code changed, so all three still hold as of review 8.
- The rate and amount literals in the new spec (1.15, 1.5, 1100) are test expectations, not simulation numbers. The documented-api spec reads the boost id from the data file.

## Lint

- `commands.lint` (`npx tsc --noEmit && npm run lint:dup`), run in the review scratch at 5fd8a63 after `link-node-modules.sh`: tsc clean, jscpd 0 clones across 258 files.

## Bot reconciliation

- `REPO.md` `reviewBot.cli` and `rulesFile` are empty, so there is no bot run and no bot findings.

## UI inspection

- Not run. The delta changes no UI, only API acceptance specs.

## Doc claims

- `acceptance/aoe4-abbasid-documented-api.spec.ts:18`, "The Golden Age models the boost tech's effect, so its research step gets no note.": true. `effects.ts:69` classifies `goldenAge.boostedBy` as `supported`, and the spec's own `:53` pins the empty note list.
- The `golden-age.spec.ts` comments are true:
  - `:19` (the town center and the House of Wisdom count): the `golden_age_tier_1_building_abb` class in the snapshot covers `capital-town-center`, `house-of-wisdom` and `mining-camp`.
  - `:33` ("per minute"): `simulate.ts:1137` multiplies by `SECONDS_PER_MINUTE`.
  - `:49` ("tier 1 needs 10, tier 2 needs 20"): matches `rules/abbasid.json`.

## Non-blocking notes

- `acceptance/aoe4-abbasid-golden-age.spec.ts:6` defines `WARM_UP_TIMEOUT_MS` locally, though `acceptance/helpers.ts:58` exports it. The repo is split on this (38 specs define it locally, 17 import it), so I am not filing it as a convention finding. Importing it would be tidier.
- Some orchard tests do not first assert that their mill completed: `golden-age.spec.ts:124` ("a second mill adds nothing"), `:129` and `:134`. Today the mills do complete, since acceptance-test's and the implementer's breaks (g-everymill, g-unlimited, g-topup) fail these tests. But a later data or cost change that kept a mill from completing would leave them passing while checking nothing. A precondition such as `expect(result.steps.map((s) => s.status)).toEqual([...'done'])` would make that loud. This is acceptance-test's own spec, so it is a note.

## Coverage

- Files reviewed:
  - `acceptance/aoe4-abbasid-documented-api.spec.ts` (full file).
  - `acceptance/aoe4-abbasid-golden-age.spec.ts` (full file, plus the f0b170b..HEAD edits).
  - Against `data/aoe4-build-order/rules/abbasid.json`, `effects.ts:69`, `acceptance/helpers.ts`, and the sibling `acceptance/aoe4-abbasid-wing-age-up.spec.ts`.
- Not run, as the role requires: acceptance and browser tests.
- `REPO.md` Review checklist, Every diff: "run `npx next build` and load each touched page" does not apply. The delta touches no page or compiled module, and `next build` passed at 664fa5d (reports 5 and 6) with no production change since.
- `REPO.md` Review checklist, AoE4 build order section: its paths are not touched by the delta. Nothing was copied from a `lib/aoe4-build-order/` module.
- No LSP tool was available. No symbols changed in the delta.

## Verdict
verdict: APPROVE
tip: 5fd8a639ace0abe64073eb5c4694cdb0640b124c
