# SGS-262 ticket report 1

File: `/home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-262-abbasid-dark-age-build.md`

## Summary

"Ship the Abbasid Dark Age build and run every shipped-build test on its own civ's data". Feature, M18, component aoe4-build-order, risk standard, about 12 lines of business logic (the `builds.ts` entry and a `dataForCiv(civ)` test helper); the rest is one fixture JSON, test edits and two docs. Depends on SGS-261 and SGS-263 (and transitively SGS-258 to SGS-260). Open questions: none.

Criteria cover:
- fixture shape and last position in `listBuilds()`;
- validation and paste round trip on each build's own civ, with the English catalog first asserted to reject the fixture;
- a 150 s simulation with no waiting or `step-stuck` step and the House of Wisdom completed;
- the age staying 1;
- the two age guards pinned separately in the data;
- `dataForCiv` and the "tests use each build's own civ" rule, with a mutation that returns English always;
- the simulate API handler on the fixture;
- the English long-horizon bars unchanged;
- the looping acceptance specs;
- docs.

No diagram (single-component, outside the core loop).

## Age-advance risk (flagged by SGS-258's author)

I read the Abbasid buildings at upstream commit `4152ba70` (via `gh api`, read only). `house-of-wisdom-2` has `age: 2` and the classes `landmark`, `age_up_producer` and `house_of_wisdom_abb`, but no `age[1-3]_landmarkN` class. So `isLandmark` in `landmarks.ts` is false for it. `completeConstruction` in `simulate.ts` advances the age only when `entry.age === state.age && isLandmark(entry)`. Two guards therefore stop it advancing: the age override to 1 does not matter alone, and the class rule does not matter alone.

The ticket pins both:
- **Data criterion:** for every `house-of-wisdom` entry the age is 1, the class `landmark` is present (asserted first, so it is not vacuous), `isLandmark` is false, and the Abbasid catalog's `landmarks` list excludes it. A refresh or override loss fails with its own message.
- **Simulation criterion:** `ages` holds only the starting age-1 entry and there is no age marker after the House of Wisdom completes. A test fails if `isLandmark` accepted any `landmark`-class entry.

Side finding: `capital-town-center-1` also carries the class `landmark` without a matching `ageN_landmarkN` class, so the same reasoning keeps it out of `landmarks`.

## Overlap and decisions

- **SGS-263, the sibling written in the same pass.** It owns the `buildOrderFrom` catalog-by-`textCiv` change in `acceptance/helpers.ts`, and its sibling note says the ticket shipping the build must depend on it. I dropped that helper edit from SGS-262 and set `Depends on: SGS-261, SGS-263`. This replaces plan outline E's "depends only on D" and removes the earlier-draft sibling overlaps (`acceptance/helpers.ts`, `docs/aoe4-build-order-ui.md`, the `from` and `client-check` specs). The manager should record SGS-262 as depending on SGS-263 in the graph.
- **Long-horizon bars.** The Abbasid fixture is only a 2:30 Dark Age opening. It cannot meet the 1200 s production floors, the 3600 s no-waiting bars, farm-idle, or gold run-out checks in `builds.test.ts`. Scope keeps those bars on the English builds (selected by civ, with a non-empty assertion first) and gives the Abbasid build its own 150 s checks. Docs that say "every prebuilt build meets this bar" and "the four prebuilt builds are" (`docs/aoe4-build-order-ui.md`, `data/aoe4-build-order/README.md`) are in Scope. `PRODUCTION_FLOORS` gets no Abbasid row.
- **Fixture `source`.** The design gives no guide address, and I did not invent one. Scope makes `source` a free string: the guide address if the steps follow one, otherwise a statement that the opening is hand-written. The README entry says which. No owner question, because `source` is an optional free string in the type.
- **Test search.** I found these tests that loop every build on English data:
  - `builds.test.ts`
  - `schema.test.ts`
  - `saved-builds.test.ts`
  - `simulate-series.test.ts` (3 tables)
  - `simulate-repeat.test.ts`
  - `simulate-skip.test.ts`
  - `simulate-wait-details.test.ts`
  - `snapshot-change.test.ts`
  - `simulate-api.acceptance.test.ts`

  Scope states a rule, with these as examples. Tests that pick a build by index or by name are unaffected because the fixture is appended last. SGS-259 deliberately left `simulate-api.acceptance.test.ts` to this ticket.
- **Looping acceptance specs.** `from`, `client-check`, `save-open`, `my-builds`, `auto-run` and `step-annotations` are run alone by the implementer. They are expected to need no edit once SGS-263 has landed.

## Lint

`ticket-lint.py --graph ... --spec ...` prints no errors or warnings on the final file.

## Unverifiable items

Not run: the fixture's steps and its 150 s simulation. They need the dependency tickets' data and code, which are not implemented. The ticket tells the implementer to stop and report if a data or engine gap blocks the fixture.

## Verdict
verdict: WRITTEN
ticket: /home/choin/git/WOTR_Combat_Simulator/.claude/code-factory/projects/strategy-game-sim/tickets/SGS-262-abbasid-dark-age-build.md
risk: standard
questions: 0
