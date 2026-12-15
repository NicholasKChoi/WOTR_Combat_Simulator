# SGS-245 spec gate (report 4)

Ticket: tickets/SGS-245-council-hall-unit-discount.md (Bug, Risk high, depends on SGS-243, re-spec 1). Read at origin/main after `git fetch`. SGS-243 only raises the step limit and does not touch the files or tests read here. ticket-lint: no errors; one warning (criterion 9, docs and comments, review-only), which is fine because that text no test can run.

## Checks

1. Grounded scope: pass. `costOf` (engine-common.ts:23), `payUnit` (simulate.ts:391), the `produce` handler total (simulate.ts:423), `payOrder` (simulate.ts:~624), `SnapshotEntry` (data.ts), `entrySchema` (data-schema.ts), `UNREAD_FIELDS` (snapshot-change.test.ts:18), the `SET_BUILD_NAMES` comment (acceptance/aoe4-chart-zoom.spec.ts:733, "269 and 923 s") and the house-gate table row (simulate-house-gate.test.ts:139) all exist as described. Other `costOf` callers (research.ts:57, houses.ts:44, simulate.ts:473, 526, 714) are techs, houses and buildings, so the optional producer leaves them alone.
2. Testable criteria: pass. Each criterion on code names a test with an observable outcome. Criterion 5 targets `data.test.ts`; its defects table runs `snapshotFileSchema.safeParse`, and the schema is test-only (the runtime loader does not check it, which the docs say). The pinned `ENG 1TC Council Hall` result is engine output the implementer records. There are no stale-prone counts. Re-spec 1's "before the change the council-hall case spends the entry cost" fixes the ambiguity in criterion 1. Tests that depend on the change are covered by Scope's rule for existing tests (named examples plus the "decided by the run" rule): house-gate row 139, snapshot-change `UNREAD_FIELDS`, house-hold (thin-wood council hall), busy-buildings, and the six acceptance specs reading the build. Stale-comment sites are in Scope.
3. Open questions: none.
4. Invariants: A1, A2, A3 named; no criterion contradicts them.
5. Contracts: Milestone none; the only new name is the optional `productionVariations` field, whose row shape (`venue`, `costs` with food, wood, gold, stone, total, popcap, time) matches the committed `english.json`. All six rows use venue `council-hall`.
6. Size: about 40 LOC. A standalone Bug with no new design decision.
7. Diagrams: present.
8. Decisions: no PROJECT.md Decisions conflict found (grep for council/variation found none).
9. On merge: `none`, correct.
10. Risk: high is right (payment path `affordable`/`orderNeed`, `canAfford`/`payCost` callers; A2).
11. Docs: statements covered. `docs/aoe4-build-order.md` Game data snapshot (line ~88) and the `More English bonuses` row (line 605), the `engine-common.ts` README entry (line 54), the `costOf` doc comment, the `SnapshotEntry` doc comment, the chart-zoom comment and the house-gate title are all in Scope. `docs/aoe4-build-order.md:472` ("Later: Council Hall longbow production speed") stays true. `docs/aoe4-build-order-ui.md:265` only names the build.
12. Input validation: the variation row has 2 fields, with `costs` nested. It extends the existing zod schema, so it meets the rule.
13. Correct as written: quoted values match the snapshot (longbowman-2/3/4 36 food 45 wood, crossbowman-3/4 72/36, handcannoneer-4 108/108; time and popcap equal the entry's). `SUPPORTED_EFFECT_PROPERTIES` and the `UNREAD_FIELDS` quote match the code. Type Bug is right.
14. No throwaway work: no other open ticket touches these paths.
15. Unverified assumptions: `none` is right; the data is committed and loaded for real.
16. Hotspots: check, reserve, house hold and payment path are covered by criterion 3 (fails if any one still uses the entry cost). Multi-count by criterion 4, data-not-multiplier by criterion 2, and the venue match, with fallback to the entry cost, by criterion 1. No untested hotspot.
17. Rule exceptions: none added.

## Notes

- Only `english-1tc-council-hall.json` produces at a Council Hall, so "unchanged except where they produce there" is accurate.
- The new schema row should keep `costs` strict with the entry's keys (including `total`); the committed rows carry `total`, `time` and `popcap`.

## Verdict
verdict: READY
