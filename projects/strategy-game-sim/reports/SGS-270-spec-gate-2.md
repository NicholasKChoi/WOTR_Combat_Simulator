# SGS-270 spec-gate report

Read at `origin/main`, with SGS-266's ticket for the dependency. SGS-266 is not integrated. Lint ran with no errors. It gave sibling-overlap warnings against SGS-267, 268 and 269, and the review-only warning on criterion 13. The one reviewer-confirmed criterion (docs) is on text no test can run, so that warning is accepted.

Checked and fine: every named file and function exists, or is marked new. `constructionSeconds` is called only at `simulate.ts:475` and `houses.ts:48`. `nodeRate` and the `gatherRateModifier` context are as described. `state.researched` holds baseIds. The starting capital TC and `mill` carry `golden_age_tier_1_building_abb`. `house` and `farm` do not. `influenceCoverage` keys accept any catalog building. The two `simulate.test.ts` seam tests allow the change as written. The classification branch is at `effects.ts:66-68`. The design's Contracts, Behavior rules and tests row (x1.22 for the wing) agree with the ticket. Risk `high` is right. The hotspots are the tier decision, the construction duration fixed at start, hook state read at the completion instant, and the orchard mutation. Each has a criterion with a test that can fail (criteria 2 to 8).

The existing-tests rule is present and the search found nothing it misses. Tests that depend on the change:
- `abbasid-data.test.ts` (line 158 and the hand-value count).
- The wing classification tests SGS-266 adds.
- `builds.test.ts` "Abbasid Dark Age build".
- `simulate-api.acceptance.test.ts`.
- `acceptance/aoe4-abbasid-*.spec.ts`.

The search, worker, auto-run and set-run tests that use Abbasid data assert civ-line shape, not figures. English-data tests are unaffected.

Stale docs the search found, all already in Scope:
- `docs/aoe4-build-order.md`: the hook table, line 628, the Construction paragraph at 372 and the auto-house window at 398.
- `docs/aoe4-build-order.md` `influenceCoverage` text, lines 76, 467-481.
- `docs/api/openapi.json` line 6236.
- `data/aoe4-build-order/README.md` line 214.
- `civ-rules.ts:24`.
- `data.ts` `CivData` comment.

Also check `docs/api/openapi.json` line 6194, the inputs description that says "influenceCoverage ... per key". It stays true.

## Notes

- Sibling overlap with SGS-267, 268 and 269 is hunk-level only. The shared files are `effects.ts`, `data.ts`, `data-schema.ts`, `simulate.ts`, `rules/abbasid.json` and the docs. 270 edits the `effects.length === 0` branch of `classifyTechnology`, and 267 edits the supported property set. Parallel is fine, with mechanical rebase conflicts.
- Design Contracts give `orchardFood` as `number` and `goldenAge` without `source` or `unverified`. The ticket makes them hand values. This is justified by the hand-value test, but the design table and any later ticket that reads `orchardFood` should know it is `HandValue<number>`.
- A `countClass` that matches no snapshot class silently gives 0 points, and nothing validates it at load. Consider a load check like the one for `boostedBy`. Not required.
- The orchard when the run's stock has no `berry` entry (the build never names berry) is unstated. "Add nothing" is the natural reading.
- The ticket's Context says "completed economic buildings", but the count class also covers military buildings (barracks, archery range, outpost, and others). The Scope rule is correct.
- No validation is stated for a `constructionModifier` that returns a non-positive or non-finite value, unlike `productionModifier`. The Abbasid hook cannot return one with positive rates.
- Criterion 3's data-derived tier and rate values are fine as design constants.

## Spec gaps

- Acceptance criteria 1 - the second half ("the implementer's report records ... deep-equal at the base and at the head") is met only by a report, on runnable code, and a test cannot compare to the base - an implementer has no test to write - state it as a test: each shipped English build simulated on English data with `ABBASID_RULES` (inert there) and with `NO_CIV_RULES` gives deep-equal results, and the existing English tests pass without edits. [mechanical]
- Acceptance criteria 9 - Scope rejects non-positive `gatherRate`, `constructionRate` and `boost`, but no criterion lists them - an implementer could skip the check and no test would fail - add to the rejected list: a non-positive `gatherRate`, `constructionRate` or `boost`. [mechanical]
- Scope, Overlay fields - "as `techRequires`-style load errors do": `techRequires` does not exist at the base. It is SGS-267's, which this ticket does not depend on - the implementer cannot follow a style that is not in the code - name the `entryAgeOverrides` load errors in `data.ts` (`entryAgeOverrides: unknown entry "<id>"`) as the style to follow. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 3 owner=0 mechanical=3
