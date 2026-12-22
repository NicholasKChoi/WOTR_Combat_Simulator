# SGS-269 spec gate (report 2)

Read at `origin/main` after `git fetch`. No scratch checkout was needed.

Lint: no errors. One `review-only` warning (the docs criterion, below) and `sibling-overlap` warnings against SGS-267, SGS-268 and SGS-270.

## Findings by item

1. Grounded scope: holds. Each named file and symbol exists at base. `nodeAt`, `nodeRefIssue`, `stepUnion`, `triggerSchema`, `startVillagersSchema` and `startSchema` in `schema.ts` match the ticket's description. `capacityProperties` and `SUPPORTED_EFFECT_PROPERTIES` exist. `berryGatherRate` is already in the set and on the berry node's `rateProperties`, so only the capacity property is new. The existing tests the ticket names exist: `abbasid-data.test.ts` has `toHaveLength(9)` and `effects` equal to `[]`, and `data.test.ts` has "overlay rows use supported properties".
2. Testable criteria: one gap (below). The existing-test rule is stated, and my search for other dependent tests found none beyond those named. English catalog tests (`step-table-model.test.ts`, `cap-test-helpers`) use English, which is unchanged. `defaultStart` already filters out count-0 entries, so Abbasid's `boar: 0` does not reach the UI start table.
3. Open questions: none.
4. Invariants: A1, A2 and A3 are named, and those are the entries whose `Paths:` the change touches. No contradiction.
5. Contracts: names match `design/M19.md` (`forbiddenNodes`, `unavailable-node`, `berryCarryCapacity`, the two overlay rows). The ticket extends the design's node-ref position list (design: `rally`, `to`, `from`, `then`) to triggers and `start`. This agrees with the design's "checked where `nodeRefIssue` runs" and with plan Q11 and Q12.
6. Size: about 90 LOC, within the limit. The dependency on SGS-266 is stated.
7. Diagrams: not triggered.
8. Decisions: consistent.
9. On merge: `none`, which is correct.
10. Risk: `standard` is right. No `criticalPaths` symbol changes; the changes are in `schema.ts` validation and data.
11. Docs: the ticket lists the stale sites, and my grep finds no others. The sites are `docs/aoe4-build-order.md` lines 35, 112, 130 and 491 and the SUPPORTED list; `docs/aoe4-build-order-format.md` line 202 area and the issue-code table; `data/aoe4-build-order/README.md` line 12; and the OpenAPI enum.
12. Input validation: `forbiddenNodes` goes through the existing zod `civRulesFileSchema`.
13. Correct as written: holds. `boar#2` gives `invalid` ("only gold has numbered deposits"), as the ticket says. `nearestId` takes `choices`, so filtering the forbidden nodes there is feasible. This is a Feature, not a Chore.
14. No throwaway work: no overlap that removes or replaces this ticket's code.
15. Unverified assumptions: `none` is acceptable, because the data and engine run for real.
16 and 17: not applicable (standard risk; no exception clauses).

## Notes

- `sibling-overlap` with SGS-267, SGS-268 and SGS-270. All three depend only on SGS-266, as this ticket does. The shared files are `abbasid.json`, `abbasid-data.test.ts` (the hand-value count), `data.ts`, `data-schema.ts`, `effects.ts` and the docs. The additions are separate fields and rows in different places, so they can run in parallel. The only predictable conflict is the `toHaveLength` count, which the ticket already calls mechanical. No `Depends on` change is needed.
- The docs criterion ("No section ... says the Abbasid data has no effects, and the docs state each rule", reviewer checks the listed sites) is on text no test can run, so reviewer confirmation is acceptable.

## Spec gaps

- Acceptance criteria 10 ("Every shipped English build's simulation result and every English issue list is unchanged ... the implementer's report records the comparison") - on runnable code it is met only by a report the reviewer reads, so it is no test-observable outcome and the implementer has no rule for what to compare - rewrite it as: the existing English unit and acceptance tests (shipped builds, catalog, issue lists) pass with their assertions unchanged, and add that English `catalog.forbiddenNodes` is `[]` (already in the catalog criterion). Delete the "report records" clause. [mechanical]

## Verdict
verdict: NEEDS_SPEC
gaps: 1 owner=0 mechanical=1
