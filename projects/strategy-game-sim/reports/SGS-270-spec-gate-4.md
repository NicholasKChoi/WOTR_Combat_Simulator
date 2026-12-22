# SGS-270 spec-gate report (re-check after re-spec 1)

Read at `origin/main` after fetch, with SGS-266 as an unintegrated dependency. Lint ran with no errors. Its warnings are sibling-overlap against SGS-268 and SGS-269 (hunk-level only, see Notes) and the review-only warning on criterion 13 (the docs criterion, text no test can run, accepted).

The three gaps from report 2 are closed:
- Criterion 1 is now a test comparing `ABBASID_RULES` with `NO_CIV_RULES` on English builds.
- Criterion 9 lists the non-positive `gatherRate`, `constructionRate` and `boost` rejections.
- Scope names the `entryAgeOverrides: unknown entry "<id>"` load errors (`data.ts:151`) as the style.

Re-checked and fine:
- Every named file and function exists or is marked new: `civ-rules.ts`, `simulate.ts` (`nodeRate` at 794, construction at 475), `houses.ts` (the horizon at line 48), `data.ts`, `data-schema.ts` (`handNumber` at 13, `civRulesFileSchema` at 99), `effects.ts` (the `effects.length === 0` branch).
- The seam tests at `simulate.test.ts:858` allow the change as written.
- The `NO_CIV_RULES` doc comment and the `civRules('abbasid')` pin in `abbasid-data.test.ts` are in Scope.
- The stale-doc search finds nothing beyond Scope's list: `docs/aoe4-build-order.md:628`, `data/aoe4-build-order/README.md:214`, and the earlier-found `influenceCoverage` sites and the OpenAPI line. Line 18 of the doc ("wing age-up is not modeled yet") belongs to SGS-266.
- Tests depending on the change: `abbasid-data.test.ts`, the wing tests SGS-266 adds, `builds.test.ts` "Abbasid Dark Age build", `simulate-api.acceptance.test.ts`, `acceptance/aoe4-abbasid-*.spec.ts`. All are covered by the existing-tests rule. Only `abbasid-data.test.ts` and `simulate.test.ts` use `NO_CIV_RULES` or `civRules(`, and `simulate.test.ts` is English-only.
- Risk `high` is right. Each hotspot has a failing-test criterion: the tier decision (2, 4), the construction duration fixed at start (3), the hook state at the completion instant (8), the orchard mutation (7), the planner horizon (7).
- No exception clauses are added against a rule stated elsewhere. Open questions: none. `On merge: none` is valid.

## Notes

- The sibling overlap with SGS-268 and SGS-269 is hunk-level (shared files `effects.ts`, `data.ts`, `data-schema.ts`, `simulate.ts`, `rules/abbasid.json`, the docs). Each ticket edits different hunks. Parallel work is fine, with mechanical rebase conflicts.
- The design Contracts give `orchardFood` as `number`. The ticket makes it `HandValue<number>`. The design table should be updated so later readers know.
- The Context sentence says "economic and military" for the count class, which matches the Scope rule.

## Verdict
verdict: READY
