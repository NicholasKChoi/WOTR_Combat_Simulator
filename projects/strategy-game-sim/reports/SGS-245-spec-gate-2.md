# SGS-245 spec gate (report 2)

Ticket: tickets/SGS-245-council-hall-unit-discount.md (Bug, Risk high, depends on SGS-243, spec_ready upstream). Read at origin/main. SGS-243 only raises the step limit, so no dependency tip changes the files read here. ticket-lint: no errors; one warning (criterion 9, review-only), judged below.

## Checks

1. Grounded scope: pass. `costOf` (engine-common.ts:23), `payUnit`/`payOrder`/`produce` handler (simulate.ts:391, 423, 624), `SnapshotEntry` (data.ts:27), `entrySchema` (data-schema.ts), `snapshot-change.test.ts` `UNREAD_FIELDS` all exist as described. The snapshot is `data/aoe4-build-order/aoe4world/english.json` (the ticket says `english.json`; unambiguous). The six council-hall rows exist and the venue key is `council-hall`. `costOf` callers elsewhere (research.ts:57, houses.ts:44, simulate.ts:473, 526, 714) are not unit payments, matching Scope's "pass the producer wherever a unit is paid".
2. Testable criteria: pass. Criterion 9 (docs and code comments no longer say the engine ignores the field) is text no test can run, so reviewer-confirmed is fine. Criterion 5 targets `data.test.ts`, which exists. `step-stuck` is a real warning code. No stale-prone counts. The pinned `ENG 1TC Council Hall` row is engine output the implementer records, which the ticket says.
3. Open questions: none; PROJECT.md not contradicted.
4. Invariants: A1, A2, A3 named; no contradiction.
5. Contracts: no milestone design (Milestone none); no new names beyond the optional `productionVariations` field.
6. Size: about 40 LOC, fine.
10. Risk: high is right (payment checks `affordable`/`spend`/`orderNeed` path).
13. Correct as written: base values quoted (longbowman-2 council-hall 36 food 45 wood; crossbowman-3 72/36) match the snapshot and `snapshot-change.test.ts:75`. Type Bug is right.
15. Unverified assumptions: none is right; the data is committed and loaded for real.
16. Hotspots: payment check, reserve, house hold and payment path are covered by criterion 3 (a test that fails if any one path still uses the entry cost) and criteria 1, 2 and 4. No untested hotspot.
17. Rule exceptions: none added.

## Notes

- Existing tests that depend on the Council Hall production result and fall under Scope's rule (not a closed list), worth naming so the implementer does not miss the browser-side ones: `acceptance/aoe4-simulate-api-house-plan-ahead.spec.ts` (thin-wood council-hall longbows with a food-floating precondition; cheaper units change the wood and food dynamics), `acceptance/aoe4-simulate-api-prebuilt-plans.spec.ts`, `acceptance/aoe4-simulate-api-prebuilt-farms.spec.ts`, `acceptance/aoe4-simulate-api-house-rule.spec.ts`, `acceptance/aoe4-marker-labels.spec.ts` and `acceptance/aoe4-chart-zoom.spec.ts` (all read the `ENG 1TC Council Hall` build; they compute expectations from the API, so they should hold, but the acceptance run decides). Unit: `simulate-house-hold.test.ts:179-181` (thin-wood council hall, same precondition risk), `simulate-wait-details.test.ts:197` (resources are `plenty`, should be unaffected).
- Criterion 1's "at the base both spend the entry cost" reads ambiguously; it means the test fails at the base for the council-hall case. Consider "before the change the council-hall case spends the entry cost".
- Only `english-1tc-council-hall.json` produces at a Council Hall; `english-spear-longbow-maa-crossbow.json` only builds one, so "unchanged except where they produce there" is accurate and no other prebuilt result moves.

## Spec gaps

- Docs (item 11) - `acceptance/aoe4-chart-zoom.spec.ts:733` carries a comment pinning the `ENG 1TC Council Hall` age-ups at "269 and 923 s"; cheaper Council Hall units can move the 923 s age-up, and the ticket's Docs and comments rule covers only docs, README and code comments "named in Scope", so the implementer would leave it stale - add that comment to Scope's docs and comments list (fix the time or drop the pinned numbers) [mechanical]
- Docs (item 11) - `lib/aoe4-build-order/simulate-house-gate.test.ts:139` is titled "matches the timeline from before the limit lifted" and Scope only says its pinned value changes; once the Council Hall row takes the discounted run, that title and its pinned digest no longer describe a pre-limit timeline, and an implementer would only swap the number - add to Scope that the test title or comment is reworded so it is true for the Council Hall row (or the row is separated from the pre-limit rows) [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 2 owner=0 mechanical=2
