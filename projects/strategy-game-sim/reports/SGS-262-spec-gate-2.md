# SGS-262 spec gate (run 2)

ticket-lint at origin/main printed no errors and no warnings.

## Checked

- Grounded scope: `builds.ts` (BUILDS list, header comment), `landmarks.ts` (`LANDMARK_CLASS`, `isLandmark`), `simulate.ts:488` (`entry.age === state.age && isLandmark(entry)`), `production-floors.ts` doc comments, `test-helpers.ts`, and the docs paragraphs (`docs/aoe4-build-order-ui.md` 256-266, data README line 67) all exist and match the ticket's quotes. `dataForCiv`, `ABBASID`, `civCatalog`, `textCiv` and `entryAgeOverrides` come from SGS-258 to SGS-260 and are named as such. `buildOrderFrom` comes from SGS-263.
- Tests that loop every build: my search found `builds.test.ts`, `schema.test.ts:1125`, `saved-builds.test.ts:237`, `simulate-api.acceptance.test.ts:30`, `simulate-repeat.test.ts:101`, `simulate-series.test.ts` (3 tables), `simulate-skip.test.ts:186`, `simulate-wait-details.test.ts` (263, 315, 336) and `snapshot-change.test.ts:79`. All are in Scope or covered by its rule, and the ticket says the list is not closed. Every other `listBuilds()` use picks by index or name, or destructures the first one or two, and the new build goes last. Looping acceptance specs found: `aoe4-auto-run`, `client-check`, `build-order-from`, `my-builds`, `save-open`, `step-annotations`. All are in Scope.
- Docs: the "four prebuilt builds" sentence (`docs/aoe4-build-order-ui.md:266`), the "every prebuilt build meets this bar" paragraph, the README opening and the production-floors comments are all in Scope. I found no other stale doc.
- Dependencies, the Abbasid data and the design match: M18.md Layouts line 151 and Criteria map M18.4; SGS-258 sets the `house-of-wisdom` age override to 1; SGS-263 owns the `buildOrderFrom` change. Risk `standard` is fine because the ticket changes no `criticalPaths` symbol. Open questions: none.

## Notes

- `simulate-wait-details.test.ts` line 336 (the "repeat runs" find) and the `simulateBuild(name, 1200)` helper at line 46 resolve a build by name and run it on English data. Once the Abbasid build is in `listBuilds()`, lines 315 and 336 pass its name to that helper. The Scope rule covers them, since the helper takes a build's name. The implementer should make the helper pick data by the build's civ.
- The criteria on the age (`ages` holds only the starting entry, no `age-up` marker) rest on SGS-258's override. If SGS-258 changes, re-read this ticket.

## Verdict

verdict: READY
